import test from 'node:test';
import assert from 'node:assert/strict';
import { weekStart, week, monthGrid, look, spread, lanes, shift, step } from './js/cal.js';

const make = o => ({ events: [], tasks: [], projects: [], jobs: [], pins: [], money: { bills: [] }, hair: { log: [] }, settings: { hair: 3 }, ...o });
const T = '2026-12-25';

test('weeks start on Monday, also across a new year', () => {
  assert.equal(weekStart('2026-12-27'), '2026-12-21'); assert.equal(weekStart('2026-12-21'), '2026-12-21');
  assert.deepEqual(week('2027-01-01').filter((_, i) => i % 6 === 0), ['2026-12-28', '2027-01-03']);
});
test('a month grid is whole weeks and holds every day', () => {
  for (let m = 1; m <= 12; m++) assert.equal(monthGrid(`2027-${String(m).padStart(2, '0')}`).length % 7, 0);
  assert.equal(monthGrid('2027-02').filter(d => d.startsWith('2027-02')).length, 28);
});
test('a trip shows on each of its days and moves as one', () => {
  const S = make({ events: [{ id: 'g', title: 'Trip to Goa', cal: 'home', date: '2026-12-30', until: '2027-01-02' }] });
  const on = () => [...spread(S, '2026-12-28', '2027-01-10', T)].filter(([, l]) => l.some(x => x.id === 'g')).map(([d]) => d);
  assert.deepEqual(on(), ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
  shift(S, 'event', 'g', '2027-01-01', '2027-01-04'); assert.deepEqual(on(), ['2027-01-02', '2027-01-03', '2027-01-04', '2027-01-05']);
});
test('a yearly date comes back, never before it began', () => {
  const S = make({ events: [{ id: 'b', title: 'Birthday', cal: 'home', date: '2026-02-01', yearly: true }] }), has = d => spread(S, d, d, T).get(d).some(x => x.id === 'b');
  assert.ok(has('2027-02-01')); assert.ok(!has('2025-02-01'));
});
test('head showers count from the last real one, and a late one waits on today', () => {
  const days = log => [...spread(make({ hair: { log } }), '2026-12-20', '2027-01-01', T)].filter(([, l]) => l.some(x => x.kind === 'hair' && !x.done)).map(([d]) => d);
  assert.deepEqual(days(['2026-12-24']), ['2026-12-27', '2026-12-30']); assert.deepEqual(days(['2026-12-21']), ['2026-12-25', '2026-12-28', '2026-12-31']);
});
test('Work and Personal can be shown apart', () => {
  const S = make({ events: [{ id: 'a', title: 'Call', cal: 'work', date: T, start: 600, end: 660 }, { id: 'b', title: 'Film', cal: 'home', date: T, start: 1140, end: 1260 }] });
  assert.deepEqual(spread(S, T, T, T, { work: true, home: false }).get(T).map(x => x.id), ['a']); assert.deepEqual(spread(S, T, T, T).get(T).filter(x => x.kind === 'event').map(x => x.id), ['a', 'b']);
});
test('looks follow the words unless chosen by hand', () => {
  const e = (title, o) => look({ title, cal: 'home', start: 600, ...o });
  assert.equal(e('Film with Tara'), 'ticket'); assert.equal(e('Trip to Goa'), 'pass'); assert.equal(e('Lunch'), 'slip'); assert.equal(e('Film', { look: 'note' }), 'note');
});
test('overlapping events sit side by side', () => {
  assert.deepEqual(lanes([{ start: 600, end: 660 }, { start: 630, end: 700 }, { start: 700, end: 760 }]).map(x => [x.lane, x.cols]), [[0, 2], [1, 2], [0, 1]]);
});
test('moving a late event keeps its length inside the day', () => {
  const S = make({ events: [{ id: 'a', title: 'x', cal: 'home', date: T, start: 600, end: 690 }] }); shift(S, 'event', 'a', T, T, 1430);
  assert.deepEqual([S.events[0].start, S.events[0].end], [1349, 1439]);
});
test('a month forward from the 31st lands on the last day', () => { assert.equal(step('month', '2027-01-31', 1), '2027-02-28'); assert.equal(step('year', '2028-02-29', -1), '2027-02-28'); });
