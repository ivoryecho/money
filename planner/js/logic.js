// The rules, with no drawing in them, so they can be tested on their own.
import { add, diff, n, ym, addM, dim, clock, near } from './dates.js';
import { inJob, off, tag } from './jobs.js';

// Head shower: always counted from the day it was really done, never from the plan.
export const hairLast = S => S.hair.log.at(-1) || null;
export const hairNext = (last, every) => last ? add(last, every) : null;
export function hair(S, today) {
  const last = hairLast(S), due = hairNext(last, S.settings.hair);
  return { last, due, doneToday: last === today, late: due ? Math.max(0, diff(due, today)) : 0, isDue: !!due && due <= today };
}

export const yearlyNext = (d, today) => { let y = +today.slice(0, 4); for (;; y++) { const m = `${y}-${d.slice(5, 7)}`, k = `${m}-${String(Math.min(+d.slice(8), dim(m))).padStart(2, '0')}`; if (k >= today && k >= d) return k; } };
export const dateOf = (e, today) => e.yearly ? yearlyNext(e.date, today) : e.date;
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

export const todayTasks = (S, d) => S.tasks.filter(t => t.done ? t.done === d : t.date && t.date <= d && !off(S, t)).sort((a, b) => !!b.top - !!a.top || a.ord - b.ord);

// Work: today, what slipped from earlier days, and the seven days after today.
export function workDay(S, d, job) {
  const t = S.tasks.filter(t => t.cal === 'work' && inJob(S, t, job) && (t.done || !off(S, t))).sort((a, b) => !!b.top - !!a.top || a.ord - b.ord);
  return { events: eventsOn(S, d).filter(e => e.cal === 'work' && inJob(S, e, job)), tasks: t.filter(t => t.done ? t.done === d : t.date === d), carried: t.filter(t => !t.done && t.date && t.date < d) };
}
export function workAhead(S, d, job) {
  const end = add(d, 7), inWeek = x => x.date > d && x.date <= end, name = id => S.projects.find(p => p.id === id)?.name;
  return [...S.events.filter(e => e.cal === 'work' && inJob(S, e, job)).map(e => ({ kind: 'event', id: e.id, date: dateOf(e, d), title: e.title, sub: [e.start != null ? clock(e.start) : 'All day', !job && tag(S, e)].filter(Boolean).join(', '), at: e.start ?? -1 })),
    ...S.tasks.filter(t => t.cal === 'work' && t.date && !t.done && !off(S, t) && inJob(S, t, job)).map(t => ({ kind: 'task', id: t.id, date: t.date, title: t.text, sub: [!job && tag(S, t), name(t.project) || 'Task', t.memo].filter(Boolean).join(', '), at: 1440 })),
    ...S.projects.filter(p => p.due && !p.done && !off(S, p) && inJob(S, p, job)).map(p => ({ kind: 'project', id: p.id, date: p.due, title: p.name, sub: 'Project due', at: 1441 }))].filter(inWeek).sort((a, b) => n(a.date) - n(b.date) || a.at - b.at);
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
  const out = S.events.map(e => ({ kind: 'event', id: e.id, date: dateOf(e, today), title: e.title, sub: e.start != null ? clock(e.start) : 'All day', at: e.start ?? -1, cal: e.cal })).filter(e => e.date > today);
  const h = hair(S, today); if (h.due > today) out.push({ kind: 'hair', id: 'hair', date: h.due, title: 'Head shower', sub: 'and scalp oil', at: -1, cal: 'home' });
  for (const p of S.projects) if (p.due > today && !p.done && !off(S, p)) out.push({ kind: 'project', id: p.id, date: p.due, title: p.name, sub: 'Project due', at: 1441, cal: 'work' });
  return out.sort((a, b) => n(a.date) - n(b.date) || a.at - b.at);
}
export const nextBill = (S) => S.money.bills.filter(b => !b.paid).sort((a, b) => n(a.date) - n(b.date))[0];
export const countdowns = (S, today) => S.events.filter(e => e.count).map(e => ({ id: e.id, title: e.title, date: dateOf(e, today), made: e.made || today })).filter(e => e.date >= today).sort((a, b) => n(a.date) - n(b.date)).map(e => ({ ...e, days: diff(today, e.date) }));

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
