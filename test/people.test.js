import test from 'node:test';
import assert from 'node:assert/strict';
import { pickPeople } from '../lib/people.js';

const found = ['Director of Compensation', 'Compensation Analyst', 'Director, Total Rewards'].map((title) => ({ title }));
const pick = (picks) => pickPeople({ name: 'Harborline' }, found, ['Benefits Director'], '', async () => ({ result: { picks } }));

test('it takes the closest person, never more than two, and nobody if nobody fits', async () => {
  assert.deepEqual(await pick([2]), [found[2]]);
  assert.equal((await pick([2, 0, 1])).length, 2);
  assert.deepEqual(await pick([]), []);
  assert.deepEqual(await pick([9]), []);
  assert.equal((await pickPeople({ name: 'x' }, found, [], '', async () => { throw new Error('down'); })).length, 2);
});
