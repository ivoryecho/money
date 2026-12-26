import test from 'node:test';
import assert from 'node:assert/strict';
import { blank, real, sample } from '../js/sample.js';
import { change, fact, markOf, saying, setMark } from '../js/parts.js';
const T = '2027-01-20', M = '2027-01';
test('marks stay between 1 and 10, and 0 takes one off', () => {
  const S = blank(T); setMark(S, M, 'work', 14); assert.equal(markOf(S, M, 'work'), 10); setMark(S, M, 'work', 0); assert.equal(markOf(S, M, 'work'), 0); assert.deepEqual(S.wheel, {});
});
test('a change needs both months', () => {
  const S = blank(T); setMark(S, M, 'work', 7); assert.equal(change(S, M, 'work'), null); setMark(S, '2026-12', 'work', 9); assert.equal(change(S, M, 'work'), -2);
});
test('what it says', () => {
  const S = blank(T); assert.match(saying(S, M), /January/); setMark(S, M, 'work', 7); assert.match(saying(S, M), /^7 left/);
  for (const p of S.parts) setMark(S, M, p.id, 7); assert.equal(saying(S, M), 'A nice round wheel.'); setMark(S, M, 'home', 3); setMark(S, '2026-12', 'work', 4); assert.equal(saying(S, M), 'Work is up 3 since December. Home could use a little care.');
});
test('hints come from what is written down in that month only', () => {
  const S = blank(T); assert.equal(fact(S, M, 'work', T), ''); S.tasks = [{ id: 'a', cal: 'work', done: '2027-01-04' }, { id: 'b', cal: 'work', done: '2026-12-04' }]; assert.equal(fact(S, M, 'work', T), '1 task ticked off');
});
test('made-up marks go, mine stay', () => { const S = sample(T); setMark(S, M, 'work', 9); assert.deepEqual(Object.keys(real(S).wheel), [M]); });
