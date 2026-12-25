import test from 'node:test';
import assert from 'node:assert/strict';
import { weekStart, week, monthGrid, look, spread, lanes, shift, step, tally } from './js/cal.js';
import { parse } from './js/parse.js';
import { dateOf, eventsOn, single, flip, stageText, todayTasks, myList } from './js/logic.js';
import { add } from './js/dates.js';
import { isBig } from './js/feast.js';
import { fill } from './js/repeat.js';

const make = o => ({ events: [], tasks: [], projects: [], jobs: [], pins: [], money: { bills: [], spends: [] }, hair: { log: [] }, settings: { hair: 3 }, ...o });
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
test('the month in numbers counts each thing once, and only what is over', () => {
  const S = make({ events: [{ id: 'a', title: 'Trip', cal: 'home', date: '2026-12-03', until: '2026-12-05' }, { id: 'b', title: 'Call', cal: 'work', date: T, start: 600, end: 660 }, { id: 'c', title: 'Film', cal: 'home', date: T, start: 1140, end: 1260 }, { id: 'd', title: 'Party', cal: 'home', date: '2026-12-31' }],
    tasks: [{ id: 'x', cal: 'work', date: '2026-11-30', done: '2026-12-01' }, { id: 'y', cal: 'home', date: T, done: null }], money: { spends: [{ amt: 250, date: '2026-12-02' }, { amt: 90, date: '2026-11-30' }], bills: [{ id: 'q', date: T, amt: 1000, paid: T }] } });
  const r = tally(S, '2026-12', T, 720, { work: true, home: true });
  assert.deepEqual(r.events, { work: 1, home: 1 }); assert.deepEqual(r.tasks, { work: 1, home: 0 }); assert.deepEqual(r.next.map(x => x.id), ['c', 'd']); assert.deepEqual([r.spent, r.bills], [1250, 1000]);
  assert.deepEqual(tally(S, '2026-12', T, 720, { work: false, home: true }).tasks, { work: 0, home: 0 });
});
test('quick add knows a film that was seen, a past head shower, a parcel and a list', () => {
  const S = make({ pills: [], habits: [] }), p = l => parse(l, S, T);
  const f = p('I saw a Paddington movie on 12th with Tara'); assert.deepEqual([f.to, f.title, f.note, f.date, f.look], ['event', 'Paddington', 'With Tara', '2026-12-12', 'ticket']);
  assert.deepEqual([p('watched Amelie on 13th with Tara').title, p('watched Amelie on 13th').date], ['Amelie', '2026-12-13']); assert.equal(p('watched Wicked last night').date, '2026-12-24');
  assert.deepEqual([p('took a head shower on 21st').to, p('took a head shower on 21st').date], ['hair', '2026-12-21']); assert.equal(p('head shower').to, 'hair');
  const c = p('parcel water filter from Amazon 28 dec'); assert.deepEqual([c.to, c.title, c.from, c.date], ['card', 'Water filter', 'Amazon', '2026-12-28']);
  assert.deepEqual(p('don’t forget to bring: med prescription, health card and pen, charger').items, ['Med prescription', 'Health card and pen', 'Charger']);
  assert.equal(p('finish the report by 28th').date, '2026-12-28'); assert.equal(p('call mom on 3rd').date, '2027-01-03'); assert.equal(p('Dentist tue 4pm').to, 'event'); assert.equal(p('package review tomorrow 3pm').to, 'event');
});
test('a weekly meeting: cancelled weeks stay in view, one can move alone, and it can stop', () => {
  const S = make({ events: [{ id: 'w', title: 'Standup', cal: 'work', date: '2026-12-02', every: 'week', start: 1350, end: 1380, offs: ['2026-12-23'] }] });
  assert.equal(dateOf(S.events[0], '2026-12-17'), '2026-12-30'); assert.deepEqual(eventsOn(S, '2026-12-23'), []); assert.equal(spread(S, '2026-12-23', '2026-12-23', T).get('2026-12-23')[0].gone, true);
  assert.deepEqual(tally(S, '2026-12', T, 0, { work: true, home: true }).events, { work: 3, home: 0 });
  shift(S, 'event', 'w', '2026-12-30', '2026-12-31'); assert.equal(eventsOn(S, '2026-12-30').length, 0); assert.equal(eventsOn(S, '2026-12-31').length, 1); assert.equal(eventsOn(S, '2027-01-06').length, 1);
  S.events[0].stop = '2027-01-10'; assert.equal(dateOf(S.events[0], '2027-01-11'), null);
});
test('birthdays know the age, away days are not counted as events', () => {
  const S = make({ events: [{ id: 'b', title: 'Meera’s birthday', cal: 'home', date: '2027-02-01', yearly: true, born: 1998 }, { id: 'a', title: 'On leave', cal: 'work', date: '2026-12-31' }] });
  assert.equal(spread(S, '2027-02-01', '2027-02-01', T).get('2027-02-01').find(x => x.id === 'b').turns, 'Turning 29'); assert.equal(tally(S, '2026-12', T, 0, { work: true, home: true }).next.length, 0);
});
test('flyers go from to make, to done, to published, and one tick can make them all', () => {
  const S = make({ tasks: [{ id: 'm', text: 'Make them', project: 'p', makes: 'p', done: null }, { id: 'f', text: 'Flyer', project: 'p', make: true, made: null, by: 'HR', done: null }] }), f = S.tasks[1];
  assert.equal(stageText(f), 'To make'); flip(S, 'm', T); assert.equal(f.made, T); assert.equal(f.done, null); flip(S, 'f', T); assert.equal(stageText(f), 'Published by HR'); flip(S, 'f', T); assert.deepEqual([f.made, f.done], [null, null]);
});
test('a routine with no project of its own, and emails that are made first', () => {
  const S = make({ made: [], repeats: [{ id: 'z', name: 'Time log', kind: 'week', days: [5], every: 1, from: T, since: T, loose: true, memo: 'By 5:00 pm', job: 'main' }, { id: 'e', name: 'Email', kind: 'week', days: [2], every: 1, from: '2027-01-01', since: '2027-01-01', make: true }] }); S.jobs = [{ id: 'main', main: true }]; fill(S, T);
  assert.deepEqual(S.tasks.filter(t => t.rep === 'z').map(t => t.date), ['2026-12-25', '2027-01-01', '2027-01-08', '2027-01-15', '2027-01-22', '2027-01-29']); assert.deepEqual(S.projects.map(p => p.id), ['e:2027-01']); assert.equal(S.tasks.find(t => t.makes)?.makes, 'e:2027-01');
});
test('quick add: finished a series that began earlier', () => {
  const p = parse('Completed watching Amelie anime today started on 20th dec', make({ pills: [], habits: [] }), T); assert.deepEqual([p.title, p.date, p.note, p.seen], ['Amelie', T, 'Started 20 Dec', true]);
});
test('holidays: known by name, shown whatever is hidden, first in the day, never counted as events', () => {
  const ev = (id, title, more) => ({ id, title, date: T, start: null, end: null, until: null, cal: 'work', ...more });
  assert.deepEqual(['Holi', 'Christmas', 'Deepavali', 'Dr. Ambedkar’s Birthday', 'Mahanavami and Ayudha Puja'].map(title => look({ title, start: null })), Array(5).fill('holiday'));
  assert.notEqual(look({ title: 'New Year’s with friends', start: null, cal: 'home' }), 'holiday'); assert.notEqual(look({ title: 'Christmas', start: 600, cal: 'home' }), 'holiday');
  const S = make({ events: [ev('a', 'Plan', { cal: 'home' }), ev('b', 'Christmas')] }), l = spread(S, T, T, T, { work: false, home: true }).get(T).filter(x => x.kind === 'event');
  assert.deepEqual(l.map(x => x.id), ['b', 'a']); assert.equal(tally(S, T.slice(0, 7), T, 0, { work: true, home: true }).next.length, 1);
});
test('a task can run over several days, and moves as one', () => {
  const S = make({ tasks: [{ id: 'r', text: 'Paint', cal: 'home', from: T, date: add(T, 2), done: null, ord: 1 }] }), on = () => [...spread(S, T, add(T, 6), T)].filter(([, l]) => l.some(x => x.id === 'r')).map(([d]) => d);
  assert.deepEqual(on(), [T, add(T, 1), add(T, 2)]); assert.equal(todayTasks(S, T).length, 1); assert.equal(todayTasks(S, add(T, -1)).length, 0);
  shift(S, 'task', 'r', add(T, 1), add(T, 2)); assert.deepEqual([S.tasks[0].from, S.tasks[0].date], [add(T, 1), add(T, 3)]);
  S.tasks[0].done = add(T, 2); assert.deepEqual(on(), [add(T, 1), add(T, 2)]);
});
test('my list keeps personal things without a date, and done ones for two weeks', () => {
  const t = (id, more) => ({ id, text: id, cal: 'home', date: null, done: null, ord: 1, ...more }), S = make({ pills: [], habits: [], tasks: [t('a'), t('b', { mine: true, date: add(T, 1), ord: 2 }), t('c', { date: T }), t('d', { cal: 'work' }), t('e', { mine: true, date: T, done: add(T, -1) }), t('f', { mine: true, date: T, done: add(T, -20) })] });
  assert.deepEqual(myList(S, T).map(x => x.id), ['a', 'b', 'e']); const p = parse('Learn pottery someday', S, T); assert.deepEqual([p.to, p.mine, p.date, p.text], ['task', true, null, 'Learn pottery']);
});
test('wedding days: the day leads its leave, and the leave is not counted as an event', () => {
  const S = make({ events: [{ id: 'l', title: 'Leave', cal: 'work', look: 'wedding', date: T, until: add(T, 2), start: null }, { id: 'w', title: 'The day', cal: 'home', look: 'wedding', date: add(T, 1), start: null }] });
  assert.deepEqual(spread(S, T, add(T, 2), T).get(add(T, 1)).filter(x => x.kind === 'event').map(x => x.id), ['w', 'l']); assert.deepEqual(tally(S, T.slice(0, 7), T, 0, { work: true, home: true }).next.map(x => x.id), ['w']);
});
test('only the wedding itself is the big day, not the shoot or the leave', () => {
  const x = (title, more) => isBig({ title, look: 'wedding', len: 0, ...more }); assert.deepEqual([x('My wedding'), x('Pre-wedding shoot'), x('Mehendi'), x('Wedding leave', { len: 4 })], [true, false, false, false]);
});
