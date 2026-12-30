import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { blank } from '../js/sample.js';

// No browser here: no tabs to talk to, and a fixed day in the middle of the made-up months.
delete globalThis.BroadcastChannel; mock.timers.enable({ apis: ['Date'], now: new Date('2027-03-18T12:00:00') });
const { store: M, refresh, commit } = await import('../js/money/store.js'), { sample } = await import('../js/money/sample.js'), { joined, mirror } = await import('../js/purse.js'), { spread } = await import('../js/cal.js'), { nextBill } = await import('../js/logic.js');

const real = () => { const s = sample(); s.demo = false; s.ready = true; return s; };
const put = s => { M.S = s; refresh(); };

test('Money keeps the same rules as the Money planner', () => {
  for (const f of ['engine', 'dates', 'excel', 'merge', 'sync']) assert.equal(readFileSync(new URL(`../js/money/${f}.js`, import.meta.url), 'utf8'), readFileSync(new URL(`../../money-planner-files/js/${f}.js`, import.meta.url), 'utf8'), f);
});
test('made-up money shows on the Calendar like it does under Coming up, says so, and counts nowhere else', () => {
  put(sample()); const S = blank('2027-01-04'); assert.equal(joined(), false); assert.equal(mirror(S), true); assert.equal(mirror(S), false, 'nothing changed, so nothing is saved'); assert.equal(S.money.safe, null); assert.deepEqual([S.money.spends, S.money.bills], [[], []]); assert.equal(nextBill(S), undefined);
  const l = [...spread(S, M.E.today, '2027-05-02', M.E.today).values()].flat().filter(x => (x.kind === 'bill' && !x.done || x.kind === 'come' && !x.got)); assert.ok(l.some(x => x.kind === 'come') && l.some(x => x.kind === 'bill') && l.every(x => x.demo));
  put(real()); mirror(S); assert.equal(S.money.soon, undefined);
});
test('everything under Coming up in Money is on the Calendar, on the same day, for the same amount', () => {
  for (const s of [sample(), real()]) { put(s); const S = blank('2027-01-04'); mirror(S); const up = M.E.upcoming('2027-05-02'); assert.ok(up.length > 5); const days = spread(S, up[0].date, '2027-05-02', M.E.today); for (const o of up) assert.ok(days.get(o.date).some(x => x.id === o.occ && x.amt === Math.round((o.amt || 0) * 100) / 100 && x.kind === (o.type === 'income' ? 'come' : 'bill')), o.name); }
});
test('Money is only looked at here: nothing in the planner writes to it', () => {
  const dir = new URL('../js/', import.meta.url), files = readdirSync(dir).map(f => [f, dir]).filter(([f]) => f.endsWith('.js')).concat(['page', 'views', 'forms', 'voice', 'ink', 'charts', 'ui', 'syncform'].map(f => [`${f}.js`, new URL('money/', dir)]));
  for (const [f, d] of files) { const t = readFileSync(new URL(f, d), 'utf8'), money = d !== dir; assert.ok(!(money ? /import \{[^}]*\bcommit\b[^}]*\} from '\.\/store/ : /import \{[^}]*\bcommit\b[^}]*\} from '\.\/money\//).test(t), f); if (!money && f !== 'purse.js') assert.ok(!/money\.(spends|bills|comes)\.(push|splice)/.test(t), f); }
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
test('what was typed here before is put aside, not counted and not thrown away', () => {
  const S = blank('2027-01-04'), tea = { id: 'mine', title: 'Tea', amt: 20, date: '2027-01-04' }; S.money = { safe: 500, spends: [tea], bills: [] };
  put(sample()); mirror(S); assert.deepEqual(S.money.spends, []); assert.equal(S.money.safe, null); assert.deepEqual(S.money.hand.spends, [tea]); assert.equal(mirror(S), false);
  put(real()); mirror(S); assert.deepEqual(S.money.hand.spends, [tea]); assert.ok(!S.money.spends.some(x => x.id === 'mine')); assert.equal(mirror(S), false);
  put(sample()); mirror(S); assert.deepEqual(S.money.hand.spends, [tea]); assert.equal(S.money.joined, undefined);
});
test('income still to come, and income that came in, are on the Calendar and never count as bills', () => {
  put(real()); const S = blank('2027-01-04'); mirror(S); const later = S.money.comes.filter(c => !c.got), next = later[0];
  assert.ok(later.length && S.money.comes.some(c => c.got)); assert.ok(!S.money.bills.some(b => b.id === next.id));
  const on = () => spread(S, next.date, next.date, '2027-03-18').get(next.date).filter(x => x.kind === 'come'); assert.equal(on()[0].amt, next.amt); assert.equal(on()[0].got, false);
});
test('a card bill that is still growing is shown, but is not the next bill to pay', () => {
  put(real()); const S = blank('2027-01-04'); mirror(S); assert.ok(S.money.bills.some(b => b.open)); assert.ok(!nextBill(S)?.open);
});
test('an expense written down for a later day in the Money planner is on the Calendar', () => {
  put(real()); commit(s => s.txns.push({ id: 'mine1', kind: 'spend', date: '2027-04-07', desc: 'New glasses', amt: 2400, cat: 'eyes', acct: 'kotak', splits: [{ who: 'me', amt: 2400 }] })); const S = blank('2027-01-04'); mirror(S);
  assert.deepEqual(spread(S, '2027-04-07', '2027-04-07', '2027-03-18').get('2027-04-07').filter(x => x.kind === 'bill' && x.plan).map(x => [x.title, x.amt]), [['New glasses', 2400]]); assert.ok(!nextBill(S)?.plan);
});
test('older months only fill the past: safe to spend, what is coming and who owes what stay the same', () => {
  const S = blank('2027-01-04'), s = real(); put(s); mirror(S); const was = structuredClone(S.money), owed = M.E.owedToMe, day = `${+s.start.slice(0, 4) - 1}-02-10`;
  put({ ...s, txns: [...s.txns, { id: 'old-1', kind: 'spend', old: true, date: day, desc: 'Old dinner', amt: 100, cat: s.cats[0].id, acct: s.accounts[0].id, splits: [{ who: 'me', amt: 60 }, { who: s.people[0].id, amt: 40, tag: 'back' }] }] }); mirror(S);
  assert.deepEqual([S.money.safe, S.money.day, S.money.until, S.money.bills, S.money.comes], [was.safe, was.day, was.until, was.bills, was.comes]); assert.deepEqual(M.E.owedToMe, owed); assert.equal(S.money.spends.length, was.spends.length + 1); assert.equal(S.money.spends.find(x => x.id === 'old-1').amt, 60);
});
