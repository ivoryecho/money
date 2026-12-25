// The rules, with no drawing in them, so they can be tested on their own.
import { studyDates, studySub } from './study.js';
import { aimDates } from './aims.js';
import { nextAir, showDates } from './screen.js';
import { datesOf } from './shelf.js';
import { add, diff, n, ym, on, addM, dim, clock, near } from './dates.js';
import { inJob, off, tag } from './jobs.js';

// Head shower: always counted from the day it was really done, never from the plan.
export const hairLast = S => S.hair.log.at(-1) || null;
export const hairNext = (last, every) => last ? add(last, every) : null;
export function hair(S, today) {
  const last = hairLast(S), due = hairNext(last, S.settings.hair);
  return { last, due, doneToday: last === today, late: due ? Math.max(0, diff(due, today)) : 0, isDue: !!due && due <= today };
}

// Skin routines, morning (am) and evening (pm). A day keeps how many steps there were then, so changing the steps never rewrites the past.
export const partNow = min => min >= 1020 ? 'pm' : 'am';
// how: '' is every time, 'many' is through the day, 'loose' is now and then, 'makeup' is only on days with make-up, 'skip' is every time but may be skipped for a day, 0 to 6 is one weekday from Monday.
export const howOf = s => s.how ?? (s.loose ? 'loose' : '');
export const onShelf = (steps, day, d) => steps.filter(s => { const h = howOf(s); return typeof h === 'number' ? (n(d) + 3) % 7 === h : h !== 'makeup' || !!day?.makeup; });
export const needed = (steps, day, d) => onShelf(steps, day, d).filter(s => howOf(s) !== 'loose' && !day?.skip?.includes(s.id));
export function skip(S, d, day, part, id, yes) { day.skip = [...(day.skip || []).filter(x => x !== id), ...(yes ? [id] : [])]; if (!day.skip.length) delete day.skip; const ids = day.care?.[part]?.ids || []; if (ids.length) setCare(day, S.care[part], part, yes ? ids.filter(x => x !== id) : ids, d); }
export function care(S, d, part, today) {
  const got = S.days[d]?.care?.[part], ids = got?.ids || [], must = needed(S.care[part], S.days[d], d), n = d === today ? must.filter(s => ids.includes(s.id)).length : got?.n || 0, of = d === today ? must.length : got?.of || 0;
  return { ids, n, of, all: of > 0 && n >= of };
}
export function setCare(day, steps, part, ids, d) {
  const must = needed(steps, day, d), all = { ...day.care }; if (ids.length) all[part] = { ids, n: must.filter(s => ids.includes(s.id)).length, of: must.length }; else delete all[part]; day.care = all;
}
export function setMakeup(S, day, yes, d) { if (yes) day.makeup = true; else delete day.makeup; for (const p of ['am', 'pm']) if (day.care?.[p]) setCare(day, S.care[p], p, yes ? day.care[p].ids : day.care[p].ids.filter(id => howOf(S.care[p].find(s => s.id === id) || {}) !== 'makeup'), d); }
// A step used through the day, such as lip balm, has one count for the day, whichever shelf it is on.
const key = s => s.name.trim().toLowerCase();
export const timesOf = (day, s) => day?.times?.[key(s)] || 0;
export function again(S, day, s, by, part, d) {
  const n = Math.max(0, timesOf(day, s) + by); day.times = { ...day.times, [key(s)]: n }; const has = p => day.care?.[p]?.ids || [];
  if (by > 0 && part) setCare(day, S.care[part], part, [...new Set([...has(part), s.id])], d);
  if (!n) for (const p of ['am', 'pm']) setCare(day, S.care[p], p, has(p).filter(id => !S.care[p].some(x => x.id === id && key(x) === key(s))), d);
}
// The period log. The next one is only guessed once there are two starts to measure between.
export function cycle(S, today) {
  const l = S.period.filter(p => p.start <= today).sort((a, b) => a.start.localeCompare(b.start)), last = l.at(-1) || null; if (!last) return { last, on: false, due: null };
  const gaps = l.slice(1).map((p, i) => diff(l[i].start, p.start)).filter(g => g >= 15 && g <= 60).slice(-6), len = gaps.length ? Math.round(gaps.reduce((a, b) => a + b) / gaps.length) : null, day = diff(last.start, today) + 1, open = !last.end;
  return { last, day, on: open && day <= 10, forgot: open && day > 10, gaps: gaps.length, len, due: len ? add(last.start, len) : null };
}
export const bleeds = (S, d, today) => S.period.some(p => { if (d < p.start || d > today) return false; if (p.end) return d <= p.end; const later = S.period.some(q => q.start > p.start); return later ? d === p.start : diff(p.start, d) < 10; });
// Slips: a past day when the water was not finished, or a brushing was not ticked. Days before the first one logged are left alone.
export const isBrush = s => /brush|teeth/i.test(s.name), isBath = s => /\bbath|\bshower/i.test(s.name) && !/hair|head/i.test(s.name);
export function tracked(S) {
  const l = Object.keys(S.days).filter(d => !S.days[d].fake).sort();
  return { water: l.find(d => S.days[d].water > 0) || null, brush: l.find(d => S.days[d].care?.am || S.days[d].care?.pm) || null };
}
export function slips(S, d, today, from = tracked(S)) {
  const day = S.days[d], out = { water: false, brush: [] }; if (d >= today || day?.fake) return out;
  out.water = !!from.water && d >= from.water && (day?.water || 0) < S.settings.goal;
  if (from.brush && d >= from.brush) out.brush = ['am', 'pm'].filter(p => { const b = S.care[p].filter(isBrush); return b.length && !b.some(s => day?.care?.[p]?.ids.includes(s.id)); });
  return out;
}
// Drinks, in ml. Only water counts towards the day's water; the rest are kept beside it.
export const litres = ml => ml < 1000 ? `${ml} ml` : `${+(ml / 1000).toFixed(2)} L`;
export function drink(day, d, at) { day.sips = [...(day.sips || []), { id: d.id, name: d.name, ml: d.ml, at, ...(d.water ? { water: true } : {}) }]; if (d.water) day.water += d.ml; }
export function undrink(day) { const l = day.sips?.at(-1); if (l) day.sips = day.sips.slice(0, -1); if (!l || l.water) day.water = Math.max(0, day.water - (l?.ml || 250)); }
// The big glass in layers, bottom first: water, and every other drink where it came in the day. It holds the water goal plus the others, so it is full exactly when the water is done.
export function layers(day, goal) {
  const sips = day.sips || [], poured = sips.reduce((a, s) => a + (s.water ? s.ml : 0), 0), out = []; let at = Math.max(0, day.water - poured), other = 0;
  for (const s of sips) { if (!s.water) { out.push({ name: s.name, from: at, to: at + s.ml }); other += s.ml; } at += s.ml; }
  return { all: day.water + other, holds: goal + other, others: out };
}
export function others(day) { const c = new Map(); for (const s of day.sips || []) if (!s.water) c.set(s.name, (c.get(s.name) || 0) + s.ml); return [...c].map(([n, ml], i) => `${n.toLowerCase()} ${litres(ml)}`).join(', '); }

// Medicine. how: nothing is every day, 0 to 6 is one day a week from Monday, 'need' is only when needed, 'hold' is not started.
export const needs = S => S.pills.filter(p => p.how === 'need');
export function dose(S, p, today) {
  if (p.how === 'hold') return { hold: true, due: false }; const from = p.from || '', falls = d => d >= from && (typeof p.how !== 'number' || (n(d) + 3) % 7 === p.how);
  if (falls(today)) return { hold: false, due: true }; let next = from > today ? from : today; while (!falls(next)) next = add(next, 1);
  let missed = null; if (typeof p.how === 'number') { const last = add(next, -7); if (last >= from && last < today) { missed = last; for (let d = last; d <= today; d = add(d, 1)) if (S.days[d]?.pills?.[p.id] != null) missed = null; } } return { hold: false, due: false, next, missed: p.from ? missed : null };
}
export const dueToday = (S, today) => S.pills.filter(p => p.how !== 'need' && dose(S, p, today).due);
export const taken = (S, today) => Object.keys(S.days).filter(d => d <= today && S.days[d].took?.length).sort().reverse().flatMap(d => S.days[d].took.map((t, i) => ({ ...t, date: d, i })).reverse());
// Two or more doses today that share something, such as paracetamol.
export function mixed(S, today) {
  const c = {}; for (const t of S.days[today]?.took || []) for (const w of new Set((S.pills.find(p => p.id === t.id)?.when || '').toLowerCase().split(/\s*(?:,|\+| and )\s*/).filter(Boolean))) c[w] = (c[w] || 0) + 1;
  const [what, k] = Object.entries(c).sort((a, b) => b[1] - a[1])[0] || []; return k > 1 ? { what, n: k } : null;
}
export const flipDay = (list, d) => list.includes(d) ? list.filter(x => x !== d) : [...list, d].sort();
// A head shower, done or taken back. Serum goes on right after one, so it goes when the shower goes.
export function wash(S, d, yes = !S.hair.log.includes(d)) { if (S.hair.log.includes(d) !== yes) S.hair.log = flipDay(S.hair.log, d); if (!yes) S.hair.serum = S.hair.serum.filter(x => x !== d); }
// Trips to the parlour. Only marked when they happen, never planned from here.
export const PARLOUR = [['facial', 'Facial'], ['mani', 'Manicure'], ['pedi', 'Pedicure'], ['hair', 'Hair']];
export const lastOf = (list, today) => list.filter(d => d <= today).at(-1) || null;
export const wentFor = (S, d) => PARLOUR.filter(([k]) => S.parlour[k].includes(d)).map(([, n], i) => i ? n.toLowerCase() : n).join(', ').replace(/, ([^,]*)$/, ' and $1');

export const yearlyNext = (d, today) => { let y = +today.slice(0, 4); for (;; y++) { const m = `${y}-${d.slice(5, 7)}`, k = `${m}-${String(Math.min(+d.slice(8), dim(m))).padStart(2, '0')}`; if (k >= today && k >= d) return k; } };
// Does it fall on this day? every is 'week' or 'month'. offs were cancelled and stay in view, skips moved or never happened.
export function falls(e, d) {
  if (e.yearly) return d >= e.date && on(`${d.slice(0, 4)}-${e.date.slice(5, 7)}`, +e.date.slice(8)) === d;
  if (!e.every) return d === e.date;
  return d >= e.date && !(e.stop && d > e.stop) && !e.skips?.includes(d) && (e.every === 'week' ? diff(e.date, d) % 7 === 0 : on(ym(d), +e.date.slice(8)) === d);
}
// The next time it happens, today included. Null once a repeating one has stopped.
export function dateOf(e, today) {
  if (e.yearly) return yearlyNext(e.date, today); if (!e.every) return e.date;
  let d = e.date > today ? e.date : today; for (let k = 0; k < 400; k++, d = add(d, 1)) if (falls(e, d) && !e.offs?.includes(d)) return d; return null;
}
// To change one meeting without touching the rest, it steps out of the series and becomes its own event.
export function single(S, id, day) {
  const e = S.events.find(x => x.id === id); if (!e?.every) return e;
  const { every, offs, skips, stop, ...one } = e; (e.skips ||= []).push(day); const own = { ...one, id: `${id}:${day}`, date: day }; S.events.push(own); return own;
}
// Birthdays and anniversaries know their number when the first year is known.
export const nth = k => `${k}${k % 100 > 10 && k % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][k % 10] || 'th'}`;
export const yearsOf = (e, d) => { const k = e.yearly && e.born ? +d.slice(0, 4) - e.born : 0; return k > 0 ? k : 0; };
export const yearsText = (e, d) => { const k = yearsOf(e, d); return !k ? '' : /birthday/i.test(e.title) ? `Turning ${k}` : `${nth(k)} year`; };
// Flyers and emails made ahead have two steps: done, then published or sent.
export const stageText = t => !t.make ? '' : t.done ? (t.by ? `Published by ${t.by}` : 'Sent') : t.made ? (t.by ? `Scheduled. ${t.by} publishes it` : 'Scheduled, ready to send') : 'To make';
export const taskNote = t => [stageText(t), t.memo].filter(Boolean).join('. ');
export function flip(S, id, today) {
  const t = S.tasks.find(x => x.id === id); if (!t.make) t.done = t.done ? null : today; else if (t.done) { t.done = null; t.made = null; } else if (t.made) t.done = today; else t.made = today;
  if (t.makes && t.done) for (const x of S.tasks) if (x.make && !x.made && x.project === t.makes) x.made = today;
  return t;
}
export const eventsOn = (S, d) => S.events.filter(e => dateOf(e, d) === d && e.start != null).sort((a, b) => a.start - b.start || a.end - b.end);

// The sentence beside the sun.
export function headline(events, now) {
  const on = events.filter(e => e.start <= now && e.end > now).at(-1), next = events.find(e => e.start > now);
  if (on) return { big: `${on.title} until ${clock(on.end, false)}.`, small: next ? `Then ${next.title} at ${clock(next.start, false)}.` : 'Nothing after that.', id: on.id };
  if (!next) return { big: events.length ? 'Nothing else today.' : 'Nothing planned today.', small: 'The rest is yours.' };
  const mins = Math.ceil(next.start - now), leave = next.start - (next.travel || 0);
  const big = mins <= 90 ? `${next.title} in ${mins === 1 ? '1 minute' : mins === 60 ? 'an hour' : mins < 60 ? `${mins} minutes` : `1 hour ${mins - 60} min`}.` : `${next.title} at ${clock(next.start)}.`;
  return { big, small: next.travel ? (leave <= now ? 'Time to leave.' : `Leave by ${clock(leave, false)}.`) : next.place ? `${next.place}.` : 'Nothing before that.', id: next.id, go: next.travel && leave <= now };
}

// A task can start before its day, and is on the list from then on.
const begins = t => t.from || t.date;
// My list: personal things kept in sight until they are done, dated or not. Done ones stay two weeks.
export const myList = (S, d) => S.tasks.filter(t => t.cal !== 'work' && (t.mine || !t.date) && (!t.done || t.done > add(d, -14))).sort((a, b) => !!a.done - !!b.done || a.ord - b.ord);
export const todayTasks = (S, d) => S.tasks.filter(t => t.done ? t.done === d : t.date && begins(t) <= d && !off(S, t)).sort((a, b) => !!b.top - !!a.top || a.ord - b.ord);

// Work: today, what slipped from earlier days, and the seven days after today.
export function workDay(S, d, job) {
  const t = S.tasks.filter(t => t.cal === 'work' && inJob(S, t, job) && (t.done || !off(S, t))).sort((a, b) => !!b.top - !!a.top || a.ord - b.ord);
  return { events: eventsOn(S, d).filter(e => e.cal === 'work' && inJob(S, e, job)), tasks: t.filter(t => t.done ? t.done === d : t.date && begins(t) <= d && t.date >= d), carried: t.filter(t => !t.done && t.date && t.date < d) };
}
// plain leaves the projects out of it, both their names and their last days.
export function workAhead(S, d, job, plain = false) {
  const end = add(d, 7), inWeek = x => x.date > d && x.date <= end, name = id => S.projects.find(p => p.id === id)?.name;
  return [...S.events.filter(e => e.cal === 'work' && inJob(S, e, job)).map(e => ({ kind: 'event', id: e.id, date: dateOf(e, e.every || e.yearly ? add(d, 1) : d), title: e.title, sub: [e.start != null ? clock(e.start) : 'All day', !job && tag(S, e)].filter(Boolean).join(', '), at: e.start ?? -1 })),
    ...S.tasks.filter(t => t.cal === 'work' && t.date && !t.done && !off(S, t) && inJob(S, t, job)).map(t => ({ kind: 'task', id: t.id, date: t.date, title: t.text, sub: [!job && tag(S, t), plain ? '' : name(t.project) || 'Task', taskNote(t)].filter(Boolean).join(', '), at: 1440 })),
    ...S.projects.filter(p => !plain && p.due && !p.done && !off(S, p) && inJob(S, p, job)).map(p => ({ kind: 'project', id: p.id, date: p.due, title: p.name, sub: 'Project due', at: 1441 }))].filter(inWeek).sort((a, b) => n(a.date) - n(b.date) || a.at - b.at);
}
export const progress = (S, id) => { const t = S.tasks.filter(t => t.project === id); return { done: t.filter(t => t.done).length, all: t.length }; };

export const nextStep = (S, id) => S.tasks.filter(t => t.project === id && !t.done && t.date).map(t => t.date).sort()[0] || null;
export const finished = (S, p) => { if (p.done || !p.rep) return !!p.done; const { done, all } = progress(S, p.id); return done === all; };

export function streak(S, id, today) {
  const has = d => S.days[d]?.habits.includes(id);
  let now = 0, d = has(today) ? today : add(today, -1); while (has(d)) { now++; d = add(d, -1); }
  let best = 0, run = 0, prev = null;
  for (const k of Object.keys(S.days).sort()) if (has(k)) { run = prev && diff(prev, k) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = k; }
  return { now, best };
}

// Everything ahead, from wherever it lives: events, bills, head shower.
export function coming(S, today) {
  const out = S.events.map(e => ({ kind: 'event', id: e.id, date: dateOf(e, e.every || e.yearly ? add(today, 1) : today), title: e.title, sub: e.start != null ? clock(e.start) : yearsText(e, dateOf(e, add(today, 1)) || today) || 'All day', at: e.start ?? -1, cal: e.cal })).filter(e => e.date > today);
  const h = hair(S, today); if (h.due > today) out.push({ kind: 'hair', id: 'hair', date: h.due, title: 'Head shower', sub: 'and scalp oil', at: -1, cal: 'home' });
  for (const p of S.projects) if (p.due > today && !p.done && !off(S, p)) out.push({ kind: 'project', id: p.id, date: p.due, title: p.name, sub: 'Project due', at: 1441, cal: 'work' });
  for (const b of S.books || []) for (const x of datesOf(b)) if (x.date > today && !x.done) out.push({ kind: 'book', id: b.id, date: x.date, title: x.title, sub: 'Bibliophile', at: 1442, cal: 'home' });
  if (S.learn) for (const a of studyDates(S)) if (a.date > today && !a.done) out.push({ kind: 'study', id: a.s ? a.id : a.topic.id, page: !a.s, date: a.date, title: a.title, sub: a.s ? [a.s.start != null && clock(a.s.start), studySub(S, a.s)].filter(Boolean).join(', ') : 'Learning', at: a.s?.start ?? 1442, cal: 'home' });
  if (S.goals) for (const a of aimDates(S)) if (a.date > today && !a.done) out.push({ kind: 'dream', id: a.goal, date: a.date, title: a.title, sub: a.sub, at: 1442, cal: 'home' });
  for (const x of S.shows || []) { const a = nextAir(x, today); if (a) out.push({ kind: 'show', id: x.id, date: a.date, title: x.title, sub: `Episode ${a.ep}`, at: 1443, cal: 'home' }); for (const d of showDates(x)) if (typeof d.which === 'string' && d.date > today) out.push({ kind: 'show', id: x.id, date: d.date, title: d.title, sub: d.sub || 'Cinephile', at: 1443, cal: 'home' }); }
  return out.sort((a, b) => n(a.date) - n(b.date) || a.at - b.at);
}
export const nextBill = (S) => S.money.bills.filter(b => !b.paid).sort((a, b) => n(a.date) - n(b.date))[0];
export const countdowns = (S, today) => S.events.filter(e => e.count).map(e => ({ id: e.id, title: e.title, date: dateOf(e, today), made: e.made || today, first: !!e.first })).filter(e => e.date >= today).sort((a, b) => b.first - a.first || n(a.date) - n(b.date)).map(e => ({ ...e, days: diff(today, e.date) }));

export const rupees = x => (x < 0 ? '−' : '') + '₹' + Math.abs(Math.round(x)).toLocaleString('en-IN');
export const sleepWord = m => m < 300 ? 'poor' : m < 390 ? 'fair' : m < 480 ? 'good' : 'great';

// What the month reset shows once a page is torn off.
export function lookBack(S, month, today) {
  const days = []; for (let i = 1; i <= dim(month); i++) { const d = `${month}-${String(i).padStart(2, '0')}`; days.push([d, S.days[d]]); }
  const logged = days.filter(([, x]) => x), sl = logged.map(([, x]) => x.sleep).filter(x => x != null);
  return {
    sleep: sl.length ? Math.round(sl.reduce((a, b) => a + b, 0) / sl.length) : null,
    full: logged.filter(([, x]) => x.water >= S.settings.goal).length,
    tasks: S.tasks.filter(t => t.done && ym(t.done) === month).length,
    habits: S.habits.map(h => ({ name: h.name, n: logged.filter(([, x]) => x.habits.includes(h.id)).length })),
    left: S.tasks.filter(t => !t.done && t.date && ym(t.date) <= month && !off(S, t)),
    days, any: logged.length > 0,
  };
}
export const padState = (S, today) => ({ month: S.pad, ended: S.pad < ym(today), left: S.pad === ym(today) ? dim(S.pad) - +today.slice(8) : 0, next: addM(S.pad, 1) });
export { near };
