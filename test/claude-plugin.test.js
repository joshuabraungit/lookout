// The Claude version and the copy-and-paste version share one set of email rules. This keeps them the same.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bannedWords } from '../lib/lint.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const rules = (s) => s.slice(s.indexOf('**The idea underneath.**')).split('## Step 7.')[0].trim();
const skill = read('claude-plugin/skills/lookout/SKILL.md');

test('both Claude versions have the same email rules, and the same words to leave out', () => {
  const a = rules(read('claude-plugin/skills/lookout/references/emails.md'));
  assert.ok(a.length > 5000);
  assert.equal(a, rules(read('claude-skill/lookout/SKILL.md')));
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

test('it never sends to a prospect', () => {
  assert.match(skill, /Never send anything to a prospect/);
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

test('it does the homework instead of handing it back', () => {
  for (const f of ['claude-plugin/skills/lookout/references/finding.md', 'claude-skill/lookout/SKILL.md']) {
    assert.match(read(f), /Do the homework before you show it/);
    assert.doesNotMatch(read(f), /If you can't tell, say that/);
  }
});

test('the only email it can send is the Monday note, to the seller', () => {
  assert.match(skill, /The only thing you may ever send is the Monday note, to the seller's own address/);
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
