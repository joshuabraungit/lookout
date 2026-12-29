// The Claude version and the copy-and-paste version share one set of email rules. This keeps them the same.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bannedWords, KINDS, lintEmails } from '../lib/lint.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const rules = (s) => s.slice(s.indexOf('**The idea underneath.**')).split('## Step 7.')[0].trim();
const noSwipe = (s) => (s.includes('### The swipe file') ? s.slice(0, s.indexOf('### The swipe file')) + s.slice(s.indexOf('### Rules for all of them')) : s);
const skill = read('claude-plugin/skills/lookout/SKILL.md');

test('both Claude versions have the same email rules, and the same words to leave out', () => {
  const a = rules(read('claude-plugin/skills/lookout/references/emails.md'));
  assert.ok(a.length > 5000);
  assert.equal(a, noSwipe(rules(read('claude-skill/lookout/SKILL.md'))));
  const list = a.split('**Words to leave out:**')[1].toLowerCase();
  assert.deepEqual(bannedWords().filter((w) => !list.includes(w.toLowerCase())), []);
});

test('both Claude versions pick and check signals the same way', () => {
  const part = (s) => s.slice(s.indexOf('A signal is a question you can answer yes or no'), s.search(/## (Step 3\. )?Look for the signs/)).trim();
  const jobs = (s) => s.slice(s.indexOf('### Checking for jobs'), s.search(/## (Step 4\. )?Rank them/)).trim();
  const a = read('claude-plugin/skills/lookout/references/finding.md'), b = read('claude-skill/lookout/SKILL.md');
  assert.ok(part(a).length > 1500 && jobs(a).length > 800);
  assert.equal(part(a), part(b));
  assert.equal(jobs(a), jobs(b));
});

test('the plugin and its listing agree, and every file it points to is there', () => {
  const listing = JSON.parse(read('.claude-plugin/marketplace.json')).plugins[0];
  assert.equal(listing.name, JSON.parse(read('claude-plugin/.claude-plugin/plugin.json')).name);
  assert.equal(listing.source, './claude-plugin');
  for (const [, f] of skill.matchAll(/\]\((references\/[^)]+)\)/g)) assert.ok(read(`claude-plugin/skills/lookout/${f}`).length > 500);
});

test('nothing goes to a prospect without a yes to that exact email', () => {
  const sending = read('claude-plugin/skills/lookout/references/sending.md').split('\n').slice(1).join('\n').trim();
  const paste = read('claude-skill/lookout/SKILL.md');
  assert.equal(sending, paste.split('## Step 9. Send from their own email, if they ask')[1].split('## Step 10.')[0].trim());
  for (const s of [skill, paste]) {
    assert.match(s, /Nothing goes to a prospect without a yes to that exact email/);
    assert.match(s, /A scheduled run never sends anything to a prospect/);
  }
  for (const rule of [/One yes, one email/, /off until they ask/, /never the later ones/, /wait for a new yes/, /No answer means no/, /Look for a reply/, /Look in Sent/, /Never guess one/]) assert.match(sending, rule);
});

test('it goes straight to the accounts, with nothing to answer first', () => {
  for (const f of ['claude-plugin/skills/lookout/SKILL.md', 'claude-plugin/skills/lookout/references/finding.md', 'claude-skill/lookout/SKILL.md']) assert.doesNotMatch(read(f), /Yes, skip, or change it|What was going on right before each one bought/);
  for (const f of ['claude-plugin/skills/lookout/SKILL.md', 'claude-skill/lookout/SKILL.md']) {
    assert.match(read(f), /Show every account in one reply/);
    assert.match(read(f), /## (Step 8\. )?Check every Monday/);
  }
});

test('it asks once before it uses contact credits', () => {
  for (const f of ['claude-plugin/skills/lookout/references/finding.md', 'claude-skill/lookout/SKILL.md']) assert.match(read(f), /Contact tools cost credits, so ask once/);
});

test('it finds the person by the work, and both versions do it the same way', () => {
  const who = (s) => s.slice(s.indexOf('A great email to the wrong person'), s.indexOf('**Link each name to their LinkedIn profile,**')).trim();
  const a = who(read('claude-plugin/skills/lookout/references/finding.md'));
  assert.ok(a.length > 1500);
  assert.equal(a, who(read('claude-skill/lookout/SKILL.md')));
  for (const rule of [/Is the chair empty/, /The parent company/, /Never settle for a near miss/, /still there/, /Never guess an email/]) assert.match(a, rule);
});

test('it does the homework instead of handing it back', () => {
  for (const f of ['claude-plugin/skills/lookout/references/finding.md', 'claude-skill/lookout/SKILL.md']) {
    assert.match(read(f), /Do the homework before you show it/);
    assert.doesNotMatch(read(f), /If you can't tell, say that/);
  }
});

test('the only email a scheduled run can send is the Monday note, to the seller', () => {
  assert.match(skill, /The only thing it may send is the Monday note, to the seller's own address/);
});

test('both Claude versions link to LinkedIn the same way, and never open it', () => {
  const link = (s) => s.slice(s.indexOf('**Link each name to their LinkedIn profile,**'), s.indexOf('**Contact tools cost credits')).trim();
  const a = link(read('claude-plugin/skills/lookout/references/finding.md'));
  assert.ok(a.length > 400);
  assert.equal(a, link(read('claude-skill/lookout/SKILL.md')));
  for (const f of ['claude-plugin/skills/lookout/SKILL.md', 'claude-skill/lookout/SKILL.md']) {
    assert.match(read(f), /Never open or scrape LinkedIn/);
    assert.match(read(f), /Each name links to their LinkedIn profile/);
    assert.match(read(f), /Finish one account, emails and all, before you start the next/);
  }
});

test('both Claude versions treat laws, tool changes and company websites the same way', () => {
  const cut = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b)).trim();
  const a = read('claude-plugin/skills/lookout/references/finding.md'), b = read('claude-skill/lookout/SKILL.md');
  for (const [from, to] of [['### Laws, and changes to a tool', "### Don't stop to ask"], ['### Votes by schools, cities', "If they tell you anything about recent customers"], ['### Look through their own website', '### Do the homework before you show it']]) {
    assert.ok(cut(a, from, to).length > 500);
    assert.equal(cut(a, from, to), cut(b, from, to));
  }
  for (const f of ['claude-plugin/skills/lookout/references/emails.md', 'claude-skill/lookout/SKILL.md', 'rules/email-rules.md']) assert.match(read(f), /never say or hint that they're behind on it/);
});

test('every version has the same swipe file, and each email in it follows the rules', () => {
  const cut = (s, a, b) => s.slice(s.indexOf(a), b ? s.indexOf(b) : undefined).trim().replace(/^#+ /gm, '# ');
  const plugin = cut(read('claude-plugin/skills/lookout/references/swipe-file.md'), '# The swipe file');
  assert.equal(plugin, cut(read('claude-skill/lookout/SKILL.md'), '### The swipe file', '### Rules for all of them'));
  const emails = (s) => [...s.matchAll(/^# \d+\. .*\n\n((?:>.*\n)+)/gm)].map((m) => m[1].replace(/^> ?/gm, '').trim());
  const all = emails(plugin);
  assert.equal(all.length, 17);
  assert.deepEqual(all, emails(cut(read('rules/email-rules.md'), '## The swipe file', '## Rules for all of them')));
  all.forEach((e, i) => {
    const [, subject, body] = e.match(/^Subject: (.*)\n+([\s\S]*)$/);
    const kind = Object.keys(KINDS)[i];
    assert.deepEqual(lintEmails([{ kind, bit: kind === 'bit' ? 'x' : '', subject, body }], { style: 'shapes', facts: e }), [], kind);
  });
});

test('it says what the product is, reads each email back, and saves the ones that work', () => {
  for (const f of ['claude-plugin/skills/lookout/references/emails.md', 'claude-skill/lookout/SKILL.md', 'rules/email-rules.md']) {
    assert.match(read(f), /\*\*Say what it is\.\*\*/);
    assert.match(read(f), /## Read it back as them/);
    assert.match(read(f), /Match each problem to the person who lives with it/);
    assert.match(read(f), /Never invent an insider line/);
  }
  for (const f of ['claude-plugin/skills/lookout/SKILL.md', 'claude-skill/lookout/SKILL.md']) assert.match(read(f), /This one got a reply/);
});

test('the chat version is the same everywhere, and the plugin knows when to use it', () => {
  const chat = read('claude-plugin/skills/lookout/references/chat.md').trim(), alone = read('claude-skill/lookout-chat/SKILL.md');
  assert.equal(chat, alone.slice(alone.indexOf('# Lookout, in the chat')).trim());
  for (const rule of [/surprise me/, /Never send anything/, /Never open LinkedIn/, /No link, no email/, /There's no sign|there's no sign in the window/, /check what they were talking about/]) assert.match(chat, rule);
  assert.match(skill, /references\/chat\.md/);
});

test('every version blames the change and never a person', () => {
  for (const f of ['claude-plugin/skills/lookout/references/swipe-file.md', 'claude-skill/lookout/SKILL.md', 'rules/email-rules.md', 'claude-plugin/skills/lookout/app/index.html', 'claude-plugin/skills/lookout/references/chat.md']) assert.match(read(f), /"More forgotten receipts" (says somebody forgot|blames somebody)/, f);
  for (const f of ['claude-plugin/skills/lookout/references/swipe-file.md', 'claude-skill/lookout/SKILL.md', 'rules/email-rules.md']) assert.doesNotMatch(read(f), /> .*Even good/, f);
});
