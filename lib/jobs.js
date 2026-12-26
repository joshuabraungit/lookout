// The to-do list. Every piece of work is a small job in the database, so if something hiccups, only that piece runs again.
import { waitUntil } from '@vercel/functions';
import { baseUrl, config, connections, derivedKey } from './config.js';
import { activeReps, activeRules, db, getSetting, q, setSetting } from './db.js';
import { checkAccounts, discover, lookalikes } from './research.js';
import { dealOut, FIT, hasSomethingNew, localHour, MIN_SCORE, nextLocalTime, scoreAccount, weekNumber } from './score.js';
import { verifyPick, writePick } from './draft.js';
import { getReceived, loadNote, renderNote, sendToRep, stripQuoted } from './email.js';
import { deliver } from './deliver.js';
import { learnSite } from './profile.js';
import { notice, understand } from './playbook.js';

const DAY = 86_400_000;
const MAX_TRIES = 3;
const FAMILY_LIST = ['people', 'hiring', 'money', 'systems', 'business'];

export async function add(kind, payload = {}, { dedupe = null, priority = 5, runAfter = null } = {}) {
  const row = { kind, payload, dedupe, priority, ...(runAfter ? { run_after: new Date(runAfter).toISOString() } : {}) };
  if (dedupe) await q(db().from('jobs').upsert(row, { onConflict: 'dedupe', ignoreDuplicates: true }));
  else await q(db().from('jobs').insert(row));
}

// ---- Planning the day ----

export async function planDay(now = new Date(), { again = '' } = {}) {
  const day = now.toISOString().slice(0, 10) + again;
  if (!(await getSetting('profile'))) return;
  for (const f of FAMILY_LIST) await add('discover', { family: f }, { dedupe: `${day}:discover:${f}`, priority: 2 });

  // Accounts the team uploaded and lookalikes, longest-waiting first, plus found accounts with something recent.
  const recent = await q(db().from('findings').select('account_id').gte('found_at', new Date(now - 60 * DAY).toISOString()).limit(1000));
  const own = await q(db().from('accounts').select('id').eq('status', 'active').in('origin', ['uploaded', 'lookalike']).order('last_checked_at', { ascending: true, nullsFirst: true }).order('id').limit(config.accountsPerDay));
  const room = config.accountsPerDay - own.length;
  const ids = own.map((a) => a.id);
  if (room > 0 && recent.length) {
    const found = await q(db().from('accounts').select('id').eq('status', 'active').eq('origin', 'found').in('id', [...new Set(recent.map((r) => r.account_id))].slice(0, 300)).order('last_checked_at', { ascending: true, nullsFirst: true }).limit(room));
    ids.push(...found.map((a) => a.id));
  }
  for (let i = 0; i < ids.length; i += 8) await add('check', { ids: ids.slice(i, i + 8) }, { dedupe: `${day}:check:${i}`, priority: 1 });

  if (now.getUTCDay() === 4) await add('lookalikes', {}, { dedupe: `${day}:lookalikes`, priority: 3 });
  if (now.getUTCDay() === 5) await add('notice', {}, { dedupe: `${day}:notice`, priority: 3 });

  for (const rep of await activeReps()) {
    const next = nextLocalTime(now, rep.timezone, config.sendHour);
    if (next.weekday === 'Mon') await add('weekly', { rep_id: rep.id, week: next.date, send_at: next.at }, { dedupe: `weekly:${rep.id}:${next.date}`, priority: 5 });
  }
  await add('alerts', {}, { dedupe: `${day}:alerts`, priority: 6 });
}

// ---- Choosing accounts ----

export async function rankAccounts(now = new Date()) {
  const since = new Date(now - 62 * DAY).toISOString().slice(0, 10);
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const page = await q(db().from('findings').select('*, account:accounts!inner(*)').neq('status', 'rejected').gte('event_date', since).eq('account.status', 'active').order('id').range(from, from + 999));
    rows.push(...page);
    if (page.length < 1000) break;
  }
  const byAccount = new Map();
  for (const { account, ...f } of rows) {
    if (!byAccount.has(account.id)) byAccount.set(account.id, { account, findings: [] });
    byAccount.get(account.id).findings.push(f);
  }
  const ids = [...byAccount.keys()];
  const last = new Map();
  for (let i = 0; i < ids.length; i += 100) {
    const picks = await q(db().from('picks').select('account_id, finding_ids, created_at').in('account_id', ids.slice(i, i + 100)).in('status', ['pending', 'ready']).order('id'));
    for (const p of picks) {
      const before = last.get(p.account_id);
      last.set(p.account_id, { created_at: p.created_at, finding_ids: [...(before?.finding_ids || []), ...p.finding_ids] });
    }
  }
  return [...byAccount.values()]
    .map(({ account, findings }) => ({ account, ...scoreAccount(account, findings, now) }))
    .filter((a) => a.score >= MIN_SCORE && FIT[a.account.fit] && hasSomethingNew(a.fresh, last.get(a.account.id)))
    .sort((a, b) => b.score - a.score);
}

async function startNote({ rep, kind, dedupe, sendAt, picks }) {
  const made = await q(db().from('notes').upsert({ rep_id: rep.id, kind, dedupe, send_at: new Date(sendAt).toISOString() }, { onConflict: 'dedupe', ignoreDuplicates: true }).select('*'));
  const note = made[0] || await q(db().from('notes').select('*').eq('dedupe', dedupe).single());
  if (note.status !== 'building') return;
  const already = await q(db().from('picks').select('id').eq('note_id', note.id));
  if (!already.length) {
    for (const p of picks) {
      await q(db().from('picks').upsert({ note_id: note.id, account_id: p.account.id, score: p.score, finding_ids: p.fresh.map((f) => f.id) }, { onConflict: 'note_id,account_id', ignoreDuplicates: true }));
      if (!p.account.rep_id) await q(db().from('accounts').update({ rep_id: rep.id }).eq('id', p.account.id).is('rep_id', null)); // so nobody else gets it
    }
  }
  const mine = await q(db().from('picks').select('id').eq('note_id', note.id));
  for (const p of mine) await add('verify', { pick_id: p.id, note_id: note.id }, { dedupe: `verify:${p.id}`, priority: 7 });
  await finishNote(note.id);
}

async function weekly({ rep_id, week, send_at, extra = '' }) {
  const reps = await activeReps();
  const rep = reps.find((r) => Number(r.id) === Number(rep_id));
  if (!rep) return;
  const mine = dealOut(await rankAccounts(), rep.id, reps.map((r) => r.id), weekNumber(week));
  // Eight, because one often drops out when the sources get checked again.
  await startNote({ rep, kind: 'weekly', dedupe: `weekly:${rep.id}:${week}${extra}`, sendAt: send_at, picks: mine.slice(0, 8) });
}

async function alerts(now = new Date()) {
  const reps = await activeReps();
  if (!reps.length) return;
  const building = new Set((await q(db().from('notes').select('rep_id').eq('kind', 'weekly').eq('status', 'building'))).map((n) => Number(n.rep_id)));
  const ranked = (await rankAccounts(now)).filter((a) => a.score >= config.alertScore && a.families.length >= 2 && a.fresh.some((f) => now - new Date(f.found_at) < 1.5 * DAY));
  for (const rep of reps) {
    if (building.has(Number(rep.id))) continue; // their Monday note is about to go out anyway
    const mine = dealOut(ranked, rep.id, reps.map((r) => r.id), 0).slice(0, 2);
    const hour = localHour(now, rep.timezone);
    const sendAt = hour >= config.sendHour && hour < 18 ? now : nextLocalTime(now, rep.timezone, config.sendHour).at;
    for (const a of mine) await startNote({ rep, kind: 'alert', dedupe: `alert:${a.account.id}:${Math.max(...a.fresh.map((f) => Number(f.id)))}`, sendAt, picks: [a] });
  }
}

// ---- Finishing up ----

async function finishNote(noteId) {
  const waiting = await q(db().from('picks').select('id').eq('note_id', noteId).eq('status', 'pending').limit(1));
  if (!waiting.length) await add('send', { note_id: noteId }, { dedupe: `send:${noteId}`, priority: 8 });
}

async function send({ note_id }) {
  const loaded = await loadNote(note_id);
  if (!loaded || loaded.note.status !== 'building') return;
  const { note, picks } = loaded;
  if (note.kind === 'alert' && !picks.length) { await q(db().from('notes').update({ status: 'failed' }).eq('id', note.id)); return; }
  const suggestions = note.kind === 'weekly' ? await q(db().from('rules').select('*').eq('status', 'suggested').limit(2)) : [];
  const style = await getSetting('email_style', 'shapes');
  const mail = renderNote({ note, picks, rules: await activeRules(), suggestions, style });
  await sendToRep(note.rep_id, { ...mail, sendAt: note.send_at, key: `lookout-note-${note.id}` });
  await q(db().from('notes').update({ status: 'sent' }).eq('id', note.id));
  // Other tools can't schedule, so they wait for the moment the email lands. Resend tells us when (see api/inbound.js).
  const runAfter = connections().replies ? note.send_at : null;
  const on = connections();
  for (const to of ['slack', 'webhook']) if (on[to]) await add('deliver', { note_id: note.id, to }, { dedupe: `deliver:${note.id}:${to}`, priority: 9, runAfter });
  for (const to of ['hubspot', 'salesforce']) if (on[to]) for (const p of picks) await add('deliver', { note_id: note.id, to, pick_id: p.id }, { dedupe: `deliver:${note.id}:${to}:${p.id}`, priority: 9, runAfter });
}

async function reply({ email_id, rep_id }) {
  const mail = await getReceived(email_id);
  const headers = Object.fromEntries(Object.entries(mail.headers || {}).map(([k, v]) => [k.toLowerCase(), String(v)]));
  if ((headers['auto-submitted'] && headers['auto-submitted'] !== 'no') || headers['x-autoreply']) return; // out-of-office
  const words = stripQuoted(mail.text || String(mail.html || '').replace(/<(style|script)[\s\S]*?<\/\1>/gi, '').replace(/<br\s*\/?>|<\/(p|div)>/gi, '\n').replace(/<[^>]+>/g, ' '));
  if (!words) return;
  const answer = await understand(words, { source: 'email reply', repId: rep_id });
  const subject = /^re:/i.test(mail.subject || '') ? mail.subject : `Re: ${mail.subject || 'Lookout'}`;
  await sendToRep(rep_id, { subject, text: answer, html: `<p style="font:400 17px/1.5 Georgia,serif;white-space:pre-wrap">${answer.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</p>`, key: `lookout-reply-${email_id}` });
}

async function run(job) {
  const p = job.payload;
  switch (job.kind) {
    case 'learn':
      await learnSite(p.url);
      await setSetting('learning', null);
      return;
    case 'discover': return discover(p.family);
    case 'lookalikes': return lookalikes();
    case 'check': return checkAccounts(p.ids);
    case 'notice': return notice();
    case 'weekly': return weekly(p);
    case 'alerts': return alerts();
    case 'verify':
      if (await verifyPick(p.pick_id)) await add('write', p, { dedupe: `write:${p.pick_id}`, priority: 7 });
      else await finishNote(p.note_id);
      return;
    case 'write': await writePick(p.pick_id); return finishNote(p.note_id);
    case 'send': return send(p);
    case 'deliver': return deliver(p.note_id, p.to, p.pick_id);
    case 'reply': return reply(p);
    default: throw new Error(`No such job: ${job.kind}`);
  }
}

async function fail(job, err) {
  const over = job.attempts >= MAX_TRIES;
  console.error(`[lookout] ${job.kind} ${job.id} try ${job.attempts}: ${err.message}`);
  await q(db().from('jobs').update({ status: over ? 'failed' : 'queued', error: err.message.slice(0, 500), run_after: new Date(Date.now() + 15_000 * job.attempts).toISOString(), locked_at: null }).eq('id', job.id));
  if (!over) return;
  if (job.kind === 'learn') await setSetting('learning', { error: err.message.slice(0, 300) });
  if (job.kind === 'verify' || job.kind === 'write') { // one bad account shouldn't hold up the note
    await q(db().from('picks').update({ status: 'dropped' }).eq('id', job.payload.pick_id).eq('status', 'pending'));
    await finishNote(job.payload.note_id);
  }
  if (job.kind === 'send') await q(db().from('notes').update({ status: 'failed' }).eq('id', job.payload.note_id));
}

// Works through the list for about a minute, then hands off to a fresh worker if there's more.
export async function work({ budget = 60_000, handOff = kick } = {}) {
  const start = Date.now();
  while (Date.now() - start < budget) {
    const [job] = await q(db().rpc('claim_job'));
    if (!job) {
      const soon = await q(db().from('jobs').select('run_after').eq('status', 'queued').lte('run_after', new Date(Date.now() + 60_000).toISOString()).order('run_after').limit(1));
      if (!soon.length) return 'done';
      await new Promise((r) => setTimeout(r, Math.max(200, new Date(soon[0].run_after) - Date.now())));
      continue;
    }
    try {
      if (job.attempts > MAX_TRIES) throw new Error(job.error || 'It kept running out of time.');
      await run(job);
      await q(db().from('jobs').update({ status: 'done', error: null }).eq('id', job.id));
    } catch (err) {
      await fail(job, err);
    }
  }
  await handOff();
  return 'handed off';
}

export async function kick() {
  const res = await fetch(`${baseUrl()}/api/work`, { method: 'POST', headers: { authorization: `Bearer ${derivedKey('work')}` }, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`Could not start the worker (${res.status}).`);
}
export const inBackground = (promise) => waitUntil(promise.catch((err) => console.error('[lookout]', err)));

export async function tidyUp(now = new Date()) {
  await q(db().from('jobs').delete().in('status', ['done', 'failed']).lt('created_at', new Date(now - 30 * DAY).toISOString()));
}
