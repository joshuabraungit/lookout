// Sends email to one kind of person: a rep on your own team.
// sendToRep looks the address up in the reps table. There is no function anywhere that takes a prospect's address.
import { derivedKey, baseUrl, FOOTER, connections } from './config.js';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { DAYS, nameFor } from './lint.js';
import { db, q } from './db.js';
import { linkedinLink } from './people.js';

const RESEND = () => process.env.RESEND_BASE_URL || 'https://api.resend.com';
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const safeLink = (url) => (/^https?:\/\//i.test(url || '') ? esc(url) : '#');
const shortDate = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

export async function sendToRep(repId, { subject, html, text, sendAt = null, key }) {
  const rep = await q(db().from('reps').select('*').eq('id', repId).eq('active', true).maybeSingle());
  if (!rep) throw new Error('That rep is not on the team anymore.');
  const later = sendAt && new Date(sendAt) - Date.now() > 60_000;
  const res = await fetch(`${RESEND()}/emails`, {
    method: 'POST',
    headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'content-type': 'application/json', ...(key ? { 'idempotency-key': key } : {}) },
    body: JSON.stringify({
      from: process.env.FROM_EMAIL, to: [rep.email], subject, html, text,
      ...(connections().replies ? { reply_to: `reply+${rep.reply_token}@${process.env.REPLY_DOMAIN}` } : {}),
      ...(later ? { scheduled_at: new Date(sendAt).toISOString() } : {}),
    }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`Resend answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

export async function getReceived(emailId) {
  const res = await fetch(`${RESEND()}/emails/receiving/${encodeURIComponent(emailId)}`, { headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}` }, signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`Resend answered ${res.status} when reading a reply. The key needs full access, not sending only.`);
  return res.json();
}

// Resend signs every webhook. If the signature is off or older than 5 minutes, it isn't from them.
export function verifyWebhook(raw, headers, secret, now = Date.now()) {
  const id = headers.get('svix-id'), ts = headers.get('svix-timestamp'), sigs = headers.get('svix-signature');
  if (!id || !ts || !sigs || !secret || Math.abs(now / 1000 - Number(ts)) > 300) return false;
  const want = createHmac('sha256', Buffer.from(secret.replace(/^whsec_/, ''), 'base64')).update(`${id}.${ts}.${raw}`).digest();
  return sigs.split(' ').some((s) => {
    const got = Buffer.from(s.split(',')[1] || '', 'base64');
    return s.startsWith('v1,') && got.length === want.length && timingSafeEqual(got, want);
  });
}

export function stripQuoted(text) {
  const out = [];
  for (const line of String(text || '').replace(/\r/g, '').split('\n')) {
    if (/^\s*(>|On .+(wrote|writes):\s*$|-{2,}\s*Original Message|_{10,}|From:\s.+@|Sent from my )/i.test(line)) break;
    if (/^\s*On .{5,120}$/i.test(line) && /\d{4}|@/.test(line)) break; // "On Mon, Dec 28, 2026 at..." split over two lines
    out.push(line);
  }
  return out.join('\n').trim().slice(0, 4000);
}

export const noteKey = (id) => derivedKey(`note:${id}`).slice(0, 40);
export const noteLink = (id) => `${baseUrl()}/note/${id}?k=${noteKey(id)}`;

const INK = '#2D2C2B', SOFT = '#6E6964', LINE = '#E8DFD3', PAPER = '#F7F1E8', GOLD = '#F6B04E';
const SERIF = "Newsreader,Georgia,'Times New Roman',serif", SANS = 'Inter,Helvetica,Arial,sans-serif';
const label = (t) => `<p style="margin:0 0 6px;font:500 12px/1.4 ${SANS};color:${SOFT};letter-spacing:.03em;text-transform:uppercase">${esc(t)}</p>`;
const para = (t, extra = '') => `<p style="margin:0 0 12px;font:400 17px/1.5 ${SERIF};color:${INK};${extra}">${t}</p>`;

function whoHtml(p) {
  const link = (url, words) => `<a href="${safeLink(url)}" style="color:${INK}">${esc(words)}</a>`;
  // The name is the link when we have their profile. If not, a search sits next to it, and says so.
  const named = (x) => { const l = linkedinLink(x, p.account.name); return l.exact ? `${link(l.url, x.name)}, ${esc(x.title)}` : `${esc(x.name)}, ${esc(x.title)} (${link(l.url, 'find on LinkedIn')})`; };
  const lines = p.people.map((x) => `${named(x)}${x.email ? `<br>${esc(x.email)}` : ''}${x.phone ? `<br>${esc(x.phone)}${x.phone_kind ? ` (${esc(x.phone_kind)})` : ''}` : ''}`);
  if (!lines.length && p.who.name) lines.push(`${named(p.who)} (${link(p.who.source_url, 'source')})`);
  if (!lines.length) lines.push(`${esc(p.who.role || '')} (${link(linkedinLink(p.who, p.account.name).url, 'find on LinkedIn')})`);
  if (p.who.look_for) lines.push(`<span style="color:${SOFT}">On their profile: ${esc(p.who.look_for)}</span>`);
  return lines.map((l) => para(l)).join('');
}

function pickHtml(p, i, total, { full, style, noteId }) {
  const changed = p.findings.map((f) => para(`${esc(f.what_happened)} <a href="${safeLink(f.source_url)}" style="font:400 13px ${SANS};color:${SOFT}">${esc(shortDate(f.event_date))}, ${esc(f.source_title || 'source')}</a>`)).join('');
  const emails = full
    ? p.emails.map((e, n) => `<details id="p${p.id}-${n + 1}" class="em"><summary>Email ${n + 1}: ${esc(nameFor(e, n, style))} <span>${DAYS[n]}${e.to ? `, to ${esc(e.to)}` : ''}</span></summary><div class="body"><p class="sj">Subject: ${esc(e.subject)}</p><pre>${esc(e.body)}</pre><p><button type="button" data-copy="${esc(e.body)}">Copy email</button> <button type="button" data-copy="${esc(e.subject)}">Copy subject</button></p></div></details>`).join('')
    : para(p.emails.map((e, n) => `<a href="${esc(noteLink(noteId))}#p${p.id}-${n + 1}" style="color:${INK}">Email ${n + 1}</a>`).join(' &middot; '));
  const rules = p.rules_used.length ? para(`Shaped by your rule${p.rules_used.length > 1 ? 's' : ''} ${p.rules_used.join(', ')}.`, `font-size:14px;color:${SOFT}`) : '';
  const skip = `Not a fit? Reply "skip ${esc(p.account.name)}" and tell me why. Want more like it? Say that too.`;
  return `<div style="background:#fff;border-radius:6px;padding:24px;margin:0 0 20px">
${label(`Account ${i + 1} of ${total} · ${{ uploaded: 'from your list', lookalike: 'looks like your past wins' }[p.account.origin] || 'new'}`)}
<p style="margin:0 0 16px;font:400 26px/1.2 ${SERIF};color:${INK}">${esc(p.account.name)}</p>
${label('Why now')}${para(esc(p.why_now))}${changed}
${label('Who to reach')}${whoHtml(p)}
${label('Emails, ready to edit')}${emails}
${p.stack_note ? para(`<em>${esc(p.stack_note)}</em>`, `color:${SOFT}`) : ''}
${p.flags.map((f) => para(esc(f), `font-size:14px;color:${SOFT}`)).join('')}${rules}${para(skip, `font-size:14px;color:${SOFT};margin-bottom:0`)}</div>`;
}

export function renderNote({ note, picks, rules, suggestions = [], style, full = false }) {
  const n = picks.length;
  const alert = note.kind === 'alert';
  const subject = alert ? `${picks[0]?.account.name}: something just changed`
    : n === 0 ? 'No signs this week' : `${n} account${n > 1 ? 's' : ''} with a reason to hear from you`;
  const intro = alert ? "This one looked worth your time today, so I didn't wait for Monday."
    : n === 0 ? "Looked everywhere. Nothing fresh cleared the bar this week, so there's no list. I'd rather send you a short note than a padded one."
      : n < 5 ? `A thin week: ${n} account${n > 1 ? 's' : ''} cleared the bar. No padding.`
        : `Here's what turned up this week.`;
  const asks = suggestions.map((s) => para(`I noticed a pattern. Want this as a rule? <strong>${esc(s.text)}</strong><br>Reply "yes to rule ${s.id}" or "no to rule ${s.id}".`)).join('');
  const ruleLine = rules.length ? `Following ${rules.length} rule${rules.length > 1 ? 's' : ''} you gave me. Reply to see or change any.` : 'No rules yet. Reply in plain words, like "skip banks," and I\'ll remember.';
  const body = `${para(esc(intro), 'font-size:19px;margin-bottom:22px')}${picks.map((p, i) => pickHtml(p, i, n, { full, style, noteId: note.id })).join('')}${asks}
<p style="margin:24px 0 6px;font:400 14px/1.5 ${SANS};color:${SOFT}">${esc(ruleLine)}</p>
<p style="margin:0;font:400 13px/1.5 ${SANS};color:${SOFT}">Nothing here was sent to anyone. ${esc(FOOTER)}</p>`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title>${full ? PAGE_STYLE : ''}</head><body style="margin:0;background:${PAPER}"><div style="max-width:620px;margin:0 auto;padding:28px 16px"><p style="margin:0 0 20px;font:500 24px ${SERIF};color:${INK}">Lookout</p>${body}</div>${full ? PAGE_SCRIPT : ''}</body></html>`;
  return { subject, html, text: renderText({ note, picks, intro, ruleLine, suggestions, style }) };
}

const PAGE_STYLE = `<style>.em{border-top:1px solid ${LINE};padding:12px 0}.em summary{cursor:pointer;font:500 15px/1.6 ${SANS};color:${INK}}.em summary span{color:${SOFT};font-weight:400}.em .body{border-left:2px solid ${GOLD};margin:12px 0;padding:2px 0 2px 16px}.em pre{white-space:pre-wrap;overflow-wrap:anywhere;margin:0 0 14px;font:400 17px/1.6 ${SERIF}}.em .sj{margin:0 0 10px;font:400 14px ${SANS};color:${SOFT}}button{font:500 14px ${SANS};background:${GOLD};color:${INK};border:0;border-radius:20px;min-height:40px;padding:0 18px;cursor:pointer}</style>`;
const PAGE_SCRIPT = `<script>
const open=()=>{const d=location.hash&&document.getElementById(location.hash.slice(1));if(d){d.open=true;d.scrollIntoView();}};open();addEventListener('hashchange',open);
document.addEventListener('click',async(e)=>{const b=e.target.closest('[data-copy]');if(!b)return;const t=b.textContent;try{await navigator.clipboard.writeText(b.dataset.copy);b.textContent='Copied';}catch{b.textContent='Press and hold to copy';}setTimeout(()=>b.textContent=t,1600);});
</script>`;

export function renderText({ picks, intro, ruleLine, suggestions = [], style }) {
  return [intro, ...picks.map((p, i) => [
    `${i + 1}. ${p.account.name}`, `Why now: ${p.why_now}`,
    ...p.findings.map((f) => `- ${f.what_happened} (${f.event_date}) ${f.source_url}`),
    `Who: ${p.people.map((x) => [x.name, x.title, x.email, x.phone, linkedinLink(x, p.account.name).url].filter(Boolean).join(', ')).join(' / ') || [p.who.name, p.who.title || p.who.role, linkedinLink(p.who, p.account.name).url].filter(Boolean).join(', ')}`,
    ...p.emails.map((e, n) => `\nEmail ${n + 1} (${nameFor(e, n, style)}, ${DAYS[n]}${e.to ? `, to ${e.to}` : ''})\nSubject: ${e.subject}\n\n${e.body}`),
  ].join('\n')), ...suggestions.map((s) => `Want this as a rule? ${s.text} Reply "yes to rule ${s.id}".`), ruleLine, `Nothing here was sent to anyone. ${FOOTER}`].join('\n\n---\n\n');
}

export async function loadNote(id) {
  const note = await q(db().from('notes').select('*').eq('id', id).maybeSingle());
  if (!note) return null;
  const picks = await q(db().from('picks').select('*, account:accounts(id,name,domain,origin)').eq('note_id', id).eq('status', 'ready').order('score', { ascending: false }).limit(7));
  const ids = picks.flatMap((p) => p.finding_ids);
  const findings = ids.length ? await q(db().from('findings').select('*').in('id', ids).order('event_date', { ascending: false })) : [];
  for (const p of picks) p.findings = findings.filter((f) => p.finding_ids.map(Number).includes(Number(f.id)));
  return { note, picks };
}
