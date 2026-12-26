// The rules for the life wheel, with no drawing in them. S.parts are the parts of my life, S.wheel holds a mark from 1 to 10 for each, month by month.
import { addM, dim, hours, monthName } from './dates.js';
import { numbers } from './look.js';
import { rupees } from './logic.js';

export const PARTS = [['health', 'Health'], ['work', 'Work'], ['money', 'Money'], ['home', 'Home'], ['love', 'Love'], ['people', 'My people'], ['learn', 'Learning'], ['me', 'Me time']].map(([id, name]) => ({ id, name }));
export const markOf = (S, m, id) => S.wheel[m]?.[id] || 0;
export const before = m => addM(m, -1);
export function setMark(S, m, id, v) { const w = S.wheel[m] ||= {}; delete w.fake; if (v) w[id] = Math.min(10, Math.max(1, Math.round(v))); else delete w[id]; if (!Object.keys(w).length) delete S.wheel[m]; }
// How a mark moved since the month before, or null when one of the two is missing.
export const change = (S, m, id) => { const a = markOf(S, before(m), id), b = markOf(S, m, id); return a && b ? b - a : null; };

// What the planner already knows about that part this month, as a hint before I mark it.
export function fact(S, m, id, today) {
  const from = `${m}-01`, to = `${m}-${dim(m)}`, inside = d => d && d >= from && d <= to, many = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`, N = numbers(S, from, to, today);
  if (id === 'health') return [N.sleep != null && `${hours(N.sleep)} of sleep a night`, N.water && `water finished on ${many(N.water, 'day')}`].filter(Boolean).join(', ');
  if (id === 'work') { const k = S.tasks.filter(t => t.cal === 'work' && inside(t.done)).length; return k ? `${many(k, 'task')} ticked off` : ''; }
  if (id === 'money') return N.spent ? `${rupees(N.spent)} spent, of what I wrote down` : '';
  if (id === 'learn') { const k = S.study.filter(s => inside(s.done)).length + S.learn.reduce((a, x) => a + x.parts.filter(p => inside(p.done)).length, 0); return k ? `${many(k, 'step')} done` : ''; }
  if (id === 'me') { const k = Object.keys(S.days).filter(d => inside(d) && S.days[d].habits?.includes('read')).length; return k ? `Read on ${many(k, 'day')}` : ''; }
  return '';
}

// One or two calm sentences about the whole wheel.
export function saying(S, m) {
  const l = S.parts.map(p => ({ ...p, v: markOf(S, m, p.id), by: change(S, m, p.id) })), on = l.filter(p => p.v), left = l.length - on.length;
  if (!on.length) return `How full did each part of ${monthName(m)} feel? Go with your gut.`;
  if (left) return `${left} left to mark. There are no right answers.`;
  const vs = l.map(p => p.v), low = l.reduce((a, b) => b.v < a.v ? b : a), up = l.reduce((a, b) => (b.by ?? 0) > (a.by ?? 0) ? b : a), first = up.by > 1 ? `${up.name} is up ${up.by} since ${monthName(before(m))}. ` : '';
  return first + (Math.max(...vs) - low.v < 3 ? 'A nice round wheel.' : `${low.name} could use a little care.`);
}
