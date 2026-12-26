// The rules for Travel, with no drawing in them. A trip is an all-day event on the Calendar, so its name and dates live there and nowhere else.
// Everything that belongs to it (bookings, plan, packing, budget, photos) sits in S.trips under the same id.
import { add, n, diff, clock, short } from './dates.js';
import { look } from './cal.js';
import { RIDES, isRide, rideTitle, rideSub } from './ride.js';
export const WAYS = [...RIDES, ['stay', 'Place to stay'], ['ticket', 'Something to do']];
export const wayName = k => WAYS.find(w => w[0] === k)?.[1] || 'Booking';
// The ready-made setup every trip starts from, until I save a list of my own.
const PACK = [['Papers', ['Tickets', 'ID card', 'Cards and some cash']], ['Clothes', ['A top for each day', 'Trousers or skirts', 'Underwear and socks', 'Something to sleep in', 'Comfortable shoes', 'A warm layer']], ['Wash bag', ['Toothbrush and toothpaste', 'Skincare', 'Sunscreen', 'Hairbrush and ties', 'Roll-on']], ['Bag', ['Phone charger', 'Power bank', 'Earphones', 'Medicines', 'Sketchbook and pencils', 'A book', 'Water bottle']]];
export const usual = S => S.packs || PACK.flatMap(([g, l]) => l.map(t => ({ g, t })));
export const groupsOf = l => [...new Set(l.map(p => p.g))];
export const newTrip = (S, id) => ({ id, who: '', note: '', budget: null, books: [], plan: [], pics: [], pack: usual(S).map((p, i) => ({ id: `k${i}`, ...p, done: false })) });
export const detail = (S, id) => S.trips.find(t => t.id === id) || newTrip(S, id);
export function open(S, id) { let t = S.trips.find(t => t.id === id); if (!t) S.trips.push(t = newTrip(S, id)); return t; }

export const isTrip = e => e.start == null && !e.every && !e.yearly && e.cal !== 'work' && look(e) === 'pass';
export const endOf = e => e.until && e.until > e.date ? e.until : e.date;
export const placeOf = e => e.title.match(/^(?:trip|travel(?:ling)?|holiday|vacation|getaway) (?:to|in) (.+)$/i)?.[1] || e.title;
export const allTrips = S => S.events.filter(isTrip).sort((a, b) => a.date.localeCompare(b.date));
export const ahead = (S, today) => allTrips(S).filter(e => endOf(e) >= today);
export const been = (S, today) => allTrips(S).filter(e => endOf(e) < today).reverse();
export const daysOf = e => Array.from({ length: diff(e.date, endOf(e)) + 1 }, (_, i) => add(e.date, i));
export function stage(e, today) { const z = endOf(e); return today < e.date ? { when: 'before', left: diff(today, e.date) } : today > z ? { when: 'after', ago: diff(z, today) } : { when: 'on', day: diff(e.date, today) + 1, of: diff(e.date, z) + 1 }; }

/* One day of a trip: bookings, my own calendar and the plan, in the order they happen */
export function dayPlan(S, e, d) {
  const t = detail(S, e.id), out = [];
  for (const b of t.books) { if (b.date === d) out.push({ kind: 'book', id: b.id, way: b.kind, at: b.start ?? null, text: b.kind === 'stay' ? `Check in, ${b.name}` : title(b), sub: b.kind === 'stay' ? b.place : [b.kind !== 'ticket' && b.name, b.end != null && `Arrives ${clock(b.end)}`, b.code && `Booking ${b.code}`].filter(Boolean).join(', ') }); if (b.kind === 'stay' && b.until === d) out.push({ kind: 'book', id: b.id, way: 'stay', out: true, at: null, text: `Check out, ${b.name}`, sub: '' }); }
  for (const p of S.pins || []) if (p.type === 'ride' && p.date === d) out.push({ kind: 'ride', id: p.id, way: p.way, at: p.start, text: rideTitle(p), sub: rideSub({ ...p, start: null }) });
  for (const x of S.events) if (x.id !== e.id && x.cal !== 'work' && !x.every && x.start != null && x.date === d) out.push({ kind: 'event', id: x.id, at: x.start, text: x.title, sub: x.place || '' });
  for (const p of t.plan) if (p.date === d) out.push({ kind: 'plan', id: p.id, at: p.start ?? null, text: p.text, sub: p.note || '', done: !!p.done });
  return out.sort((a, b) => (a.out ? -1 : a.at ?? 1441) - (b.out ? -1 : b.at ?? 1441));
}
export const title = b => b.kind === 'stay' || b.kind === 'ticket' ? b.name : b.from && b.to ? `${b.from} to ${b.to}` : b.to ? `${wayName(b.kind)} to ${b.to}` : b.name || wayName(b.kind);
export const ideas = t => t.plan.filter(p => !p.date);
export const byDate = l => [...l].sort((a, b) => (a.date || '9').localeCompare(b.date || '9') || (a.start ?? 1441) - (b.start ?? 1441));
// If the dates move on the Calendar, the plan moves with them. What no longer fits becomes an idea again.
export function follow(S) {
  let any = false;
  for (const t of S.trips) { const e = S.events.find(e => e.id === t.id); if (!e) continue; if (!t.from) { t.from = e.date; any = true; continue; } const by = diff(t.from, e.date); if (by) { for (const p of t.plan) if (p.date) p.date = add(p.date, by); t.from = e.date; any = true; } for (const p of t.plan) if (p.date && (p.date < e.date || p.date > endOf(e))) { p.date = null; any = true; } }
  return any;
}

/* Money. Bookings count by their price, and so does what I write down as spent while I'm away. */
export const spendsOf = (S, e) => S.money.spends.filter(x => x.trip ? x.trip === e.id : x.date >= e.date && x.date <= endOf(e));
export function budget(S, e) {
  const t = detail(S, e.id), sum = l => l.reduce((a, x) => a + (x.price ?? x.amt ?? 0), 0), way = sum(t.books.filter(b => !['stay', 'ticket'].includes(b.kind))), stay = sum(t.books.filter(b => b.kind === 'stay')), fun = sum(t.books.filter(b => b.kind === 'ticket')), daily = sum(spendsOf(S, e)), used = way + stay + fun + daily;
  return { all: t.budget, used, left: t.budget == null ? null : t.budget - used, due: sum(t.books.filter(b => !b.paid)), parts: [['way', 'Getting there', way], ['stay', 'Staying', stay], ['fun', 'Things to do', fun], ['daily', 'Along the way', daily]].filter(p => p[2]) };
}

/* Days off work */
const dow = d => (n(d) + 4) % 7, isLeave = e => e.cal === 'work' && e.look !== 'holiday' && /\bleave\b/i.test(e.title), stretch = l => { const out = new Set(); for (const e of l) for (let d = e.date; d <= endOf(e); d = add(d, 1)) out.add(d); return out; };
const holidays = S => { const out = new Map(); for (const e of S.events) if (e.look === 'holiday' && e.cal === 'work' && !e.yearly && !e.every) for (let d = e.date; d <= endOf(e); d = add(d, 1)) out.set(d, e.title); return out; };
export function leave(S, e) {
  const hol = holidays(S), mine = stretch(S.events.filter(isLeave)), work = daysOf(e).filter(d => dow(d) % 6 && !hol.has(d));
  return { need: work.filter(d => !mine.has(d)), marked: work.filter(d => mine.has(d)).length, free: daysOf(e).filter(d => dow(d) % 6 && hol.has(d)).map(d => ({ date: d, title: hol.get(d) })) };
}
// Days next to each other become one stretch of leave, even across a weekend or a holiday.
export function leaveRuns(S, need) { const hol = holidays(S), out = []; for (const d of need) { const r = out.at(-1); let k = r && add(r[1], 1); while (r && k < d && (dow(k) % 6 === 0 || hol.has(k))) k = add(k, 1); r && k === d ? r[1] = d : out.push([d, d]); } return out; }
// Breaks my work holidays already give me: three days or more together, or four with a single day of leave.
export function longWeekends(S, today, most = 6) {
  const hol = holidays(S), mine = stretch(S.events.filter(isLeave)), free = d => dow(d) % 6 === 0 || hol.has(d) || mine.has(d), runs = [], last = [...hol.keys()].sort().at(-1); if (!last) return [];
  for (let d = add(today, 1); d <= add(last, 3); d = add(d, 1)) if (free(d)) { const r = runs.at(-1); r && add(r[1], 1) === d ? r[1] = d : runs.push([d, d]); }
  const size = r => diff(...r) + 1, has = r => { const l = []; for (let d = r[0]; d <= r[1]; d = add(d, 1)) if (hol.has(d) && dow(d) % 6 && !l.includes(hol.get(d))) l.push(hol.get(d)); return l; }, out = [];
  runs.forEach((r, i) => { const why = has(r); if (why.length && size(r) >= 3) out.push({ from: r[0], to: r[1], days: size(r), leave: null, why }); const q = runs[i + 1]; if (q && diff(r[1], q[0]) === 2 && size(r) < 3 && size(q) < 3 && (why.length || has(q).length) && size(r) + size(q) >= 3) out.push({ from: r[0], to: q[1], days: diff(r[0], q[1]) + 1, leave: add(r[1], 1), why: [...why, ...has(q)] }); });
  return out.filter(x => { let own = 0; for (let d = x.from; d <= x.to; d = add(d, 1)) if (mine.has(d)) own++; x.mine = own; return !S.events.some(e => e.look === 'wedding' && e.date <= x.to && endOf(e) >= x.from) && !allTrips(S).some(e => e.date <= x.to && endOf(e) >= x.from); }).slice(0, most);
}

/* What shows on the Calendar and Coming up */
export const tripDates = S => S.trips.flatMap(t => { const e = S.events.find(e => e.id === t.id); return !e ? [] : [...t.books.filter(b => b.date).map(b => ({ id: `${t.id}:b:${b.id}`, trip: t.id, date: b.date, start: b.start ?? null, title: b.kind === 'stay' ? `Check in, ${b.name}` : title(b), sub: [b.start != null && clock(b.start), wayName(b.kind)].filter(Boolean).join(', '), done: false, ...(isRide(b.kind) ? { ride: { ...b, way: b.kind } } : {}) })), ...t.plan.filter(p => p.date).map(p => ({ id: `${t.id}:p:${p.id}`, trip: t.id, date: p.date, start: p.start ?? null, title: p.text, sub: [p.start != null && clock(p.start), placeOf(e)].filter(Boolean).join(', '), done: !!p.done }))]; });
export function moveTripDay(S, id, to) { const [t, k, x] = id.split(':'), r = S.trips.find(y => y.id === t), y = r[k === 'b' ? 'books' : 'plan'].find(z => z.id === x); if (y.until) y.until = add(y.until, diff(y.date, to)); y.date = to; }
export const dates = e => { const z = endOf(e); return z === e.date ? short(e.date) : e.date.slice(0, 7) === z.slice(0, 7) ? `${+e.date.slice(8)} to ${short(z)}` : `${short(e.date)} to ${short(z)}`; };
// A made-up trip, to look around in before there is a real one.
export function example(S, id, today, uid) {
  const a = add(today, 21), d = k => add(a, k), mk = l => l.map(x => ({ id: uid(), ...x }));
  S.events.push({ id, title: 'Trip to Goa', date: a, until: d(3), start: null, end: null, cal: 'home', place: '', note: '', look: 'pass', travel: 0, count: false, yearly: false, made: today });
  S.trips.push({ ...newTrip(S, id), demo: true, who: 'Meera', budget: 40000, from: a, books: mk(goaBooks(d)), plan: mk(goaPlan(d)) });
}
export const goaBooks = d => [{ kind: 'flight', name: 'Morning flight', from: 'Delhi', to: 'Goa', date: d(0), start: 430, end: 590, code: 'K7Q2LM', price: 6400, paid: true }, { kind: 'stay', name: 'The Blue House', place: 'Behind the old church', date: d(0), start: 780, until: d(3), price: 12600, paid: false }, { kind: 'ticket', name: 'Spice farm walk', date: d(2), start: 600, price: 1800, paid: true }, { kind: 'flight', name: 'Evening flight', from: 'Goa', to: 'Delhi', date: d(3), start: 1125, end: 1285, code: 'R4T9XA', price: 5900, paid: true }];
export const goaPlan = d => [{ text: 'Walk down to the beach', date: d(0), start: 1020 }, { text: 'Fish thali for dinner', date: d(0), start: null }, { text: 'Draw the old houses', date: d(1), start: 570 }, { text: 'Ferry across the river', date: d(1), start: 990 }, { text: 'Nothing at all', date: d(2), start: 900 }, { text: 'Buy cashews', date: d(3), start: null }, { text: 'The fort at sunset', date: null, start: null }, { text: 'Second-hand bookshop', date: null, start: null }, { text: 'Swim before breakfast', date: null, start: null }];
