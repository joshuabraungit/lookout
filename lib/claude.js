// Talks to Claude. Two promises live here:
//  1. Every answer comes back in a fixed shape, or it gets sent back to fix.
//  2. We keep a list of every web page that was really opened or found, so the rest
//     of the code can throw out any link that wasn't.
import { config, readText } from './config.js';
import { db, q } from './db.js';

const API = () => (process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com') + '/v1/messages';
const NO_LINKEDIN = ['linkedin.com'];

export const search = (max) => ({ type: 'web_search_20250305', name: 'web_search', max_uses: max, blocked_domains: NO_LINKEDIN });
export const fetchPages = (max) => ({ type: 'web_fetch_20250910', name: 'web_fetch', max_uses: max, blocked_domains: NO_LINKEDIN, max_content_tokens: 12000 });

export function cleanUrl(url) {
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol)) return '';
    u.hash = '';
    for (const k of [...u.searchParams.keys()]) if (/^(utm_|gclid|fbclid)/i.test(k)) u.searchParams.delete(k);
    return `${u.hostname.replace(/^www\./, '')}${u.pathname.replace(/\/+$/, '')}${u.search}`.toLowerCase();
  } catch { return ''; }
}

// A small checker for the answer's shape.
export function check(schema, value, path = 'answer') {
  const t = schema.type;
  const bad = (m) => [`${path} ${m}`];
  if (t === 'object') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return bad('should be an object');
    return [
      ...(schema.required || []).filter((k) => value[k] === undefined).map((k) => `${path}.${k} is missing`),
      ...Object.entries(schema.properties || {}).flatMap(([k, s]) => (value[k] === undefined ? [] : check(s, value[k], `${path}.${k}`))),
    ];
  }
  if (t === 'array') {
    if (!Array.isArray(value)) return bad('should be a list');
    if (schema.minItems && value.length < schema.minItems) return bad(`needs at least ${schema.minItems} items and has ${value.length}`);
    return value.flatMap((v, i) => check(schema.items, v, `${path}[${i}]`));
  }
  if (t === 'string') {
    if (typeof value !== 'string') return bad('should be text');
    if (schema.enum && !schema.enum.includes(value)) return bad(`should be one of ${schema.enum.join(', ')}`);
  }
  if (t === 'integer' && !Number.isInteger(value)) return bad('should be a whole number');
  if (t === 'boolean' && typeof value !== 'boolean') return bad('should be true or false');
  return [];
}

export async function searchesLeft() {
  const day = new Date().toISOString().slice(0, 10);
  const row = await q(db().from('usage_days').select('searches').eq('day', day).maybeSingle());
  return Math.max(0, config.maxSearchesPerDay - (row?.searches || 0));
}

export async function ask({ task, prompt, schema, tools = [], mcp = null, maxTokens = 16000, verify = null, ms = 230_000 }) {
  const system = `${readText('rules', 'locked-rules.md')}\n\n# Your task\n${task}\n\nWhen you're done, call save_result once with the full answer. Text outside save_result is thrown away.`;
  const messages = [{ role: 'user', content: prompt }];
  const seen = new Set();
  let toolText = ''; // what a connected data provider really returned
  const deadline = Date.now() + ms;
  const body = {
    model: config.model,
    max_tokens: maxTokens,
    system,
    tools: [...tools, { name: 'save_result', description: 'Save the finished answer.', input_schema: schema }],
  };
  const headers = {
    'content-type': 'application/json',
    'x-api-key': process.env.ANTHROPIC_API_KEY,
    'anthropic-version': '2023-06-01',
  };
  if (mcp) {
    headers['anthropic-beta'] = 'mcp-client-2025-11-20';
    body.mcp_servers = [{ type: 'url', name: 'people', url: mcp.url, ...(mcp.token ? { authorization_token: mcp.token } : {}) }];
    body.tools.push({
      type: 'mcp_toolset', mcp_server_name: 'people',
      default_config: { enabled: false },
      configs: Object.fromEntries(mcp.tools.map((t) => [t, { enabled: true }])),
    });
  }

  for (let turn = 0; turn < 8; turn++) {
    const left = deadline - Date.now();
    if (left < 5000) throw new Error('Ran out of time. It will try again.');
    const res = await fetch(API(), { method: 'POST', headers, body: JSON.stringify({ ...body, messages }), signal: AbortSignal.timeout(left) });
    if (res.status === 401) throw new Error("Claude didn't accept the key. Check ANTHROPIC_API_KEY in Vercel, then redeploy.");
    if (!res.ok) throw new Error(`Claude answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const msg = await res.json();
    const u = msg.usage || {};
    await q(db().rpc('add_usage', {
      p_day: new Date().toISOString().slice(0, 10),
      p_input: (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0),
      p_output: u.output_tokens || 0,
      p_searches: u.server_tool_use?.web_search_requests || 0,
    }));

    for (const block of msg.content) {
      if (block.type === 'web_search_tool_result' && Array.isArray(block.content)) block.content.forEach((r) => seen.add(cleanUrl(r.url)));
      if (block.type === 'mcp_tool_result') toolText += `\n${JSON.stringify(block.content)}`;
      if (block.type === 'web_fetch_tool_result' && block.content?.type === 'web_fetch_result') seen.add(cleanUrl(block.content.url));
    }
    messages.push({ role: 'assistant', content: msg.content });
    if (msg.stop_reason === 'pause_turn') continue; // a long search, still going
    if (msg.stop_reason === 'refusal') throw new Error('Claude declined this request.');

    const calls = msg.content.filter((b) => b.type === 'tool_use');
    const save = calls.find((b) => b.name === 'save_result');
    if (save) {
      let problems = msg.stop_reason === 'max_tokens' ? ['the answer was cut off, so make it shorter'] : check(schema, save.input);
      if (!problems.length && verify) problems = verify(save.input, seen, toolText);
      if (!problems.length) return { result: save.input, seen };
      messages.push({ role: 'user', content: calls.map((b) => ({
        type: 'tool_result', tool_use_id: b.id, is_error: true,
        content: b === save ? `Please fix these and call save_result again:\n- ${problems.slice(0, 20).join('\n- ')}` : 'Call save_result once.',
      })) });
      continue;
    }
    messages.push({ role: 'user', content: 'Please finish by calling save_result.' });
  }
  throw new Error('Claude did not finish with a usable answer.');
}
