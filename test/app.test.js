// The app people get in their own Claude, and the instructions that set it up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const app = read('claude-plugin/skills/lookout/app/index.html'), paste = read('claude-skill/lookout/SKILL.md');
const body = (s) => s.slice(s.indexOf("The app reads a seller's website and customer stories")).replace(/3\. \*\*Get the file\.\*\*.*/, '').replace(/the way (SKILL\.md|Step 8) says/, '').trim();

test('both versions set up the app the same way', () => {
  assert.equal(body(read('claude-plugin/skills/lookout/references/app.md')), body(paste));
});
test('the file the copy and paste version downloads is really there', () => {
  const [, path] = paste.match(/raw\.githubusercontent\.com\/joshuabraungit\/lookout\/main\/([^`]+)`/);
  assert.ok(read(path).startsWith('<!DOCTYPE html>'));
});
test("the app starts empty, with nobody's address in it", () => {
  assert.deepEqual((app.match(/[\w.+-]+@[\w-]+\.[a-z]{2,}/gi) || []).filter((x) => !/^(you|name)@|\.example$/.test(x)), []);
});
test('the app never sends anything, and only uses what it says it uses', () => {
  for (const x of ['send_message', "use('mcp')", 'gmail', 'lusha']) assert.ok(!app.toLowerCase().includes(x.toLowerCase()), x);
  const declared = JSON.parse(paste.slice(paste.indexOf('## Step 10')).match(/```json\n([\s\S]*?)\n```/)[1]);
  assert.deepEqual(declared, { db: {}, desktop: {}, sample: { webSearch: true } });
});
test('the first email is always The Peer, and there are never more than three', () => {
  assert.match(app, /const FIRST = 'The Peer'/);
  assert.match(app, /list\(d\.problems\)\.slice\(0, 3\)/);
  assert.match(app, /up to three separate problems/);
});
test('the app writes from the same swipe file and rules', () => {
  for (const [a, b] of [['### The swipe file', '## Step 7.'], ['### What every email needs', '### The swipe file']]) assert.ok(app.includes(paste.slice(paste.indexOf(a), paste.indexOf(b)).trim()));
});
test('the example companies in the instructions are real JSON', () => {
  const blocks = [...paste.slice(paste.indexOf('## Step 10')).matchAll(/```json\n([\s\S]*?)\n```/g)].map((m) => JSON.parse(m[1]));
  assert.equal(blocks.length, 2);
  assert.equal(blocks[1].site, 'theircompany.com');
});
test('both versions make the app first, and fall back to the chat', () => {
  for (const s of [paste, read('claude-plugin/skills/lookout/SKILL.md')]) {
    assert.match(s, /make the app right away/);
    assert.match(s, /If you can't make it, say so in one line, and go straight to finding accounts/);
    assert.ok(s.indexOf('## Start here') < s.search(/## (Step 1\.|First time)/));
  }
});
