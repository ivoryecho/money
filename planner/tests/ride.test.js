import test from 'node:test';
import assert from 'node:assert/strict';
import { blank } from '../js/sample.js';
import { RIDES, asks, arrives, daysOn, fresh, rideTitle, rode, stop, takes } from '../js/ride.js';
import { ticket, bars } from '../js/pass.js';
import { shift, spread } from '../js/cal.js';
import { coming } from '../js/logic.js';
import { dayPlan, newTrip, title, tripDates, wayName } from '../js/trips.js';
import { describe, parse } from '../js/parse.js';
const T = '2027-01-04', all = { work: true, home: true }; // a Monday
const fly = x => fresh('r', { way: 'flight', from: 'Delhi', to: 'Mumbai', date: '2027-01-06', start: 430, end: 560, ...x });

test('a place is read with its code, and none is made up', () => {
  assert.deepEqual(stop('Delhi', 'flight'), { code: 'DEL', name: 'Delhi' }); assert.deepEqual(stop('DEL', 'flight'), { code: 'DEL', name: 'Delhi' });
  assert.deepEqual(stop('Goa (GOX)', 'flight'), { code: 'GOX', name: 'Goa' }); assert.deepEqual(stop('Goa', 'flight'), { code: '', name: 'Goa' });
  assert.deepEqual(stop('NDLS New Delhi', 'train'), { code: 'NDLS', name: 'New Delhi' }); assert.deepEqual(stop('Delhi', 'train'), { code: '', name: 'Delhi' });
});
test('how long it takes, over midnight and across countries', () => {
  assert.equal(takes(fly()), '2 hours 10 minutes'); assert.equal(takes(fly({ end: 490 })), '1 hour');
  const night = fly({ way: 'train', start: 1380, end: 390 }); assert.equal(daysOn(night), 1); assert.equal(arrives(night), '2027-01-07'); assert.equal(takes(night), '7 hours 30 minutes');
  assert.equal(takes(fly({ way: 'train', start: 600, end: 660, days: 1 })), '25 hours'); assert.equal(takes(fly({ to: 'CDG Paris' })), ''); assert.equal(takes(fly({ to: 'CDG Paris', long: '9h 30m' })), '9h 30m'); assert.equal(takes(fly({ end: null })), '');
});
test('it is over once it has arrived', () => {
  assert.equal(rode(fly(), '2027-01-06', 500), false); assert.equal(rode(fly(), '2027-01-06', 560), true); assert.equal(rode(fly({ start: 1380, end: 390 }), '2027-01-06', 1430), false); assert.equal(rode(fly({ start: null, end: null }), '2027-01-06', 1200), false);
});
test('every way of travelling has a ticket, and empty lines stay off it', () => {
  for (const [way] of RIDES) { const r = fresh('r', { way, to: 'Jaipur', date: '2027-01-06' }), bare = ticket(r, T, 0); assert.ok(!bare.includes('<dt>'), way); assert.ok(!/undefined|null|NaN/.test(bare), way); for (const [k] of asks(way)) r[k] = k === 'board' ? '400' : 'X1'; const full = ticket(r, T, 0); assert.equal(full.split('<dt>').length - 1, asks(way).length, way); }
  assert.ok(ticket(fly({ to: '<b>x' }), T, 0).includes('&#60;b')); assert.ok(!ticket(fly(), '2027-01-07', 0).includes('pa-stub')); assert.equal(bars('a'), bars('a')); assert.notEqual(bars('a'), bars('b'));
});
test('a ride shows on its day, in Coming up, and moves whole', () => {
  const S = blank(T); S.pins.push(fly({ way: 'train', start: 1380, end: 390 })); const on = d => spread(S, d, d, T, all).get(d).filter(x => x.type === 'ride');
  assert.equal(on('2027-01-06')[0].title, 'Delhi to Mumbai'); assert.deepEqual(coming(S, T).map(x => [x.kind, x.sub]).filter(x => x[0] === 'ride'), [['ride', '11:00 pm, Train']]);
  shift(S, 'card', 'r', '2027-01-06', '2027-01-09'); assert.equal(on('2027-01-06').length, 0); assert.equal(arrives(on('2027-01-09')[0].ride), '2027-01-10');
});
test('a booked ride in a trip is the same ticket, and a ride I add shows in the trip', () => {
  const S = blank(T); S.events.push({ id: 't', title: 'Trip to Hampi', date: '2027-01-14', until: '2027-01-18', start: null, end: null, cal: 'home', look: 'pass' });
  S.trips = [{ ...newTrip(S, 't'), books: [{ id: 'a', kind: 'bus', from: 'Bengaluru', to: 'Hampi', date: '2027-01-14', start: 1320, end: 360, seat: '7L' }, { id: 'b', kind: 'stay', name: 'Inn', date: '2027-01-15' }] }]; S.pins.push(fly({ date: '2027-01-18', from: 'Hampi', to: 'Home', way: 'cab' }));
  assert.deepEqual(tripDates(S).map(x => x.ride?.way), ['bus', undefined]); assert.ok(ticket(tripDates(S)[0].ride, T, 0).includes('7L')); assert.deepEqual(dayPlan(S, S.events[0], '2027-01-18').map(x => [x.kind, x.text]), [['ride', 'Hampi to Home']]);
  assert.equal(wayName('metro'), 'Metro'); assert.equal(title({ kind: 'ferry', to: 'Elephanta' }), 'Ferry to Elephanta');
});
test('typing a ride makes the ticket', () => {
  const S = blank(T), p = s => parse(s, S, T), r = s => { const x = p(s); return x.to === 'ride' && (({ way, from, to, date, start, end }) => [way, from, to, date, start, end])(x.ride); };
  assert.deepEqual(r('train to Jaipur fri 6am from Delhi'), ['train', 'Delhi', 'Jaipur', '2027-01-08', 360, null]); assert.deepEqual(r('cab to the airport tomorrow 5am'), ['cab', '', 'Airport', '2027-01-05', 300, null]);
  assert.deepEqual(r('bus from Pune to Goa 12 jan 10pm to 7am'), ['bus', 'Pune', 'Goa', '2027-01-12', 1320, 420]); assert.deepEqual(r('uber home to office tomorrow 9:30am'), ['cab', 'Home', 'Office', '2027-01-05', 570, null]);
  const f = p('flight AI 2745 DEL to BOM 12 jan 7:10am to 9:20am seat 15C terminal 3 gate 42B pnr k7q2lm').ride; assert.deepEqual([f.no, f.from, f.to, f.start, f.end, f.seat, f.hall, f.gate, f.code], ['AI 2745', 'DEL', 'BOM', 430, 560, '15C', '3', '42B', 'K7Q2LM']);
  assert.equal(describe(p('train to Jaipur tomorrow'), S, T), 'Calendar, a ticket for tomorrow, train'); for (const s of ['flight tomorrow 6am', 'bus pass', 'train tickets', 'car service friday', 'bike 5 km yesterday', 'book train to Jaipur tomorrow']) assert.notEqual(p(s).to, 'ride', s);
});
