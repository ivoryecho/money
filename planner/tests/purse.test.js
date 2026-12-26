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
