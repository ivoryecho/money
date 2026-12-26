// The calendar's rules, with no drawing in them: what falls on which day, from wherever it lives.
import { add, n, ym, dim, on, addM, clock } from './dates.js';
import { hair, wentFor, falls, single, yearsText, yearsOf, taskNote } from './logic.js';
import { off } from './jobs.js';
import { datesIn, daysOff } from './repeat.js';
import { datesOf } from './shelf.js';
import { showDates, watchDays, inHand, moveShow } from './screen.js';
import { aimDates, moveAim } from './aims.js';
import { studyDates, moveStudy, studySub, kindOf } from './study.js';
import { isFeast } from './feast.js';
import { tripDates, moveTripDay } from './trips.js';

export const weekStart = d => add(d, -((n(d) + 3) % 7)); // weeks start on Monday
export const week = d => Array.from({ length: 7 }, (_, i) => add(weekStart(d), i));
export function monthGrid(m) { const a = weekStart(`${m}-01`), b = add(weekStart(on(m, 31)), 6), out = []; for (let d = a; d <= b; d = add(d, 1)) out.push(d); return out; }

// What something looks like on the pinned week. A choice made by hand always wins.
export const LOOKS = [['', 'Whatever suits it'], ['ticket', 'A ticket'], ['pass', 'A boarding pass'], ['visit', 'An appointment card'], ['table', 'A table card, for meals and parties'], ['cake', 'A birthday card'], ['holiday', 'A holiday, with its own drawing'], ['wedding', 'My wedding, with garlands'], ['away', 'A quiet strip, for leave and days away'], ['note', 'A small note'], ['slip', 'A plain slip']];
export function look(e) {
  if (e.look) return e.look; if (e.start == null && isFeast(e.title)) return 'holiday'; const t = e.title.toLowerCase(); if (/\b(ooo|out of office|on leave|day off)\b/.test(t)) return 'away'; if (/\b(birthday|anniversary)\b/.test(t)) return 'cake';
  if (e.cal !== 'work' && /\b(film|movie|cinema|concert|theatre|gig|exhibition|museum|match)\b/.test(t)) return 'ticket';
  if (e.cal !== 'work' && /\b(dentist|doctor|appointment|clinic|hospital|x-?ray|scan|blood test|check-?up|vaccin\w*|physio\w*|haircut|salon|facial|fitting)\b/.test(t)) return 'visit';
  if (/\b(trip|flight|train|travel|vacation|getaway)\b/.test(t)) return 'pass';
  return e.start == null || /\b(remind|remember)\b/.test(t) ? 'note' : 'slip';
}
// Every date an event starts on inside a stretch of days. Yearly ones come round once a year.
function starts(e, from, to) {
  const out = []; if (e.every) { for (let d = from > e.date ? from : e.date; d <= to; d = add(d, 1)) if (falls(e, d)) out.push(d); return out; }
  if (!e.yearly) return [e.date];
  for (let y = +from.slice(0, 4) - 1; y <= +to.slice(0, 4); y++) { const d = on(`${y}-${e.date.slice(5, 7)}`, +e.date.slice(8)); if (d >= e.date) out.push(d); }
  return out;
}
// Films, concerts and the like turn into something to rate once they are over.
export const over = (x, today, now = 1440) => { if (x.seen) return true; const last = add(x.day, (x.len || 0) - (x.part || 0)); return last < today || last === today && x.start != null && x.end <= now; };
const RANK = { event: 0, card: 1, show: 1.5, project: 2, bill: 3, come: 2.9, hair: 4, task: 5, plan: 5, book: 5, study: 4.5, dream: 4.6, trip: 1.2, pin: 6 }, rank = x => x.run ? 0 : RANK[x.kind]; // what runs over days lies on top, so it can be one band
// One list per day: events, tasks, bills, head showers, project ends and pinned pictures.
export function spread(S, from, to, today, show = { work: true, home: true }) {
  const days = new Map(), shows = e => show[e.cal] || look(e) === 'holiday'; // holidays belong to everyone, so no filter hides them
   for (let d = from; d <= to; d = add(d, 1)) days.set(d, []);
  const put = (d, x) => days.get(d)?.push({ ...x, day: d });
  for (const e of S.events) if (shows(e)) for (const s of starts(e, from, to)) {
    const len = e.start == null && e.until > e.date ? n(e.until) - n(e.date) : 0;
    for (let i = 0; i <= len; i++) put(add(s, i), { kind: 'event', id: e.id, title: e.title, cal: e.cal, start: e.start ?? null, end: e.end ?? null, place: e.place, note: e.note, stars: e.stars, review: e.review, pic: e.pic, count: e.count, look: look(e), part: i, len, e, seen: !!e.seen, every: e.every, gone: !!e.offs?.includes(add(s, i)), years: yearsOf(e, s), turns: yearsText(e, s) });
  }
  for (const t of S.tasks) if (t.date && show[t.cal] && (t.done || !off(S, t))) {
    // One that runs over several days is there on each of them, and stops on the day it gets done.
    const a = t.from && t.from < t.date ? t.from : t.date, of = n(t.date) - n(a) + 1, z = t.done && of > 1 ? [a, [t.done, t.date].sort()[0]].sort()[1] : t.date;
    for (let d = a; d <= z; d = add(d, 1)) put(d, { kind: 'task', id: t.id, title: t.text, cal: t.cal, done: !!t.done, make: t.make, made: t.made, note: [of > 1 && `Day ${n(d) - n(a) + 1} of ${of}`, taskNote(t)].filter(Boolean).join('. '), ord: t.ord, project: t.project, job: t.job, again: d > a, ...(of > 1 ? { run: n(z) - n(a), part: n(d) - n(a) } : {}) });
  }
  // Months not laid out yet still show what will come back in them.
  if (show.work && to > today) { const offs = daysOff(S); for (const r of S.repeats || []) if (!off(S, r)) for (let m = ym(from < today ? today : from); m <= ym(to); m = addM(m, 1)) if (!S.made.includes(`${r.id}:${m}`)) for (const x of datesIn(r, m, offs)) if (x.date > today && x.date >= (r.since || today)) { const a = x.from || x.date, run = n(x.date) - n(a); for (let i = 0; i <= run; i++) put(add(a, i), { kind: 'plan', id: r.id, title: x.text, cal: 'work', job: r.job, ahead: true, part: i, ...(run ? { run } : {}) }); } }
  if (show.work) for (const p of S.projects) if (p.due && !off(S, p)) put(p.due, { kind: 'project', id: p.id, title: p.name, cal: 'work', done: p.done });
  if (show.home) {
    for (const b of S.money.bills) put(b.date, { kind: 'bill', id: b.id, title: b.title, cal: 'home', amt: b.amt, done: !!b.paid, money: !!b.m, open: !!b.open, plan: !!b.plan });
    for (const c of S.money.comes || []) put(c.date, { kind: 'come', id: c.id, title: c.title, cal: 'home', amt: c.amt, got: !!c.got, guess: !!c.guess, plan: !!c.plan, money: true });
    // Spending already written down for a day still to come.
    for (const x of [...S.money.spends, ...S.money.mine || []]) if (x.date > today) put(x.date, { kind: x.way === 'in' ? 'come' : 'bill', id: x.id, title: x.title, cal: 'home', amt: x.amt, plan: true, money: true });
    for (const b of S.books || []) for (const x of datesOf(b)) put(x.date, { kind: 'book', id: `${b.id}:${x.which}`, title: x.title, cal: 'home', done: x.done, sub: b.by && `By ${b.by}` });
    for (const a of S.learn ? studyDates(S) : []) put(a.date, { kind: 'study', id: a.id, title: a.title, cal: 'home', done: a.done, s: a.s, at: a.s?.start ?? null, tone: a.s ? kindOf(a.s.kind)[2] : '', sub: a.s ? [a.s.start != null && clock(a.s.start), studySub(S, a.s)].filter(Boolean).join(', ') : 'Learning' });
    for (const a of S.goals ? aimDates(S) : []) put(a.date, { kind: 'dream', id: a.id, title: a.title, cal: 'home', done: a.done, sub: a.sub, step: !!a.step });
    for (const a of S.trips ? tripDates(S) : []) put(a.date, { ...a, kind: 'trip', cal: 'home', start: null, end: null, at: a.start });
    for (const x of S.shows || []) for (const a of showDates(x)) if (!(a.done && x.log?.some(l => l.date === a.date && l.a <= a.which && a.which <= l.b))) put(a.date, { kind: 'show', id: `${x.id}:${a.which}`, title: a.title, cal: 'home', done: a.done, sub: [typeof a.which === 'string' ? a.sub : 'New episode', a.which !== 'out' && x.where].filter(Boolean).join(', '), fresh: a.fresh, show: x });
    // What I watched, on the day I did, and the one I am in the middle of on today.
    for (const x of S.shows || []) for (const a of watchDays(x)) put(a.date, { kind: 'show', id: `${x.id}:${a.which}`, title: x.title, cal: 'home', sub: a.how === 'began' ? 'Started watching' : a.a < a.b ? `Watched episodes ${a.a} to ${a.b}` : `Watched episode ${a.b}`, show: x, how: a.how, a: a.a, b: a.b, season: a.season, eps: a.eps });
    { const x = S.shows && inHand(S, today); if (x) put(today, { kind: 'show', id: `${x.id}:now`, title: x.title, cal: 'home', sub: `Episode ${(x.ep || 0) + 1} is next`, show: x, how: 'now', b: (x.ep || 0) + 1, season: x.season, eps: x.eps }); }
    for (const p of S.pins) if (p.type) put(p.date, { kind: 'card', type: p.type, id: p.id, title: p.text, cal: 'home', from: p.from, courier: p.courier, state: p.state || 0, items: p.items, done: p.type === 'parcel' ? p.state === 2 : p.items.length > 0 && p.items.every(i => i.done) }); else put(p.date, { kind: 'pin', id: p.id, title: p.text || 'Picture', cal: 'home', src: p.src });
    // Done days are facts. The ones ahead count from the last real one, and wait on today if it is late.
    for (const d of S.hair.log) put(d, { kind: 'hair', id: 'hair', title: 'Head shower', cal: 'home', done: true, sub: S.hair.serum?.includes(d) ? 'Done, with serum' : '' });
    for (const d of S.hair.iron || []) put(d, { kind: 'hair', id: 'iron', title: 'Straightened hair', cal: 'home', done: true });
    for (const d of new Set(Object.values(S.parlour || {}).flat())) put(d, { kind: 'hair', id: 'parlour', title: 'Parlour', cal: 'home', done: true, sub: wentFor(S, d) });
    const h = hair(S, today); if (h.due) { let d = h.due < today ? today : h.due; put(d, { kind: 'hair', id: 'hair', title: 'Head shower', cal: 'home', next: true, late: h.late }); while ((d = add(d, S.settings.hair)) <= to) put(d, { kind: 'hair', id: 'hair', title: 'Head shower', cal: 'home', ahead: true }); }
  }
  const lead = x => x.look === 'holiday' ? 3 : x.look === 'wedding' ? (x.len ? 1 : 2) : 0;
  for (const l of days.values()) l.sort((a, b) => lead(b) - lead(a) || rank(a) - rank(b) || (b.len || b.run || 0) - (a.len || a.run || 0) || (a.start ?? -1) - (b.start ?? -1) || (a.ord || 0) - (b.ord || 0));
  return days;
}
// Events that overlap sit side by side. Short ones count as half an hour, so they never cover each other.
export function lanes(list) {
  const out = []; let group = [], end = -1;
  const close = () => { const cols = Math.max(0, ...group.map(g => g.lane)) + 1; group.forEach(g => g.cols = cols); out.push(...group); group = []; };
  for (const x of [...list].sort((a, b) => a.start - b.start || b.end - a.end)) {
    const stop = Math.max(x.end, x.start + 30); if (x.start >= end && group.length) close();
    let lane = 0; while (group.some(g => g.lane === lane && g.stop > x.start)) lane++; group.push({ x, lane, stop }); end = Math.max(group.length > 1 ? end : -1, stop);
  }
  if (group.length) close(); return out;
}
// Move one thing to another day, and for events another time. from is the day it was picked up on.
export function shift(S, kind, id, from, to, start = null) {
  const by = n(to) - n(from), find = k => S[k].find(x => x.id === id);
  if (kind === 'event') { const e = single(S, id, from); e.date = add(e.date, by); if (e.until) e.until = add(e.until, by); if (start != null && e.start != null) { const len = e.end - e.start; e.start = Math.max(0, Math.min(1439 - len, start)); e.end = e.start + len; } }
  else if (kind === 'task') { const t = find('tasks'); if (t.from) { t.from = add(t.from, by); t.date = add(t.date, by); } else t.date = to; } else if (kind === 'book') { const [b, which] = id.split(':'); S.books.find(x => x.id === b)[which] = to; } else if (kind === 'study') moveStudy(S, id, to); else if (kind === 'dream') moveAim(S, id, to); else if (kind === 'trip') moveTripDay(S, id, to); else if (kind === 'show') { const [x, which] = id.split(':'); moveShow(S.shows.find(y => y.id === x), which, to); } else if (kind === 'project') find('projects').due = to; else if (kind === 'pin' || kind === 'card') find('pins').date = to; else if (kind === 'bill') S.money.bills.find(b => b.id === id).date = to;
}
// The month in numbers: what is over, what got done, what it cost, and what is still to come.
export function tally(S, m, today, now, show) {
  const from = `${m}-01`, to = on(m, 31), two = () => ({ work: 0, home: 0 }), events = two(), tasks = two(), next = [];
  for (const l of spread(S, from, to, today, show).values()) for (const x of l) if (x.kind === 'event' && !x.gone && !['away', 'holiday'].includes(x.look) && !(x.look === 'wedding' && x.len)) { if (over(x, today, now)) { if (x.part === x.len) events[x.cal]++; } else if (!x.part || x.day === from) next.push(x); }
  for (const t of S.tasks) if (t.done && ym(t.done) === m && show[t.cal]) tasks[t.cal]++;
  const sum = l => l.reduce((a, x) => a + x.amt, 0), day = sum(S.money.spends.filter(x => ym(x.date) === m)), bills = sum(S.money.bills.filter(b => b.paid && !b.still && ym(b.paid) === m));
  return { events, tasks, next, spent: day + bills, bills };
}
export const step = (view, d, k) => view === 'day' ? add(d, k) : view === 'week' ? add(d, 7 * k) : on(addM(ym(d), view === 'month' ? k : 12 * k), +d.slice(8));
export const when = x => x.start == null ? 'All day' : `${clock(x.start)} to ${clock(x.end)}`;
export { dim };
