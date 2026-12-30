// The money engine. Pure functions only: give it the saved data and today's date, get every number in the app.
// No screen code lives here, so the rules can be tested on their own (see tests/).
import { n, iso, add, diff, ym, addM, on, dim } from './dates.js';

export const r2 = x => Math.round((x + Number.EPSILON) * 100) / 100;
const sum = (a, f) => r2(a.reduce((s, x) => s + f(x), 0));
const COVERED = new Set(['gift', 'extra', 'cover']); // tags where I end up paying
const OWED = new Set(['back', 'mom']);               // tags where someone pays me back

/* ---------- credit card cycles ---------- */
export function cycleOf(card, date) {
  const m = ym(date);
  let start = on(m, card.start);
  if (date < start) start = on(addM(m, -1), card.start);
  const end = add(on(addM(ym(start), 1), card.start), -1);
  const after = day => { if (!day) return null; let d = on(ym(end), day); if (d <= end) d = on(addM(ym(end), 1), day); return d; };
  return { key: start, start, end, pay: after(card.pay), due: after(card.due) };
}
export const nextCycle = (card, c) => cycleOf(card, add(c.end, 1));
export const prevCycle = (card, c) => cycleOf(card, add(c.start, -1));
// Payments remember a day in the middle of the cycle, so moving a card's start date by a day or two never detaches them.
export const cycleRef = c => add(c.start, 14);

/* ---------- one entry ---------- */
export const mine = t => t.kind === 'cover' ? t.amt : t.kind === 'spend' ? sum(t.splits || [], s => s.who === 'me' || COVERED.has(s.tag) ? s.amt : 0) : 0;
export const theirs = t => t.kind === 'spend' ? sum(t.splits || [], s => s.who !== 'me' && OWED.has(s.tag) ? s.amt : 0) : 0;

export function compute(S, today) {
  const isOld = t => !!t.old && t.date < S.start;
  // Earlier months brought in from an old sheet (old: true) fill the reports. They never touch balances, cards or who owes what: those began on the start date.
  const T = S.txns.filter(t => !isOld(t)), older = S.txns.filter(isOld), early = S.settings.past || {}, byId = a => Object.fromEntries(a.map(x => [x.id, x]));
  const accts = byId(S.accounts), cards = byId(S.cards), cats = byId(S.cats), budgets = byId(S.budgets), people = byId(S.people);
  const past = T.filter(t => t.date <= today);
  const occDone = new Map();
  for (const t of T) if (t.occ) occDone.set(t.occ, t);
  const skipped = S.skips || {};

  /* accounts */
  const moves = t => { // how one entry changes accounts
    switch (t.kind) {
      case 'spend': return t.acct ? [[t.acct, -t.amt]] : [];
      case 'income': return [[t.acct, t.amt]];
      case 'move': return [[t.acct, -t.amt], [t.to, t.amt]];
      case 'cardpay': return [[t.acct, -t.amt]];
      case 'sip': return t.covered ? [] : [[t.acct, -t.amt]];
      case 'back': return [[t.acct, t.dir === 'out' ? -t.amt : t.amt]];
      case 'save': return t.out ? [[t.acct, -t.amt]] : [];
      case 'fix': return [[t.acct, t.amt]];
      default: return [];
    }
  };
  const balance = (id, date = today) => {
    let b = accts[id]?.open || 0;
    for (const t of T) if (t.date >= S.start && t.date <= date) for (const [a, x] of moves(t)) if (a === id) b += x;
    return r2(b);
  };
  const inAccounts = (date = today) => sum(S.accounts, a => balance(a.id, date));
  const history = from => { // total balance for every day from `from` to today
    const d = {}; for (const t of T) if (t.date >= S.start && t.date <= today) for (const [a, x] of moves(t)) if (accts[a]) d[t.date] = (d[t.date] || 0) + x;
    let b = sum(S.accounts, a => a.open || 0); const out = [], a = n(from), z = n(today);
    for (const k of Object.keys(d).sort()) if (n(k) < a) b += d[k];
    for (let i = a; i <= z; i++) { b += d[iso(i)] || 0; out.push({ date: iso(i), bal: r2(b) }); }
    return out;
  };

  /* cards */
  function bill(cardId, key) {
    const card = cards[cardId], c = cycleOf(card, key);
    const list = past.filter(t => t.card === cardId && (t.kind === 'spend' && t.date >= c.start && t.date <= c.end || t.kind === 'open' && cycleOf(card, t.cyc).key === c.key));
    const pays = past.filter(t => t.kind === 'cardpay' && t.card === cardId && cycleOf(card, t.cyc).key === c.key);
    const total = sum(list, t => t.amt), others = sum(list, t => t.kind === 'open' ? t.others || 0 : theirs(t));
    const paid = sum(pays, t => t.amt), left = r2(total - paid), my = r2(total - others);
    const open = today >= c.start && today <= c.end, future = today < c.start;
    const status = future ? 'future' : open ? 'open' : left <= 0 ? (total ? 'paid' : 'empty') : c.pay && today > c.pay ? 'late' : 'made';
    return { ...c, card, list, pays, total, others, mine: my, paid, left, status, allowance: card.limit || 0, allowLeft: r2((card.limit || 0) - my) };
  }
  function cycles(cardId) { // newest first, back to the first one with anything in it
    const card = cards[cardId]; let first = cycleOf(card, today).key;
    for (const t of T) if (t.card === cardId) { const k = cycleOf(card, t.kind === 'open' || t.kind === 'cardpay' ? t.cyc : t.date).key; if (k < first) first = k; }
    const out = []; let c = cycleOf(card, today);
    while (c.key >= first && out.length < 60) { out.push(bill(cardId, c.key)); c = prevCycle(card, c); }
    return out;
  }
  const allBills = S.cards.flatMap(c => cycles(c.id));
  const onCards = sum(S.cards, c => Math.max(0, sum(allBills.filter(b => b.card.id === c.id), b => b.left)));
  const bestCard = () => S.cards.filter(c => !c.later && c.pay).map(c => { const y = cycleOf(c, today); return { card: c, cyc: y, days: diff(today, y.pay), bill: bill(c.id, y.key) }; }).sort((a, b) => b.days - a.days);

  /* things that repeat */
  function occurrences(item, from, to) {
    const out = [], push = (date, k) => { if (date >= from && date <= to && date >= (item.from || S.start)) { const occ = item.id + '@' + k; const own = S.amounts?.[occ]; out.push({ date, occ, item, amt: own ?? (item.amt || 0), own: own !== undefined, done: occDone.get(occ), skipped: !!skipped[occ] }); } };
    if (item.every === 'once') push(item.date, 'once');
    else if (item.every === 'year') for (let y = +from.slice(0, 4); y <= +to.slice(0, 4); y++) push(on(`${y}-${item.date.slice(5, 7)}`, +item.date.slice(8)), y);
    else for (let m = ym(from); m <= ym(to); m = addM(m, 1)) push(on(m, item.day), m);
    return out;
  }
  const pending = (list, from, to) => list.filter(i => !i.off).flatMap(i => occurrences(i, from, to)).filter(o => !o.done && !o.skipped).sort((a, b) => a.date < b.date ? -1 : 1);
  const back = add(today, -75) > S.start ? add(today, -75) : S.start;

  // Everything still to come, late things included
  function upcoming(to) {
    const out = [];
    for (const o of pending(S.bills, back, to)) out.push({ ...o, type: 'bill', name: o.item.name, guess: !o.own && o.item.guess || !o.amt, card: o.item.card });
    for (const o of pending(S.sips, back, to)) out.push({ ...o, type: 'sip', name: o.item.name });
    for (const o of pending(S.incomes, back, to)) out.push({ ...o, type: 'income', name: o.item.name, guess: !o.own && o.item.guess || !o.amt });
    for (const b of allBills) if (b.left > 0) { const d = b.pay || add(b.end, 15); if (d <= to) out.push({ type: 'card', occ: `card:${b.card.id}:${b.key}`, date: d, name: b.card.name + ' bill', amt: b.left, bill: b, open: b.status === 'open' }); }
    return out.map(o => ({ ...o, late: o.date < today })).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  }

  /* payday */
  const salary = S.incomes.filter(i => i.type === 'salary' && !i.off);
  const nextSalary = (() => {
    const o = pending(salary, add(today, 1), add(today, 70))[0];
    return o ? { date: o.date, known: true, amt: o.amt } : { date: on(addM(ym(today), 1), 1), known: false, amt: 0 };
  })();
  const daysToSalary = Math.max(1, diff(today, nextSalary.date));

  /* budgets */
  const first = older.reduce((m, t) => ym(t.date) < m ? ym(t.date) : m, ym(S.start)); // the first month there is anything to report on
  const tripOf = t => t.old && t.cat === 'trip' || t.trip && (S.trips || []).some(x => x.id === t.trip);
  function lines(t) { // where my part of an entry counts
    if (t.kind === 'cover') return [{ cat: 'gifts', budget: null, amt: t.amt }];
    if (t.kind !== 'spend') return [];
    return (t.splits || []).flatMap(s => {
      if (s.who === 'me') return [{ cat: t.cat, budget: tripOf(t) ? 'trip' : cats[t.cat]?.budget || null, amt: s.amt }];
      if (s.tag === 'gift') { const b = S.budgets.find(b => b.person === s.who); return [{ cat: 'gift-' + s.who, budget: b ? b.id : null, amt: s.amt }]; }
      return COVERED.has(s.tag) ? [{ cat: 'gifts', budget: null, amt: s.amt }] : [];
    });
  }
  const inMonth = (m, upto = today) => (m < ym(S.start) ? [...older, ...T] : T).filter(t => ym(t.date) === m && t.date <= upto);
  const extraSaved = m => sum(inMonth(m).filter(t => t.kind === 'save'), t => t.amt);
  const sipDone = m => sum(S.sips, s => sum((m < ym(S.start) ? [...older, ...T] : T).filter(t => t.kind === 'sip' && t.sip === s.id && (t.occ ? t.occ.endsWith('@' + m) : ym(t.date) === m) && (t.covered || t.date <= today)), t => t.amt));
  const limitOf = (b, m) => early[m]?.limits?.[b.id] ?? r2(b.limit + (S.moves?.[m]?.[b.id] || 0));
  function budgetMonth(m, upto = today) {
    const spent = {}, byCat = {};
    for (const t of inMonth(m, upto)) for (const l of lines(t)) { const k = l.budget || 'none'; spent[k] = (spent[k] || 0) + l.amt; byCat[l.cat] = (byCat[l.cat] || 0) + l.amt; }
    const list = S.budgets.map(b => {
      const limit = limitOf(b, m), used = r2(b.save ? sipDone(m) + extraSaved(m) : spent[b.id] || 0);
      return { ...b, limit, base: b.limit, used, left: r2(limit - used), pct: limit ? used / limit : used > 0 ? 9 : 0 };
    });
    for (const k in byCat) byCat[k] = r2(byCat[k]);
    return { list, byCat, trip: r2(spent.trip || 0), outside: r2(spent.none || 0) };
  }
  const monthGone = m => m < ym(today) ? 1 : m > ym(today) ? 0 : +today.slice(8) / dim(m);
  const thisMonth = budgetMonth(ym(today));

  function totals(m, upto = today) {
    const L = inMonth(m, upto);
    const cameIn = sum(L.filter(t => t.kind === 'income'), t => t.amt), wentOut = sum(L, mine);
    const saved = sum(L.filter(t => t.kind === 'sip' && !t.covered || t.kind === 'save'), t => t.amt);
    return { cameIn, wentOut, saved, left: r2(cameIn - wentOut - saved), others: sum(L, theirs) };
  }
  function suggestions() {
    return S.budgets.filter(b => !b.save).flatMap(b => {
      const used = []; let m = addM(ym(today), -1);
      while (m >= ym(S.start) && used.length < 6) { const x = budgetMonth(m).list.find(y => y.id === b.id); if (x.used <= x.base) break; used.push(x.used); m = addM(m, -1); }
      if (used.length < 2) return [];
      const to = Math.ceil(sum(used, x => x) / used.length / 500) * 500;
      return to > b.limit ? [{ budget: b, months: used.length, avg: Math.round(sum(used, x => x) / used.length), to }] : [];
    });
  }

  /* locked money and goals */
  // A pot can sit in one account. Then nobody has to report a dip: the account's own balance shows it.
  const inAcct = {}, potAcct = p => p.acct && accts[p.acct] ? p.acct : null;
  const pots = S.pots.map(p => {
    const a = potAcct(p);
    if (a) { const have = Math.max(0, r2(balance(a) - (inAcct[a] || 0))), held = Math.min(p.amt, have); inAcct[a] = r2((inAcct[a] || 0) + p.amt); return { ...p, acct: a, putBack: r2(p.amt - held), held }; }
    const out = sum(past.filter(t => t.kind === 'dip' && t.pot === p.id), t => t.amt); return { ...p, putBack: Math.max(0, out), held: r2(p.amt - Math.max(0, out)) };
  });
  const locked = sum(pots, p => p.amt); // the full pot stays off limits, even while part of it is waiting to be put back
  const accounts = S.accounts.map(a => {
    const bal = balance(a.id), lock = inAcct[a.id] || 0, dip = lock ? Math.max(0, Math.min(lock, r2(lock - bal))) : 0; let next = null;
    if (lock && !dip) { // the first day that bills already known would take it below the lock
      let b = bal; const days = {};
      for (const o of upcoming(nextSalary.date > add(today, 45) ? nextSalary.date : add(today, 45))) {
        const from = o.type === 'card' ? o.bill.card.from : o.item.acct; if (o.type === 'bill' && o.card || from !== a.id || o.type === 'income' && o.late) continue;
        const d = o.date < today ? today : o.date; (days[d] ||= []).push(o);
      }
      for (const d of Object.keys(days).sort()) { b = r2(b + sum(days[d], o => o.type === 'income' ? o.amt : -o.amt)); if (b < lock) { next = { date: d, short: r2(lock - b), bal: b, why: days[d].filter(o => o.type !== 'income').map(o => o.name) }; break; } }
    }
    return { ...a, bal, lock, dip, free: r2(bal - lock), next };
  });
  const goals = S.goals.map(g => {
    const L = past.filter(t => t.kind === 'save' && t.goal === g.id), saved = r2((g.open || 0) + sum(L, t => t.amt));
    const here = g.bought ? 0 : r2((g.open && !g.openOut ? g.open : 0) + sum(L.filter(t => !t.out), t => t.amt));
    const left = Math.max(0, r2(g.target - saved));
    const eta = (extra = 0) => { const rate = (g.monthly || 0) + extra; return left <= 0 ? { months: 0, month: ym(today) } : rate > 0 ? { months: Math.ceil(left / rate), month: addM(ym(today), Math.ceil(left / rate)) } : null; };
    const months = Math.max(1, g.date ? (+g.date.slice(0, 4) - +today.slice(0, 4)) * 12 + (+g.date.slice(5, 7) - +today.slice(5, 7)) : 1);
    return { ...g, list: L, saved, here, left, pct: g.target ? Math.min(1, saved / g.target) : 0, eta, needed: Math.ceil(left / months), hit: left <= 0 };
  });
  const setAside = sum(goals, g => Math.max(0, g.here));

  /* safe to spend */
  const safe = (() => {
    const until = add(nextSalary.date, -1), accounts = inAccounts();
    const dueBills = pending(S.bills, back, until), dueSips = pending(S.sips, back, until);
    const bills = sum(dueBills, o => o.amt), sips = sum(dueSips, o => o.amt);
    const plan = S.budgets.find(b => b.save), m = ym(today);
    const monthSips = sum(pending(S.sips, m + '-01', on(m, 31)), o => o.amt);
    const extra = plan ? Math.max(0, r2(limitOf(plan, m) - sipDone(m) - extraSaved(m) - monthSips)) : 0;
    const amount = r2(accounts - locked - setAside - onCards - bills - sips - extra);
    const start = pending0(salary); // last payday, for the water level
    const spent = sum(past.filter(t => t.date >= start), mine);
    const ref = Math.max(amount + spent, 1);
    return { accounts, locked, setAside, cards: onCards, bills, dueBills, sips, dueSips, extra, savings: r2(sips + extra), amount, level: Math.max(0, Math.min(1, amount / ref)), spent };
  })();
  function pending0(list) { let d = on(ym(today), 1); for (const t of past) if (t.kind === 'income' && (t.type === 'salary' || list.some(i => t.occ?.startsWith(i.id + '@'))) && t.date > d) d = t.date; return d; }

  const daily = (() => {
    const left = sum(thisMonth.list.filter(b => b.everyday), b => b.left);
    const daysMonth = dim(ym(today)) - +today.slice(8) + 1;
    const perSafe = safe.amount / daysToSalary, perBudget = left / Math.max(daysToSalary, daysMonth);
    const raw = Math.min(perSafe, perBudget);
    return { amount: Math.max(0, Math.floor(raw)), raw, left, days: daysToSalary, perSafe, perBudget, by: perSafe < perBudget ? 'safe' : 'budget', spentToday: sum(past.filter(t => t.date === today && !t.occ), mine) };
  })();

  /* people */
  function ledger(pid, asOf = today) {
    const items = [], owe = [], log = [], p = people[pid]; let credit = 0;
    if (p?.open > 0) items.push({ key: 'open#' + pid, date: S.start, desc: 'Carried in from before', amt: p.open, left: p.open, covered: 0, back: 0 });
    if (p?.open < 0) owe.push({ key: 'open#' + pid, date: S.start, desc: 'Carried in from before', amt: -p.open, left: -p.open });
    const L = T.filter(t => t.date <= asOf).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
    for (const t of L) if (t.kind === 'spend') {
      if (!t.payer) (t.splits || []).forEach((s, i) => {
        const debtor = s.tag === 'mom' ? 'mom' : s.tag === 'back' ? s.who : null;
        if (debtor === pid) items.push({ key: t.id + '#' + i, date: t.date, desc: t.desc, amt: s.amt, left: s.amt, covered: 0, back: 0, forWho: s.who !== pid ? s.who : null, t });
      });
      else if (t.payer === pid) { const a = mine(t); if (a) owe.push({ key: t.id, date: t.date, desc: t.desc, amt: a, left: a, t }); }
    }
    const L2 = L.filter(t => (t.kind === 'back' || t.kind === 'cover') && t.who === pid);
    // Money I hand over beyond what I owed is money they now owe me, so it joins the list like any purchase.
    const outs = L2.filter(t => t.kind === 'back' && t.dir === 'out'), ins = L2.filter(t => !outs.includes(t));
    const settle = list => {
      const take = (it, x, t) => { it.left = r2(it.left - x); if (t.kind === 'cover') it.covered = r2(it.covered + x); else it.back = r2((it.back || 0) + x); return x; };
      const rest = [];
      for (const t of list) { // first what was ticked by hand, then oldest first
        const pool = t.dir === 'out' ? owe : items; let amt = t.amt;
        for (const k in t.alloc || {}) { const it = pool.find(x => x.key === k); if (it) amt = r2(amt - take(it, Math.min(it.left, t.alloc[k], amt), t)); }
        if (amt > 0) rest.push([t, pool, amt]);
      }
      for (let [t, pool, amt] of rest) {
        for (const it of pool) { if (amt <= 0) break; if (it.left > 0) amt = r2(amt - take(it, Math.min(it.left, amt), t)); }
        if (t.kind !== 'back' || amt <= 0) continue;
        if (t.dir === 'out') items.push({ key: t.id, date: t.date, desc: t.desc, amt, left: amt, covered: 0, back: 0 }); else credit = r2(credit - amt);
      }
    };
    settle(outs); items.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0); settle(ins);
    const owes = sum(items, x => x.left), iOwe = sum(owe, x => x.left);
    return { items, owe, log: L2, owes, iOwe, credit, net: r2(owes - iOwe + credit) };
  }
  function personYear(pid) {
    const g = past.filter(t => t.kind === 'spend');
    const parts = g.flatMap(t => (t.splits || []).filter(s => s.who === pid).map(s => ({ ...s, t })));
    const covered = r2(sum(parts.filter(s => COVERED.has(s.tag)), s => s.amt) + sum(past.filter(t => t.kind === 'cover' && t.who === pid), t => t.amt));
    return { spent: sum(parts, s => s.amt), covered, paidBack: sum(past.filter(t => t.kind === 'back' && t.who === pid && t.dir !== 'out'), t => t.amt), parts };
  }
  const everyone = S.people.map(p => ({ ...p, ...ledger(p.id) }));
  const owedToMe = sum(everyone, p => Math.max(0, p.net)), iOweAll = sum(everyone, p => Math.max(0, -p.net));

  /* usual daily spending: what I actually do, or the budget until there is enough history */
  const usual = (() => {
    if (S.settings.usual > 0) return { amt: S.settings.usual, guess: false, why: 'you set it' };
    const from = add(today, -60) > S.start ? add(today, -60) : S.start, days = Math.max(1, diff(from, today));
    if (days < 21 || today < S.start) return { amt: Math.round(sum(S.budgets.filter(b => !b.save && b.id !== 'bills'), b => b.limit) / 30), guess: true, why: 'from your budgets, until there are three weeks of real spending' };
    return { amt: Math.round(sum(past.filter(t => t.date >= from && t.date < today && !t.occ && !tripOf(t)), mine) / days), guess: false, why: `your average over the last ${days} days` };
  })();

  /* forecast */
  function forecast(days, buys = []) {
    const end = add(today, days), ev = {}, put = (date, name, amt, type, x = {}) => { const d = date <= today ? add(today, 1) : date; if (d <= end) (ev[d] ||= []).push({ name, amt: r2(amt), type, ...x }); };
    const extraCard = {};
    for (const o of upcoming(end)) {
      if (o.type === 'income') { if (!o.late) put(o.date, o.name, o.amt, 'income', { guess: o.guess }); } // late income is never counted on
      else if (o.type === 'bill' && o.card && cards[o.card]) { const c = cycleOf(cards[o.card], o.date < today ? today : o.date); (extraCard[o.card + '|' + c.key] ||= { c, card: cards[o.card], amt: 0 }).amt += o.amt; }
      else if (o.type !== 'card') put(o.date, o.name, -o.amt, o.type, { guess: o.guess });
    }
    for (const b of allBills) if (b.left > 0) { const k = b.card.id + '|' + b.key, x = extraCard[k]?.amt || 0; delete extraCard[k]; put(b.pay || add(b.end, 15), b.card.name + ' bill', -(b.left + x), 'card', { open: b.status === 'open' }); }
    for (const k in extraCard) { const x = extraCard[k]; put(x.c.pay || add(x.c.end, 15), x.card.name + ' bill', -x.amt, 'card', { open: true }); }
    for (const b of buys) put(b.date, b.name, -b.amt, 'buy');
    let bal = inAccounts(), hold = r2(locked + setAside + safe.extra);
    const plan = S.budgets.find(b => b.save), out = [{ date: today, bal, free: r2(bal - hold), ev: [] }];
    for (let i = 1; i <= days; i++) {
      const d = add(today, i), e = ev[d] || [];
      if (d.endsWith('-01') && plan) hold = r2(hold + Math.max(0, limitOf(plan, ym(d)) - sum(pending(S.sips, d, on(ym(d), 31)), o => o.amt) - sipDone(ym(d))));
      bal = r2(bal - usual.amt + sum(e, x => x.amt));
      out.push({ date: d, bal, free: r2(bal - hold), ev: e });
    }
    const low = out.slice(1).reduce((a, x) => x.bal < a.bal ? x : a, out[1] || out[0]);
    return { days: out, low, end: out[out.length - 1] };
  }
  const guesses = (() => {
    const g = [];
    if (!nextSalary.known) g.push('No salary date is set, so I am assuming the 1st.');
    for (const i of S.incomes) if (!i.off && i.guess) g.push(`${i.name} is a guess.`);
    for (const o of upcoming(today)) if (o.type === 'income' && o.late) g.push(`${o.name} is late and not marked received, so I left it out.`);
    const no = S.bills.filter(b => !b.off && !b.amt); if (no.length) g.push(`No amount yet for ${no.map(b => b.name).join(', ')}.`);
    const est = S.bills.filter(b => !b.off && b.amt && b.guess); if (est.length) g.push(`${est.map(b => b.name).join(', ')} ${est.length > 1 ? 'are estimates' : 'is an estimate'}.`);
    g.push(`Daily spending is ₹${usual.amt.toLocaleString('en-IN')}, ${usual.why}.${usual.guess ? ' That is a guess.' : ''}`);
    const nodue = S.cards.filter(c => !c.pay); if (nodue.length) g.push(`No pay-by date for ${nodue.map(c => c.name).join(', ')}.`);
    return g;
  })();

  /* can I afford it? */
  function afford(price, date, src) {
    const H = 300, base = forecast(H).days, card = src?.startsWith('c:') ? cards[src.slice(2)] : null;
    const buffer = S.budgets.find(b => b.id === 'cushion')?.limit || 0;
    const cashDay = d => card ? cycleOf(card, d).pay || add(d, 30) : d;
    const roomAt = d => { const i = Math.max(0, diff(today, cashDay(d))), z = Math.min(H, i + 75); let low = base[i]; for (let j = i; j <= z; j++) if (base[j].free < low.free) low = base[j]; return low; };
    const d0 = date < today ? today : date, low = roomAt(d0), after = r2(low.free - price);
    let when = null; for (let i = Math.max(0, diff(today, d0)); i <= 215; i++) { const d = add(today, i); if (roomAt(d).free - price >= buffer) { when = d; break; } }
    const answer = after >= buffer ? 'yes' : when ? 'not yet' : 'no';
    const shop = budgetMonth(ym(d0)).list.find(b => b.id === 'shopping');
    return { answer, low, after, buffer, when, cash: cashDay(d0), card, max: Math.max(0, r2(low.free - buffer)), shop, date: d0 };
  }

  /* what is really left for shopping and eating out */
  const allowance = (() => {
    const f = thisMonth.list.find(b => b.id === 'food'), s = thisMonth.list.find(b => b.id === 'shopping'), groc = new Set(['blinkit', 'instamart', 'grocery', 'bigbasket']);
    const fl = Math.max(0, f?.left || 0), sl = Math.max(0, s?.left || 0), pool = Math.max(0, safe.amount), k = fl + sl > pool ? pool / (fl + sl || 1) : 1;
    const from = add(today, -45) > S.start ? add(today, -45) : S.start, days = Math.max(1, diff(from, today));
    const g = sum(past.filter(t => t.date >= from && t.kind === 'spend' && groc.has(t.cat)), mine) / days;
    const need = Math.min(fl * k, Math.round(g * (dim(ym(today)) - +today.slice(8))));
    return { shopping: Math.floor(sl * k), eating: Math.floor(Math.max(0, fl * k - need)), groceries: Math.round(need), squeezed: k < 1, food: f, shop: s };
  })();

  /* SIP warning: more than the plan leaving in one month */
  const sipAlerts = [ym(today), addM(ym(today), 1)].flatMap(m => {
    const L = S.sips.filter(s => !s.off).flatMap(s => occurrences(s, m + '-01', on(m, 31))).filter(o => !o.skipped && !o.done?.covered).sort((a, b) => a.date < b.date ? -1 : 1);
    const total = sum(L, o => o.done ? o.done.amt : o.amt), plan = S.settings.sipPlan;
    if (total <= plan || !L.some(o => !o.done)) return [];
    let run = 0, cross = L.find(o => (run += o.done ? o.done.amt : o.amt) > plan);
    return [{ month: m, total, plan, over: r2(total - plan), cross }];
  });

  const trips = (S.trips || []).map(tr => {
    const L = past.filter(t => t.trip === tr.id && t.kind === 'spend'), my = sum(L, mine);
    return { ...tr, list: L, all: sum(L, t => t.amt), mine: my, left: r2(tr.total - my), byPayer: Object.entries(L.reduce((o, t) => { const k = t.payer || 'me'; o[k] = r2((o[k] || 0) + t.amt); return o; }, {})) };
  });

  return { S, today, accts, cards, cats, budgets, people, past, balance, inAccounts, history, bill, cycles, allBills, onCards, bestCard, upcoming, occurrences, pending, nextSalary, daysToSalary, lines, budgetMonth, thisMonth, monthGone, totals, suggestions, pots, locked, accounts, goals, setAside, safe, daily, ledger, personYear, everyone, owedToMe, iOweAll, usual, forecast, guesses, afford, allowance, sipAlerts, sipDone, extraSaved, trips, mine, limitOf, inMonth, first, older, early };
}
