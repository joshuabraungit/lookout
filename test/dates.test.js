// Emails go out over about three weeks, so nothing in them can go stale.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lintEmails } from '../lib/lint.js';

const stale = (line) => lintEmails([{ kind: 'poke', problem: 'x', subject: 'two offices', body: `Dana, ${line} How would you know when it's time to share one set of books, without a call at 6am? If it's handled, carry on.` }], { style: 'shapes', facts: '' }).filter((p) => /the day it goes out/.test(p));

test('timing words that go stale get sent back', () => {
  for (const s of ['saw the Berlin office open this month.', 'saw the Berlin office opens next week.', 'saw the news yesterday.']) assert.equal(stale(s).length, 1);
  for (const s of ['saw the Berlin office open in December.', 'saw the Berlin office open.']) assert.equal(stale(s).length, 0);
});

test('every version has the rule', () => {
  for (const f of ['claude-skill/lookout/SKILL.md', 'claude-plugin/skills/lookout/references/emails.md', 'rules/email-rules.md']) assert.match(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), /It has to be true on the day it goes out/);
});
