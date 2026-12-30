// Planning for two. The saved data holds everything both people have. scope() cuts out one side of it, or both sides together,
// and hands it to the same engine as always. With this off, scope() returns the data untouched, so nothing changes.
import { compute, cycleOf, cycleRef, r2 } from './engine.js';
import { add, addM, ym } from './dates.js';

// S.settings.two = { on, from: 'YYYY-MM-01', me: 'name', them: 'name', split: 50 }. 'me' is the person who started this planner.
// own on an account, card, goal, pot, trip or person: absent = me, 'them', 'home'. for on an entry or bill: 'me', 'them', 'home'.
export const two = S => S.settings.two?.on ? S.settings.two : null;
export const other = v => v === 'me' ? 'them' : 'me';
export const share = (S, v) => { const s = (S.settings.two?.split ?? 50) / 100; return v === 'me' ? s : v === 'them' ? 1 - s : 1; };
export const viewer = S => S.settings.who === 'them' ? 'them' : 'me'; // whose phone or Mac this is
export const viewOf = S => two(S) ? (['me', 'them', 'both'].includes(S.settings.view) ? S.settings.view : 'both') : 'me';
export const nameOf = (S, v) => v === 'home' ? 'Home' : v === 'both' ? 'Both' : S.settings.two?.[v] || (v === 'me' ? 'Me' : 'Partner');
export const label = (S, v) => v === viewer(S) ? 'Me' : nameOf(S, v);
const byId = (S, k, id) => S[k].find(x => x.id === id);
export const ownOf = (S, id) => byId(S, 'accounts', id)?.own || 'me';
export const cardOwn = (S, id) => byId(S, 'cards', id)?.own || 'me';
export const srcOwn = (S, t) => t.card ? cardOwn(S, t.card) : t.acct ? ownOf(S, t.acct) : t.payer ? 'me' : 'me';
export const budgetHome = (S, cat) => !!S.budgets.find(b => b.id === S.cats.find(c => c.id === cat)?.budget)?.home;
// Whose spending an entry is, when nobody said: home if its budget is a home budget, otherwise the one who paid.
export const defaultFor = (S, t) => t.trip && byId(S, 'trips', t.trip)?.own ? byId(S, 'trips', t.trip).own : budgetHome(S, t.cat) ? 'home' : srcOwn(S, t);
export const forOf = (S, t) => { const w = two(S); return !w || t.date < w.from ? 'me' : t.for || srcOwn(S, t); };

const COVERED = new Set(['gift', 'extra', 'cover']), ours = s => s.who === 'me' || COVERED.has(s.tag);
const cost = t => r2((t.splits || []).reduce((a, s) => a + (ours(s) ? s.amt : 0), 0));

const mineOf = (S, t, v) => r2(t.splits.reduce((a, s) => a + (ours(s) ? r2(s.amt * share(S, v)) : 0), 0));

// What an entry changes between the two of you, seen from 'me'. Above zero: they owe me. One rule for every kind:
// money that belonged to one side and ended up with another. Anything at home counts as shared by the split.
export function gap(S, t) {
  const w = two(S); if (!w || t.date < w.from || t.old) return 0;
  const e = x => x === 'me' ? 1 : x === 'home' ? share(S, 'me') : 0, go = (from, to, amt) => { const x = amt * (e(from) - e(to)); return Math.sign(x) * r2(Math.abs(x)); };
  switch (t.kind) {
    case 'spend': { if (t.payer) return 0; const P = srcOwn(S, t), F = forOf(S, t);
      if (P !== 'home' && F === 'home') return r2((P === 'me' ? 1 : -1) * r2(cost(t) - mineOf(S, t, P))); // the payer's own part is rounded, the rest is owed
      return go(P, F, cost(t)); }
    case 'move': return go(ownOf(S, t.acct), ownOf(S, t.to), t.amt);
    case 'cardpay': return go(ownOf(S, t.acct), cardOwn(S, t.card), t.amt);
    case 'sip': return t.covered || !t.acct ? 0 : go(ownOf(S, t.acct), sipOwn(S, t), t.amt);
    case 'save': { const g = goalOwn(S, t); return t.out && t.acct && g !== 'home' ? go(ownOf(S, t.acct), g, t.amt) : 0; }
    case 'back': case 'cover': { const p = backOwn(S, t), a = t.acct ? ownOf(S, t.acct) : p; return t.dir === 'out' ? go(a, p, t.amt) : go(p, a, t.amt); } // a friend's money landing somewhere other than with the one they owed
    default: return 0;
  }
}
const backOwn = (S, t) => t.own || (t.acct ? ownOf(S, t.acct) : 'me');
const sipOwn = (S, t) => { const s = byId(S, 'sips', t.sip); return s ? ownOf(S, s.acct) : ownOf(S, t.acct); };
const goalOwn = (S, t) => { const g = t.goal && byId(S, 'goals', t.goal); return g ? g.own || 'me' : t.acct ? ownOf(S, t.acct) : 'me'; };

// One entry as one person sees it: nothing, itself, or itself with the other person's part marked.
function seen(S, t, v) {
  const o = other(v), sh = share(S, v), W = x => x === v ? 1 : x === 'home' ? sh : 0, out = [];
  const g = gap(S, t) * (v === 'me' ? 1 : -1), note = desc => { if (Math.abs(g) >= .01) out.push({ id: t.id + '~g', syn: true, kind: 'back', who: '@' + o, dir: g > 0 ? 'out' : 'in', amt: Math.abs(g), date: t.date, outside: true, desc: desc || t.desc, at: t.at }); };
  const a = t.acct ? ownOf(S, t.acct) : null;
  switch (t.kind) {
    case 'spend': {
      const F = forOf(S, t), P = t.payer ? 'person' : srcOwn(S, t), w = W(F), c = cost(t);
      if (P === v) {
        if (w === 1) return [t]; const splits = t.splits.map(s => ours(s) ? { ...s, amt: r2(s.amt * w) } : s), mine = r2(splits.reduce((x, s) => x + (ours(s) ? s.amt : 0), 0));
        return [{ ...t, splits: [...splits, { who: '@' + o, amt: r2(c - mine), tag: 'back' }] }];
      }
      if (w) {
        const splits = t.splits.map(s => ours(s) ? { ...s, amt: P === o && F === 'home' ? r2(s.amt - r2(s.amt * share(S, o))) : w < 1 ? part(S, s.amt, v) : s.amt } : { ...s, amt: s.amt, tag: 'own' }), mine = r2(splits.reduce((x, s) => x + (ours(s) ? s.amt : 0), 0)), rest = r2(c - mine);
        const x = { ...t, splits: rest ? [...splits, { who: '@' + o, amt: rest, tag: 'own' }] : splits };
        if (P !== 'person') { x.payer = P === 'home' ? '@home' : '@' + o; x.via = { card: t.card, acct: t.acct }; delete x.card; delete x.acct; }
        out.push(x);
      }
      if (P === 'home') note(); return out;
    }
    case 'income': { const w = W(a); return !w ? [] : w === 1 ? [t] : [{ ...t, amt: part(S, t.amt, v), tds: t.tds ? part(S, t.tds, v) : undefined }]; }
    case 'move': { const b = ownOf(S, t.to); if (a === v && b === v) return [t];
      if (a === v && b === o) return [{ ...t, kind: 'back', who: '@' + o, dir: 'out' }]; if (a === o && b === v) return [{ ...t, kind: 'back', who: '@' + o, dir: 'in', acct: t.to }];
      if (a === v || b === v) out.push(t); note(); return out; }
    case 'cardpay': { const c = cardOwn(S, t.card); if (a === v && c === v) return [t]; if (a === v) return [{ ...t, kind: 'back', who: '@' + o, dir: 'out', card: undefined, cyc: undefined }]; if (c === v) out.push(t); note(); return out; }
    case 'sip': { const s = sipOwn(S, t), w = W(s); if (s === v && (t.covered || a === v)) return [t]; if (w) out.push(w === 1 ? t : { ...t, amt: part(S, t.amt, v), acct: a === v ? undefined : t.acct }); if (a === v && s === 'home') out.push({ ...t, id: t.id + '~m', syn: true, kind: 'move', to: '@home', occ: undefined, sip: undefined }); if (a === v && s === o) return [{ ...t, kind: 'back', who: '@' + o, dir: 'out' }]; note(); return out; }
    case 'save': { const s = goalOwn(S, t); if (a === v) return t.out && s === o ? [{ ...t, kind: 'back', who: '@' + o, dir: 'out' }] : [t]; if (a === 'home' && s === 'home') return [{ ...t, amt: part(S, t.amt, v), out: true }]; if (t.out && s === v) out.push(t); note(); return out; }
    case 'open': return cardOwn(S, t.card) === v ? [t] : [];
    case 'dip': return potOwn(S, byId(S, 'pots', t.pot)) === v ? [t] : [];
    case 'back': case 'cover': { const p = backOwn(S, t); if (p === v && (!a || a === v)) return [t]; if (p === v) out.push(t); else if (a === v) return [{ ...t, kind: 'back', who: '@' + o, dir: g > 0 ? 'out' : 'in', cover: undefined, alloc: undefined, amt: t.amt }]; note(); return out; }
    default: return (a || 'me') === v ? [t] : [];
  }
}
// The two parts of a shared amount always add up to the whole: 'me' gets the rounded part, the other the rest.
const part = (S, x, v) => { const m = r2(x * share(S, 'me')); return v === 'me' ? m : r2(x - m); };
const potOwn = (S, p) => p ? p.acct ? ownOf(S, p.acct) : p.own || 'me' : 'me';

// Everything before "from" belonged to one person. Here it becomes a starting point: balances, unpaid cards, who owes what, goals.
function carry(S, from) {
  const eve = add(from, -1), E = compute(S, eve), T = [];
  const mineBefore = t => t.date < from;
  for (const b of E.allBills) if (Math.abs(b.left) >= .01) T.push({ id: `carry~${b.card.id}~${b.key}`, syn: true, kind: 'open', date: from, card: b.card.id, cyc: cycleRef(b), amt: b.left, others: Math.min(b.others, Math.max(0, b.left)), desc: 'Carried in' });
  const goals = S.goals.map(g => { const x = E.goals.find(y => y.id === g.id); if (g.own === 'them' || !S.txns.some(t => t.goal === g.id && mineBefore(t))) return g; const out = r2(x.saved - x.here); if (out && !g.bought) T.push({ id: `carry~${g.id}`, syn: true, kind: 'save', out: true, goal: g.id, amt: out, date: '2000-01-01', desc: 'Kept aside before' }); return { ...g, open: g.bought ? x.saved : x.here, openOut: !!g.bought }; });
  for (const p of S.pots) if (!p.acct) { const x = E.pots.find(y => y.id === p.id); if (x?.putBack && S.txns.some(t => t.pot === p.id && mineBefore(t))) T.push({ id: `carry~${p.id}`, syn: true, kind: 'dip', pot: p.id, amt: x.putBack, date: '2000-01-01', desc: 'Before' }); }
  for (const t of S.txns) if (mineBefore(t) && !t.old && t.occ && t.occ.split('@').pop() >= ym(from) && /^\d{4}-\d{2}$/.test(t.occ.split('@').pop())) T.push({ ...t, date: '2000-01-01', splits: [], syn: true }); // paid early, before the start
  return { ...S, start: from, accounts: S.accounts.map(a => ({ ...a, open: E.balance(a.id, eve) })), people: S.people.map(p => p.own ? p : { ...p, open: E.ledger(p.id, eve).net }), goals, txns: [...S.txns.filter(t => !mineBefore(t)), ...T],
    bills: S.bills.map(b => ({ ...b, from: b.from > from ? b.from : from })), incomes: S.incomes.map(b => ({ ...b, from: b.from > from ? b.from : from })), sips: S.sips.map(b => ({ ...b, from: b.from > from ? b.from : from })) };
}

// What each person puts into a joint account every month waits under Coming up like a bill, but paying it is a transfer.
const puts = (S, v) => S.accounts.filter(a => a.own === 'home' && a.put?.[v] > 0).map(a => ({ id: `put-${v}-${a.id}`, put: a.id, name: `For ${a.name}`, amt: a.put[v], day: a.put.day || 1, every: 'month', from: a.put.from || S.settings.two.from, acct: (S.accounts.filter(x => (x.own || 'me') === v).find(x => x.main) || S.accounts.find(x => (x.own || 'me') === v))?.id }));

const money2 = (S, k, v) => v === 'me' ? S.settings[k] : S.settings[k + '2'];
export function scope(S, view) {
  const w = two(S); if (!w) return S;
  if (view === 'both' || view === 'them') S = S.start < w.from ? carry(S, w.from) : S;
  const sh = share(S, view), g = S.settings, set = { ...g };
  const lim = b => b.home ? r2(b.limit * sh) : view === 'me' ? b.limit : view === 'them' ? b.limit2 || 0 : r2(b.limit + (b.limit2 || 0));
  const budgets = S.budgets.filter(b => view !== 'them' || !b.person || b.limit2).map(b => ({ ...b, limit: lim(b) })), moves = {};
  for (const m in S.moves || {}) { const o = moves[m] = {}; for (const b of S.budgets) { const a = S.moves[m][b.id] || 0, z = S.moves[m][b.id + '@them'] || 0, x = b.home ? r2(a * sh) : view === 'me' ? a : view === 'them' ? z : r2(a + z); if (x) o[b.id] = x; } }
  if (view === 'me' && w.solo) for (let m = ym(S.start); m < ym(w.from); m = addM(m, 1)) for (const b of budgets) { const d = r2((w.solo[b.id] ?? b.limit) - b.limit); if (d) { const o = moves[m] ||= {}; o[b.id] = r2((S.moves?.[m]?.[b.id] || 0) + d); } } // months before the start keep the plan they had
  if (view === 'both') {
    set.usual = g.usual && g.usual2 ? r2(+g.usual + +g.usual2) : 0; set.sipPlan = r2((+g.sipPlan || 0) + (+g.sipPlan2 || 0)); set.past = {}; delete set.epf; delete set.invested;
    return { ...S, budgets, moves, settings: set, view };
  }
  if (view === 'them') { for (const k of ['epf', 'invested', 'usual']) set[k] = money2(S, k, 'them'); set.sipPlan = +g.sipPlan2 || 0; set.usual ||= 0; set.past = {}; }
  const o = other(view), is = x => (x.own || 'me') === view, src = b => srcOwn(S, b) === view;
  const txns = S.txns.flatMap(t => t.old || t.date < w.from && t.date > '2000-01-01' && view === 'me' && !t.syn ? [t] : seen(S, t, view));
  const used = new Set(txns.flatMap(t => [t.who, t.payer, ...(t.splits || []).map(s => s.who), ...(t.splits || []).some(s => s.tag === 'mom') ? ['mom'] : []]));
  const goals = S.goals.filter(x => is(x) || x.own === 'home').map(x => x.own !== 'home' ? x : { ...x, target: part(S, x.target, view), open: x.open ? part(S, x.open, view) : 0, openOut: true, monthly: x.monthly ? part(S, x.monthly, view) : 0 });
  const trips = S.trips.filter(x => is(x) || x.own === 'home').map(x => x.own !== 'home' ? x : { ...x, total: part(S, x.total || 0, view) });
  return { ...S, view, fy: Object.fromEntries(Object.entries(S.fy || {}).filter(([k]) => k.endsWith('@them') === (view === 'them')).map(([k, x]) => [k.replace('@them', ''), x])), budgets, moves, settings: set, txns, goals, trips, accounts: S.accounts.filter(is), cards: S.cards.filter(is), pots: S.pots.filter(p => potOwn(S, p) === view), bills: [...S.bills.filter(src), ...puts(S, view)], incomes: S.incomes.filter(i => ownOf(S, i.acct) === view),
    sips: S.sips.filter(s => ownOf(S, s.acct) === view || ownOf(S, s.acct) === 'home').map(s => ownOf(S, s.acct) === view ? s : { ...s, amt: part(S, s.amt, view), off: true }),
    people: [...S.people.filter(p => is(p) || used.has(p.id)).map(p => is(p) ? p : { ...p, open: 0 }), { id: '@' + o, name: nameOf(S, o), colour: '--c1', open: 0, two: true }] };
}

// Between the two of you, all of it so far. Above zero: they owe me.
export const between = (S, upto) => r2(S.txns.reduce((a, t) => t.date <= upto ? a + gap(S, t) : a, 0));
// One month of home: who paid, who should have, and what it went on.
export function homeMonth(S, m, upto) {
  const L = S.txns.filter(t => ym(t.date) === m && t.date <= upto && t.kind === 'spend' && !t.old && two(S) && forOf(S, t) === 'home'), paid = { me: 0, them: 0, home: 0, person: 0 }, cat = {};
  for (const t of L) { const c = cost(t); paid[t.payer ? 'person' : srcOwn(S, t)] += c; cat[t.cat] = r2((cat[t.cat] || 0) + c); }
  for (const k in paid) paid[k] = r2(paid[k]); const total = r2(Object.values(paid).reduce((a, x) => a + x, 0));
  const put = { me: 0, them: 0 }; for (const t of S.txns) if (t.kind === 'move' && ym(t.date) === m && t.date <= upto && ownOf(S, t.to) === 'home' && ownOf(S, t.acct) !== 'home') put[ownOf(S, t.acct)] = r2(put[ownOf(S, t.acct)] + t.amt);
  return { m, total, paid, put, cats: Object.entries(cat).sort((a, b) => b[1] - a[1]), list: L.sort((a, b) => a.date < b.date ? 1 : -1) };
}
export const settled = (S, t) => t.kind === 'move' && ownOf(S, t.acct) !== 'home' && ownOf(S, t.to) !== 'home' && ownOf(S, t.acct) !== ownOf(S, t.to);
