// The rules for the Dream page, with no drawing in them. Goals sit in S.goals, the bucket list in S.wishes.
// Medals are not saved anywhere: they are worked out from the days, so a corrected day corrects its medal too.
import { add, n, iso, ym, diff, dim } from './dates.js';
import { seedOf, lines } from './shelf.js';
export const AREAS = [['self', 'Me', 'straw'], ['travel', 'Travel', 'mist'], ['love', 'Wedding', 'clay'], ['home', 'Home', 'sage'], ['craft', 'Making', 'oat'], ['body', 'Health', 'mist'], ['money', 'Money', 'sage'], ['learn', 'Learning', 'straw']];
export const areaOf = k => AREAS.find(a => a[0] === k) || AREAS[0];
export const newGoal = (id, v = {}) => ({ id, title: '', area: 'self', why: '', steps: [], due: null, ev: null, wish: null, done: null, pic: null, crop: null, at: Date.now(), ...v });
export const newWish = (id, v = {}) => ({ id, title: '', area: 'self', why: '', cost: null, date: null, ev: null, goal: null, done: null, pic: null, crop: null, at: Date.now(), ...v });
const by = (S, k, id) => id && S[k].find(x => x.id === id) || null;

/* Goals. A step can stand for a task or an event that already exists, so it is never typed twice. */
export const stepDone = (S, s, today) => s.task ? by(S, 'tasks', s.task)?.done || null : s.ev ? (d => d && d < today ? d : null)(by(S, 'events', s.ev)?.date) : s.done;
export const stepBy = (S, s) => s.task ? by(S, 'tasks', s.task)?.date || null : s.ev ? by(S, 'events', s.ev)?.date || null : s.by || null;
export const dueOf = (S, x) => by(S, 'events', x.ev)?.date || x.due || null;
export function stepsOf(S, g, today) { const l = g.steps.map(s => ({ ...s, was: stepDone(S, s, today), on: stepBy(S, s), goal: g })); return { list: l, all: l.length, done: l.filter(s => s.was).length, next: l.find(s => !s.was) || null }; }
export function tickStep(S, gid, sid, today) { const s = by(S, 'goals', gid).steps.find(s => s.id === sid); if (s.ev) return s; if (s.task) { const t = by(S, 'tasks', s.task); if (t) t.done = t.done ? null : today; } else s.done = s.done ? null : today; return s; }
export function finishGoal(S, id, today) { const g = by(S, 'goals', id); g.done = g.done ? null : today; const w = S.wishes.find(w => w.goal === id); if (w) w.done = g.done; return g; }
export const goals = (S, q = '') => find(S.goals, q).sort((a, b) => !!a.done - !!b.done || (a.done ? b.done.localeCompare(a.done) : (dueOf(S, a) || '9').localeCompare(dueOf(S, b) || '9')) || a.at - b.at);
export const wishes = (S, q = '') => find(S.wishes, q).sort((a, b) => !!a.done - !!b.done || a.at - b.at);
const find = (l, q) => { const w = q.toLowerCase().split(/\s+/).filter(Boolean); return l.filter(x => w.every(k => `${x.title} ${x.why} ${areaOf(x.area)[1]} ${(x.steps || []).map(s => s.text).join(' ')}`.toLowerCase().includes(k))); };
export const allSteps = (S, today, q = '') => goals(S, q).flatMap(g => stepsOf(S, g, today).list).sort((a, b) => !!a.was - !!b.was || (a.was ? b.was.localeCompare(a.was) : (a.on || '9').localeCompare(b.on || '9')));

/* The bucket list: one tap makes a goal of it, or a trip */
export function toGoal(S, wid, id) { const w = by(S, 'wishes', wid); S.goals.push(newGoal(id, { title: w.title, area: w.area, why: w.why, pic: w.pic, crop: w.crop, ev: w.ev, wish: wid })); w.goal = id; }
export function toTrip(S, wid, id, from, until, today) { const w = by(S, 'wishes', wid); S.events.push({ id, title: w.title, date: from, until: until > from ? until : null, start: null, end: null, cal: 'home', place: '', note: '', look: 'pass', travel: 0, count: true, yearly: false, made: today }); w.ev = id; const g = by(S, 'goals', w.goal); if (g && !g.ev) g.ev = id; }
export const doneWish = (S, id, today) => { const w = by(S, 'wishes', id); w.done = w.done ? null : today; const g = by(S, 'goals', w.goal); if (g) g.done = w.done; return w; };
export function dropAim(S, k, id) { S[k] = S[k].filter(x => x.id !== id); for (const w of S.wishes) if (k === 'goals' && w.goal === id) w.goal = null; for (const g of S.goals) if (k === 'wishes' && g.wish === id) g.wish = null; }

/* On the Calendar, Coming up and Today: steps with a day, and the day a goal is due. What stands for a task or an event is there already. */
export const aimDates = S => S.goals.flatMap(g => [...g.steps.filter(s => s.by && !s.task && !s.ev && (!g.done || s.done)).map(s => ({ id: `${g.id}:${s.id}`, goal: g.id, date: s.by, title: s.text, sub: g.title, done: !!s.done, step: true })), ...(g.due && !dueEv(S, g) ? [{ id: `${g.id}:due`, goal: g.id, date: g.due, title: g.title, sub: g.done ? 'Goal reached' : 'Goal', done: !!g.done }] : [])]);
const dueEv = (S, g) => !!by(S, 'events', g.ev);
export const moveAim = (S, id, to) => { const [g, s] = id.split(':'), x = by(S, 'goals', g); if (s === 'due') x.due = to; else x.steps.find(y => y.id === s).by = to; };
export const aimsToday = (S, d) => aimDates(S).filter(a => a.step && !by(S, 'goals', a.goal).done).filter(a => { const s = by(S, 'goals', a.goal).steps.find(s => s.id === a.id.split(':')[1]); return s.done ? s.done === d : a.date <= d; });

/* Medals */
export const KINDS = [
  ['water', 'Water', 'drop', 'days of finishing my water', (S, d) => S.days[d]?.water >= S.settings.goal],
  ['sleep', 'Slept well', 'moon', 'nights of seven hours or more', (S, d) => S.days[d]?.sleep >= 420],
  ['read', 'Reading', 'notebook', 'days with a book', (S, d) => !!S.days[d]?.habits?.includes('read')],
  ['steps', 'Steps', 'fitness', 'days of reaching my steps', (S, d) => S.fit[d]?.steps >= S.settings.steps],
  ['ate', 'Ate well', 'food', 'days of eating what I planned', (S, d) => S.meals.filter(m => m.date === d && m.had && !m.out).length > 1],
];
export const TIERS = { week: ['Week', 5, 'clay'], month: ['Month', 20, 'mist'], year: ['Year', 240, 'straw'], goal: ['Goal', 1, 'straw'], wish: ['Bucket list', 1, 'sage'] };
export const monday = d => add(d, -((n(d) + 3) % 7));
const bounds = (tier, d) => tier === 'week' ? [monday(d), add(monday(d), 6)] : tier === 'month' ? [`${ym(d)}-01`, `${ym(d)}-${dim(ym(d))}`] : [`${d.slice(0, 4)}-01-01`, `${d.slice(0, 4)}-12-31`];
const spent = (S, a, b) => S.money.spends.some(x => x.date >= a && x.date <= b);
export function medals(S, today) {
  const dates = [...new Set([...Object.keys(S.days), ...Object.keys(S.fit), ...S.meals.map(m => m.date)])].filter(d => d <= today).sort(), out = [];
  for (const [kind, name, art, say, hit] of KINDS) {
    const good = dates.filter(d => hit(S, d));
    for (const tier of ['week', 'month', 'year']) { const by = new Map(); for (const d of good) { const [a] = bounds(tier, d); by.set(a, [...(by.get(a) || []), d]); }
      for (const [a, l] of by) if (l.length >= TIERS[tier][1]) out.push({ id: `${kind}:${tier}:${a}`, kind, name, art, tier, from: a, to: bounds(tier, a)[1], count: l.length, say: `${l.length} ${say}`, at: l[TIERS[tier][1] - 1] }); }
  }
  // A week without spending only counts when I was writing my spending down around it.
  const first = S.money.spends.map(x => x.date).sort()[0]; if (first) for (let a = add(monday(first), 7); add(a, 6) < today; a = add(a, 7)) if (!spent(S, a, add(a, 6)) && spent(S, add(a, -14), add(a, -1))) out.push({ id: `spend:week:${a}`, kind: 'spend', name: 'No-spend', art: 'purse', tier: 'week', from: a, to: add(a, 6), count: 7, say: '7 days without spending', at: add(a, 6) });
  for (const g of S.goals) if (g.done) out.push({ id: `goal:${g.id}`, kind: 'goal', name: g.title, art: 'flag', tier: 'goal', at: g.done, say: 'A goal I reached', count: 0 });
  for (const w of S.wishes) if (w.done && !by(S, 'goals', w.goal)) out.push({ id: `wish:${w.id}`, kind: 'wish', name: w.title, art: 'star', tier: 'wish', at: w.done, say: 'Off my bucket list', count: 0 });
  return out.sort((a, b) => b.at.localeCompare(a.at) || a.id.localeCompare(b.id));
}
// This week's, not earned yet.
export function reach(S, today) {
  const a = monday(today), end = add(a, 6), need = TIERS.week[1];
  return KINDS.map(([kind, name, art, say, hit]) => { let c = 0; for (let d = a; d <= today; d = add(d, 1)) if (hit(S, d)) c++; return { id: `${kind}:week:${a}`, kind, name, art, tier: 'week', from: a, to: end, count: c, need, say, soon: true, can: need - c <= diff(today, end) + (hit(S, today) ? 0 : 1) }; }).filter(m => m.count < need).sort((x, y) => y.count - x.count);
}
export const quoteFor = (S, id) => { const l = lines(S); return l.length ? l[seedOf(id) % l.length] : null; };
export const bareAim = s => s.toLowerCase().replace(/^(the|a|an|my) /, '').trim();
export const findAim = (S, k, t) => S[k].find(x => bareAim(x.title) === bareAim(t)) || null;
