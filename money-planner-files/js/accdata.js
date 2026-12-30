// One account's month: what it started with, every rupee in and out, and what it ended with. No screen code here, so it can be tested.
import { r2 } from './engine.js';
import { ym, addM, add, dim } from './dates.js';

// What one entry did to one account. It follows the same rules as the balances in engine.js, and a check compares the two.
export function moved(t, id) {
  if (t.old) return 0;
  if (t.kind === 'move') return (t.to === id ? t.amt : 0) - (t.acct === id ? t.amt : 0);
  if (t.acct !== id) return 0;
  switch (t.kind) {
    case 'income': case 'fix': return t.amt;
    case 'spend': case 'cardpay': return -t.amt;
    case 'sip': return t.covered ? 0 : -t.amt;
    case 'back': return t.dir === 'out' ? -t.amt : t.amt;
    case 'save': return t.out ? -t.amt : 0;
    default: return 0;
  }
}
const GROUP = { income: ['Income'], move: ['From my other accounts', 'To my other accounts'], cardpay: ['Card refunds', 'Card bills'], sip: ['SIPs', 'SIPs'], back: ['Paid back to me', 'I paid back'], save: ['Savings', 'Savings'], fix: ['Balance fixes', 'Balance fixes'], spend: ['Refunds', 'Spending'] };

export function accountMonths(S, E) { const a = [], z = ym(E.today); for (let m = ym(S.start); m <= z; m = addM(m, 1)) a.push(m); return a.length ? a : [ym(S.start)]; }

export function accountMonth(S, E, id, m) {
  const from = m + '-01' < S.start ? S.start : m + '-01', end = `${m}-${String(dim(m)).padStart(2, '0')}`, to = end > E.today ? E.today : end, first = m <= ym(S.start);
  const start = first ? r2(E.accts[id]?.open || 0) : E.balance(id, add(m + '-01', -1)), rows = [], later = [];
  for (const t of S.txns) { if (t.date < from || t.date > end) continue; const x = r2(moved(t, id)); if (x) (t.date > to ? later : rows).push({ t, x }); }
  const order = (a, b) => a.t.date === b.t.date ? (a.t.at || 0) - (b.t.at || 0) : a.t.date < b.t.date ? -1 : 1; rows.sort(order); later.sort(order);
  let b = start, came = 0, went = 0; const groups = { in: {}, out: {} }, byDay = {};
  for (const r of rows) {
    b = r.left = r2(b + r.x); byDay[r.t.date] = b; if (r.x > 0) came = r2(came + r.x); else went = r2(went - r.x);
    const side = r.x > 0 ? 'in' : 'out', n = GROUP[r.t.kind]?.[side === 'in' ? 0 : 1] || 'Other'; groups[side][n] = r2((groups[side][n] || 0) + Math.abs(r.x));
  }
  const days = []; let v = start; for (let d = from; d <= to; d = add(d, 1)) { v = byDay[d] ?? v; days.push({ date: d, bal: v }); }
  const list = o => Object.entries(o).sort((a, b) => b[1] - a[1]);
  return { m, from, to, end, start, came, went, left: b, rows, later, days, live: end >= E.today, groups: { in: list(groups.in), out: list(groups.out) } };
}
