import test from 'node:test';
import assert from 'node:assert/strict';
import { dealOut, hasSomethingNew, isFresh, nextLocalTime, scoreAccount } from '../lib/score.js';

const now = new Date('2026-12-28T04:00:00Z');
const f = (family, weight, event_date = '2026-12-20', id = 1, found_at = '2026-12-21T00:00:00Z') => ({ id, family, weight, event_date, found_at, status: 'new' });

test('a trigger counts for 60 days, and made-up or future dates never count', () => {
  assert.ok(isFresh('2026-12-20', now));
  assert.ok(isFresh('2026-10-29', now));
  assert.ok(!isFresh('2026-10-20', now));
  assert.ok(!isFresh('2027-01-15', now));
  assert.ok(!isFresh('2026-02-31', now));
  assert.ok(!isFresh('last week', now));
});
test('two old, weak signals from different families beat the strongest single family', () => {
  const one = scoreAccount({ fit: 5 }, [1, 2, 3, 4, 5, 6].map((i) => f('hiring', 5, '2026-12-28', i)), now).score;
  const two = scoreAccount({ fit: 5 }, [f('hiring', 1, '2026-10-29'), f('people', 1, '2026-10-29')], now).score;
  assert.ok(two > one, `${two} should beat ${one}`);
});
test('a poor fit or an unknown fit never makes the list', () => {
  for (const fit of [1, 2, null]) assert.equal(scoreAccount({ fit }, [f('hiring', 5), f('people', 5)], now).score, 0);
});
test('an account only comes back if something new happened', () => {
  const last = { created_at: '2026-12-21T05:00:00Z', finding_ids: [1] };
  assert.ok(!hasSomethingNew([f('hiring', 5, '2026-12-20', 1)], last));
  assert.ok(hasSomethingNew([f('people', 3, '2026-12-24', 2, '2026-12-25T00:00:00Z')], last));
  assert.ok(hasSomethingNew([f('hiring', 5)], undefined));
});
test('two reps never get the same new account, and owned accounts stay put', () => {
  const ranked = [1, 2, 3, 4, 5].map((id) => ({ account: { id, rep_id: id === 3 ? 20 : null } }));
  const a = dealOut(ranked, 10, [10, 20], 7).map((x) => x.account.id), b = dealOut(ranked, 20, [10, 20], 7).map((x) => x.account.id);
  assert.deepEqual([...a, ...b].sort(), [1, 2, 3, 4, 5]);
  assert.ok(b.includes(3) && !a.includes(3));
});
test('Monday at 7 lands on Monday at 7 wherever the rep is', () => {
  const at = (iso, tz) => { const n = nextLocalTime(new Date(iso), tz, 7); return [n.weekday, n.at.toISOString()]; };
  assert.deepEqual(at('2026-12-28T04:00:00Z', 'America/New_York'), ['Mon', '2026-12-28T12:00:00.000Z']);
  assert.deepEqual(at('2026-12-28T04:59:00Z', 'Europe/London'), ['Mon', '2026-12-28T07:00:00.000Z']);
  assert.deepEqual(at('2026-12-27T04:00:00Z', 'Australia/Sydney'), ['Mon', '2026-12-27T20:00:00.000Z']);
  assert.deepEqual(at('2026-12-27T04:00:00Z', 'Asia/Kolkata'), ['Mon', '2026-12-28T01:30:00.000Z']);
  assert.deepEqual(at('2027-03-15T04:00:00Z', 'America/New_York'), ['Mon', '2027-03-15T11:00:00.000Z']); // the day after clocks change
});
