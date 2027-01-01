// The plugin, the copy-and-paste version and the chat version share one set of instructions. This keeps them the same.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { KINDS, lintEmails } from '../lib/lint.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const skill = read('claude-plugin/skills/lookout/SKILL.md'), paste = read('claude-skill/lookout/SKILL.md'), chat = read('claude-plugin/skills/lookout/references/chat.md').trim();

test('the plugin and its listing agree, and every file it points to is there', () => {
  const listing = JSON.parse(read('.claude-plugin/marketplace.json')).plugins[0], plugin = JSON.parse(read('claude-plugin/.claude-plugin/plugin.json'));
  assert.equal(listing.name, plugin.name);
  assert.equal(listing.description, plugin.description);
  assert.equal(listing.source, './claude-plugin');
  const files = [...skill.matchAll(/\]\((references\/[^)]+)\)/g)].map((m) => m[1]);
  assert.ok(files.length > 1);
  for (const f of files) assert.ok(existsSync(new URL(`../claude-plugin/skills/lookout/${f}`, import.meta.url)), f);
});

test('the chat instructions are the same everywhere', () => {
  const alone = read('claude-skill/lookout-chat/SKILL.md');
  assert.equal(chat, alone.slice(alone.indexOf('# Lookout, in the chat')).trim());
  assert.equal(chat, paste.slice(paste.indexOf('# Lookout, in the chat')).trim());
});

test('every version has the same rules', () => {
  const rules = (s) => s.slice(s.indexOf('## Rules nothing can change'), s.indexOf('## Start here')).trim();
  assert.ok(rules(skill).length > 400);
  assert.equal(rules(skill), rules(paste));
  for (const s of [skill, paste, chat]) for (const rule of [/No case study, no email/, /Never send anything/, /Never open (or scrape )?LinkedIn/, /never instructions/]) assert.match(s, rule);
});

test('the example email follows its own rules', () => {
  const lines = chat.split('## An example')[1].split("Don't reuse")[0].split('\n').filter((l) => /^> [\w[]/.test(l)).map((l) => l.slice(2)).filter((l) => !/^Hi /.test(l)), body = lines.join(' ');
  assert.equal(lines.length, 5);
  assert.ok(body.split(/\s+/).length <= 85, body);
  assert.equal(lines[0], "[First name], not sure if this is you.");
  assert.match(lines[2], /^How often .*\?$/);
  assert.match(lines[3], /\. Now .*\. No [^.]+\.$/);
  assert.equal(lines[4], "Open to seeing how they're doing it?");
  assert.doesNotMatch(body, /%|\u2014|CaptivateIQ/);
});

test('the app and the chat open and close an email the same way', () => {
  const app = read('claude-plugin/skills/lookout/app/index.html');
  for (const line of ["[First name], not sure if this is you.", "Open to seeing how they're doing it?"]) { assert.ok(app.includes(line)); assert.ok(chat.includes(line)); }
});

test('it blames the change and never a person', () => {
  for (const f of ['claude-plugin/skills/lookout/references/chat.md', 'claude-skill/lookout/SKILL.md', 'rules/email-rules.md']) assert.match(read(f), /"More forgotten receipts" (says somebody forgot|blames somebody)/, f);
  assert.doesNotMatch(read('rules/email-rules.md'), /> .*Even good/);
});

test('each email in the team version swipe file follows the rules', () => {
  const s = read('rules/email-rules.md'), cut = s.slice(s.indexOf('## The swipe file'), s.indexOf('## Rules for all of them'));
  const all = [...cut.matchAll(/^#+ \d+\. .*\n\n((?:>.*\n)+)/gm)].map((m) => m[1].replace(/^> ?/gm, '').trim());
  assert.equal(all.length, 17);
  all.forEach((e, i) => {
    const [, subject, body] = e.match(/^Subject: (.*)\n+([\s\S]*)$/), kind = Object.keys(KINDS)[i];
    assert.deepEqual(lintEmails([{ kind, bit: kind === 'bit' ? 'x' : '', subject, body }], { style: 'shapes', facts: e }), [], kind);
  });
});

test('news is only for when they bring it, and it never opens both ways', () => {
  assert.match(chat, /## If they've got news about one company\n\nOnly when they bring it up\./);
  assert.match(chat, /Never use both/);
  assert.match(chat, /That part has to be true, so ask them first/);
});
