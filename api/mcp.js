// Lets you ask Lookout things from Claude: "Who should I contact today?"
// The private link on your setup page is the key, so treat it like a password.
import { cleanDomain, saveAccounts } from '../lib/accounts.js';
import { derivedKey, sameSecret } from '../lib/config.js';
import { FAMILIES } from '../lib/context.js';
import { activeRules, activeSignals } from '../lib/db.js';
import { bearer, fromAddress, json, safely } from '../lib/http.js';
import { understand } from '../lib/playbook.js';
import { latestPicks } from '../lib/team.js';

const str = (description) => ({ type: 'string', description });
const readOnly = { readOnlyHint: true };
const tools = {
  who_to_contact: {
    description: "This week's accounts with a reason to reach out: why now, dated sources, who to reach, and three or four draft emails for each. Lookout never sends the emails.",
    inputSchema: { type: 'object', properties: { rep_email: str('Only this rep. Leave out for the whole team') } }, annotations: readOnly,
    run: async ({ rep_email }) => {
      const reps = await latestPicks(rep_email);
      return reps.some((r) => r.picks.length) ? reps : 'Nothing cleared the bar in the last week. No padding.';
    },
  },
  list_rules_and_signals: {
    description: 'The playbook rules Lookout follows and the signals it watches for.',
    inputSchema: { type: 'object', properties: {} }, annotations: readOnly,
    run: async () => ({ rules: (await activeRules()).map((r) => ({ number: r.id, rule: r.text })), signals: (await activeSignals()).map((s) => ({ number: s.id, family: FAMILIES[s.family], name: s.name, weight: s.weight })) }),
  },
  tell_lookout: {
    description: 'Teach or correct Lookout in plain words, such as "stop showing me banks", "a new CHRO beats a funding round", or "Harbor is not a fit, too small". It says back what it saved.',
    inputSchema: { type: 'object', required: ['message'], properties: { message: str('What the person wants, in their words') } }, annotations: { readOnlyHint: false, destructiveHint: true },
    run: ({ message }) => understand(String(message), { source: 'Claude' }),
  },
  watch_accounts: {
    description: 'Add accounts to the watch list.',
    inputSchema: { type: 'object', required: ['accounts'], properties: { accounts: { type: 'array', items: { type: 'object', required: ['name', 'domain'], properties: { name: str('Company name'), domain: str('Website domain'), owner: str("Rep's email"), notes: str('Anything useful to know') } } } } }, annotations: { readOnlyHint: false, destructiveHint: false },
    run: ({ accounts }) => saveAccounts((Array.isArray(accounts) ? accounts : []).slice(0, 500).filter((a) => a?.name && cleanDomain(a.domain)).map((a) => ({ name: String(a.name), domain: a.domain, owner: String(a.owner || '').toLowerCase(), notes: String(a.notes || '').slice(0, 1000) }))),
  },
};

async function handle(msg) {
  const { id, method, params = {} } = msg || {};
  if (id === undefined || id === null) return null; // a notification, nothing to answer
  const ok = (result) => ({ jsonrpc: '2.0', id, result });
  if (method === 'initialize') return ok({ protocolVersion: params.protocolVersion || '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'Lookout', version: '1.0.0' }, instructions: 'Lookout finds accounts with a reason to hear from the team this week and drafts emails. Only a person sends them.' });
  if (method === 'ping') return ok({});
  if (method === 'tools/list') return ok({ tools: Object.entries(tools).map(([name, { run, ...t }]) => ({ name, ...t })) });
  if (method === 'tools/call') {
    if (!Object.hasOwn(tools, params.name)) return { jsonrpc: '2.0', id, error: { code: -32602, message: 'No such tool.' } };
    try {
      const out = await tools[params.name].run(params.arguments || {});
      return ok({ content: [{ type: 'text', text: typeof out === 'string' ? out : JSON.stringify(out, null, 1) }] });
    } catch (err) {
      console.error('[lookout]', err);
      return ok({ isError: true, content: [{ type: 'text', text: "That didn't work. The details are in the Vercel logs." }] });
    }
  }
  return { jsonrpc: '2.0', id, error: { code: -32601, message: 'Not supported.' } };
}

const allowed = (request) => sameSecret(fromAddress(request, 'key', '/mcp/') || bearer(request), derivedKey('mcp'));

export const POST = safely(async (request) => {
  if (!allowed(request)) return json({ error: 'Not allowed.' }, 401);
  let body;
  try { body = await request.json(); } catch { return json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Not JSON.' } }, 400); }
  if (Array.isArray(body)) {
    const out = (await Promise.all(body.slice(0, 20).map(handle))).filter(Boolean);
    return out.length ? json(out) : new Response(null, { status: 202 });
  }
  const out = await handle(body);
  return out ? json(out) : new Response(null, { status: 202 });
});
export const GET = async () => new Response(null, { status: 405, headers: { allow: 'POST' } });
export const DELETE = GET;
