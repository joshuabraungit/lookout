// Finds the right people through the team's own data provider: Apollo, or anything with an MCP connector.
import { peopleMcp } from './config.js';
import { ask } from './claude.js';

const APOLLO = () => (process.env.APOLLO_BASE_URL || 'https://api.apollo.io') + '/api/v1';

async function apollo(path, params) {
  const url = new URL(APOLLO() + path);
  for (const [k, v] of params) url.searchParams.append(k, v);
  const res = await fetch(url, { method: 'POST', headers: { 'x-api-key': process.env.APOLLO_API_KEY, accept: 'application/json', 'content-type': 'application/json' }, signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`Apollo answered ${res.status}. If it's 401 or 403, the key probably needs access to people search and people enrichment.`);
  return res.json();
}

export function shapeApollo(p) {
  if (!p) return null;
  const name = p.name || [p.first_name, p.last_name].filter(Boolean).join(' ');
  if (!name) return null;
  const email = p.email && !/not_unlocked|domain\.com$/i.test(p.email) ? p.email : '';
  const direct = (p.phone_numbers || p.contact?.phone_numbers || [])[0]?.sanitized_number;
  const office = p.organization?.primary_phone?.number || p.organization?.phone;
  return { name, title: p.title || '', email, email_status: p.email_status || '', phone: direct || office || '', phone_kind: direct ? 'direct' : office ? 'main office line' : '', linkedin: p.linkedin_url || '', source: 'Apollo' };
}

async function fromApollo(account, titles, skip) {
  const params = [['q_organization_domains_list[]', account.domain], ['include_similar_titles', 'true'], ['per_page', '10'], ...titles.slice(0, 10).map((t) => ['person_titles[]', t])];
  const { people = [] } = await apollo('/mixed_people/api_search', params);
  const wanted = people.filter((p) => !skip.some((t) => t && (p.title || '').toLowerCase().includes(t.toLowerCase())));
  const out = [];
  for (const p of wanted.slice(0, 2)) { // each lookup uses the team's credits, so two is plenty
    const { person } = await apollo('/people/match', [['id', p.id]]);
    const shaped = shapeApollo(person);
    if (shaped) out.push(shaped);
  }
  return out;
}

async function fromMcp(account, titles, skip, mcp) {
  const field = { type: 'string' };
  const { result } = await ask({
    task: `Look up the right people at one company with the lookup tools you've been given. Return at most 2. Copy names, titles, emails and phone numbers exactly as the tool returns them. Leave a field empty if the tool didn't return it. If nobody fits, return an empty list. Never guess an email from a pattern.`,
    prompt: `Company: ${account.name} (${account.domain})\nPeople to reach: ${titles.join('; ')}\nPeople to skip: ${skip.join('; ') || 'none'}`,
    schema: { type: 'object', required: ['people'], properties: { people: { type: 'array', items: { type: 'object', required: ['name', 'title', 'email', 'phone', 'linkedin'], properties: { name: field, title: field, email: field, phone: field, linkedin: field } } } } },
    mcp, maxTokens: 6000,
    // Anything the provider didn't really return gets sent back.
    verify: (r, _seen, toolText) => r.people.flatMap((p) => [p.name, p.email, p.phone].filter((v) => v && !toolText.toLowerCase().includes(v.toLowerCase())).map((v) => `"${v}" isn't in what the lookup tool returned`)),
  });
  return result.people.slice(0, 2).map((p) => ({ ...p, email_status: '', phone_kind: '', source: 'your data provider' }));
}

export async function findPeople(account, titles, skip = []) {
  if (process.env.APOLLO_API_KEY) return fromApollo(account, titles, skip);
  const mcp = peopleMcp();
  return mcp ? fromMcp(account, titles, skip, mcp) : [];
}
