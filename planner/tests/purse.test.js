import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { blank } from '../js/sample.js';

// No browser here: no tabs to talk to, and a fixed day in the middle of the made-up months.
delete globalThis.BroadcastChannel; mock.timers.enable({ apis: ['Date'], now: new Date('2027-03-18T12:00:00') });
const { store: M, refresh, commit } = await import('../js/money/store.js'), { sample } = await import('../js/money/sample.js'), { heldBack, joined, mirror, pay } = await import('../js/purse.js'), { spread, tally } = await import('../js/cal.js'), { nextBill } = await import('../js/logic.js');

const real = () => { const s = sample(); s.demo = false; s.ready = true; return s; };
const put = s => { M.S = s; refresh(); };

test('Money keeps the same rules as the Money planner', () => {
  for (const f of ['engine', 'dates', 'parse', 'excel', 'merge', 'sync']) assert.equal(readFileSync(new URL(`../js/money/${f}.js`, import.meta.url), 'utf8'), readFileSync(new URL(`../../money-planner-files/js/${f}.js`, import.meta.url), 'utf8'), f);
});
test('made-up money never reaches the planner', () => {
  put(sample()); const S = blank('2027-01-04'); assert.equal(joined(), false); assert.equal(mirror(S), false); assert.equal(S.money.safe, null);
});
test('once joined, the planner shows what Money shows', () => {
  put(real()); const S = blank('2027-01-04'); assert.equal(mirror(S), true); assert.equal(S.money.joined, 1); assert.equal(S.money.safe, Math.floor(M.E.safe.amount)); assert.equal(S.money.day, Math.floor(M.E.daily.amount));
  assert.equal(mirror(S), false, 'nothing changed, so nothing is saved');
  const n = S.money.spends.length; commit(s => s.txns.push({ id: 'x-1', at: 1, kind: 'spend', date: M.E.today, desc: 'Coffee', amt: 100, cat: s.cats[0].id, acct: s.accounts[0].id, splits: [{ who: 'me', amt: 60 }, { who: s.people[0].id, amt: 40, tag: 'back' }] }));
  assert.equal(mirror(S), true); assert.equal(S.money.spends.length, n + 1); assert.equal(S.money.spends.find(x => x.id === 'x-1').amt, 60, 'only my share');
});
test('card payments and SIPs are not counted as spending', () => {
  put(real()); const S = blank('2027-01-04'); mirror(S); const paid = S.money.bills.filter(b => b.still); assert.ok(paid.length); assert.ok(paid.every(b => !S.money.spends.some(x => x.id === b.id)));
});
test('what was written down before is kept aside, and comes back if Money is emptied', () => {
  put(real()); const S = blank('2027-01-04'); S.money = { safe: 500, spends: [{ id: 'mine', title: 'Tea', amt: 20, date: '2027-01-04' }], bills: [] };
  mirror(S); assert.equal(heldBack(S)[0].title, 'Tea'); put(sample()); mirror(S); assert.equal(S.money.safe, 500); assert.equal(S.money.spends.length, 1);
});
test('income still to come, and income that came in, are on the Calendar and never count as bills', () => {
  put(real()); const S = blank('2027-01-04'); mirror(S); const later = S.money.comes.filter(c => !c.got), next = later[0];
  assert.ok(later.length && S.money.comes.some(c => c.got)); assert.ok(!S.money.bills.some(b => b.id === next.id));
  const on = () => spread(S, next.date, next.date, '2027-03-18').get(next.date).filter(x => x.kind === 'come'); assert.equal(on()[0].amt, next.amt); assert.equal(on()[0].got, false);
  const spent = () => tally(S, '2027-03', '2027-03-18', 0, { work: true, home: true }).spent, before = spent();
  if (!next.amt || next.guess) assert.ok(pay(next.id).ask); else { assert.equal(pay(next.id).came, true); mirror(S); assert.ok(S.money.comes.some(c => c.got === '2027-03-18')); }
  assert.equal(spent(), before);
});
test('a card bill that is still growing is shown, but is not the next bill to pay', () => {
  put(real()); const S = blank('2027-01-04'); mirror(S); assert.ok(S.money.bills.some(b => b.open)); assert.ok(!nextBill(S)?.open);
});
test('an expense written down for a later day is on the Calendar, wherever it was added', () => {
  const day = S => spread(S, '2027-04-07', '2027-04-07', '2027-03-18').get('2027-04-07').filter(x => x.kind === 'bill' && x.plan).map(x => [x.title, x.amt]), entry = { id: 'mine1', kind: 'spend', date: '2027-04-07', desc: 'New glasses', amt: 2400, cat: 'eyes', acct: 'kotak', splits: [{ who: 'me', amt: 2400 }] };
  const a = blank('2027-01-04'); a.money.spends.push({ id: 'x', title: 'New glasses', amt: 2400, date: '2027-04-07' }); assert.deepEqual(day(a), [['New glasses', 2400]]);
  put(real()); commit(s => s.txns.push(entry)); const b = blank('2027-01-04'); mirror(b); assert.deepEqual(day(b), [['New glasses', 2400]]); assert.ok(!nextBill(b)?.plan);
  // Added while Money is still made up: it shows, the made-up things don’t, and it is offered once the real numbers are in.
  put(sample()); commit(s => { s.txns.push(entry); s.bills.push({ id: 'mine2', name: 'Rent', amt: 9000, every: 'month', day: 7, cat: 'other-bill', acct: 'kotak' }); }); const c = blank('2027-01-04'); assert.equal(mirror(c), true); assert.equal(mirror(c), false); assert.equal(c.money.safe, null);
  assert.deepEqual(day(c), [['New glasses', 2400], ['Rent', 9000]]); assert.ok(c.money.mine.every(x => /mine/.test(x.id)));
  put(real()); mirror(c); assert.deepEqual(heldBack(c).map(x => x.title), ['New glasses', 'Rent']); assert.deepEqual(day(c), []);
});
