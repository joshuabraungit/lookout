// Checks every draft against the parts of the email rules a computer can check.
import { readText } from './config.js';

// Aim for 80 words, and never go over 85, with the greeting, sign-off and P.S. counted.
export const MAX_WORDS = 85;
export const NAMES = { shapes: ['Problem one', 'Problem two', 'Problem three', 'Problem four'], short: ['The why now', 'One question', 'Either way'] };
export const DAYS = ['Day 1', 'Day 4 or 5', 'Day 10 to 12', 'Day 17 to 19'];
// The seventeen emails in the swipe file, in order.
export const KINDS = { metaphor: 'metaphor', scene: 'scene', deli: 'deli line', elephant: 'elephant', insider: 'insider line', proud: "thing they're proud of", pileup: 'pile-up', dot: 'dot', number: 'suspicious number', newthing: 'new thing', onus: 'joke on us', peer: 'peer', quick: 'quick note', bit: 'running joke', poke: 'poke', covered: 'already covered', leader: 'leader' };
// These leave out the answered objection on purpose. The swipe file says why.
const NO_OBJECTION = ['scene', 'deli', 'dot', 'newthing', 'onus', 'leader'];
// "Too many card programs (quick note)". Notes written before emails had a problem and a kind fall back to the old names.
export const nameFor = (e, i, style) => (e.problem ? `${e.problem}${KINDS[e.kind] ? ` (${KINDS[e.kind]})` : ''}` : NAMES[style][i] || `Email ${i + 1}`);

export function bannedWords() {
  const section = readText('rules', 'email-rules.md').split('## Words we never use')[1] || '';
  return section.trim().split('\n')[0].split(',').map((w) => w.trim().toLowerCase()).filter(Boolean);
}
export const countWords = (s) => (s.trim().match(/\S+/g) || []).length;
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Greeting and sign-off don't count toward the limit.
const GREETING = /^(hi|hey|hello)\b[^\n]{0,30},$/i;
const middle = (body) => body.trim().split('\n').filter((l) => l.trim()).filter((l, i, all) => !(i === 0 && GREETING.test(l)) && !(i === all.length - 1 && countWords(l) <= 3)).join('\n');

const tidyNumber = (n) => n.replace(/,/g, '').replace(/\.0+$/, '');

export function lintEmails(emails, { style, facts, seller = '', extraBanned = [] }) {
  const problems = [];
  if (style === 'short' ? emails.length !== 3 : emails.length < 1 || emails.length > 4) return [style === 'short' ? 'there need to be exactly 3 emails' : 'there need to be one to four emails'];
  const words = [...bannedWords(), ...extraBanned.map((w) => w.toLowerCase())];
  const known = new Set((facts.match(/\d[\d,]*(?:\.\d+)?/g) || []).map(tidyNumber));
  emails.forEach((e, i) => {
    const all = `${e.subject}\n${e.body}`;
    const n = countWords(middle(e.body));
    const total = countWords(e.body);
    if (total > MAX_WORDS) problems.push(`email ${i + 1} is ${total} words and needs to be ${MAX_WORDS} or under, greeting and sign-off included`);
    // The quick note and the poke are shorter still.
    const limit = style === 'shapes' ? { quick: 45, poke: 50 }[e.kind] : i === 1 ? 50 : 0;
    if (limit && n > limit) problems.push(`email ${i + 1} is ${n} words and needs to be ${limit} or under`);
    if (n < 12) problems.push(`email ${i + 1} is too short to say anything`);
    const stale = all.match(/\b(yesterday|tomorrow|(this|last|next) (week|month))\b/i);
    if (stale) problems.push(`email ${i + 1} says "${stale[0]}", which may not be true the day it goes out. Name the month or leave it out`);
    if (/\u2014|\s\u2013\s/.test(all)) problems.push(`email ${i + 1} has a dash. Use a period or a comma`);
    for (const w of words) if (new RegExp(`(^|[^a-z])${escape(w)}($|[^a-z])`, 'i').test(all)) problems.push(`email ${i + 1} uses "${w}"`);
    if (!e.subject.trim() || countWords(e.subject) > 3) problems.push(`email ${i + 1} needs a clear subject line of one to three words`);
    // Numbers have to come from the facts. Clock times and small counts in a scene are fine.
    for (const m of all.matchAll(/(?<![\d:])\d[\d,]*(?:\.\d+)?(?![\d:])/g)) {
      const v = tidyNumber(m[0].replace(/,$/, ''));
      if (Number(v) > 12 && !known.has(v)) problems.push(`email ${i + 1} uses the number ${m[0]}, which isn't in the confirmed facts`);
    }
  });
  if (style === 'shapes') {
    for (const k of Object.keys(KINDS)) if (emails.filter((e) => e.kind === k).length > 1) problems.push(`only one email in a set can be a ${KINDS[k]}. Pick a different one from the swipe file`);
    if (emails.some((e) => e.kind === 'deli') && emails.some((e) => e.kind === 'poke')) problems.push('a deli line and a poke feel the same in one set. Swap one of them');
  }
  const readers = [...new Set(emails.map((e) => e.to?.trim().toLowerCase()).filter(Boolean))];
  if (readers.length > 2) problems.push('the emails go to more than two people. Two is the most for one account');
  if (style === 'shapes') emails.forEach((e, i) => {
    for (const k of ['problem', 'bit']) if (e[k] && emails.findIndex((o) => o[k]?.trim().toLowerCase() === e[k].trim().toLowerCase()) < i) problems.push(`email ${i + 1} repeats another email's ${k}`);
    if (e.kind === 'bit' && !e.bit?.trim()) problems.push(`email ${i + 1} is a running joke, so name the joke in "bit"`);
    if (e.kind === 'poke') {
      const words = middle(e.body).trim();
      if (e.subject !== e.subject.toLowerCase() || countWords(e.subject) > 4) problems.push(`email ${i + 1} is a poke, so the subject needs to be one to four lowercase words`);
      if (words.includes('\n')) problems.push(`email ${i + 1} is a poke, so it needs to be one paragraph`);
      if (!/\bhow(['’]s| is| are) your?\b[^?]*\b(no|without)\b[^?]*\?/i.test(words)) problems.push(`email ${i + 1} needs a "How are you..." question about today, with "no" or "without" in the same question`);
      if ((words.match(/\?/g) || []).length > 1) problems.push(`email ${i + 1} is a poke, so it gets one question`);
      if (!/\?\s+if\b/i.test(words)) problems.push(`email ${i + 1} needs an easy way out that starts with "If"`);
      if (seller && new RegExp(`\\b${escape(seller)}\\b`, 'i').test(words)) problems.push(`email ${i + 1} is a poke, so it can't name ${seller}`);
      return;
    }
    if (e.kind === 'quick') {
      const words = middle(e.body).replace(/\n+/g, ' ').trim();
      if (e.subject !== e.subject.toLowerCase() || countWords(e.subject) > 3) problems.push(`email ${i + 1} is a quick note, so the subject needs to be one to three lowercase words`);
      if ((words.match(/[.!?]+(?=\s|$)/g) || []).length > 3) problems.push(`email ${i + 1} is a quick note, so it needs to be three sentences or fewer`);
      if (middle(e.body).includes('\n')) problems.push(`email ${i + 1} is a quick note, so it needs to be one paragraph`);
      if (!/\b(no|without)\b/i.test(words)) problems.push(`email ${i + 1} needs to answer the likely objection with "no" or "without"`);
      if (!words.endsWith('?')) problems.push(`email ${i + 1} is a quick note, so it needs to end on one small question`);
      return;
    }
    if (e.kind === 'leader') {
      // It borrows somebody's words in the "typically means" line. No quotation marks, and nobody gets quoted.
      const plain = (t) => t.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean), said = plain(facts).join(' ');
      const line = plain((e.body.match(/that (typically|usually|often) means ([^.?!]+)/i) || [])[2] || '');
      if (!line.some((_, k) => k + 4 <= line.length && said.includes(line.slice(k, k + 4).join(' ')))) problems.push(`email ${i + 1} is a leader email, so its "That typically means" line needs a few real words from the confirmed facts`);
      if (/["\u201c\u201d]/.test(e.body)) problems.push(`email ${i + 1} is a leader email, so it borrows the words without quotation marks`);
      if ((e.body.match(/\?/g) || []).length !== 1) problems.push(`email ${i + 1} is a leader email, so it gets one question, near the end`);
      return;
    }
    if (e.kind === 'peer') {
      if (countWords(e.subject) > 4) problems.push(`email ${i + 1} is a peer story, so the subject needs to be one to four words`);
      if (!/\bno idea if\b/i.test(e.body)) problems.push(`email ${i + 1} needs to say the problem is a guess, starting with "No idea if"`);
      if ((e.body.match(/\?/g) || []).length < 2) problems.push(`email ${i + 1} needs two questions: how they're making sure it holds up, and a soft close`);
      if (!/\b(no|without)\b/i.test(e.body.replace(/\bno (longer|one|idea)\b/gi, ''))) problems.push(`email ${i + 1} needs to answer the likely objection with "no" or "without"`);
      if (seller && new RegExp(`\\b${escape(seller)}\\b`, 'i').test(e.body)) problems.push(`email ${i + 1} is a peer story, so it can't name ${seller}`);
      return;
    }
    if (/\b(we|i)(['\u2019]ll| will| can) (make|help|get|save|fix) (you|your)\b/i.test(e.body)) problems.push(`email ${i + 1} promises we can help. Ask how they handle it today`);
    if (e.kind && e.kind !== 'bit') {
      const last = e.body.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
      if (!/\?/.test(last.slice(0, Math.max(1, Math.ceil(last.length * 0.7))).join('\n'))) problems.push(`email ${i + 1} needs its question right after the opening`);
      if (!NO_OBJECTION.includes(e.kind) && !/\b(no|without)\b/i.test(e.body)) problems.push(`email ${i + 1} needs to answer one objection with "no" or "without"`);
      return;
    }
    const parts = e.body.split(/\n\s*\n/).map((x) => x.trim()).filter((x) => x && !GREETING.test(x));
    if (parts.length > 1 && countWords(parts.at(-1)) <= 3) parts.pop(); // the sign-off
    if (!/\bhow\b[^?]*\?/i.test(parts.slice(0, 2).join('\n'))) problems.push(`email ${i + 1} needs its "How are you..." question right after the opening`);
    if (!/\b(no|without)\b/i.test(parts.slice(1).join('\n'))) problems.push(`email ${i + 1} needs to answer one objection with "no" or "without"`);
    if (!/\?/.test(parts.at(-1)) || !/\b(if|either way|no is)\b/i.test(parts.at(-1))) problems.push(`email ${i + 1} needs to end on a small ask and an easy way out`);
  });
  if (style === 'short' && !/\beither way\b/i.test(emails[2].body)) problems.push('email 3 needs an "Either way," close');
  if (!emails[0].body.includes('?')) problems.push('email 1 needs a question');
  return problems;
}
