import test from 'node:test';
import assert from 'node:assert/strict';
import { blank } from '../js/sample.js';
import { ahead, been, budget, dayPlan, follow, isTrip, leave, leaveRuns, longWeekends, moveTripDay, newTrip, placeOf, stage, tripDates } from '../js/trips.js';
import { parse } from '../js/parse.js';

const T = '2027-01-04'; // a Monday
const ev = (id, date, until, x = {}) => ({ id, title: 'Trip to Hampi', date, until, start: null, end: null, cal: 'home', look: 'pass', ...x });
const make = () => { const S = blank(T); S.events = [ev('t', '2027-01-14', '2027-01-18')]; S.trips = [{ ...newTrip(S, 't'), from: '2027-01-14' }]; return S; };
const hol = (date, title) => ({ id: date, title, date, start: null, end: null, cal: 'work', look: 'holiday' });

test('a trip is an all-day event of my own, and knows its place', () => {
  assert.ok(isTrip(ev('a', T, null))); assert.ok(!isTrip(ev('a', T, null, { cal: 'work' }))); assert.ok(!isTrip(ev('a', T, null, { start: 600 })));
  assert.equal(placeOf({ title: 'Trip to Hampi' }), 'Hampi'); assert.equal(placeOf({ title: 'Hampi with Meera' }), 'Hampi with Meera');
});
test('before, on and after', () => {
  const S = make(), e = S.events[0];
  assert.deepEqual(stage(e, T), { when: 'before', left: 10 }); assert.deepEqual(stage(e, '2027-01-15'), { when: 'on', day: 2, of: 5 }); assert.deepEqual(stage(e, '2027-01-20'), { when: 'after', ago: 2 });
  assert.equal(ahead(S, '2027-01-18').length, 1); assert.equal(been(S, '2027-01-19').length, 1);
});
test('a day runs check out first, then by the clock, then what has no time', () => {
  const S = make(), t = S.trips[0]; t.books = [{ id: 'b', kind: 'stay', name: 'Inn', place: '', date: '2027-01-14', until: '2027-01-18', start: 780 }];
  t.plan = [{ id: 'x', text: 'No time', date: '2027-01-18', start: null }, { id: 'y', text: 'Ruins', date: '2027-01-18', start: 500 }];
  assert.deepEqual(dayPlan(S, S.events[0], '2027-01-18').map(x => x.text), ['Check out, Inn', 'Ruins', 'No time']);
});
test('the plan follows the dates, and what no longer fits becomes an idea', () => {
  const S = make(), t = S.trips[0]; t.plan = [{ id: 'x', text: 'A', date: '2027-01-15' }, { id: 'y', text: 'B', date: '2027-01-18' }];
  Object.assign(S.events[0], { date: '2027-01-21', until: '2027-01-24' }); assert.equal(follow(S), true);
  assert.deepEqual(t.plan.map(p => p.date), ['2027-01-22', null]); assert.equal(follow(S), false);
});
test('the budget counts bookings and what I spend while away, not other days', () => {
  const S = make(), t = S.trips[0]; t.budget = 10000; t.books = [{ id: 'b', kind: 'train', price: 2000, paid: true }, { id: 'c', kind: 'stay', price: 5000, paid: false }];
  S.money.spends = [{ id: '1', title: 'Tea', amt: 100, date: '2027-01-15' }, { id: '2', title: 'Milk', amt: 60, date: '2027-01-10' }, { id: '3', title: 'Bag', amt: 900, date: '2027-01-10', trip: 't' }];
  const b = budget(S, S.events[0]); assert.equal(b.used, 8000); assert.equal(b.left, 2000); assert.equal(b.due, 5000);
});
test('leave skips weekends and holidays, and joins up across them', () => {
  const S = make(); S.events.push(hol('2027-01-15', 'Sankranti')); const l = leave(S, S.events[0]);
  assert.deepEqual(l.need, ['2027-01-14', '2027-01-18']); assert.equal(l.free[0].title, 'Sankranti'); assert.deepEqual(leaveRuns(S, l.need), [['2027-01-14', '2027-01-18']]);
});
test('long weekends, with or without one day of leave', () => {
  const S = make(); S.events = [hol('2027-01-15', 'Sankranti'), hol('2027-01-26', 'Republic Day'), hol('2027-02-10', 'Midweek')];
  assert.deepEqual(longWeekends(S, T).map(w => [w.from, w.to, w.days, w.leave]), [['2027-01-15', '2027-01-17', 3, null], ['2027-01-23', '2027-01-26', 4, '2027-01-25']]);
});
test('plans and bookings show on the Calendar and can move', () => {
  const S = make(), t = S.trips[0]; t.plan = [{ id: 'x', text: 'A', date: '2027-01-15', start: null }, { id: 'y', text: 'B', date: null }];
  const l = tripDates(S); assert.equal(l.length, 1); moveTripDay(S, l[0].id, '2027-01-16'); assert.equal(t.plan[0].date, '2027-01-16');
});
test('typing a trip', () => {
  for (const s of ['trip to goa 14 jan to 18 jan', 'trip to goa 14-18 jan', 'Trip to Goa from 14 jan till 18 jan', 'trip to goa 14 to 18 jan']) { const p = parse(s, make(), T); assert.deepEqual([p.to, p.title, p.date, p.until, p.look], ['event', 'Trip to Goa', '2027-01-14', '2027-01-18', 'pass'], s); }
  const one = parse('trip to goa 14 jan', make(), T); assert.equal(one.until, null); assert.deepEqual(parse('pack: sunscreen, hat', make(), T).items, ['Sunscreen', 'Hat']);
});
