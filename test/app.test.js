// The app people get in their own Claude, and the instructions that set it up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const app = read('claude-plugin/skills/lookout/app/index.html'), paste = read('claude-skill/lookout/SKILL.md');
const setup = (s) => s.slice(s.indexOf('The app takes one website')).split('\n---\n')[0].replace(/3\. \*\*Get the file\.\*\*.*/, '').trim();

test('both versions set up the app the same way', () => {
  assert.equal(setup(read('claude-plugin/skills/lookout/references/app.md')), setup(paste));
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
  const blocks = [...setup(paste).matchAll(/```json\n([\s\S]*?)\n```/g)].map((m) => JSON.parse(m[1]));
  assert.deepEqual(blocks, [{ db: {}, desktop: {}, sample: { webSearch: true } }, { site: 'theircompany.com' }]);
});
test('the app reads the website the instructions save', () => {
  assert.match(paste, /Save this as `settings\/now`/);
  assert.match(app, /db\.doc\('settings\/now'\)\.get\(\)/);
});
test('every email needs what was hard and what is better now, in a customer\'s words, or it stops', () => {
  assert.match(app, /I can't write this email/);
  assert.match(app, /const whole = \(x\) => x\.pain && x\.bit/);
  assert.match(app, /!woven\([^\n]*m\.said\.pain\)/);
  assert.match(app, /!woven\([^\n]*m\.said\.quote\)/);
  assert.match(app, /it has quotation marks/);
  for (const s of [paste]) assert.match(s, /Never water it down/);
});
test('the app and the chat go by the same example', () => {
  for (const line of ["there's a comp plan called final_v6", "accelerator didn't kick in", 'instead of pinging them for numbers', 'Open to hearing how?']) for (const s of [app, paste]) assert.ok(s.includes(line), line);
});
test('both versions make the app first, and fall back to the chat', () => {
  for (const s of [paste, read('claude-plugin/skills/lookout/SKILL.md')]) {
    assert.match(s, /make the app right away/);
    assert.match(s, /If you can't make it, say so in one line, and go straight to the chat/);
  }
});
test('it never names a worry, keeps the mystery, sounds like an insider, and the news is a mix', () => {
  assert.match(app, /it names the worry/);
  assert.match(app, /Two of the five can be job posts, at the most/);
  for (const s of [paste]) for (const x of ['**Leave the mystery alone.**', '**Sound like an insider.**', '**Keep it flat.**']) assert.ok(s.includes(x), x);
});
