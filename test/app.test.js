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
test('no before and after, no email', () => {
  assert.match(app, /Couldn't find anything\./);
  const weak = new Function(`${app.match(/^const weak = .*$/m)[0]}\nreturn weak;`)();
  assert.ok(weak({ crisp: 5, picture: false }) && weak({ crisp: 2, picture: true }));
  assert.equal(weak({ crisp: 3, picture: true }), '');
  for (const s of [app, paste]) for (const line of ['drove efficiency across the team', 'typing in receipts at 9 at night', 'Nobody has ever seen an efficiency', 'Examples, not real customers']) assert.ok(s.includes(line), line);
  assert.match(app, /x\.chore && x\.choreWords && x\.after && x\.afterWords/);
  assert.match(app, /isn't in the story/);
  assert.match(paste, /Never water it down/);
});
test('the app and the chat go by the same example', () => {
  for (const line of ['No trips to DZ.', 'How often does that end with you', "There's never been a quick one.", 'all the way out at column DZ', "Open to seeing how they're doing it?"]) for (const s of [app, paste]) assert.ok(s.includes(line), line);
});
test('both versions make the app first, and fall back to the chat', () => {
  for (const s of [paste, read('claude-plugin/skills/lookout/SKILL.md')]) {
    assert.match(s, /make the app right away/);
    assert.match(s, /If you can't make it, say so in one line, and go straight to the chat/);
  }
});
test('it never brings up the worry or says how they did it, and nobody goes looking for news', () => {
  assert.match(app, /without ever bringing it up/);
  assert.match(paste, /without ever bringing it up/);
  assert.match(paste, /Don't say how they did it/);
  for (const s of [app, paste]) assert.doesNotMatch(s, /60 days|Finding a why now/);
});
test('no lunch, and only stories from their own website', () => {
  assert.match(app, /const FOOD = /);
  assert.match(app, /onSite\(x\.url, site\)/);
  assert.match(paste, /No food, drinks, lunch/);
  assert.match(paste, /Only stories on the seller's own website count/);
});
test("what the app saves can be changed after it's read back", () => {
  assert.equal((app.match(/me = d\.data\(\)/g) || []).length, 0);
});
test("the scene has the customer's own words in it", () => {
  const cut = (a, b) => app.slice(app.indexOf(a), app.indexOf(b, app.indexOf(a)));
  const borrowed = new Function(`${cut('const TINY', '\n')}\n${cut('const straight', '\n')}\n${cut('const rootOf', '\n')}\n${cut('const SMALL', '// What the page can check')}\nreturn borrowed;`)();
  const words = (t, page) => borrowed(t, page).map(([a, b]) => t.slice(a, b)), page = 'We had to figure out who bought what, chase down receipts, and go back and forth at the door.';
  assert.deepEqual(words("You're chasing down receipts, trying to figure out who bought what at a store in Tulsa.", page), ['chasing down receipts', 'figure out who bought what']);
  assert.deepEqual(words('The auditor is at the door with a folder.', page), []);
  assert.match(app, /the question needs a few words in a row from the story/);
});

test('the email asks one question, in the customer\'s own words', () => {
  const js = app.slice(app.indexOf('<script'), app.lastIndexOf('</script>')), cut = (a, b) => { const i = js.indexOf(a); assert.ok(i > 0, a); return js.slice(i, js.indexOf(b, i)); };
  const helpers = ['straight', 'plainWords', 'wordsIn', 'list', 'str', 'same', 'inRow', 'rootOf', 'fromPage', 'slug'].map((n) => (js.match(new RegExp(`^const ${n} = .*$`, 'm')) || [''])[0]).filter((x) => x && !x.startsWith('const straight'));
  const check = new Function(`${helpers.join('\n')}\n${(js.match(/^const VAGUE = .*$/m) || [''])[0]}\n${cut('const BANNED', '\n')}\n${cut('const USED', '\n')}\n${cut('const FOOD', 'const factsOf')}\nreturn wrongWith;`)();
  const x = { customer: 'Best Quality Electric', product: 'ServiceTitan', title: 'office manager', kind: 'electrical companies', chore: '', choreWords: 'they would text the office the letter D and then the customer name. The office would take that message and enter that onto a whiteboard', afterWords: 'Techs click a button on their tablets', worryWords: '', gold: [] };
  const good = { subject: 'dispatch board', lines: ['Seven trucks out, one whiteboard. Your phone buzzes. "On my way." Great. Who is this?', 'How many times a day does somebody take that message and enter it onto a whiteboard?', "Best Quality Electric's techs used to text the letter D, for departing. Now they tap a button. No whiteboard."] };
  assert.deepEqual(check(good, x, 'ServiceTitan', []), []);
  const swap = (n, t) => check({ ...good, lines: good.lines.map((l, i) => (i === n ? t : l)) }, x, 'ServiceTitan', []).join(' ');
  assert.match(swap(1, 'How often does that end with a big mess for you?'), /few words in a row from the story/);
  assert.match(swap(1, 'Somebody has to enter it onto a whiteboard.'), /one question/);
  assert.match(swap(2, "Best Quality Electric's techs used to text the letter D. Now they tap a button."), /end on "No"/);
  assert.match(swap(2, "Best Quality Electric's techs used to text 900 letters. Now they tap a button. No whiteboard."), /900 isn't in the story/);
});
test('an email saved by an older version still shows all its parts', () => {
  assert.match(app, /const was4 = e\.lines\.length > 3/);
  assert.match(app, /It fixes the little thing\./);
});
