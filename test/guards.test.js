import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { keepEvents } from '../lib/research.js';
import { check, cleanUrl } from '../lib/claude.js';
import { lintEmails, bannedWords, nameFor } from '../lib/lint.js';
import { cleanDomain, readAccountRows } from '../lib/accounts.js';
import { renderNote, stripQuoted, verifyWebhook } from '../lib/email.js';
import { parsePlaybook } from '../lib/playbook.js';
import { starterPlaybooks } from '../lib/config.js';
import { sessionCookie, signedIn } from '../lib/http.js';

process.env.CRON_SECRET = 'a-test-secret-that-is-long-enough';
process.env.SETUP_PASSWORD = 'correct horse battery';
const now = new Date('2026-12-28T04:00:00Z');

test('no link, no signal', () => {
  const signals = [{ id: 1, family: 'hiring', weight: 4 }];
  const seen = new Set([cleanUrl('https://www.harbor.com/news/a?utm_source=x'), cleanUrl('https://linkedin.com/in/x')]);
  const e = (o) => ({ signal_id: 1, what_happened: 'Posted 6 SDR roles', source_url: 'https://harbor.com/news/a/', source_title: '', event_date: '2026-12-14', ...o });
  const kept = (o) => keepEvents([e(o)], signals, seen, now).length;
  assert.equal(kept({}), 1);
  assert.equal(kept({ source_url: 'https://harbor.com/made-up' }), 0);
  assert.equal(kept({ source_url: 'https://linkedin.com/in/x' }), 0);
  assert.equal(kept({ source_url: 'javascript:alert(1)' }), 0);
  assert.equal(kept({ event_date: '2026-08-01' }), 0);
  assert.equal(kept({ event_date: '' }), 0);
  assert.equal(kept({ signal_id: 9 }), 0);
});

const good = [
  {
    "problem": "picking a plan they've never seen",
    "bit": "classified file",
    "subject": "Need to know",
    "body": "Dana - 1,800 people with security clearances just joined Harborline, and any benefits guide can still read like a classified file. Nobody wants to admit they're not cleared for \"coinsurance.\"\n\nHow are the new folks cracking the code on your plans?\n\nWe're benefits nerds. We declassify the options in plain English, no decoder ring required.\n\nAt Northfield, 62% of people picked the new plan.\n\nWant to see the declassified version? If they've cracked it already, this email will self-destruct.\n\nSam"
  },
  {
    "problem": "too many live meetings",
    "bit": "Broadway run",
    "subject": "Eight shows a week",
    "body": "Dana - explaining benefits to 1,800 new people can feel like a Broadway run. Same show, eight times a week, and row three always asks about dental.\n\nHow are you reaching the Harborline folks without your team losing their voices?\n\nWe're the understudy who's always ready. People watch whenever, without raising a hand.\n\nNorthfield's two-person HR team got back over 200 hours a year.\n\nWant a front row seat? If your team's enjoying the run, break a leg.\n\nSam"
  }
];
const facts = 'Harborline added 1,800 people. Northfield: 62% took the new plan, over 200 hours a year back';
const lint = (i, body, style = 'shapes') => lintEmails(good.map((e, n) => (n === i ? { ...e, body } : e)), { style, facts }).join(' ');

test("the email rules get checked, not just asked for", () => {
  assert.deepEqual(lintEmails(good, { style: 'shapes', facts }), []);
  const [a, b] = good.map((e) => e.body);
  assert.match(lint(1, b.replace('Dana - ', 'Dana - congrats, ')), /congrats/);
  assert.match(lint(1, b.replace('200 hours', '4,500 hours')), /4,500/);
  assert.match(lint(1, b.replace(' - ', ' \u2014 ')), /dash/);
  assert.match(lint(1, b.replace('Same show', 'word '.repeat(40))), /needs to be 80/);
  assert.match(lint(0, a.replace(/How are the[^?]*\?/, 'Big week.')), /right after the opening/);
  assert.match(lint(0, a.replace(/ If they've cracked.*destruct\./, '')), /easy way out/);
  assert.match(lint(0, a.replace(', no decoder ring required', '')), /objection/);
  assert.match(lint(0, a.replace('We declassify', 'We will make your plans easy. We declassify')), /promises/);
  assert.match(lintEmails([good[0], { ...good[1], bit: 'Classified file' }], { style: 'shapes', facts }).join(), /repeats another email's bit/);
  assert.match(lintEmails([...good, ...good, good[0]], { style: 'shapes', facts }).join(), /one to four/);
  assert.ok(bannedWords().includes('honestly') && bannedWords().includes('ever wish'));
});

test('a peer story keeps the product out of it', () => {
  const body = "Hi Dana,\n\nSaw Harborline brought in 1,800 people.\n\nNot sure if you're seeing this: HR usually answers plan questions one person at a time. It's personal. It's also a bit like being the only two people who know how the printer works.\n\nAre you weighing extra help vs. giving people a way to find answers themselves?\n\nNorthfield's people find most answers themselves now, without HR writing another guide. Open to hearing how?\n\nEither way, may the printer behave.\n\nSam";
  const peer = { kind: 'peer', subject: 'Two benefits plans', body };
  const run = (e, more = []) => lintEmails([e, ...more], { style: 'shapes', facts, seller: 'Acme' }).join(' ');
  assert.equal(run(peer, [good[0]]), '');
  assert.match(run({ ...peer, body: body.replace('Open to hearing', 'Acme can help. Open to hearing') }), /can't name Acme/);
  assert.match(run({ ...peer, body: body.replace('Not sure if', 'I bet') }), /guess/);
  assert.match(run({ ...peer, body: body.replace(', without HR writing another guide', '') }), /objection/);
  assert.match(run(peer, [peer]), /only one email/);
});

test('a quick note stays the size of a text', () => {
  const body = "Hey Dana, saw the six rep openings. Northfield's new hires learn from the calls that won, with no new tool to log into and nobody shadowing Greg for six months. Open to seeing how, or is Greg free?\n\nSam";
  const quick = { kind: 'quick', subject: 'shadowing greg', body };
  const run = (e, more = []) => lintEmails([e, ...more], { style: 'shapes', facts }).join(' ');
  assert.equal(run(quick, [good[0]]), '');
  assert.match(run({ ...quick, subject: 'Shadowing Greg' }), /lowercase/);
  assert.match(run({ ...quick, body: body.replace('Open to', 'Greg is tired. Open to') }), /three sentences/);
  assert.match(run({ ...quick, body: body.replace('with no new tool to log into and nobody', 'and nobody is') }), /objection/);
  assert.match(run(quick, [quick]), /only one email in a set can be a quick note/);
  assert.match(run({ ...quick, body: body.replace('for six months', 'for six months or more, which is a very long time to stand behind a person') }), /45 or under/);
});

test('a poke asks one fair question', () => {
  const body = "Dana, saw the six rep openings. How are you getting six new hires up to speed, without Greg getting shadowed all day? If Greg's fine with it, so am I.\n\nSam";
  const poke = { kind: 'poke', subject: 'ask greg', body };
  const run = (e, more = []) => lintEmails([e, ...more], { style: 'shapes', facts, seller: 'Acme' }).join(' ');
  assert.equal(run(poke, [good[0]]), '');
  assert.match(run({ ...poke, body: body.replace('How are you getting', "How would you know when it's time to get") }), /How are you/);
  assert.match(run({ ...poke, body: body.replace("If Greg's fine with it, so am I.", 'Acme can help.') }), /way out.*can't name Acme/);
  assert.match(run({ ...poke, body: body.replace('so am I.', 'so am I. Worth a chat?') }), /one question/);
  assert.match(run(poke, [poke]), /only one email in a set can be a poke/);
});

test('four problems get four different emails', () => {
  const peer = { kind: 'peer', problem: 'too many meetings', subject: 'Two benefits plans', body: "Hi Dana,\n\nSaw Harborline brought in 1,800 people.\n\nNot sure if you're seeing this: HR usually answers plan questions one person at a time. It's personal. It's also a bit like being the only two people who know how the printer works.\n\nAre you weighing extra help vs. giving people a way to find answers themselves?\n\nNorthfield's people find most answers themselves now, without HR writing another guide. Open to hearing how?\n\nEither way, may the printer behave.\n\nSam" };
  const quick = { kind: 'quick', problem: 'slow ramp', subject: 'shadowing greg', body: "Hey Dana, saw the six rep openings. Northfield's new hires learn from the calls that won, with nobody shadowing Greg for six months and no new tool. Open to seeing how, or is Greg free?\n\nSam" };
  const poke = { kind: 'poke', problem: 'one set of books', subject: 'two offices', body: "Dana, saw the Berlin office open. How are you closing the books across both offices, without a call at 6am? If somebody already volunteered for 6am, send them flowers.\n\nSam" };
  const joke = { ...good[0], kind: 'bit' }, second = { ...good[1], kind: 'bit' };
  const run = (...e) => lintEmails(e, { style: 'shapes', facts }).join(' ');
  assert.equal(run(peer, quick, joke, poke), '');
  assert.match(run(joke, poke, second), /Pick a different one from the swipe file/);
  assert.match(run(peer, quick, joke, second), /only one email in a set can be a running joke/);
  assert.match(run({ ...poke, kind: 'deli' }, { ...poke, problem: 'x' }), /feel the same/);
  assert.match(run({ ...peer, to: 'Dana' }, { ...quick, to: 'Sam' }, { ...joke, to: 'Lee' }), /more than two people/);
  assert.match(run(peer, quick, joke, { ...poke, problem: 'Slow ramp' }), /repeats another email's problem/);
  assert.equal(nameFor(quick, 1, 'shapes'), 'slow ramp (quick note)');
  assert.equal(nameFor({ subject: 'x', body: 'y' }, 3, 'shapes'), 'Problem four');
});

test('uploads handle the messy files people really have', () => {
  const { accounts, skipped } = readAccountRows('\uFEFFCompany Name,Website,Owner Email,Notes\r\n"Harbor, Inc.",https://www.Harbor.com/about,Sam@Acme.com,"Said ""call in Q1""\nthen went quiet"\r\nNo Site,,,\r\n,\r\n');
  assert.equal(skipped, 1);
  assert.deepEqual(accounts, [{ name: 'Harbor, Inc.', domain: 'harbor.com', owner: 'sam@acme.com', industry: '', notes: 'Said "call in Q1"\nthen went quiet' }]);
  assert.match(readAccountRows('foo,bar\n1,2').problem, /two columns/);
  for (const bad of ['', 'nope', 'http://', "x';drop", 'localhost']) assert.equal(cleanDomain(bad), '');
});

test("answers that don't match the shape get sent back", () => {
  const s = { type: 'object', required: ['a'], properties: { a: { type: 'array', minItems: 2, items: { type: 'integer' } } } };
  assert.deepEqual(check(s, { a: [1, 2] }), []);
  assert.equal(check(s, {}).length, 1);
  assert.equal(check(s, { a: [1] }).length, 1);
  assert.equal(check(s, { a: [1, 'x'] }).length, 1);
});

test('only Resend can send us replies', () => {
  const secret = `whsec_${Buffer.from('shh').toString('base64')}`, raw = '{"type":"email.received"}', ts = String(Math.floor(now / 1000));
  const sig = createHmac('sha256', Buffer.from('shh')).update(`m1.${ts}.${raw}`).digest('base64');
  const h = (o = {}) => new Headers({ 'svix-id': 'm1', 'svix-timestamp': ts, 'svix-signature': `v1,${sig}`, ...o });
  assert.ok(verifyWebhook(raw, h(), secret, +now));
  assert.ok(!verifyWebhook(`${raw} `, h(), secret, +now));
  assert.ok(!verifyWebhook(raw, h(), secret, +now + 600_000));
  assert.ok(!verifyWebhook(raw, h(), undefined, +now));
  assert.ok(!verifyWebhook(raw, h({ 'svix-signature': 'v1,' }), secret, +now));
});

test('a reply is just what the rep typed', () => {
  assert.equal(stripQuoted('Skip Harbor, too small.\n\nOn Mon, Dec 28, 2026 at 7:00 AM Lookout <a@b.com> wrote:\n> stuff'), 'Skip Harbor, too small.');
  assert.equal(stripQuoted('yes to rule 4\r\n\r\nOn Mon, Dec 28, 2026 at 7:00 AM Lookout\r\n<a@b.com> wrote:'), 'yes to rule 4');
  assert.equal(stripQuoted('On healthcare, skip it all please'), 'On healthcare, skip it all please');
});

test('text from the web shows up as text, never as code', () => {
  const bad = '<img src=x onerror=alert(1)>';
  const p = { id: 1, account: { name: bad, origin: 'found' }, why_now: bad, stack_note: bad, who: { role: bad, look_for: bad }, people: [], flags: [bad], rules_used: [], findings: [{ what_happened: bad, source_url: 'javascript:alert(1)', source_title: bad, event_date: '2026-12-14' }], emails: good.map((e) => ({ ...e, body: `"${bad}` })) };
  for (const full of [true, false]) {
    const { html } = renderNote({ note: { id: 1, kind: 'weekly' }, picks: [p], rules: [], style: 'shapes', full });
    assert.ok(!html.includes('<img') && !html.includes('href="javascript'));
  }
  assert.match(renderNote({ note: { id: 1, kind: 'weekly' }, picks: [], rules: [], style: 'shapes' }).html, /short note than a padded one/);
});

test('sign-in expires and can not be forged', () => {
  const c = sessionCookie(+now).split(';')[0];
  const req = (cookie) => new Request('http://x', { headers: { cookie } });
  assert.ok(signedIn(req(c), +now));
  assert.ok(!signedIn(req(c), +now + 8 * 86_400_000));
  assert.ok(!signedIn(req(c.slice(0, -1) + (c.endsWith('0') ? '1' : '0')), +now));
  assert.ok(!signedIn(req(''), +now));
});

test('every starter playbook can be read', () => {
  for (const p of starterPlaybooks()) assert.ok(parsePlaybook(p.text).length >= 8, p.id);
});

test('no email is ever over 80 words', () => {
  const words = (n) => `Dana, saw the news. How are you handling it without help? ${'word '.repeat(n)}`.trim();
  const n = words(0).split(/\s+/).length;
  const over = (body) => lintEmails([{ kind: 'bit', bit: 'x', problem: 'x', subject: 'hello', body }], { style: 'shapes', facts }).join(' ');
  assert.doesNotMatch(over(words(80 - n)), /80 or under/);
  assert.match(over(words(81 - n)), /81 words and needs to be 80 or under/);
  // Our own examples follow it too.
  for (const f of ['claude-plugin/skills/lookout/references/emails.md', 'claude-skill/lookout/SKILL.md', 'rules/email-rules.md']) {
    const text = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
    assert.match(text, /No email is ever over 80 words/);
    for (const [, body] of text.matchAll(/^> \*\*Subject:.*\n((?:>.*\n?)+)/gm)) assert.ok(body.replace(/^> ?/gm, '').trim().split(/\s+/).length <= 80, `${f}: ${body.slice(0, 60)}`);
  }
});
