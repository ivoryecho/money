import test from 'node:test'; import assert from 'node:assert/strict';
import { setMakeup, again, timesOf, cycle, bleeds, wash, care, setCare, flipDay, hair, hairNext, headline, yearlyNext, streak, rupees, padState, coming } from '../js/logic.js';
import { findNotes, headOf, restOf, setSecs, board, arrange } from '../js/notes.js'; import { parse } from '../js/parse.js'; import { blank, sample } from '../js/sample.js';
import { sync, newTitle, airs, waiting, nextAir, watched, finish, planFor, shelve, showDates, moveShow, seenFrom, seenText, nextSeason, soon, topTen, playAt, loved, anime, love, flag, seasons, score, ratable, rateIt, liked, like } from '../js/screen.js';
import { newWish, toGoal, toTrip, tickStep, stepsOf, aimsToday, aimDates, moveAim, dueOf, finishGoal, medals, lows, reach, monday } from '../js/aims.js';
import { add } from '../js/dates.js';
import { planOut, syncOuts, moveMeal, mealsOn, buyToday } from '../js/food.js';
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
  assert.deepEqual([p('2 glasses').to, p('2 glasses').ml], ['water', 500]); const c = p('coffee 250'); assert.deepEqual([c.to, c.amt, c.title, c.sure], ['money', 250, 'Coffee', true]);
});
test('quick add, the harder ones', () => {
  for (const [s, to, more] of [
    ['buy milk and eggs', 'buy', { items: ['Milk', 'Eggs'] }], ['2 kg onions', 'buy', {}], ['tomatoes, lemons, dahi', 'buy', { items: ['Tomatoes', 'Lemons', 'Dahi'] }],
    ['lunch with meera tomorrow 1:30pm', 'event', { title: 'Lunch with meera', date: '2026-12-26', start: 810 }], ['client call 3-4pm', 'event', { start: 900, end: 960, cal: 'work', date: T }], ['workshop 11am to 1pm mon', 'event', { start: 660, end: 780, date: '2026-12-28' }], ['workshop 11-1pm', 'event', { start: 660, end: 780 }],
    ['movie at 7', 'event', { start: 1140 }], ['meera birthday 14 jan', 'event', { date: '2027-01-14', yearly: true, start: null }], ['call mum friday', 'task', { date: '2027-01-01', title: 'Call mum' }], ['pay rent 25,000', 'money', { sure: false, amt: 25000 }],
    ['₹1,20,000 sofa', 'money', { amt: 120000, title: 'Sofa' }], ['spent 90 on chai', 'money', { amt: 90, title: 'Chai' }], ['slept 7.5 hours', 'sleep', { min: 450 }], ['slept 7h 15m', 'sleep', { min: 435 }], ['500 ml', 'water', { ml: 500 }], ['1.2 l water', 'water', { ml: 1200 }], ['had coffee', 'drink', { ml: 100 }], ['took headache tablet', 'pill', { id: 'p4' }], ['headache tablet', 'task', {}], ['took iron', 'pill', { id: 'p2' }], ['head shower', 'hair', {}], ['read', 'habit', { id: 'read' }],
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
  for (let k = 4; k < 14; k++) S.days[add(T, -k)].habits.push('h3'); assert.equal(streak(S, 'read', T).now, 12); assert.equal(streak(S, 'h3', T).now, 0); assert.equal(streak(S, 'h3', T).best, 10);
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
import { workdayOf, datesIn, fill, replan, nextDate, rule } from '../js/repeat.js'; import { real } from '../js/sample.js';
test('what repeats', () => {
  assert.deepEqual([workdayOf('2027-01', 16), workdayOf('2027-02', 30), workdayOf('2027-01', 31), workdayOf('2027-05', 1), workdayOf('2027-08', 1)], ['2027-01-15', '2027-02-26', '2027-01-29', '2027-05-03', '2027-08-02']);
  const s = blank(T), letter = { id: 'n', name: 'Letter', kind: 'month', since: T, steps: [{ id: 'a', text: 'Ask', day: 16 }, { id: 'b', text: 'Write', day: 25 }] }, mail = { id: 'm', name: 'Mail', kind: 'week', since: T, days: [2, 4], every: 2, from: '2026-12-29' }; s.repeats = [letter, mail];
  assert.equal(rule(mail), 'Tuesday and Thursday, every other week'); assert.equal(rule(letter), '16th and 25th, every month'); assert.deepEqual(datesIn(mail, '2027-01').map(x => x.date), ['2027-01-12', '2027-01-14', '2027-01-26', '2027-01-28']);
  assert.equal(fill(s, T), true); assert.deepEqual(s.tasks.map(t => t.date).sort(), ['2026-12-25', '2026-12-29', '2026-12-31', '2027-01-12', '2027-01-14', '2027-01-15', '2027-01-25', '2027-01-26', '2027-01-28']);
  assert.equal(fill(s, T), false); s.tasks = s.tasks.filter(t => t.id !== 'm:2027-01-12'); fill(s, '2027-01-02'); assert.ok(!s.tasks.some(t => t.id === 'm:2027-01-12')); // deleted stays deleted
  s.tasks.find(t => t.id === 'm:2026-12-29').done = '2026-12-29'; mail.days = [3]; mail.name = 'Post'; replan(s, 'm', '2026-12-30');
  assert.deepEqual(s.tasks.filter(t => t.rep === 'm').map(t => t.date).sort(), ['2026-12-29', '2026-12-30', '2027-01-13', '2027-01-27']); assert.ok(s.projects.some(p => p.name === 'Post, January')); assert.equal(nextDate(mail, '2027-01-14'), '2027-01-27');
  const y = blank('2027-01-01'); y.repeats = [{ ...letter, since: T }, { ...mail, days: [2, 4] }]; for (let i = 0; i < 365; i++) fill(y, new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10));
  assert.equal(new Set(y.tasks.map(t => t.id)).size, y.tasks.length); assert.ok(y.tasks.every(t => { const w = new Date(t.date).getUTCDay(); return w > 0 && w < 6; })); assert.equal(y.projects.filter(p => p.rep === 'n').length, 13);
});
test('clearing made-up days keeps what is real', () => { const s = sample(T); s.tasks.push({ id: 'abc', text: 'Mine', project: 'j1', date: T }); const r = real(s); assert.deepEqual(r.tasks.map(t => [t.id, t.project]), [['abc', null]]); assert.equal(r.projects.length, 0); });

import { finishJob, reopenJob, makeMain, jobOf, off, holds } from '../js/jobs.js'; import { todayTasks } from '../js/logic.js';
test('jobs: a main one, and freelance that can finish and come back', () => {
  const s = sample(T); s.tasks.push({ id: 'x1', text: 'Call them', cal: 'work', job: 'w1', date: T, done: null, ord: 99 }, { id: 'x2', text: 'Loose', cal: 'work', date: T, done: null, ord: 98 });
  s.repeats.push({ id: 'rx', name: 'Report', kind: 'month', job: 'w1', since: T, steps: [{ id: 'a', text: 'Write it', day: 28 }] }); const ids = l => l.map(t => t.id);
  assert.equal(jobOf(s, { cal: 'work' }).id, 'main'); assert.ok(ids(workDay(s, T, 'w1').tasks).includes('t1')); assert.ok(!ids(workDay(s, T, 'main').tasks).includes('x1'));
  assert.equal(parse('#studio send bill', s, T).job, 'main'); assert.equal(parse('tea company call tomorrow', s, T).job, 'w1'); assert.ok(holds(s, 'w1'));
  finishJob(s, 'w1', T); assert.ok(!ids(todayTasks(s, T)).includes('x1')); assert.ok(!ids(workDay(s, T).tasks).includes('t1')); assert.ok(!coming(s, T).some(x => x.id === 'j1')); fill(s, T); assert.ok(!s.tasks.some(t => t.rep === 'rx'));
  assert.equal(parse('tea company call tomorrow', s, T).job, undefined);
  reopenJob(s, 'w1', T); fill(s, T); assert.ok(ids(todayTasks(s, T)).includes('x1')); assert.equal(jobOf(s, s.projects.find(p => p.rep === 'rx')).id, 'w1');
  makeMain(s, 'w1'); assert.equal(jobOf(s, s.tasks.find(t => t.id === 'x2')).id, 'main'); assert.equal(jobOf(s, { cal: 'work' }).id, 'w1'); // old work stays where it was
  finishJob(s, 'w1', T); assert.ok(s.jobs.find(j => j.id === 'main').main); assert.ok(off(s, s.tasks.find(t => t.id === 'x1')));
});

test('skin routines: now and then steps never hold it up, and old days keep their own count', () => {
  const s = blank(T), day = s.days[T] = {}; s.care.pm = [{ id: 'a', name: 'Cleanser' }, { id: 'b', name: 'Cream' }, { id: 'c', name: 'Face pack', loose: true }];
  setCare(day, s.care.pm, 'pm', ['a']); assert.deepEqual([care(s, T, 'pm', T).n, care(s, T, 'pm', T).all], [1, false]);
  setCare(day, s.care.pm, 'pm', ['a', 'b']); assert.equal(care(s, T, 'pm', T).all, true); assert.equal(care(s, T, 'am', T).all, false);
  s.care.pm.push({ id: 'd', name: 'Lip balm' }); assert.equal(care(s, T, 'pm', T).all, false); assert.equal(care(s, T, 'pm', '2026-12-26').all, true);
  setCare(day, s.care.pm, 'pm', []); assert.equal(day.care.pm, undefined);
});
test('a routine ticked for an earlier day keeps that day’s own steps', () => {
  const s = blank(T), sun = '2026-12-20', mon = '2026-12-21'; s.care.pm = [{ id: 'a', name: 'Cleanser' }, { id: 'b', name: 'Face mask', how: 6 }]; s.days[sun] = {}; s.days[mon] = {};
  setCare(s.days[sun], s.care.pm, 'pm', ['a'], sun); setCare(s.days[mon], s.care.pm, 'pm', ['a'], mon);
  assert.deepEqual([care(s, sun, 'pm', T).n, care(s, sun, 'pm', T).of, care(s, sun, 'pm', T).all], [1, 2, false]); assert.equal(care(s, mon, 'pm', T).all, true); assert.equal(s.days[T]?.care?.pm, undefined);
});
test('logging a head shower for an earlier day keeps the count right, and serum and straightening never move it', () => {
  const s = blank(T); s.hair.log = ['2026-12-25']; s.hair.log = flipDay(s.hair.log, '2026-12-22'); assert.equal(hair(s, T).due, '2026-12-28');
  s.hair.iron = flipDay(s.hair.iron, '2026-12-27'); s.parlour.hair = ['2026-12-27']; assert.equal(hair(s, '2026-12-27').due, '2026-12-28');
  s.hair.log = flipDay(s.hair.log, '2026-12-25'); assert.equal(hair(s, T).due, '2026-12-25');
  s.settings.hair = 4; assert.equal(hair(s, T).due, '2026-12-26');
});
test('quick add for self-care', () => {
  assert.deepEqual([p('hair serum').to, p('hair serum yesterday').date, p('straightened my hair').to, p('straightened hair yesterday').date], ['serum', '2026-12-24', 'iron', '2026-12-24']);
  assert.deepEqual(p('got a facial and a manicure on 20 nov').kinds, ['facial', 'mani']); assert.equal(p('got a facial and a manicure on 20 nov').date, '2026-11-20'); assert.equal(p('pedicure done').to, 'parlour'); assert.equal(p('haircut yesterday').kinds[0], 'hair');
  assert.equal(p('facial tue 4pm').to, 'event'); assert.equal(p('facial tomorrow').to, 'event'); assert.equal(p('haircut sat 11am').to, 'event'); assert.equal(p('buy hair serum').to === 'serum', false);
  assert.deepEqual([p('morning skin done').part, p('evening skincare').to, p('night routine').part], ['am', 'care', 'pm']); assert.equal(p('head shower yesterday').to, 'hair');
});
test('taking a head shower back takes its serum too', () => {
  const s = blank(T); wash(s, T); s.hair.serum = [T]; assert.equal(hair(s, T).due, '2026-12-28'); wash(s, T); assert.deepEqual([s.hair.log, s.hair.serum], [[], []]);
});
test('make-up cleaner only counts on make-up days, and lip balm counts through the day', () => {
  const s = blank(T), day = s.days[T] = {}; s.care.pm = [{ id: 'a', name: 'Face wash' }, { id: 'b', name: 'Make-up cleaner', how: 'makeup' }, { id: 'c', name: 'Lip balm', how: 'many' }]; s.care.am = [{ id: 'd', name: 'Lip balm', how: 'many' }];
  setCare(day, s.care.pm, 'pm', ['a']); assert.equal(care(s, T, 'pm', T).of, 2); setMakeup(s, day, true); assert.equal(care(s, T, 'pm', T).of, 3); setCare(day, s.care.pm, 'pm', ['a', 'b']); setMakeup(s, day, false); assert.deepEqual(care(s, T, 'pm', T).ids, ['a']);
  again(s, day, s.care.am[0], 1, 'am'); again(s, day, s.care.pm[2], 1, 'pm'); assert.equal(timesOf(day, s.care.am[0]), 2); assert.equal(care(s, T, 'pm', T).all, true); assert.equal(care(s, T, 'am', T).all, true);
  again(s, day, s.care.am[0], -1, 'am'); again(s, day, s.care.am[0], -1, 'am'); assert.equal(care(s, T, 'am', T).n + care(s, T, 'pm', T).n, 1);
});
test('the period log guesses only from real gaps', () => {
  const s = blank(T); assert.equal(cycle(s, T).last, null); s.period = [{ id: 'x', start: '2026-12-23', end: null }]; let c = cycle(s, T); assert.deepEqual([c.on, c.day, c.due], [true, 3, null]);
  assert.equal(cycle(s, '2027-01-04').forgot, true); s.period.unshift({ id: 'w', start: '2026-11-24', end: '2026-11-28' }, { id: 'v', start: '2026-10-27', end: '2026-10-30' }); c = cycle(s, T); assert.deepEqual([c.len, c.due], [29, '2027-01-21']); // 28 and 29 days, so 28.5
  assert.deepEqual(['2026-11-28', '2026-11-29', '2026-12-25', '2026-12-26'].map(d => bleeds(s, d, T)), [true, false, true, false]);
  assert.deepEqual([p('period started').to, p('period started yesterday').date, p('period ended').end, p('my period').to], ['period', '2026-12-24', true, 'period']);
});

import { drink, undrink, litres, others, dose, dueToday, mixed, taken } from '../js/logic.js';
test('drinks: only water fills the glass', () => {
  const d = { water: 0 }; drink(d, { id: 'a', name: 'Water', ml: 1200, water: true }, 5); drink(d, { id: 'b', name: 'Coffee', ml: 100 }, 6); drink(d, { id: 'b', name: 'Coffee', ml: 100 }, 7);
  assert.equal(d.water, 1200); assert.equal(others(d), 'coffee 200 ml'); assert.deepEqual([litres(250), litres(1200), litres(1000)], ['250 ml', '1.2 L', '1 L']); undrink(d); undrink(d); undrink(d); assert.deepEqual([d.water, d.sips.length], [0, 0]);
});
test('medicine: weekly, on hold, only when needed', () => {
  const d3 = { id: 'x', name: 'Weekly', how: 6, from: '2026-12-27' }, hold = { id: 'h', name: 'Later', how: 'hold' }, a = { id: 'a', name: 'A', how: 'need', when: 'Ibuprofen, paracetamol' }, b = { id: 'b', name: 'B', how: 'need', when: 'Paracetamol' }, s = { pills: [d3, hold, a, b], days: {} };
  assert.deepEqual([dose(s, d3, '2026-12-25').next, dose(s, d3, '2026-12-25').missed, dose(s, d3, '2026-12-27').due], ['2026-12-27', null, true]); assert.equal(dose(s, d3, '2026-12-29').missed, '2026-12-27'); assert.equal(dose(s, d3, '2026-12-29').next, '2027-01-03');
  s.days['2026-12-28'] = { pills: { x: 600 } }; assert.equal(dose(s, d3, '2026-12-29').missed, null); assert.equal(dueToday(s, '2026-12-25').length, 0); assert.deepEqual(dueToday(s, '2027-01-03').map(p => p.id), ['x']);
  s.days['2026-12-29'] = { pills: {}, took: [{ id: 'a', name: 'A', at: 600 }] }; assert.equal(mixed(s, '2026-12-29'), null); s.days['2026-12-29'].took.push({ id: 'b', name: 'B', at: 700 }); assert.deepEqual(mixed(s, '2026-12-29'), { what: 'paracetamol', n: 2 }); assert.equal(taken(s, '2026-12-30')[0].id, 'b');
});

import { skip, needed as must } from '../js/logic.js';
test('care: weekday steps, skipping a day', () => {
  const s = { care: { am: [{ id: 'a', name: 'Brush' }, { id: 'b', name: 'Bath', how: 'skip' }, { id: 'c', name: 'Mask', how: 6 }], pm: [] }, days: {} }, sun = '2026-12-27', fri = '2026-12-25';
  assert.deepEqual([must(s.care.am, {}, fri).length, must(s.care.am, {}, sun).length], [2, 3]); const day = s.days[fri] = {}; setCare(day, s.care.am, 'am', ['a'], fri); assert.equal(care(s, fri, 'am', fri).all, false);
  skip(s, fri, day, 'am', 'b', true); assert.equal(care(s, fri, 'am', fri).all, true); assert.equal(day.care.am.of, 1); skip(s, fri, day, 'am', 'b', false); assert.equal(care(s, fri, 'am', fri).all, false); assert.equal(day.skip, undefined);
});

import { slips, tracked } from '../js/logic.js';
test('slips: only past days, only once tracking began', () => {
  const s = { settings: { goal: 2000 }, care: { am: [{ id: 'a', name: 'Brush' }], pm: [{ id: 'b', name: 'Brush teeth' }, { id: 'c', name: 'Face wash' }] }, days: { '2026-12-01': { water: 900, care: {}, fake: true }, '2026-12-25': { water: 2000, care: { am: { ids: ['a'] }, pm: { ids: ['c'] } } }, '2026-12-27': { water: 1999, care: { am: { ids: ['a'] }, pm: { ids: ['b'] } } } } }, T = '2026-12-28', f = d => { const x = slips(s, d, T); return [x.water, x.brush.join()]; };
  assert.deepEqual(tracked(s), { water: '2026-12-25', brush: '2026-12-25' }); assert.deepEqual(f('2026-12-01'), [false, '']); assert.deepEqual(f('2026-12-24'), [false, '']); assert.deepEqual(f('2026-12-25'), [false, 'pm']);
  assert.deepEqual(f('2026-12-26'), [true, 'am,pm']); assert.deepEqual(f('2026-12-27'), [true, '']); assert.deepEqual(f(T), [false, '']); s.care.am = []; assert.deepEqual(f('2026-12-26'), [true, 'pm']);
});
import { stream } from '../js/stream.js';
test('the period line joins up from one day to the next', () => {
  const ends = h => { const p = h.match(/M([^z]+)z/)[1].split('L'), at = x => p.filter(q => q.startsWith(`${x} `)).map(q => q.split(' ')[1]).join(); return [at(0), at(40)]; };
  assert.equal(ends(stream([{ flow: 3 }], 1, 2))[1], ends(stream([{ flow: 2 }], 3, 0))[0]); assert.equal(ends(stream([{ flow: 0, first: true }], 0, 3))[1], ends(stream([{ flow: 3, last: true }], 0, 0))[0]);
});
import { layers } from '../js/logic.js';
test('the big glass: other drinks lie where they came, and it is full when the water is done', () => {
  const g = layers({ water: 750, sips: [{ name: 'Water', ml: 250, water: true }, { name: 'Coffee', ml: 100 }, { name: 'Water', ml: 250, water: true }] }, 2000);
  assert.deepEqual(g, { all: 850, holds: 2100, others: [{ name: 'Coffee', from: 500, to: 600 }] }); // 250 ml came before drinks were kept one by one
  const f = layers({ water: 2000, sips: [{ name: 'Juice', ml: 210 }] }, 2000); assert.equal(f.all, f.holds); assert.deepEqual(layers({ water: 0 }, 2000).others, []);
});

import { dayAt, daysOff } from '../js/repeat.js';
test('repeats: working days, spans, and weeks that start fresh each month', () => {
  const offs = new Set(['2027-01-01', '2027-01-15', '2027-01-26']); assert.deepEqual(['first', 'mid', 'end-2', 'end-1', 'end'].map(k => dayAt('2027-01', k, offs)), ['2027-01-04', '2027-01-14', '2027-01-27', '2027-01-28', '2027-01-29']);
  assert.deepEqual([dayAt('2027-05', 'mid'), dayAt('2027-08', 'mid')], ['2027-05-14', '2027-08-16']); // a Saturday and a Sunday
  const m = { id: 'm', name: 'M', kind: 'week', days: [4, 2], every: 2, from: '2026-12-01', anew: true, make: true, by: 'HR' }, of = x => datesIn(m, x, offs).filter(x => x.make).map(x => +x.date.slice(8));
  assert.deepEqual([of('2026-12'), of('2027-01'), of('2027-02'), of('2027-03')], [[1, 3, 15, 17, 29, 31], [5, 7, 19, 21, 28], [2, 4, 16, 18, 25], [2, 4, 16, 18, 30]]); assert.equal(datesIn(m, '2027-01', offs)[1].by, 'HR');
  const l = { id: 'l', name: 'L', kind: 'month', steps: [{ id: 'a', text: 'A', day: 'mid' }, { id: 'b', text: 'B', from: 'mid', day: 'end-2' }] }; assert.deepEqual(datesIn(l, '2027-01', offs).map(x => [x.from, x.date]), [[undefined, '2027-01-14'], ['2027-01-14', '2027-01-27']]); assert.equal(rule(l), 'Middle of the month and third last working day, every month');
  assert.deepEqual([...daysOff({ events: [{ title: 'Holi', look: 'holiday', cal: 'work', date: '2027-03-22' }, { title: 'Wedding leave', look: 'wedding', cal: 'work', date: '2027-04-19', until: '2027-04-20' }, { title: 'My boss is out', look: 'away', cal: 'work', date: '2027-04-01' }] })], ['2027-03-22', '2027-04-19', '2027-04-20']);
});

import { bringIn, vital, setFit, week } from '../js/fit.js'; import { reader, readHealth } from '../js/health.js'; import { deflateRawSync } from 'node:zlib';
const rec = (type, a, b, v, u, src = 'iPhone') => `<Record type="${type}" sourceName="${src}" device="&lt;&lt;HKDevice: 0x1&gt;, name:iPhone&gt;" unit="${u}" startDate="${a} +0530" endDate="${b} +0530" value="${v}"/>`, Qt = x => 'HKQuantityTypeIdentifier' + x;
const XML = `<?xml version="1.0"?><!DOCTYPE HealthData [\n<!ELEMENT HealthData (Record)>\n]><HealthData locale="en_IN">${[
  rec(Qt('StepCount'), '2026-12-24 08:00:00', '2026-12-24 08:20:00', 2000, 'count'), rec(Qt('StepCount'), '2026-12-24 08:01:00', '2026-12-24 08:21:00', 2200, 'count', 'Watch'), rec(Qt('StepCount'), '2026-12-24 18:00:00', '2026-12-24 18:10:00', 900, 'count'), rec(Qt('StepCount'), '2026-12-24 23:30:00', '2026-12-25 00:30:00', 100, 'count'),
  rec(Qt('StepCount'), '2020-01-01 08:00:00', '2020-01-01 08:20:00', 5000, 'count'), rec(Qt('DistanceWalkingRunning'), '2026-12-24 08:00:00', '2026-12-24 08:20:00', 1, 'mi'), rec(Qt('FlightsClimbed'), '2026-12-24 08:00:00', '2026-12-24 08:20:00', 3, 'count'),
  rec(Qt('RestingHeartRate'), '2026-12-24 00:00:00', '2026-12-24 23:00:00', 61, 'count/min'), rec(Qt('HeartRate'), '2026-12-24 09:00:00', '2026-12-24 09:00:00', 131, 'count/min'), rec(Qt('OxygenSaturation'), '2026-12-24 03:00:00', '2026-12-24 03:00:00', 0.97, '%'), rec(Qt('BodyTemperature'), '2026-12-24 03:00:00', '2026-12-24 03:00:00', 98.6, 'degF'), rec(Qt('RespiratoryRate'), '2026-12-24 03:00:00', '2026-12-24 03:00:00', 14.5, 'count/min'),
  ...[['InBed', '2026-12-23 22:30:00', '2026-12-24 07:00:00'], ['AsleepCore', '2026-12-23 23:00:00', '2026-12-24 03:00:00'], ['Awake', '2026-12-24 03:00:00', '2026-12-24 03:10:00'], ['AsleepREM', '2026-12-24 03:10:00', '2026-12-24 06:10:00'], ['AsleepUnspecified', '2026-12-24 02:00:00', '2026-12-24 04:00:00']].map(([v, a, b]) => rec('HKCategoryTypeIdentifierSleepAnalysis', a, b, 'HKCategoryValueSleepAnalysis' + v, '')),
].join('\n')}<Workout workoutActivityType="HKWorkoutActivityTypeWalking" duration="30.4" durationUnit="min" startDate="2026-12-24 08:00:00 +0530" endDate="2026-12-24 08:31:00 +0530"><MetadataEntry key="HKIndoorWorkout" value="1"/><WorkoutStatistics type="HKQuantityTypeIdentifierDistanceWalkingRunning" sum="2.1" unit="km"/></Workout><Workout workoutActivityType="HKWorkoutActivityTypeTraditionalStrengthTraining" duration="45" durationUnit="min" startDate="2026-12-24 19:00:00 +0530" endDate="2026-12-24 19:45:00 +0530"/><ActivitySummary dateComponents="2026-12-24" appleStandHours="9" appleStandHoursGoal="12"/></HealthData>`;
const WANT = { steps: 3150, km: 1.61, flights: 3, hr: 61, breath: 14.5, temp: 37, o2: 97, stand: 9, lo: 131, hi: 131, sleep: 430 };
function zip(files) { const parts = [], dir = []; let at = 0; for (const [name, text] of files) { const nm = Buffer.from(name), raw = Buffer.from(text), z = deflateRawSync(raw), h = Buffer.alloc(30), c = Buffer.alloc(46); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(8, 8); h.writeUInt16LE(nm.length, 26); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(z.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(nm.length, 28); c.writeUInt32LE(at, 42); parts.push(h, nm, z); dir.push(c, nm); at += 30 + nm.length + z.length; } const d = Buffer.concat(dir), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt32LE(d.length, 12); e.writeUInt32LE(at, 16); return new Blob([...parts, d, e]); }
test('the iPhone file: two devices are not counted twice, a night belongs to the morning, old days are left out', async () => {
  const r = reader('2026-01-01'); for (let i = 0; i < XML.length; i += 37) r.text(XML.slice(i, i + 37)); const x = r.done(); // cut in awkward places
  assert.deepEqual(x.days['2026-12-24'], WANT); assert.deepEqual(x.days['2026-12-25'], { steps: 50 }); assert.equal(Object.keys(x.days).length, 2);
  assert.deepEqual(x.moves.map(m => [m.kind, m.min, m.km, m.date, m.start]), [['iwalk', 30, 2.1, '2026-12-24', 480], ['lift', 45, undefined, '2026-12-24', 1140]]);
  const big = '<ClinicalDocument>' + 'x'.repeat(50) + '</ClinicalDocument>', z = await readHealth(zip([['apple_health_export/export_cda.xml', big.repeat(400)], ['apple_health_export/exportación.xml', XML]]), '2026-01-01'); assert.deepEqual(z.days['2026-12-24'], WANT);
  assert.deepEqual((await readHealth(new Blob([XML]), '2026-01-01')).days['2026-12-24'], WANT);
  await assert.rejects(readHealth(new Blob(['hello there']), '2026-01-01'), /not health/); await assert.rejects(readHealth(zip([['a.txt', 'x']]), '2026-01-01'), /empty/); await assert.rejects(readHealth(new Blob([XML]), '2027-01-01'), /nothing/);
});
test('the iPhone file goes in once, and typed numbers are safe', () => {
  const s = blank(T), f = () => ({ days: { '2026-12-24': { ...WANT }, '2027-01-03': { steps: 9 } }, moves: [{ id: 'h-1', date: '2026-12-24', kind: 'iwalk', min: 30, start: 480 }] });
  setFit(s, '2026-12-24', 'steps', 5000); setFit(s, '2026-12-24', 'km', 1); setFit(s, '2026-12-24', 'hr', 70); s.moves.push({ id: 'abc', date: '2026-12-24', kind: 'iwalk', min: 32 });
  bringIn(s, f(), T); const once = JSON.stringify(s); bringIn(s, f(), T); assert.equal(JSON.stringify(s), once);
  const d = s.fit['2026-12-24']; assert.deepEqual([d.steps, d.km, d.hr, d.o2, s.days['2026-12-24'].sleep, s.moves.length, s.fit['2027-01-03']], [5000, 1.61, 70, 97, 430, 1, undefined]);
  s.days['2026-12-24'].sleep = 400; const g = f(); g.days['2026-12-24'].o2 = 96; g.days['2026-12-24'].sleep = 440; bringIn(s, g, T); assert.deepEqual([d.o2, s.days['2026-12-24'].sleep], [96, 400]);
  assert.equal(vital(s, 'o2', T).usual, null); assert.equal(week(s, T)[5].steps, 5000); assert.deepEqual(tracked(s), { water: null, brush: null }); // the phone's nights don't make missed days
});
test('quick add for Fitness, and nothing else gets caught', () => {
  const q = s => { const x = p(s); return x.to === 'fit' ? [x.key, x.val, x.date] : x.to === 'move' ? [x.kind, x.min, x.km, x.date] : x.to; };
  assert.deepEqual(['6,000 steps', 'walked 4.2 km yesterday', '5 flights', 'heart rate 72', 'temp 98.6', 'oxygen 98%', 'stood 9 hours', 'breathing 15'].map(q), [['steps', 6000, undefined], ['km', 4.2, '2026-12-24'], ['flights', 5, undefined], ['hr', 72, undefined], ['temp', 37, undefined], ['o2', 98, undefined], ['stand', 9, undefined], ['breath', 15, undefined]]);
  assert.deepEqual(['45 min cycling', 'indoor walk 20 mins 1.5 km', 'worked out for 1.5 hours yesterday', 'walked for 30 minutes', '1 hour yoga'].map(q), [['cycle', 45, undefined, undefined], ['iwalk', 20, 1.5, undefined], ['lift', 90, undefined, '2026-12-24'], ['walk', 30, undefined, undefined], ['yoga', 60, undefined, undefined]]);
  assert.deepEqual(['yoga at 7am', 'coffee 250', 'flight tomorrow 6am', 'walk 30', 'gym 1500', '2 glasses'].map(s => p(s).to), ['event', 'money', 'event', 'money', 'money', 'water']);
});
test('the notebook finds, sorts and keeps every note', () => {
  const s = sample(T); assert.equal(findNotes(s, null)[0].id, 'j1'); assert.deepEqual(findNotes(s, 'ideas').map(n => n.id), ['j3']); assert.deepEqual(findNotes(s, 'ideas', 'COFFEE bookshop').map(n => n.id), ['j1']); assert.equal(findNotes(s, null, 'coffee zebra').length, 0);
  assert.equal(headOf({ title: '', text: '\nFirst line\nSecond' }), 'First line'); assert.equal(restOf({ title: '', text: 'First line\nSecond' }), 'Second');
  const k = s.notes.length; setSecs(s, [{ id: 'work', name: 'Studio' }]); assert.equal(s.notes.length, k); assert.ok(s.notes.every(n => n.sec === 'work')); setSecs(s, []); assert.equal(s.secs.length, 1);
});
test('the pinboard shares its tasks with the lists', () => {
  const s = sample(T), ids = (tab, who = 'all') => board(s, tab, who, T).list.map(x => x.id); assert.ok(ids('pins').includes('t2')); assert.ok(!ids('pins').includes('s4')); assert.ok(ids('all').includes('s4')); assert.ok(ids('done').includes('s5')); assert.ok(!ids('pins', 'work').includes('t2'));
  s.tasks.find(t => t.id === 't2').done = T; assert.ok(!ids('pins').includes('t2')); assert.ok(ids('done').includes('t2'));
  arrange(s, ['s:s3', 's:s1', 's:s2']); assert.deepEqual(ids('pins').slice(0, 3), ['s3', 's1', 's2']); s.tasks.push({ id: 'far', text: 'Later', date: '2027-03-01', cal: 'home', done: null }); assert.ok(!ids('all').includes('far')); assert.ok(board(s, 'all', 'all', T, true).list.some(x => x.id === 'far'));
});
test('quick add for the notebook and the pinboard', () => {
  assert.deepEqual([p('note: ask about paint 250').to, p('note: ask about paint 250').sec], ['note', 'personal']); assert.equal(p('idea: paper lamp').sec, 'ideas'); assert.deepEqual([p('note: call back #rel').sec, p('note: call back #rel').text], ['relations', 'Call back']);
  assert.deepEqual([p('pin: gate code 4512').to, p('pin: gate code 4512').text], ['sticky', 'Gate code 4512']); assert.equal(p('buy notebook').to, p('buy pencils').to);
});
import { kindOf } from '../js/vessel.js';
test('shelf drawings for things that sound alike', () => assert.deepEqual(['Underarm roll-on', 'Deodorant', 'Under eye cream', 'Upper lip hair', 'Lip balm'].map(name => kindOf({ name })), ['roll', 'roll', 'tube', 'razor', 'stick']));
import { shelfOf, newBook, setState, datesOf, readHabit, lines, findBook, setPage, through } from '../js/shelf.js'; import { spread as onDays, shift as moveIt } from '../js/cal.js';
test('the library: states, days on the calendar, saved lines', () => {
  const s = sample(T); assert.deepEqual(shelfOf(s, 'now').map(b => b.id), ['r1', 'r2']); assert.equal(shelfOf(s, 'done')[0].id, 'r7'); assert.equal(shelfOf(s, 'next')[0].id, 'r3'); assert.deepEqual(shelfOf(s, 'next', 'leela').map(b => b.id), ['r5']);
  const pg = newBook('y', { title: 'Pages' }, T); assert.equal(through(pg), 0); setPage(pg, 'pages', '200'); setPage(pg, 'page', '50'); assert.equal(through(pg), .25); setPage(pg, 'page', '900'); assert.equal(pg.page, 200); setPage(pg, 'pages', '100'); assert.equal(pg.pages, 200); setPage(pg, 'page', ''); assert.equal(pg.page, null);
  const b = newBook('x', { title: 'New', from: '2027-01-04' }, T); s.books.push(b); assert.equal(datesOf(b)[0].title, 'Start New'); const on = d => onDays(s, d, d, T).get(d).filter(x => x.kind === 'book' && / New$/.test(x.title)).map(x => x.title);
  assert.deepEqual(on('2027-01-04'), ['Start New']); moveIt(s, 'book', 'x:from', '2027-01-04', '2027-01-06'); assert.equal(b.from, '2027-01-06'); assert.ok(coming(s, T).some(x => x.kind === 'book' && x.title === 'Start New')); setState(b, 'now', T); assert.equal(b.began, T); assert.deepEqual(on('2027-01-06'), []); setState(b, 'done', '2027-01-20'); assert.deepEqual([b.began, b.ended], [T, '2027-01-20']); assert.deepEqual(on('2027-01-20'), ['Finished New']); setState(b, 'next', T); assert.equal(b.ended, null);
  assert.equal(readHabit(s).id, 'read'); assert.equal(lines(s)[0].book.id, 'r1'); assert.equal(findBook(s, 'lamplighter').id, 'r1'); assert.equal(findBook(s, 'the paper harbour').id, 'r5');
});
test('quick add for the library', () => {
  const q = s => { const x = p(s); return [x.to, x.title, x.by, x.state, x.id]; };
  assert.deepEqual(q('book: Night Trains by Ada Bell'), ['book', 'Night Trains', 'Ada Bell', 'next', undefined]); assert.deepEqual(q('finished reading small hours').slice(0, 2), ['book', 'Small Hours']); assert.equal(p('finished reading small hours').id, 'r3'); assert.equal(p('started reading Dust').state, 'now'); assert.deepEqual([p('quote: the sea waits').to, p('quote: the sea waits').id], ['line', 'r2']);
  assert.equal(p('I read today').to, 'habit'); assert.equal(p('read the contract').to, 'task'); assert.equal(p('book flights').to, 'task');
});

import * as F from '../js/food.js';
test('food: a planned dish sends only what is missing to the groceries', () => {
  const S = blank(T); let k = 0; const uid = () => `x${++k}`; S.dishes.push({ id: 'd', name: 'Khichdi', slots: ['pm'], items: ['Rice', 'Moong dal', 'Salt', 'Peas'] }); S.buy.push({ id: 'a', text: '1 kg rice', done: null }, { id: 'b', text: 'Peas', done: '2026-12-23' });
  const r = F.plan(S, { date: '2026-12-26', slot: 'pm', dish: 'd' }, T, uid); assert.deepEqual(r.added, ['Moong dal']); assert.equal(F.forWhat(S, S.buy.at(-1), T), 'Khichdi, tomorrow');
  const r2 = F.plan(S, { date: '2026-12-27', slot: 'pm', dish: 'd' }, T, uid); assert.deepEqual(r2.added, []); F.unplan(S, r.meal.id); assert.equal(S.buy.length, 3); F.unplan(S, r2.meal.id); assert.deepEqual(S.buy.map(b => b.text), ['1 kg rice', 'Peas']);
  assert.deepEqual(F.plan(S, { date: '2026-12-20', slot: 'pm', dish: 'd' }, T, uid).added, []);
});
test('food: the same thing by another name, and its aisle', () => {
  assert.equal(F.keyOf('2 kg Onions'), F.keyOf('onion')); assert.equal(F.keyOf('Tomatoes'), F.keyOf('tomato 500 g')); assert.notEqual(F.keyOf('Rice'), F.keyOf('Moong dal'));
  assert.deepEqual(['Milk', 'Green chillies', 'Garam masala', 'Moong dal', 'Bananas', 'Coconut oil', 'Peanut butter', 'Batteries', 'Eggs', 'Lemons'].map(F.aisleOf), ['dairy', 'veg', 'spice', 'grain', 'fruit', 'spice', 'snack', 'else', 'dairy', 'veg']);
});
test('shopping: prices, links and quick add', () => {
  assert.deepEqual(F.priced('Desk lamp ₹4,200'), { text: 'Desk lamp', price: 4200 }); assert.deepEqual(F.priced('Bulbs'), { text: 'Bulbs', price: null }); assert.equal(F.webLink('javascript:alert(1)'), ''); assert.equal(F.webLink('ikea.com/lamp'), 'https://ikea.com/lamp');
  for (const [line, want] of [['dinner: pasta tomorrow', { to: 'meal', slot: 'pm', date: '2026-12-26', text: 'Pasta', dish: 'f8' }], ['rajma chawal for lunch on tuesday', { to: 'meal', slot: 'noon', date: '2026-12-29', dish: 'f4' }], ['want: desk lamp 4200', { to: 'shop', kind: 'want', text: 'Desk lamp', price: 4200 }], ['shopping: bulbs', { to: 'shop', kind: 'home', text: 'Bulbs' }], ['groceries: ragi, milk', { to: 'buy', items: ['Ragi', 'Milk'] }], ['dinner with Meera friday', { to: 'event' }], ['want to read Small Hours', { to: 'book' }], ['book table for dinner', { to: 'task' }]]) { const got = p(line); for (const k in want) assert.deepEqual(got[k], want[k], `${line}: ${k}`); }
});

test('tv and movies: tickets and titles stay in step', () => {
  const s = blank(T); let k = 0; const id = () => `n${++k}`; s.events.push({ id: 'x1', title: 'Harbour', date: '2026-12-18', look: 'ticket', cal: 'home', note: 'With Tara', stars: 4 }, { id: 'x2', title: 'Rock concert', date: '2026-12-10', look: 'ticket', cal: 'home' });
  assert.ok(sync(s, T)); assert.ok(!sync(s, T)); assert.deepEqual(s.shows.map(x => [x.title, x.state, x.ended, x.rate]), [['Harbour', 'done', '2026-12-18', 4]]);
  s.shows.push(newTitle('a', { title: 'The Salt Road' })); const a = () => s.shows.find(x => x.id === 'a'); planFor(s, a(), '2026-12-27', id); sync(s, T); assert.deepEqual([a().state, a().from, s.events.at(-1).title], ['next', '2026-12-27', 'The Salt Road']);
  s.events.at(-1).date = '2026-12-28'; sync(s, T); assert.equal(a().from, '2026-12-28'); sync(s, '2026-12-29'); assert.deepEqual([a().state, a().ended], ['done', '2026-12-28']); shelve(s, a()); sync(s, '2026-12-29'); assert.deepEqual([a().state, s.events.length], ['next', 2]);
  s.events.push({ id: 'x3', title: 'Salt road', date: T, look: 'ticket', cal: 'home', seen: true }); sync(s, T); assert.deepEqual([a().state, s.shows.length], ['done', 2]); s.events.pop(); sync(s, T); assert.equal(a().state, 'next');
  s.events = []; sync(s, T); assert.equal(s.shows.length, 1); finish(s, a(), null, id); sync(s, T); assert.deepEqual([a().state, s.events.length], ['done', 0]);
});
test('tv and movies: episodes', () => {
  const s = blank(T), x = newTitle('a', { title: 'Tide', kind: 'show', state: 'now', ep: 5, eps: 8, air: { date: '2026-12-24', ep: 6, gap: 7 } }); s.shows.push(x);
  assert.deepEqual(airs(x).map(a => a.date), ['2026-12-24', '2026-12-31', '2027-01-07']); assert.equal(waiting(x, T), 1); assert.equal(nextAir(x, T).ep, 7); assert.ok(coming(s, T).some(c => c.kind === 'show' && c.date === '2026-12-31'));
  moveShow(x, '7', '2027-01-02'); assert.equal(airs(x)[2].date, '2027-01-09'); assert.equal(showDates(x).length, 3); assert.equal(watched(s, x, 7, T, () => 'z'), false); assert.equal(watched(s, x, 8, T, () => 'z'), true); assert.deepEqual([x.state, x.ended, s.events[0].seen], ['done', T, true]);
});
test('quick add for tv and movies', () => {
  assert.deepEqual((({ to, kind, title, date }) => [to, kind, title, date])(p('movie: Blue Lamp on saturday')), ['watch', 'film', 'Blue Lamp', '2026-12-26']); assert.equal(p('series: Mirror Lake').kind, 'show'); assert.equal(p('started watching cedar').id, 'v8'); assert.deepEqual([p('watched episode 3 of night train to mysore').ep, p('watched paper moons episode 15').id], [3, 'v3']);
  assert.equal(p('watched Dune yesterday').to, 'event'); assert.equal(p('finished watching Small Hours').to, 'event');
});

test('eating out goes on the calendar, and today only shows its own shopping', () => {
  const s = blank(T); let k = 0; const id = () => `o${++k}x`, a = planOut(s, { out: 'dine', place: 'Olive', date: '2026-12-27', start: 1200 }, T, 1000, id); assert.deepEqual([a.text, a.slot, s.events[0].title, s.events[0].start], ['Dinner out, Olive', 'pm', 'Dinner out, Olive', 1200]);
  s.events[0].date = '2026-12-28'; s.events[0].start = 800; assert.ok(syncOuts(s)); assert.ok(!syncOuts(s)); assert.deepEqual([a.date, a.slot], ['2026-12-28', 'noon']); moveMeal(s, a.id, '2026-12-29', 'pm', T, 1000, id); assert.deepEqual([s.events[0].date, s.events[0].start], ['2026-12-29', 1200]);
  planOut(s, { out: 'order', date: T, start: 780 }, T, 1000, id); assert.equal(s.events.length, 1); assert.equal(mealsOn(s, T).length, 1); s.events = []; syncOuts(s); assert.equal(s.meals.length, 1);
  s.meals.push({ id: 'm1', date: T, slot: 'pm' }, { id: 'm2', date: '2026-12-26', slot: 'am' }, { id: 'm3', date: '2026-12-26', slot: 'pm' }); s.buy = [{ id: 1, text: 'a' }, { id: 2, text: 'b', for: ['m1'] }, { id: 3, text: 'c', for: ['m2'] }, { id: 4, text: 'd', for: ['m3'] }, { id: 5, text: 'e', date: '2026-12-27' }, { id: 6, text: 'f', done: T }]; const b = buyToday(s, T); assert.deepEqual([b.now.map(x => x.id), b.later], [[1, 2, 3, 6], 2]);
});
test('quick add for eating out and dated groceries', () => {
  const o = x => (({ to, out, place, date, start, who }) => [to, out, place, date, start, who])(p(x)); assert.deepEqual(o('dinner out at Olive on saturday at 8 with Tara'), ['out', 'dine', 'Olive', '2026-12-26', 1200, 'With Tara']); assert.deepEqual(o('order in pizza tonight').slice(0, 5), ['out', 'order', 'Pizza', T, 1200]); assert.equal(p('party planning meeting tue 4pm').to, 'event'); assert.equal(o('party at Meera’s on 31 dec 9pm')[4], 1260);
  assert.deepEqual([p('milk on sunday').to, p('milk on sunday').date], ['buy', '2026-12-27']); assert.equal(p('milk').date, undefined); assert.equal(p('lunch with Tara saturday 1pm').to, 'event');
});

test('coming soon, my top ten and where to play it', () => {
  const x = (id, v) => ({ id, kind: 'film', title: id, state: 'done', rate: 0, ep: 0, ...v }), S = { shows: [x('a', { rate: 3 }), x('b', { rate: 5 }), x('c'), x('d', { state: 'next', from: '2026-12-30' }), x('e', { kind: 'show', state: 'now', ep: 2, air: { date: '2026-12-20', ep: 2, gap: 7 } }), x('f', { state: 'next' })] };
  assert.deepEqual(soon(S, T).map(y => y.id), ['e', 'd']); assert.deepEqual(soon(S, T, 'film').map(y => y.id), ['d']); assert.deepEqual(topTen(S).map(y => y.id), ['b', 'a']);
  assert.equal(playAt({ title: 'Salt & Road', where: 'On Netflix' }), 'https://www.netflix.com/search?q=Salt%20%26%20Road'); assert.equal(playAt({ title: 'x', where: 'Cinema' }), '');
});

test('earlier seasons, and the part still to come', () => {
  const x = { id: 'a', kind: 'anime', title: 'Moss', state: 'done', season: 3, ep: 12, eps: 12, began: '2026-10-01', ended: T, rate: 0, back: { what: 'Part 2', date: '2027-04-02' } }, S = { shows: [x], events: [] };
  assert.deepEqual(showDates(x).map(d => [d.title, d.date]), [['Moss, part 2', '2027-04-02']]); assert.equal(soon(S, T).length, 1); moveShow(x, 'back', '2027-04-03'); assert.equal(x.back.date, '2027-04-03');
  { const y = newTitle('ah', { kind: 'show', title: 'Ahead', season: 2, eps: 9, ahead: [{ name: 'Season 3', eps: 8 }] }); assert.deepEqual(seasons(y).map(s => s.name), ['Season 2', 'Season 3']); nextSeason(S, y, T); assert.deepEqual([y.season, y.eps, y.ahead], [3, 8, []]); }
  nextSeason(S, x, '2027-04-03'); assert.deepEqual([x.season, x.ep, x.back, x.seen[0].name, x.seen[0].eps], [3, 0, null, 'Season 3, part 1', 12]); nextSeason(S, x, T); assert.equal(x.season, 4); assert.equal(x.seen[1].name, 'Season 3');
  const l = seenFrom('Season 1, 24 episodes\nPrequel, 1 episode\nA film', [{ name: 'Season 1', eps: 20, ended: T }]); assert.deepEqual(l.map(s => [s.name, s.eps, s.ended]), [['Season 1', 24, T], ['Prequel', 1, undefined], ['A film', null, undefined]]); assert.equal(seenText({ seen: l }), 'Season 1, 24 episodes\nPrequel, 1 episode\nA film');
});
test('favourites, the anime shelf, card labels and the list of seasons', () => {
  const T = '2026-12-25', S = { shows: [newTitle('a', { title: 'A', kind: 'anime', state: 'done', rate: 5 }), newTitle('b', { title: 'B', kind: 'anime', state: 'now', season: 3, ep: 9, eps: 12, back: { what: 'Part 2', date: '2027-04-02' }, seen: [{ name: 'Season 1', eps: 24 }] }), newTitle('c', { title: 'C', kind: 'show', state: 'next', season: 2, from: '2027-01-18', auto: true }), newTitle('d', { title: 'D', kind: 'show', state: 'now', ep: 3, eps: 8, air: { date: '2026-12-24', ep: 5, gap: 7 } })] }, [a, b, c, d] = S.shows;
  assert.deepEqual(loved(S), [], 'five stars alone do not make a favourite'); love(c); assert.deepEqual(loved(S), [c]); assert.equal(c.auto, undefined); love(c); assert.deepEqual(loved(S), []); like(c); assert.deepEqual([liked(S), loved(S)], [[c], []], 'a thumb is not a heart');
  assert.deepEqual(anime(S), [b, a]); assert.equal(flag(a, T), null); assert.deepEqual(flag(b, T), ['Part 2', 'Coming Soon']); assert.deepEqual(flag(c, T), ['New Season', 'Coming Soon']); assert.deepEqual(flag(c, '2027-01-18'), ['New Season', 'Watch Now']); assert.deepEqual(flag(d, T), ['2 New Episodes', 'Watch Now']);
  assert.deepEqual(seasons(b).map(s => s.name), ['Season 1', 'Season 3, part 1', 'Part 2']); assert.deepEqual(seasons(newTitle('f', {})), []);
});
test('a film waiting for its release day', () => {
  const T = '2026-12-25', S = blank(T), x = newTitle('a', { title: 'Big One', out: '2027-12-17' }); S.shows.push(x); sync(S, T);
  assert.deepEqual(showDates(x).map(d => [d.which, d.date, d.fresh]), [['out', '2027-12-17', true]]); assert.deepEqual(flag(x, T), ['New Movie', 'Coming Soon']); assert.deepEqual(flag(x, '2027-12-18'), ['New Movie', 'Watch Now']); assert.equal(flag(x, '2028-06-01'), null);
  assert.deepEqual(soon(S, T), [x]); assert.equal(S.events.length, 0, 'no ticket until I pick a day'); moveShow(x, 'out', '2027-12-24'); assert.equal(x.out, '2027-12-24');
  sync(S, '2028-01-05'); assert.equal(x.state, 'next', 'it does not count as watched once it is out');
  const p = parse('movie: Big Two comes out on 17 dec 2027', S, T); assert.deepEqual([p.title, p.date, p.rel], ['Big Two', '2027-12-17', true]); assert.equal(parse('movie: Coming Home on saturday', S, T).rel, undefined);
});
test('calories burned: typed, said and brought in from the phone', async () => {
  const T = '2026-12-25', S = blank(T); assert.deepEqual([parse('burned 20 calories', S, T).key, parse('burnt 161 kcal yesterday', S, T).val], ['kcal', 161]);
  const r = a => `<Record type="HKQuantityTypeIdentifierActiveEnergyBurned" sourceName="Phone" unit="${a}" startDate="2026-12-24 09:00:00 +0530" endDate="2026-12-24 09:10:00 +0530" value="418.4"/>`;
  for (const [u, want] of [['kcal', 418], ['kJ', 100]]) assert.equal((await readHealth(new Blob([`<HealthData>${r(u)}</HealthData>`]), '2026-01-01')).days['2026-12-24'].kcal, want);
});
test('stars on a series, while watching and season by season', () => {
  const T = '2026-12-25', S = blank(T), f = newTitle('f', { title: 'Film' }), w = newTitle('w', { title: 'Wait', kind: 'anime', season: 2, from: '2027-01-18', seen: [{ name: 'Season 1', eps: 8 }] }), n = newTitle('n', { title: 'Now', kind: 'show', state: 'now', ep: 2, eps: 8, began: T }); S.shows.push(f, w, n);
  assert.deepEqual([f, w, n].map(ratable), [null, 0, 'now']); rateIt(S, w, 0, 5); rateIt(S, n, 'now', 4); assert.deepEqual([w, n].map(score), [5, 4]); assert.deepEqual(topTen(S), [w, n]);
  finish(S, n, T, () => 'e1'); assert.equal(S.events[0].stars, 4); nextSeason(S, n, T); assert.equal(n.rate, 0); assert.equal(n.seen[0].rate, 4); assert.equal(score(n), 4); rateIt(S, n, 0, 4); assert.equal(score(n), 0, 'the same star again takes it off');
  assert.equal(seenFrom(seenText(w), w.seen)[0].rate, 5, 'editing keeps them');
});

import { spread } from '../js/cal.js';
import { watchDay, place as spot, passed, toWatch, cinema } from '../js/screen.js';
test('a series I am watching has one card, on the day I last changed it', () => {
  const A = '2026-12-24', T = '2026-12-26', S = blank(T), uid = () => 'fin', x = newTitle('w', { kind: 'show', title: 'Moss', state: 'now', season: 2, ep: 1, eps: 3, began: '2026-12-20', ahead: [{ eps: 8 }] }); S.shows.push(x);
  const cards = () => [...spread(S, '2026-12-14', '2027-01-10', T).values()].flat().filter(c => c.kind === 'show' && c.how || c.kind === 'event').map(c => [c.kind, c.day, c.kind === 'show' ? spot(c.show) : c.title]);
  assert.deepEqual(cards(), [['show', '2026-12-20', 'S02 E01']]); watched(S, x, 2, A, uid); assert.deepEqual(cards(), [['show', A, 'S02 E02']]);
  watched(S, x, 3, A, uid); assert.deepEqual(cards(), [['event', A, 'Moss']]);
  nextSeason(S, x, T); assert.ok(passed(S, S.events[0])); assert.deepEqual(cards(), [['show', T, 'S03 E01']]); watched(S, x, 2, T, uid); assert.deepEqual(cards(), [['show', T, 'S03 E02']]);
  moveShow(x, 'now', '2026-12-25'); assert.deepEqual(cards(), [['show', '2026-12-25', 'S03 E02']]); assert.equal(x.log.at(-1).date, '2026-12-25');
  watched(S, x, 8, T, () => 'fin3'); assert.deepEqual(cards(), [['event', T, 'Moss']]); assert.equal(watchDay(x), null);
});
test('saved before the one card: it stands on the last day in the log', () => {
  const x = newTitle('w', { kind: 'show', title: 'Moss', state: 'now', season: 3, ep: 2, began: '2026-12-24', log: [{ date: '2026-12-24', a: 2, b: 9, s: 2 }, { date: '2026-12-26', a: 1, b: 2, s: 3 }] }); assert.equal(watchDay(x), '2026-12-26');
});
test('an episode out today is something to watch until it is ticked, and a tick can be taken back', () => {
  const T = '2026-12-26', x = newTitle('w', { kind: 'show', title: 'Moss', state: 'now', season: 2, ep: 3, eps: 8, air: { date: T, ep: 4, gap: 7 } }), S = { shows: [x], events: [] };
  assert.deepEqual(toWatch(S, T).map(r => [r.how, r.sub, r.done]), [['ep', 'Episode 4', false]]); watched(S, x, 5, T, () => 'z'); assert.deepEqual(x.log, [{ date: T, a: 4, b: 5, s: 2 }]); assert.equal(toWatch(S, T)[0].done, true); watched(S, x, 4, T, () => 'z'); assert.equal(x.log[0].b, 4);
});
test('only films I go out for are posters', () => {
  const f = where => cinema(newTitle('f', { kind: 'film', where })); assert.deepEqual([f(''), f('Cinema'), f('Netflix'), f('At home'), f('PVR')], [true, true, false, false, true]); assert.equal(cinema(newTitle('s', { kind: 'show' })), false);
});
test('a parcel knows its courier, and house things can have a day', () => {
  const p = parse('parcel: desk lamp from Amazon by Delhivery tomorrow', { tasks: [], events: [], shows: [], books: [], projects: [], jobs: [], buy: [], shop: [], dishes: [], meals: [], pills: [], drinks: [], habits: [], secs: [] }, '2026-12-25');
  assert.deepEqual([p.title, p.from, p.courier, p.date], ['Desk lamp', 'Amazon', 'Delhivery', '2026-12-26']);
});
test('the short work list leaves projects out', () => {
  const S = { events: [], jobs: [], tasks: [{ id: 'a', text: 'Draw', cal: 'work', date: '2026-12-28', project: 'p' }], projects: [{ id: 'p', name: 'Big one', due: '2026-12-29' }], repeats: [] };
  assert.equal(workAhead(S, '2026-12-25').length, 2); assert.deepEqual(workAhead(S, '2026-12-25', null, true).map(x => [x.title, x.sub]), [['Draw', '']]);
});

import { newTopic, newStudy, play, pause, minutes, setState as setTopic, syncLearn, tickPart, place, nudge, comingUp, studyDates, moveStudy, dropTopic, findTopic, webLink, mainOne } from '../js/study.js';
test('the learning clock counts once, for one thing at a time, and never runs away', () => {
  const S = blank(T), a = newTopic('a', { title: 'A' }), b = newTopic('b', { title: 'B' }), t0 = 1e12, min = 6e4; S.learn.push(a, b);
  play(S, a, t0, T); assert.deepEqual([a.state, a.began], ['now', T]); play(S, b, t0 + 20 * min, T); assert.equal(a.run, null); assert.equal(minutes(a), 20);
  assert.equal(pause(b, t0 + 20 * min + 9000, T), 0); assert.equal(b.log.length, 0); play(S, b, t0, T); assert.equal(pause(b, t0 + 900 * min, T), 180); assert.equal(mainOne(S.learn), b);
});
test('a card and the work task it stands for stay in step', () => {
  const S = blank(T), x = newTopic('a', { task: 'k' }); S.learn.push(x); S.tasks.push({ id: 'k', done: null }); setTopic(S, x, 'done', T); assert.equal(S.tasks[0].done, T); assert.equal(syncLearn(S, T), false);
  S.tasks[0].done = null; assert.equal(syncLearn(S, T), true); assert.deepEqual([x.state, x.ended], ['now', null]);
});
test('the path can be reordered, and learning days follow', () => {
  const S = blank(T); S.learn.push(...['a', 'b', 'c'].map(id => newTopic(id, { title: `Topic ${id}`, parts: [{ id: 'p', text: 'One', done: null }] }))); const ids = () => S.learn.map(x => x.id).join('');
  place(S, 'c', 'a'); assert.equal(ids(), 'cab'); nudge(S, 'c', 1, ['c', 'a', 'b']); assert.equal(ids(), 'acb'); assert.equal(nudge(S, 'b', 1, ['a', 'c', 'b']), false);
  tickPart(S, S.learn[0], 'p', T); assert.equal(S.learn[0].state, 'now'); S.learn[1].due = '2027-01-09';
  S.study.push(newStudy('x', { topic: 'a', date: '2026-12-20' }), newStudy('y', { topic: 'a', date: '2026-12-20', done: T }), newStudy('z', { text: 'Talk', topic: 'a', date: '2026-12-30', start: 600 }), newStudy('o', { topic: 'a', date: '2026-11-01' }));
  assert.deepEqual(comingUp(S, T).map(s => s.id), ['x', 'z']); moveStudy(S, 'c:due', '2027-01-10'); assert.ok(studyDates(S).some(d => d.title === 'Finish Topic c' && d.date === '2027-01-10')); assert.ok(coming(S, T).some(x => x.kind === 'study' && x.sub === '10:00 am, Lesson, Topic a'));
  dropTopic(S, 'a'); assert.deepEqual(S.study.map(s => [s.id, s.topic]), [['z', null]]);
});
test('quick add for learning', () => {
  const g = s => { const { to, kind, shelf, title, topic, text, date, start } = p(s); return { to, kind, shelf, title, topic, text, date, start }; };
  assert.deepEqual(['learn: kerning', 'history: The Cholas', 'skill: speaking up'].map(s => [g(s).to, g(s).shelf, g(s).title]), [['learn', 'course', 'Kerning'], ['learn', 'history', 'The Cholas'], ['learn', 'work', 'Speaking up']]);
  const l = g('lesson: motion for beginners tomorrow 7pm'); assert.deepEqual([l.to, l.topic, l.text, l.date, l.start], ['study', 'l2', '', '2026-12-26', 1140]); assert.deepEqual([g('test: French verbs on friday').kind, g('test: French verbs on friday').topic], ['test', null]);
  assert.equal(webLink('javascript:alert(1)'), ''); assert.equal(webLink('example.com/a'), 'https://example.com/a'); assert.equal(findTopic(S, 'silk road').id, 'l3');
});
test('dream: steps, tasks behind them, and finishing', () => {
  const s = blank(T); s.tasks.push({ id: 'x-t', text: 'Send it', cal: 'home', date: T, done: null }); s.events.push({ id: 'x-e', title: 'The day', date: add(T, 9), start: null });
  s.wishes.push(newWish('w-1', { title: 'See Ladakh', area: 'travel' })); toGoal(s, 'w-1', 'g-1'); const g = s.goals[0]; assert.deepEqual([g.title, g.wish, s.wishes[0].goal], ['See Ladakh', 'w-1', 'g-1']);
  g.steps.push({ id: 'a', text: 'One', by: T, done: null }, { id: 'b', text: 'Two', task: 'x-t' }, { id: 'c', text: 'Three', ev: 'x-e' });
  assert.deepEqual(aimsToday(s, T).map(a => a.id), ['g-1:a']); tickStep(s, 'g-1', 'b', T); assert.equal(s.tasks[0].done, T); assert.equal(stepsOf(s, g, T).done, 1); assert.equal(stepsOf(s, g, add(T, 10)).done, 2);
  moveAim(s, 'g-1:a', add(T, 3)); assert.equal(aimDates(s)[0].date, add(T, 3)); toTrip(s, 'w-1', 'x-trip', add(T, 40), '', T); assert.equal(dueOf(s, g), add(T, 40)); assert.equal(aimDates(s).length, 1);
  finishGoal(s, 'g-1', T); assert.equal(s.wishes[0].done, T); assert.deepEqual(medals(s, T).map(m => m.id), ['goal:g-1']);
});
test('dream: medals come from the days', () => {
  const s = blank(T), a = monday(T), put = (d, w) => { s.days[d] = { sleep: null, water: w, pills: {}, mood: {}, habits: [] }; }; const old = add(a, -7);
  for (let k = 0; k < 4; k++) put(add(old, k), 2000); assert.equal(medals(s, T).length, 0); put(add(old, 6), 2500); assert.deepEqual(medals(s, T).map(m => [m.id, m.count, m.at]), [[`water:week:${old}`, 5, add(old, 6)]]);
  put(T, 2000); assert.equal(reach(s, T).find(m => m.kind === 'water').count, 1); assert.equal(medals(s, T).some(m => m.kind === 'spend'), false);
  s.money.spends.push({ id: 'x', title: 'Tea', amt: 20, date: add(a, -15) }); assert.deepEqual(medals(s, T).filter(m => m.kind === 'spend').map(m => m.from), [old, add(old, -7)]);
});
test('quick add for goals and wishes', () => {
  assert.deepEqual((({ to, title, date }) => [to, title, date])(parse('goal: swim ten lengths by tomorrow', blank(T), T)), ['goal', 'Swim ten lengths', add(T, 1)]);
  assert.deepEqual((({ to, title, cost }) => [to, title, cost])(parse('bucket list: see the northern lights 250000', blank(T), T)), ['wish', 'See the northern lights', 250000]);
});
test('dream: brushing, baths, head washes, a month without medicine, and the negative ones', () => {
  const s = blank('2027-03-03'), now = '2027-03-03'; s.care.am = [{ id: 'mb', name: 'Brush' }, { id: 'ba', name: 'Bath', how: 'skip' }]; s.care.pm = [{ id: 'nb', name: 'Brush' }]; s.pills = [{ id: 'v', name: 'Vitamin' }, { id: 'pk', name: 'Painkiller', how: 'need' }];
  const put = (d, am, pm, more = {}) => s.days[d] = { water: 2000, pills: { v: 500 }, mood: {}, habits: [], care: { am: { ids: am, n: 0, of: 0 }, pm: { ids: pm, n: 0, of: 0 } }, ...more }, of = (l, k) => l.filter(m => m.kind === k).map(m => m.id);
  for (let k = 0; k < 28; k++) put(add('2027-02-01', k), ['mb', 'ba'], ['nb']); s.hair.log = ['2027-02-02', '2027-02-05'];
  assert.deepEqual(of(medals(s, now), 'brush').length, 5); assert.ok(of(medals(s, now), 'bath').includes('bath:month:2027-02-01')); assert.deepEqual(of(medals(s, now), 'hair'), ['hair:week:2027-02-01']); assert.deepEqual(of(medals(s, now), 'clear'), ['clear:month:2027-02-01']);
  s.days['2027-02-10'].took = [{ id: 'pk', name: 'Painkiller', at: 600 }]; assert.deepEqual(of(medals(s, now), 'clear'), []); assert.deepEqual(of(lows(s, now), 'clear'), []);
  // brushing only once is a miss; a skipped bath and a day with nothing written down are not
  assert.deepEqual(of(lows(s, now), 'brush'), []); for (const d of ['2027-02-08', '2027-02-09', '2027-02-10']) put(d, ['mb'], [], { skip: ['ba'] }); assert.deepEqual(of(lows(s, now), 'brush'), ['low:brush:week:2027-02-08']); assert.deepEqual(of(lows(s, now), 'bath'), []); assert.ok(!of(medals(s, now), 'brush').includes('brush:week:2027-02-08'));
  for (const d of ['2027-02-15', '2027-02-16', '2027-02-17']) delete s.days[d]; assert.deepEqual(of(lows(s, now), 'water'), []); assert.ok(of(lows(s, now), 'hair').includes('low:hair:week:2027-02-22'));
  assert.equal(reach(s, now).find(m => m.kind === 'clear').count, 2); const t = blank(T); t.pills = s.pills; t.days['2026-12-25'] = { water: 0, pills: {}, habits: [] }; assert.deepEqual((m => [m.wait, m.from])(reach(t, '2026-12-26').find(m => m.kind === 'clear')), [true, '2027-01-01']);
});
