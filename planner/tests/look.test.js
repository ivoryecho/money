import test from 'node:test';
import assert from 'node:assert/strict';
import { blank } from '../js/sample.js';
import { carry, close, doings, leftOver, measure, nextStart, noSpend, numbers, runOf, weekFor } from '../js/look.js';

const T = '2027-01-14'; // a Thursday
const make = () => { const S = blank(T); S.tasks = []; S.looks = {}; return S; };
const task = (id, date, x = {}) => ({ id, text: id, date, cal: 'personal', done: null, ord: 0, ...x });

test('a run of good moods stops at a gap', () => {
  const S = make(); for (const [d, v] of [['04', 3], ['05', 4], ['06', 1], ['07', 3], ['08', 3], ['09', 4]]) S.days[`2027-01-${d}`] = { mood: { pm: [v] } };
  const r = runOf(S, measure(S, 'mood'), '2027-01-01', '2027-12-31', T);
  assert.equal(r.n, 5); assert.equal(r.best, 3); assert.equal(r.from, '2027-01-07'); assert.equal(r.to, '2027-01-09');
});
test('no-spend days count only from the first spending written down', () => {
  const S = make(); assert.equal(noSpend(S, '2027-01-10', T), false);
  S.money.spends = [{ id: 'a', date: '2027-01-10', amt: 50 }, { id: 'b', date: '2027-01-12', amt: 50 }];
  assert.deepEqual(['09', '10', '11', '12', '13', '15'].map(d => noSpend(S, `2027-01-${d}`, T)), [false, false, true, false, true, false]);
});
test('water is counted only from the first drink written down', () => {
  const S = make(); S.days['2027-01-13'] = { water: S.settings.goal }; S.days[T] = { water: 100 };
  const n = numbers(S, '2027-01-11', '2027-01-17', T); assert.equal(n.water, 1); assert.equal(n.past, 2);
});
test('in a week still going, today can still be done, so it is not left over', () => {
  const S = make(); S.tasks = [task('old', '2027-01-12'), task('now', T), task('done', '2027-01-12', { done: '2027-01-12' }), task('later', '2027-01-16')];
  assert.deepEqual(leftOver(S, '2027-01-17', T).map(t => t.id), ['old']);
  assert.deepEqual(leftOver(S, T, T).map(t => t.id), ['old', 'now']);
});
test('carry over moves, keeps for someday, or lets go, and touches nothing else', () => {
  const S = make(); S.tasks = [task('a', '2027-01-12'), task('b', '2027-01-12'), task('c', '2027-01-12'), task('d', '2027-01-12')];
  carry(S, { a: 'next', b: 'some', c: 'drop' }, '2027-01-18');
  assert.deepEqual(S.tasks.map(t => [t.id, t.date]), [['a', '2027-01-18'], ['b', null], ['d', '2027-01-12']]);
});
test('a finished week carries over to today, never to a day already gone', () => {
  assert.equal(nextStart('week', '2027-01-04', T), T); assert.equal(nextStart('week', '2027-01-11', T), '2027-01-18'); assert.equal(nextStart('month', '2027-01', T), '2027-02-01');
});
test('closing an ended month tears its page off, closing this month does not', () => {
  const S = make(); S.pad = '2026-12'; close(S, 'month', '2026-12', {}, T); assert.equal(S.pad, '2027-01'); close(S, 'month', '2027-01', {}, T); assert.equal(S.pad, '2027-01');
});
test('opens on last week early in the week, until it is closed', () => {
  const S = make(); S.days['2027-01-06'] = { water: 500 };
  assert.equal(weekFor(S, '2027-01-12'), '2027-01-04'); assert.equal(weekFor(S, T), '2027-01-11');
  close(S, 'week', '2027-01-04', {}, '2027-01-12'); assert.equal(weekFor(S, '2027-01-12'), '2027-01-11');
});
test('a task sits on the day it was ticked, not the day it was planned', () => {
  const S = make(); S.tasks = [task('late', '2027-01-11', { done: '2027-01-13' })];
  assert.equal(doings(S, '2027-01-11', '2027-01-17', T).get('2027-01-13').some(x => x.title === 'late'), true);
  assert.equal(doings(S, '2027-01-11', '2027-01-17', T).get('2027-01-11').length, 0);
});

test('steps fill themselves from the count, on the year and in the run', async () => {
  const { measure, isGood } = await import('../js/look.js'), { kept, streak } = await import('../js/logic.js'), { blank } = await import('../js/sample.js');
  const S = blank('2027-01-05'); S.fit = { '2027-01-02': { steps: 8000 }, '2027-01-03': { steps: 11204 }, '2027-01-04': { steps: 4000 } }; const m = measure(S, 'h:steps');
  assert.deepEqual(['2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04'].map(d => m.level(S, d)), [null, 4, 4, 2]); assert.equal(isGood(m, 2), false);
  assert.equal(kept(S, 'steps', '2027-01-04'), false); assert.deepEqual(streak(S, 'steps', '2027-01-05'), { now: 0, best: 2 });
});
