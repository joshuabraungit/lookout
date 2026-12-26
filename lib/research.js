// Finds what changed, at new accounts and at the ones the team uploaded.
import { ask, cleanUrl, fetchPages, search, searchesLeft } from './claude.js';
import { cleanDomain } from './accounts.js';
import { FAMILIES, briefing } from './context.js';
import { FRESH_DAYS } from './config.js';
import { activeSignals, db, getSetting, q } from './db.js';
import { isFresh } from './score.js';

const text = { type: 'string' };
const event = {
  type: 'object',
  required: ['signal_id', 'what_happened', 'source_url', 'source_title', 'event_date'],
  properties: {
    signal_id: { type: 'integer' },
    what_happened: { type: 'string', description: 'One plain sentence with only what the page says' },
    source_url: { type: 'string', description: 'The exact address of the page you found it on' },
    source_title: { type: 'string', description: 'Short label, like "Dec 11 release"' },
    event_date: { type: 'string', description: 'YYYY-MM-DD, from the page. Leave the event out if there is no date' },
  },
};
const found = {
  type: 'object',
  required: ['name', 'domain', 'industry', 'headcount', 'fit', 'fit_reason', 'events'],
  properties: {
    name: text, domain: { type: 'string', description: "The company's own website domain" }, industry: text,
    headcount: { type: 'string', description: 'What a source says, or "unknown"' },
    fit: { type: 'integer', description: '1 to 5 against good-fit customers and the fit rules. 1 if a rule says to skip it' },
    fit_reason: text, events: { type: 'array', items: event },
  },
};

const signalText = (signals) => signals.map((s) => `Signal ${s.id} (${FAMILIES[s.family]}, weight ${s.weight}): ${s.name}. ${s.look_for} Look in: ${s.where_to_look}`).join('\n');

// The gate. No page we really saw, no date, too old, or LinkedIn: it doesn't get in.
export function keepEvents(events, signals, seen, now = new Date()) {
  const byId = new Map(signals.map((s) => [Number(s.id), s]));
  const kept = new Map();
  for (const e of events || []) {
    const s = byId.get(Number(e.signal_id));
    const url = cleanUrl(e.source_url);
    if (!s || !url || !seen.has(url) || !e.what_happened) continue;
    if (/(^|\.)linkedin\.com(\/|$)/.test(url)) continue;
    if (!isFresh(e.event_date, now)) continue;
    kept.set(`${url}|${s.family}`, {
      signal_id: s.id, family: s.family, weight: s.weight,
      what_happened: e.what_happened.slice(0, 600), source_url: e.source_url, source_title: (e.source_title || '').slice(0, 120), event_date: e.event_date,
    });
  }
  return [...kept.values()];
}

async function saveFindings(accountId, events) {
  if (!events.length) return;
  await q(db().from('findings').upsert(events.map((e) => ({ ...e, account_id: accountId })), { onConflict: 'account_id,source_url,family', ignoreDuplicates: true }));
}

const clampFit = (n) => Math.min(5, Math.max(1, n));

async function saveFound(list, origin, signals, seen) {
  for (const a of list) {
    const domain = cleanDomain(a.domain);
    if (!domain || !a.name) continue;
    const events = keepEvents(a.events, signals, seen);
    if (origin === 'found' && !events.length) continue;
    let row = await q(db().from('accounts').select('id,status').eq('domain', domain).maybeSingle());
    if (row?.status === 'skipped') continue;
    if (!row) {
      row = await q(db().from('accounts').upsert({
        name: a.name.slice(0, 200), domain, origin, industry: a.industry, headcount: a.headcount.slice(0, 100),
        fit: clampFit(a.fit), fit_reason: a.fit_reason, last_checked_at: new Date().toISOString(),
      }, { onConflict: 'domain' }).select('id').single());
    }
    await saveFindings(row.id, events);
  }
}

const RULES_FOR_EVENTS = `Only report an event if you found a page that says it happened, with a date in the last ${FRESH_DAYS} days. Open the page when the search result isn't clear. The page itself is the source, not a site that links to it. Check the company's own website too, like its newsroom, careers page, and board agendas or bid requests if it's a public group. A page with no date is only a clue, so find the date somewhere else or leave it out. Never call something new because it's the first time you've seen it. An empty list is a good answer. Never fill one in to be helpful.`;

export async function discover(family) {
  const max = Math.min(8, await searchesLeft());
  if (max < 1) return;
  const signals = (await activeSignals()).filter((s) => s.family === family);
  if (!signals.length) return;
  const brief = await briefing();
  const known = await q(db().from('accounts').select('domain,status').order('id', { ascending: false }).limit(300));
  const { result, seen } = await ask({
    task: `Find companies that might have a reason to hear from this seller now, because of something that just happened. We aren't assuming they need help. We're looking for a reason to ask.\n\n${RULES_FOR_EVENTS}\n\nLook for up to 8 companies. For any company you find, also check whether a second, different kind of signal is there too. Two that stack are worth far more than one.`,
    prompt: `${brief.text}\n\n# Signals to look for today\n${signalText(signals)}\n\n# Every other signal, for stacking\n${signalText((await activeSignals()).filter((s) => s.family !== family))}\n\n# Already on our list, look elsewhere\n${known.map((k) => k.domain).join(', ') || 'none'}`,
    schema: { type: 'object', required: ['accounts'], properties: { accounts: { type: 'array', items: found } } },
    tools: [search(max), fetchPages(8)],
  });
  await saveFound(result.accounts, 'found', await activeSignals(), seen);
}

export async function lookalikes() {
  const max = Math.min(8, await searchesLeft());
  const brief = await briefing();
  const liked = await getSetting('more_like', []); // accounts a rep said "more like this" about
  if (max < 1 || !(brief.profile.past_wins?.length || liked.length)) return;
  const signals = await activeSignals();
  const known = await q(db().from('accounts').select('domain').order('id', { ascending: false }).limit(300));
  const { result, seen } = await ask({
    task: `Find up to 10 companies that look like this seller's past wins, and like the accounts the team asked for more of: same kind of business, similar size, same team shape. They go on the watch list, so they don't need a trigger event today. If you come across one, include it.\n\n${RULES_FOR_EVENTS}`,
    prompt: `${brief.text}\n\n# More like these, please\n${liked.join('; ') || 'none yet'}\n\n# Signals\n${signalText(signals)}\n\n# Already on our list, look elsewhere\n${known.map((k) => k.domain).join(', ') || 'none'}`,
    schema: { type: 'object', required: ['accounts'], properties: { accounts: { type: 'array', items: found } } },
    tools: [search(max), fetchPages(5)],
  });
  await saveFound(result.accounts.filter((a) => a.fit >= 4), 'lookalike', signals, seen);
}

export async function checkAccounts(ids) {
  const accounts = await q(db().from('accounts').select('*').in('id', ids).eq('status', 'active'));
  if (!accounts.length) return;
  const max = Math.min(accounts.length * 2, await searchesLeft());
  if (max < 1) return; // out of searches for today, so they stay first in line tomorrow
  const signals = await activeSignals();
  const brief = await briefing();
  const { result, seen } = await ask({
    task: `Check what changed at each of these companies. Report every one of them, using its account_id, even when nothing turned up.\n\n${RULES_FOR_EVENTS}`,
    prompt: `${brief.text}\n\n# Signals\n${signalText(signals)}\n\n# Companies to check\n${accounts.map((a) => JSON.stringify({ account_id: a.id, name: a.name, domain: a.domain, industry: a.industry, notes: a.notes })).join('\n')}`,
    schema: { type: 'object', required: ['accounts'], properties: { accounts: { type: 'array', items: {
      type: 'object', required: ['account_id', 'fit', 'fit_reason', 'headcount', 'events'],
      properties: { account_id: { type: 'integer' }, fit: found.properties.fit, fit_reason: text, headcount: found.properties.headcount, events: found.properties.events },
    } } } },
    tools: [search(max), fetchPages(accounts.length)],
  });
  const mine = new Set(accounts.map((a) => Number(a.id)));
  for (const r of result.accounts) {
    if (!mine.has(Number(r.account_id))) continue;
    await saveFindings(r.account_id, keepEvents(r.events, signals, seen));
    await q(db().from('accounts').update({ fit: clampFit(r.fit), fit_reason: r.fit_reason, headcount: r.headcount.slice(0, 100) }).eq('id', r.account_id));
  }
  await q(db().from('accounts').update({ last_checked_at: new Date().toISOString() }).in('id', [...mine]));
}
