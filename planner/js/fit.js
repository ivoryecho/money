// The rules for Fitness, with no drawing in them. A day's numbers sit in S.fit, exercise sessions in S.moves.
import { add, diff } from './dates.js';
export const TOTALS = ['steps', 'km', 'flights', 'stand', 'kcal'], VITALS = ['hr', 'breath', 'temp', 'o2'];
export const KINDS = [['iwalk', 'Indoor walk'], ['walk', 'Walk'], ['lift', 'Workout'], ['cycle', 'Cycling'], ['run', 'Run'], ['yoga', 'Yoga'], ['other', 'Something else']];
export const nameOf = m => m.name || KINDS.find(k => k[0] === m.kind)?.[1] || 'Exercise';
export const LIMIT = { steps: [0, 99999], km: [0, 200], flights: [0, 500], stand: [0, 24], kcal: [0, 20000], hr: [25, 230], lo: [25, 230], hi: [25, 230], breath: [4, 60], temp: [30, 43], o2: [50, 100] };
const EMPTY = Object.freeze({});
export const fitOf = (S, d) => S.fit[d] || EMPTY;
// Writing on a made-up day keeps it, the same as everywhere else.
export function setFit(S, d, k, v) { const x = S.fit[d] ||= {}; delete x.fake; if (v == null) delete x[k]; else x[k] = v; if (!Object.keys(x).length) delete S.fit[d]; }

export const toF = c => Math.round((c * 9 / 5 + 32) * 10) / 10, toC = f => Math.round((f - 32) * 5 / 9 * 100) / 100;
// A thermometer in India shows either. Nobody has a body temperature of 98°C or 37°F, so the number says which it is.
export const readTemp = v => v > 60 ? toC(v) : v;

export const week = (S, end) => Array.from({ length: 7 }, (_, i) => { const d = add(end, i - 6); return { d, steps: fitOf(S, d).steps ?? null }; });
export const movesSince = (S, from, to) => S.moves.filter(m => m.date >= from && m.date <= to).sort((a, b) => b.date.localeCompare(a.date) || (b.start ?? 0) - (a.start ?? 0));
// The newest reading, and what is usual for this one person: the middle of the 28 days before it. Never a medical range.
export function vital(S, k, today) {
  const ds = Object.keys(S.fit).filter(d => d <= today && S.fit[d][k] != null).sort(), last = ds.at(-1); if (!last) return null;
  const from = add(today, -27), list = ds.filter(d => d >= from).map(d => ({ d, v: S.fit[d][k] })), before = ds.filter(d => d < last && diff(d, last) <= 28).map(d => S.fit[d][k]).sort((a, b) => a - b);
  const q = p => before[Math.round(p * (before.length - 1))]; return { d: last, v: S.fit[last][k], list, usual: before.length >= 5 ? [q(.1), q(.9)] : null };
}

// The newest day whose lowest and highest heart rate are both known.
export function beats(S, today) { const d = Object.keys(S.fit).filter(d => d <= today && S.fit[d].lo != null && S.fit[d].hi != null).sort().at(-1); return d ? { d, lo: S.fit[d].lo, hi: S.fit[d].hi } : null; }

// What came from the phone goes in here. ph and slept remember what the phone wrote, so anything typed or changed by hand can be told apart.
export function bringIn(S, found, today) {
  const out = { days: 0, nights: 0, moves: 0 };
  for (const [d, f] of Object.entries(found.days)) {
    if (d > today) continue; const keys = [...TOTALS, ...VITALS, 'lo', 'hi'].filter(k => f[k] != null);
    if (keys.length) { if (S.fit[d]?.fake) delete S.fit[d]; const x = S.fit[d] ||= {}, ph = x.ph ||= {}; out.days++;
      for (const k of keys) { const mine = x[k] != null && x[k] !== ph[k]; if (!mine) x[k] = f[k]; else if (TOTALS.includes(k)) x[k] = Math.max(x[k], f[k]); ph[k] = f[k]; } }
    if (f.sleep) { if (S.days[d]?.fake) delete S.days[d]; const x = S.days[d] ||= { sleep: null, water: 0, pills: {}, mood: {}, habits: [] }; if (x.sleep == null || x.sleep === x.slept) x.sleep = f.sleep; x.slept = f.sleep; out.nights++; }
  }
  const same = (a, b) => a.id === b.id || !b.id.startsWith('h-') && a.date === b.date && a.kind === b.kind && Math.abs(a.min - b.min) <= 5;
  for (const m of found.moves) { if (m.date > today) continue; out.moves++; if (!S.moves.some(x => same(m, x))) S.moves.push(m); }
  return out;
}
