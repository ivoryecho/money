// Jobs that come back: the same days each month (a newsletter), or certain weekdays (an email every other Tuesday).
// Each month gets its own project with the steps already dated, ready to tick, move or delete like any other.
import { off } from './jobs.js';
import { n, add, on, ym, addM, dim, monthName, weekday } from './dates.js';
const dow = d => (n(d) + 4) % 7, monday = d => n(d) - (dow(d) + 6) % 7;

// Saturday moves back to Friday, Sunday on to Monday, but never into another month.
export function workdayOf(month, day) {
  const want = on(month, day), w = dow(want), d = w === 6 ? add(want, -1) : w === 0 ? add(want, 1) : want;
  return ym(d) > month ? add(d, -3) : ym(d) < month ? add(d, 3) : d;
}
// Holidays and leave written on the calendar are not working days. Someone else being away doesn't count.
export function daysOff(S) {
  const out = new Set(); for (const e of S.events) if (!e.yearly && !e.every && (e.look === 'holiday' || e.cal === 'work' && /\bleave\b/i.test(e.title))) for (let d = e.date; d <= (e.until || e.date); d = add(d, 1)) out.add(d); return out;
}
// Days told by where they stand: the working day nearest the middle, or counted back from the last working day.
export const PLACES = [['mid', 'Middle of the month'], ['end-2', 'Third last working day'], ['end-1', 'Second last working day'], ['end', 'Last working day']];
export function dayAt(month, day, offs = new Set()) {
  if (typeof day === 'number') return workdayOf(month, day); const w = Array.from({ length: dim(month) }, (_, i) => on(month, i + 1)).filter(d => dow(d) % 6 && !offs.has(d));
  if (day === 'first') return w[0]; if (day === 'mid') { const gap = d => Math.abs(+d.slice(8) - 15); return w.reduce((a, d) => gap(d) < gap(a) ? d : a); }
  return w.at(-1 - +(day.split('-')[1] || 0));
}
export function datesIn(r, month, offs) {
  // A step with a start runs from that day to its own.
  if (r.kind === 'month') return r.steps.map(s => { const date = dayAt(month, s.day, offs), from = s.from && dayAt(month, s.from, offs); return { id: `${r.id}:${month}:${s.id}`, text: s.text, date, ...(from && from < date ? { from } : {}) }; });
  const out = r.make ? [{ id: `${r.id}:${month}:make`, text: `Make the ${monthName(month)} flyers for ${r.name}`, date: dayAt(month, 'first', offs), makes: `${r.id}:${month}` }] : [];
  // anew: the count starts again each month, from the first week that has the first of these days. If the last one of the month (the last Thursday, say) comes after all of them, it is added.
  const all = Array.from({ length: dim(month) }, (_, i) => on(month, i + 1)), order = d => (d + 6) % 7, days = [...r.days].sort((a, b) => order(a) - order(b)), start = r.anew ? all.find(d => dow(d) === days[0]) : r.from;
  const got = all.filter(d => d >= r.from && d >= start && days.includes(dow(d)) && (monday(d) - monday(start)) / 7 % r.every === 0), tail = r.anew && all.findLast(d => dow(d) === days.at(-1)); if (tail && tail >= r.from && !(got.at(-1) >= tail)) got.push(tail);
  for (const d of got) out.push({ id: `${r.id}:${d}`, text: r.name, date: d, ...(r.make ? { make: true, made: null, ...(r.by ? { by: r.by } : {}) } : {}) });
  return out;
}
// Lays out this month, and the next one once it is ten days away. A month is laid out once, so what you delete stays deleted.
export function fill(S, today) {
  let changed = false; const offs = daysOff(S);
  for (const month of new Set([ym(today), ym(add(today, 10))])) for (const r of S.repeats) {
    const key = `${r.id}:${month}`; if (S.made.includes(key) || off(S, r)) continue; S.made.push(key); changed = true;
    const steps = datesIn(r, month, offs).filter(x => x.date >= r.since && !S.tasks.some(t => t.id === x.id)); if (!steps.length) continue;
    if (!r.loose && !S.projects.some(p => p.id === key)) S.projects.push({ id: key, name: `${r.name}, ${monthName(month)}`, due: null, done: false, note: r.note || '', rep: r.id, month, job: r.job });
    let ord = Math.max(0, ...S.tasks.map(t => t.ord)); for (const x of steps) S.tasks.push({ ...x, cal: 'work', done: null, top: false, pri: 0, ord: ++ord, ...(r.loose ? { job: r.job } : { project: key }), ...(r.memo ? { memo: r.memo } : {}), rep: r.id });
  }
  return changed;
}
// After an edit: what is done or already late stays, everything from today on is laid out again.
export function replan(S, id, today) {
  const r = S.repeats.find(r => r.id === id), now = ym(today); r.since = today;
  S.tasks = S.tasks.filter(t => t.rep !== id || t.done || !t.date || t.date < today); S.made = S.made.filter(k => !(k.startsWith(id + ':') && k.slice(id.length + 1) >= now));
  fill(S, today); S.projects = S.projects.filter(p => p.rep !== id || p.month < now || S.tasks.some(t => t.project === p.id));
  for (const p of S.projects) if (p.rep === id) p.job = r.job;
  for (const p of S.projects) if (p.rep === id && p.month >= now) p.name = `${r.name}, ${monthName(p.month)}`;
}
export function nextDate(r, today, offs) { for (let k = 0, m = ym(today); k < 14; k++, m = addM(m, 1)) { const d = datesIn(r, m, offs).map(x => x.date).sort().find(d => d >= today); if (d) return d; } return null; }

const nth = d => d === 31 ? 'last day' : `${d}${d > 10 && d < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][d % 10] || 'th'}`, and = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`;
export { nth };
const spot = d => ({ mid: 15, 'end-2': 29, 'end-1': 30, end: 32 })[d] || d, called = d => PLACES.find(([k]) => k === d)?.[1].toLowerCase() || nth(d), cap = s => s.charAt(0).toUpperCase() + s.slice(1);
export const rule = r => r.kind === 'month' ? `${cap(and([...new Set(r.steps.map(s => s.day))].sort((a, b) => spot(a) - spot(b)).map(called)))}, every month`
  : `${and([...r.days].sort((a, b) => (a + 6) % 7 - (b + 6) % 7).map(d => weekday(add('2027-01-03', d))))}, ${r.every === 1 ? 'every week' : r.every === 2 ? 'every other week' : `every ${r.every} weeks`}${r.anew ? ', fresh each month, and the last one' : ''}`;
