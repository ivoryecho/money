// Where Money meets the rest of the planner. Money keeps the real numbers. The planner reads a copy of them in S.money,
// and everything written down here goes to Money first, so nothing is counted twice.
import { store as M, commit, undo, entryDay } from './money/store.js';
import { parse } from './money/parse.js';
import { payNow } from './money/forms.js';
import { compute } from './money/engine.js';
import { sample } from './money/sample.js';
import { add } from './money/dates.js';
import { soon } from './parse.js';
import { commit as save, uid, today } from './store.js';
import { MADE_UP } from './sample.js';

// Joined once Money holds real numbers. Made-up money never mixes with real days.
export const joined = () => !!M.S && M.S.ready && !M.S.demo;
const AHEAD = 366; // days of income and bills shown on the Calendar
const mineOf = t => M.E.lines(t).reduce((a, l) => a + l.amt, 0), r2 = x => Math.round(x * 100) / 100;

const later = (txns, day) => txns.filter(t => t.date > day && t.amt && (t.kind === 'spend' || t.kind === 'income')).map(t => ({ id: t.id, title: t.desc || 'Entry', amt: r2(t.kind === 'income' ? t.amt : mineOf(t) || t.amt), date: t.date, plan: 1, way: t.kind === 'income' ? 'in' : 'out' }));
// While Money still holds made-up numbers, what you added there yourself is real all the same, so it does reach the Calendar.
let made0 = null;
function own() {
  if (!M.S?.demo) return []; made0 ||= (S => new Set([...S.txns, ...S.bills].map(x => x.id)))(sample());
  const mine = l => l.filter(x => !made0.has(x.id)), txns = mine(M.S.txns).filter(t => t.date !== M.S.demo), bills = mine(M.S.bills), day = today(), out = later(txns, day);
  if (bills.length) { const from = day < M.S.start ? M.S.start : day, E = compute({ ...M.S, txns: [], incomes: [], sips: [], bills: bills.map(b => ({ ...b, from })) }, from); for (const o of E.upcoming(add(from, AHEAD))) if (o.type === 'bill') out.push({ id: o.occ, title: o.name, amt: r2(o.amt || 0), date: o.date, plan: 1, way: 'out' }); }
  return out;
}

function copy() {
  const spends = [], bills = [], comes = [];
  for (const t of M.E.past) {
    const amt = r2(mineOf(t)), base = { id: t.id, title: t.desc || 'Entry', amt, date: t.date };
    if (t.kind === 'cardpay' || t.kind === 'sip' && !t.covered) bills.push({ ...base, amt: r2(t.amt), paid: t.date, still: true, m: 1 }); // money moving, not spending
    else if (t.kind === 'income' && t.occ) comes.push({ ...base, amt: r2(t.amt), got: t.date });
    else if (amt && t.kind === 'spend' && t.occ) bills.push({ ...base, paid: t.date, m: 1 });
    else if (amt) spends.push({ ...base, ...(t.ptrip ? { trip: t.ptrip } : {}), ...(t.trip ? { mtrip: M.S.trips.find(x => x.id === t.trip)?.name || '' } : {}) });
  }
  for (const o of M.E.upcoming(add(M.E.today, AHEAD))) {
    const x = { id: o.occ, title: o.name, amt: r2(o.amt || 0), date: o.date };
    if (o.type === 'income') comes.push({ ...x, ...(o.guess ? { guess: 1 } : {}) }); else bills.push({ ...x, m: 1, ...(o.open ? { open: 1 } : {}) }); // open: a card bill still growing
  }
  // Something written down for a day still to come. It isn’t a bill that waits to be paid, it simply counts from that day.
  for (const x of later(M.S.txns, M.E.today)) (x.way === 'in' ? comes : bills).push({ ...x, way: undefined, m: 1 });
  const s = M.E.safe, d = M.E.daily; return { joined: 1, safe: Math.floor(s.amount), day: Math.floor(d.amount), until: M.E.nextSalary.date, from: entryDay() < M.S.start ? M.S.start : null, spends, bills, comes };
}
// What was added to the made-up Money is offered again once the real numbers are in: a bill that repeats only once.
const held = ({ mine = [], ...money }) => { const seen = new Set(); return { ...money, spends: [...money.spends, ...mine.filter(x => x.way === 'out' && !seen.has(x.id.split('@')[0]) && seen.add(x.id.split('@')[0])).map(({ id, title, amt, date }) => ({ id, title, amt, date }))] }; };
let made = null, of = null;
// Brings S.money in step. Anything typed by hand before Money was joined is put aside in S.money.hand, never thrown away.
export function mirror(S) {
  if (!joined()) {
    const mine = own(), was = S.money.joined ? S.money.hand || { safe: null, spends: [], bills: [] } : S.money; if (!S.money.joined && JSON.stringify(was.mine || []) === JSON.stringify(mine)) return false;
    const { mine: _, ...rest } = was; S.money = mine.length ? { ...rest, mine } : rest; return true;
  }
  if (of !== M.E) { made = JSON.stringify(copy()); of = M.E; }
  const { hand, ...now } = S.money, keep = now.joined ? hand : now.safe != null || now.spends.length || now.bills.length || now.mine ? held(S.money) : undefined;
  if (now.joined && JSON.stringify(now) === made) return false;
  S.money = { ...JSON.parse(made), ...(keep ? { hand: keep } : {}) }; return true;
}

// Write something down. The line is read the way Money's own quick add reads it, so "swiggy 480 hdfc" lands on the card.
function spend({ title, amt, date, trip }) {
  const d = parse(`${title} ${amt}`, M.S, M.E, date || entryDay()), t = { id: uid(), at: Date.now(), kind: 'spend', date: date || entryDay(), desc: title, amt };
  if (d.kind === 'spend' && d.amt === amt) { for (const k of ['desc', 'cat', 'card', 'acct', 'payer', 'splits']) if (d[k] != null) t[k] = d[k]; } else Object.assign(t, { cat: d.cat, acct: (M.S.accounts.find(a => a.main) || M.S.accounts[0]).id });
  t.cat ||= M.S.cats[0].id; t.splits ||= [{ who: 'me', amt }]; if (trip) { const own = M.S.trips.find(x => x.name.trim().toLowerCase() === trip.name.trim().toLowerCase()); if (own) Object.assign(t, { trip: own.id, cat: 'trip' }); t.ptrip = trip.id; }
  commit(s => s.txns.push(t)); return t.id;
}
const drop = id => commit(s => { s.txns = s.txns.filter(t => t.id !== id); });
// Where the newest entry went, in words.
export const last = () => { const t = M.S.txns.at(-1); if (!t) return ''; const src = t.card ? `${M.S.cards.find(c => c.id === t.card)?.name} card` : t.payer ? `${M.S.people.find(p => p.id === t.payer)?.name} paid` : M.S.accounts.find(a => a.id === t.acct)?.name; return [M.S.cats.find(c => c.id === t.cat)?.name, src].filter(Boolean).join(', '); };

// A bill, SIP, card bill or income from the planner. Hands back an undo, or the thing itself when Money has to ask something first.
export function pay(occ) {
  const o = M.E.upcoming(add(M.E.today, AHEAD)).find(o => o.occ === occ); if (!o) return null; if (!o.amt || o.guess) return { ask: o };
  payNow(o); return { undo, name: o.name, came: o.type === 'income' };
}

// One way in for the whole planner. "also" is anything else to change with it, such as ticking a thing on the shopping list.
export function writeDown(x, also) {
  if (joined()) { const id = spend(x), back = also && save(S => also(S, id)); return () => { drop(id); back?.(); }; }
  const id = uid(); return save(S => { S.money.spends.push({ id, title: x.title, amt: x.amt, date: x.date || today(), ...(x.trip ? { trip: x.trip.id } : {}) }); if (S.money.safe != null) S.money.safe -= x.amt; also?.(S, id); });
}
export function takeOut(id) {
  if (joined()) { drop(id); return undo; }
  return save(S => { const i = S.money.spends.findIndex(x => x.id === id); if (i < 0) return; const [x] = S.money.spends.splice(i, 1); if (S.money.safe != null) S.money.safe += x.amt; });
}
export const heldBack = S => S.money.joined ? (S.money.hand?.spends || []).filter(x => !MADE_UP.test(x.id)) : [];
// "swiggy 480 hdfc" has the amount in the middle. If Money knows the card, account or kind of spending in it, it is spending.
export function guess(line) {
  if (!joined() || !/\d/.test(line)) return null; const at = soon(line, today()); if (at) line = at.rest; const d = parse(line, M.S, M.E, entryDay()), n = line.match(/\d[\d,]*(?:\.\d+)?/)?.[0] || '';
  if (d.kind !== 'spend' || !d.amt || !d.sure.src && !d.sure.cat || +n.replace(/,/g, '') !== d.amt) return null;
  return { to: 'money', sure: true, amt: d.amt, title: line.replace(n, ' ').replace(/\s+/g, ' ').trim(), cal: 'home', date: at?.date || d.date, start: null, end: null };
}
