import test from 'node:test'; import assert from 'node:assert/strict';
import { hair, hairNext, headline, yearlyNext, streak, rupees, padState, coming } from '../js/logic.js';
import { parse } from '../js/parse.js'; import { blank, sample } from '../js/sample.js';
const T = '2026-12-25'; // a Friday
const S = sample(T), p = s => parse(s, S, T);
test('head shower counts from the day it was done', () => {
  assert.equal(hairNext('2026-12-25', 3), '2026-12-28'); assert.equal(hairNext('2026-12-29', 3), '2027-01-01');
  const s = blank(T); s.hair.log = ['2026-12-25'];
  assert.deepEqual([hair(s, '2026-12-28').isDue, hair(s, '2026-12-28').late], [true, 0]);
  assert.equal(hair(s, '2026-12-29').late, 1); assert.equal(hair(s, '2026-12-29').due, '2026-12-28'); // waits, never skips ahead
  s.hair.log.push('2026-12-29'); assert.equal(hair(s, '2026-12-30').due, '2027-01-01'); assert.ok(coming(s, '2026-12-30').some(x => x.kind === 'hair' && x.date === '2027-01-01'));
});
test('quick add from the brief', () => {
  const d = p('dentist tue 4pm'); assert.deepEqual([d.to, d.title, d.date, d.start, d.end, d.sure], ['event', 'Dentist', '2026-12-29', 960, 1020, true]);
  assert.deepEqual([p('buy flowers').to, p('buy flowers').sure], ['task', true]); assert.equal(p('milk').to, 'buy');
  assert.deepEqual([p('2 glasses').to, p('2 glasses').n], ['water', 2]); const c = p('coffee 250'); assert.deepEqual([c.to, c.amt, c.title, c.sure], ['money', 250, 'Coffee', true]);
});
test('quick add, the harder ones', () => {
  for (const [s, to, more] of [
    ['buy milk and eggs', 'buy', { items: ['Milk', 'Eggs'] }], ['2 kg onions', 'buy', {}], ['tomatoes, lemons, dahi', 'buy', { items: ['Tomatoes', 'Lemons', 'Dahi'] }],
    ['lunch with meera tomorrow 1:30pm', 'event', { title: 'Lunch with meera', date: '2026-12-26', start: 810 }], ['client call 3-4pm', 'event', { start: 900, end: 960, cal: 'work', date: T }], ['workshop 11am to 1pm mon', 'event', { start: 660, end: 780, date: '2026-12-28' }], ['workshop 11-1pm', 'event', { start: 660, end: 780 }],
    ['movie at 7', 'event', { start: 1140 }], ['meera birthday 14 jan', 'event', { date: '2027-01-14', yearly: true, start: null }], ['call mum friday', 'task', { date: '2027-01-01', title: 'Call mum' }], ['pay rent 25,000', 'money', { sure: false, amt: 25000 }],
    ['₹1,20,000 sofa', 'money', { amt: 120000, title: 'Sofa' }], ['spent 90 on chai', 'money', { amt: 90, title: 'Chai' }], ['slept 7.5 hours', 'sleep', { min: 450 }], ['slept 7h 15m', 'sleep', { min: 435 }], ['500 ml', 'water', { n: 2 }], ['took iron', 'pill', { id: 'p2' }], ['head shower', 'hair', {}], ['read', 'habit', { id: 'read' }],
    ['curtains', 'task', { sure: false }], ['send invoice!', 'task', { pri: 3, title: 'Send invoice', cal: 'work' }], ['call bank 15 jan', 'task', { date: '2027-01-15' }], ['dentist 31/2', 'task', {}], ['milk 60', 'money', { amt: 60 }], ['email 3 designers', 'task', { title: 'Email 3 designers' }], ['trip to goa 11 jan', 'event', { count: true, start: null }], ['meet at 9:30', 'event', { start: 570 }],
  ]) { const r = p(s); assert.equal(r.to, to, `${s} -> ${r.to}`); for (const k in more) assert.deepEqual(r[k], more[k], `${s}: ${k}`); }
});
test('the sentence beside the sun', () => {
  const e = [{ id: 1, title: 'Dentist', start: 960, end: 1000, travel: 50 }];
  assert.deepEqual([headline(e, 860).big, headline(e, 920).big, headline(e, 860).small], ['Dentist at 4:00 pm.', 'Dentist in 40 minutes.', 'Leave by 3:10.']);
  assert.equal(headline(e, 920).small, 'Time to leave.'); assert.equal(headline(e, 970).big, 'Dentist until 4:40.'); assert.equal(headline(e, 1100).big, 'Nothing else today.');
});
test('rupees, birthdays, streaks, the pad', () => {
  assert.equal(rupees(120000), '₹1,20,000'); assert.equal(yearlyNext('2024-02-29', '2027-01-01'), '2027-02-28'); assert.equal(yearlyNext('2027-01-14', '2026-12-25'), '2027-01-14');
  assert.equal(streak(S, 'read', T).now, 12); assert.equal(streak(S, 'h3', T).now, 0); assert.equal(streak(S, 'h3', T).best, 10);
  const s = blank('2026-12-25'); assert.equal(padState(s, '2026-12-25').left, 6); assert.equal(padState(s, '2027-01-01').ended, true); assert.equal(padState(s, '2027-01-01').next, '2027-01');
});
import { workDay, workAhead, progress } from '../js/logic.js';
test('work: today, carried over, the week ahead, projects', () => {
  const w = workDay(S, T), a = workAhead(S, T);
  assert.deepEqual(w.tasks.map(t => t.id), ['t1']); assert.deepEqual(w.carried.map(t => t.id), ['t4']); assert.ok(w.events.every(e => e.cal === 'work'));
  assert.deepEqual(a.map(x => x.date), [...a.map(x => x.date)].sort()); assert.ok(a.every(x => x.date > T && x.date <= '2027-01-01')); assert.ok(a.some(x => x.kind === 'project' && x.id === 'j2')); assert.ok(!a.some(x => x.id === 'j1'));
  assert.deepEqual(progress(S, 'j1'), { done: 3, all: 6 });
  const q = p('send proof fri #tea'); assert.deepEqual([q.to, q.title, q.project, q.cal, q.date], ['task', 'Send proof', 'j1', 'work', '2027-01-01']); assert.equal(p('buy ink #work').cal, 'work');
});
