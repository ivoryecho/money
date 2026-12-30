// Puts two sets of changes together. "base" is what both sides last agreed on, so only real changes move across.
export const LISTS = ['accounts', 'cards', 'budgets', 'cats', 'people', 'bills', 'incomes', 'sips', 'goals', 'pots', 'trips', 'txns'];
const MAPS = ['settings', 'moves', 'skips', 'amounts', 'fy'], ONE = ['start', 'copy'];
export const OWN = ['theme', 'changes', 'lastBackup', 'backupEvery', 'view', 'who']; // each device keeps its own
const plain = v => v && typeof v === 'object' && !Array.isArray(v), blank = v => v === undefined || v === null || v === '' || v === false;
const tidy = v => Array.isArray(v) ? v.map(tidy) : plain(v) ? Object.fromEntries(Object.keys(v).sort().filter(k => !blank(v[k])).map(k => [k, tidy(v[k])])) : v;
export const same = (a, b) => a === b || JSON.stringify(tidy(a)) === JSON.stringify(tidy(b));
function three(b, l, r) {
  if (same(l, r)) return r === undefined ? l : r; if (same(l, b)) return r; if (same(r, b)) return l;
  if (plain(l) && plain(r)) { const o = {}; for (const k of new Set([...Object.keys(r), ...Object.keys(l)])) { const v = three(plain(b) ? b[k] : undefined, l[k], r[k]); if (v !== undefined) o[k] = v; } return o; }
  return l;
}
const total = t => Math.round((t.splits || []).reduce((s, x) => s + x.amt, 0) * 100);
function record(b, l, r) {
  if (l === undefined || r === undefined) { const x = l ?? r; return b === undefined || !same(x, b) ? x : undefined; } // deleted on one side, unless the other side changed it since
  const m = three(b, l, r); return m.splits && total(m) !== Math.round(m.amt * 100) ? l : m;
}
const twin = (a, b) => a.kind === b.kind && (a.occ ? a.occ === b.occ : a.kind === 'cardpay' && a.card === b.card && a.cyc === b.cyc && a.amt === b.amt && a.date === b.date);
export function merge(base, local, remote) {
  const out = {}, by = l => new Map((l || []).map(x => [x.id, x]));
  for (const k of LISTS) {
    const B = by(base?.[k]), L = by(local[k]), R = by(remote[k]), list = [];
    for (const id of new Set([...L.keys(), ...R.keys()])) {
      const l = L.get(id), r = R.get(id); if (k === 'txns' && l && !r && !B.has(id) && (l.occ || l.kind === 'cardpay') && remote.txns.some(t => !B.has(t.id) && !L.has(t.id) && twin(t, l))) continue; // the same bill ticked on two devices
      const m = record(B.get(id), l, r); if (m !== undefined) list.push(m);
    }
    out[k] = list;
  }
  for (const k of MAPS) out[k] = three(base?.[k], local[k] || {}, remote[k] || {}) || {};
  for (const k of ONE) out[k] = three(base?.[k], local[k], remote[k]);
  const need = { accounts: new Set(), cards: new Set(), people: new Set() }; // an entry never loses the account, card or person it belongs to
  for (const t of [...out.txns, ...out.bills, ...out.incomes, ...out.sips]) { for (const x of [t.acct, t.to]) if (x) need.accounts.add(x); if (t.card) need.cards.add(t.card); for (const x of [t.payer, t.who, ...(t.splits || []).map(s => s.who)]) if (x && x !== 'me') need.people.add(x); }
  for (const k in need) for (const id of need[k]) if (!out[k].some(x => x.id === id)) { const x = [local, remote, base].map(s => s?.[k]?.find(x => x.id === id)).find(Boolean); if (x) out[k].push(x); }
  return out;
}
export const equal = (a, b) => LISTS.every(k => a[k].length === b[k].length && (m => a[k].every(x => m.has(x.id) && same(x, m.get(x.id))))(new Map(b[k].map(x => [x.id, x])))) && [...MAPS, ...ONE].every(k => same(a[k] || undefined, b[k] || undefined) || same(a[k] || {}, b[k] || {}));
