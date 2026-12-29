// The rules for Looking back, with no drawing in them. Nothing here is typed in: a week, a month and a year are read from what is already saved.
import { add, diff, dim, ym, addM, clock } from './dates.js';
import { spread, over, weekStart } from './cal.js';
import { medals, lows, brushed, brushes } from './aims.js';
import { off } from './jobs.js';
import { readHabit } from './shelf.js';
import { hair } from './logic.js';
import { studyName, studySub } from './study.js';
import { nameOf } from './fit.js';

export const weekEnd = a => add(a, 6), monthEnd = m => `${m}-${dim(m)}`;
export const daysIn = (from, to) => Array.from({ length: diff(from, to) + 1 }, (_, i) => add(from, i));
export const moodOf = x => x?.mood?.pm?.[0] ?? x?.mood?.am?.[0] ?? null;
export const firstDay = S => Object.keys(S.days).sort()[0] || null;
// The first day any spending was written down. Before it, a day without spending says nothing.
export const firstSpend = S => S.money.spends.map(x => x.date).sort()[0] || null;
export const noSpend = (S, d, today) => { const a = firstSpend(S); return !!a && d >= a && d <= today && !S.money.spends.some(x => x.date === d && x.amt > 0); };

/* What a day can be judged by. level is 0 to 4, or null when nothing was written down. good is a day worth counting. */
export function measures(S) {
  const read = readHabit(S), habit = h => ({ id: `h:${h.id}`, name: h === read ? 'Reading' : h.name, unit: h === read ? 'days with a book' : 'days done', level: (S, d) => S.days[d]?.habits?.includes(h.id) ? 4 : null });
  const steps = h => ({ id: 'h:steps', name: h.name, unit: 'days of reaching my steps', level: (S, d) => { const k = S.fit[d]?.steps; return k == null ? null : Math.min(4, Math.floor(k / S.settings.steps * 4)); } });
  return [
    { id: 'mood', name: 'Mood', unit: 'good days', level: (S, d) => moodOf(S.days[d]), good: 3 },
    ...(read ? [habit(read)] : []), ...S.habits.filter(h => h !== read).map(h => h.id === 'steps' ? steps(h) : habit(h)),
    { id: 'spend', name: 'No-spend', unit: 'days without spending', level: (S, d, today) => noSpend(S, d, today) ? 4 : null },
    { id: 'water', name: 'Water', unit: 'days of finishing my water', level: (S, d) => { const w = S.days[d]?.water; return w ? Math.min(4, Math.floor(w / S.settings.goal * 4)) : null; } },
    { id: 'sleep', name: 'Sleep', unit: 'nights of seven hours or more', level: (S, d) => { const m = S.days[d]?.sleep; return m == null ? null : m < 300 ? 0 : m < 360 ? 1 : m < 420 ? 2 : m < 480 ? 3 : 4; }, good: 3 },
  ];
}
export const measure = (S, id) => { const l = measures(S); return l.find(m => m.id === id) || l[0]; };
export const isGood = (m, v) => v != null && v >= (m.good ?? 4);
// How often, and the longest stretch without a gap.
export function runOf(S, m, from, to, today) {
  let n = 0, seen = 0, run = 0, best = 0, bestEnd = null; for (const d of daysIn(from, to < today ? to : today)) { const v = m.level(S, d, today); if (v != null) seen++; if (isGood(m, v)) { n++; if (++run > best) { best = run; bestEnd = d; } } else run = 0; }
  return { n, seen, best, from: best ? add(bestEnd, 1 - best) : null, to: bestEnd };
}

/* The numbers for any stretch of days */
export function numbers(S, from, to, today) {
  const l = to < from ? [] : daysIn(from, to < today ? to : today), days = l.map(d => S.days[d]).filter(Boolean), sl = days.map(x => x.sleep).filter(x => x != null), st = l.map(d => S.fit[d]?.steps).filter(x => x != null), sum = a => a.reduce((x, y) => x + y, 0), inside = d => d >= from && d <= to;
  const wet = Object.keys(S.days).filter(d => S.days[d].water > 0).sort()[0] || from; // days before the first drink was ever written down don't count
  const bills = S.money.bills.filter(b => b.paid && !b.still && inside(b.paid));
  return {
    past: l.filter(d => d >= wet).length, nights: sl.length, sleep: sl.length ? Math.round(sum(sl) / sl.length) : null, water: days.filter(x => x.water >= S.settings.goal).length, steps: st.length ? Math.round(sum(st) / st.length) : null,
    tasks: S.tasks.filter(t => t.done && inside(t.done)).length, spent: sum(S.money.spends.filter(x => inside(x.date)).map(x => x.amt)) + sum(bills.map(b => b.amt)),
    brush: brushes(S) ? l.filter(d => brushed(S, d)).length : null, any: days.length > 0 || S.tasks.some(t => t.done && inside(t.done)),
  };
}

/* What got done, day by day. Each thing sits on the day it really happened, not the day it was planned for. */
export function doings(S, from, to, today, now = 1440) {
  const out = new Map(), end = to < today ? to : today; if (end < from) return out; for (const d of daysIn(from, end)) out.set(d, []);
  const put = (d, x) => out.get(d)?.push(x);
  for (const [d, l] of spread(S, from, end, today)) for (const x of l) if (x.kind === 'event' && !x.gone && x.look !== 'away') { if (x.look === 'holiday' || x.part === x.len && over(x, today, now)) put(d, { kind: x.look === 'holiday' ? 'holiday' : 'event', title: x.title, cal: x.cal, every: !!x.every, sub: x.start == null ? '' : clock(x.start) }); }
  for (const t of S.tasks) if (t.done) put(t.done, { kind: 'task', title: t.text, cal: t.cal, sub: t.project && S.projects.find(p => p.id === t.project)?.name || '' });
  for (const g of S.goals) { for (const s of g.steps) if (s.done && !s.task && !s.ev) put(s.done, { kind: 'dream', title: s.text, sub: g.title }); if (g.done) put(g.done, { kind: 'dream', title: g.title, sub: 'Goal reached' }); }
  for (const w of S.wishes) if (w.done && !S.goals.some(g => g.id === w.goal)) put(w.done, { kind: 'dream', title: w.title, sub: 'Off my bucket list' });
  for (const s of S.study) if (s.done) put(s.done, { kind: 'learn', title: studyName(S, s), sub: studySub(S, s) }); for (const x of S.learn) { for (const p of x.parts) if (p.done) put(p.done, { kind: 'learn', title: p.text, sub: x.title }); if (x.ended) put(x.ended, { kind: 'learn', title: x.title, sub: 'Finished' }); }
  for (const b of S.books) if (b.state === 'done' && b.ended) put(b.ended, { kind: 'book', title: b.title, sub: 'Finished the book' });
  for (const x of S.shows) { for (const l of x.log || []) put(l.date, { kind: 'show', title: x.title, sub: l.a < l.b ? `Episodes ${l.a} to ${l.b}` : `Episode ${l.b}` }); if (x.state === 'done' && x.ended && !x.ev) put(x.ended, { kind: 'show', title: x.title, sub: x.kind === 'film' ? 'Watched' : 'Finished' }); }
  for (const m of S.moves) put(m.date, { kind: 'move', title: nameOf(m), sub: m.min ? `${m.min} min` : '' });
  for (const b of S.money.bills) if (b.paid) put(b.paid, { kind: 'bill', title: b.title, sub: 'Paid' });
  for (const d of S.hair.log) put(d, { kind: 'hair', title: 'Head shower', sub: '' });
  return out;
}

/* What is still open, and what to do with it */
export const leftOver = (S, to, today) => { const end = to < today ? to : today, last = to <= today; return S.tasks.filter(t => !t.done && !t.made && t.date && (last ? t.date <= end : t.date < end) && !off(S, t)).sort((a, b) => a.date.localeCompare(b.date) || a.ord - b.ord); };
// Someday only makes sense where a thing without a date can still be found: my own list, or a project.
export const canWait = t => t.cal !== 'work' || !!t.project;
export function carry(S, picks, to) {
  for (const t of S.tasks) { const p = picks[t.id]; if (p === 'next') { t.date = to; delete t.from; } else if (p === 'some' && canWait(t)) { t.date = null; delete t.from; if (t.cal !== 'work') t.mine = true; } }
  S.tasks = S.tasks.filter(t => picks[t.id] !== 'drop');
}
export const lookKey = (tier, a) => `${tier}:${a}`;
export const nextStart = (tier, a, today) => { const d = tier === 'week' ? add(a, 7) : `${addM(a, 1)}-01`; return d > today ? d : today; };
export function close(S, tier, a, picks, today) { carry(S, picks, nextStart(tier, a, today)); S.looks[lookKey(tier, a)] = today; if (tier === 'month' && S.pad === a && a < ym(today)) S.pad = addM(a, 1); }
// The week to open with: last week, if it is only just over and nobody has looked back at it yet.
export function weekFor(S, today) { const a = weekStart(today), was = add(a, -7); return diff(a, today) < 3 && !S.looks[lookKey('week', was)] && daysIn(was, add(was, 6)).some(d => S.days[d]) ? was : a; }
export const monthFor = (S, today) => S.pad < ym(today) ? S.pad : ym(today);

export const won = (S, tier, a, today) => { const from = tier === 'week' ? a : `${a}-01`, to = tier === 'week' ? add(a, 6) : monthEnd(a), mine = m => m.from ? m.tier === tier ? m.from === from : tier === 'month' && m.tier === 'week' && m.at >= from && m.at <= to : m.at >= from && m.at <= to; return [...medals(S, today).filter(mine), ...lows(S, today).filter(m => m.tier === tier && m.from === from)]; };

/* What is waiting on the other side */
export function ahead(S, from, to, today, big = false) {
  const h = hair(S, today); return [...spread(S, from, to, today)].map(([d, l]) => ({ d, list: l.filter(x => x.kind === 'event' ? !x.gone && (x.part === 0 || d === from) && (!big || x.look !== 'slip' && !x.every || x.count) : big ? x.kind === 'show' && x.fresh && x.show.kind === 'film' : x.kind === 'hair' ? x.id === 'hair' && !x.done && !!h.due : x.kind === 'bill' ? !x.done : x.kind === 'come' ? !x.got : ['task', 'project', 'study', 'dream', 'trip'].includes(x.kind) ? !x.done && !x.again : x.kind === 'show' ? !!x.fresh : false)
    .map(x => ({ kind: x.kind, title: x.turns ? `${x.title}, ${x.turns.toLowerCase()}` : x.title, cal: x.cal, holiday: x.look === 'holiday', sub: x.start != null ? clock(x.start) : x.kind === 'show' ? x.sub : '' })) }));
}
