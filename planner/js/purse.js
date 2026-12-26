// Where Money meets the rest of the planner. It only looks: money is added and changed in the Money planner,
// and the planner keeps a copy of what it needs in S.money.
import { store as M } from './money/store.js';
import { add, deviceToday } from './money/dates.js';
import { MADE_UP } from './sample.js';

// Joined once Money holds real numbers. Made-up money never mixes with real days.
export const joined = () => !!M.S && M.S.ready && !M.S.demo;
const AHEAD = 366; // days of income and bills shown on the Calendar
const mineOf = t => M.E.lines(t).reduce((a, l) => a + l.amt, 0), r2 = x => Math.round(x * 100) / 100;

function copy() {
  const spends = [], bills = [], comes = [];
  for (const t of M.S.txns) {
    const amt = r2(mineOf(t)), base = { id: t.id, title: t.desc || 'Entry', amt, date: t.date };
    // Something written down for a day still to come simply counts from that day.
    if (t.date > M.E.today) { if (t.kind === 'income') comes.push({ ...base, amt: r2(t.amt), plan: 1 }); else if (t.kind === 'spend' && t.amt) bills.push({ ...base, amt: amt || r2(t.amt), plan: 1 }); }
    else if (t.kind === 'cardpay' || t.kind === 'sip' && !t.covered) bills.push({ ...base, amt: r2(t.amt), paid: t.date, still: true }); // money moving, not spending
    else if (t.kind === 'income' && t.occ) comes.push({ ...base, amt: r2(t.amt), got: t.date });
    else if (amt && t.kind === 'spend' && t.occ) bills.push({ ...base, paid: t.date });
    else if (amt) spends.push({ ...base, ...(t.ptrip ? { trip: t.ptrip } : {}), ...(t.trip ? { mtrip: M.S.trips.find(x => x.id === t.trip)?.name || '' } : {}) });
  }
  for (const o of M.E.upcoming(add(M.E.today, AHEAD))) {
    const x = { id: o.occ, title: o.name, amt: r2(o.amt || 0), date: o.date };
    if (o.type === 'income') comes.push({ ...x, ...(o.guess ? { guess: 1 } : {}) }); else bills.push({ ...x, ...(o.open ? { open: 1 } : {}) }); // open: a card bill still growing
  }
  const s = M.E.safe, d = M.E.daily; return { joined: 1, safe: Math.floor(s.amount), day: Math.floor(d.amount), until: M.E.nextSalary.date, from: M.E.today === M.S.start && deviceToday() < M.S.start ? M.S.start : null, spends, bills, comes };
}
let made = null, of = null, ahead = null, from = null;
// What Coming up shows while its numbers are made up. The Calendar shows the same, marked as made up; nothing else counts it.
// Made-up money lives on a day in March, so what it calls paid can still be to come on a real calendar: none of it is marked paid.
const soon = () => { if (from !== M.E) { const c = copy(); ahead = JSON.stringify({ bills: c.bills.map(({ paid, still, ...b }) => b), comes: c.comes.map(({ got, ...x }) => x) }); from = M.E; } return JSON.parse(ahead); };
// Brings S.money in step. Anything typed by hand before Money was joined is put aside in S.money.hand, never thrown away.
export function mirror(S) {
  const now = S.money, fake = l => l.filter(x => MADE_UP.test(x.id)), typed = l => l.filter(x => !MADE_UP.test(x.id));
  const spends = now.joined ? [] : typed(now.spends), bills = now.joined ? [] : typed(now.bills), hand = spends.length || bills.length ? { spends: [...now.hand?.spends || [], ...spends], bills: [...now.hand?.bills || [], ...bills] } : now.hand, aside = hand ? { hand } : {};
  let next; if (joined()) { if (of !== M.E) { made = JSON.stringify(copy()); of = M.E; } next = { ...JSON.parse(made), ...aside }; }
  else { const s = now.joined ? [] : fake(now.spends), b = now.joined ? [] : fake(now.bills); next = { safe: s.length || b.length ? now.safe : null, spends: s, bills: b, ...aside, ...(M.S?.demo ? { soon: soon() } : {}) }; }
  if (JSON.stringify(next) === JSON.stringify(now)) return false; S.money = next; return true;
}
