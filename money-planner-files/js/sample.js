// Made-up data so the design can be judged. None of it is real. The Clear button removes all of it.
import { starter } from './starter.js';
import { compute, cycleRef } from './engine.js';
export const DEMO = '2027-03-18';
export function sample() {
  const S = starter(); S.demo = DEMO; S.ready = true; let k = 0; const id = () => 's' + (++k);
  S.settings.sipPlan = 15000; S.settings.epf = { me: 41200, co: 41200, upto: '2026-12', rates: { '2027-01': { me: 1800, co: 1800 } }, fix: {} }; S.settings.invested = { amt: 96000, on: '2027-01-31', since: '2024-06-10', cut: 1 };
  S.accounts = [['kotak', 'Kotak'], ['pnb', 'PNB'], ['rbl', 'RBL'], ['canara', 'Canara'], ['cash', 'Cash'], ['wallet', 'Wallet'], ['giftcard', 'Gift card']].map(([id, name], i) => ({ id, name, open: 0, main: !i }));
  const cd = (id, name, start, pay, due, limit, skin, x) => ({ id, name, start, pay, due, limit, from: 'kotak', skin, ...x });
  S.cards = [cd('amex', 'Amex', 10, 26, 28, 4000, 'ember'), cd('sbi', 'SBI', 14, 3, 5, 8000, 'tide'), cd('axis', 'Axis', 21, 3, null, 3000, 'plum'), cd('yes', 'Yes', 17, 3, null, 6000, 'fern'), cd('later', 'Pay Later', 1, 1, null, 0, 'amber', { later: true })];
  S.budgets.push({ id: 'sam', name: 'Sam', limit: 2500, colour: '--c2', person: 'sam' }); S.people.unshift({ id: 'sam', name: 'Sam', colour: '--c2', open: 0 });
  const open = { kotak: 36400, pnb: 3200, rbl: 6150, 'canara': 12000, cash: 2400, 'wallet': 640, 'giftcard': 310 }; S.accounts.forEach(a => a.open = open[a.id]);
  const T = S.txns, A = x => (x === 'kotak' || S.accounts.some(a => a.id === x)) ? { acct: x } : { card: x };
  const sp = (d, desc, amt, cat, src, x = {}) => T.push({ id: id(), kind: 'spend', date: '2027-' + d, desc, amt, cat, ...A(src), splits: [{ who: 'me', amt }], ...x });
  const forP = (who, amt, tag, me = 0) => ({ splits: [...(me ? [{ who: 'me', amt: me }] : []), { who, amt, tag }] });
  S.incomes = [{ id: 'salary', name: 'Salary', type: 'salary', amt: 41000, every: 'month', day: 1, acct: 'kotak' }, { id: 'reimb', name: 'Internet reimbursement', type: 'reimburse', amt: 1000, every: 'month', day: 5, acct: 'kotak' }, { id: 'logo', name: 'Logo project, second half', type: 'freelance', amt: 9000, every: 'once', date: '2027-04-09', acct: 'kotak', guess: true }];
  const b = (id, name, amt, day, cat, src, x) => ({ id, name, amt, day, every: 'month', cat, ...(S.cards.some(c => c.id === src) ? { card: src } : { acct: src }), ...x });
  S.bills = [b('net', 'Jio internet', 599, 10, 'internet', 'kotak'), b('yt', 'YouTube', 149, 14, 'youtube', 'kotak'), b('nf', 'Netflix', 199, 21, 'netflix', 'sbi'), b('ap', 'Apple iCloud', 75, 25, 'apple', 'giftcard'), b('cr', 'Crunchyroll', 79, 27, 'crunchyroll', 'axis'), b('no', 'Notion', 0, 30, 'notion', 'axis', { guess: true }), { id: 'pr', name: 'Amazon Prime, yearly', amt: 1499, every: 'year', date: '2027-04-16', cat: 'prime', card: 'amex' }];
  S.sips = [{ id: 's1', name: 'Flexi cap fund', amt: 6000, day: 5, every: 'month', acct: 'kotak' }, { id: 's2', name: 'Midcap fund', amt: 5000, day: 11, every: 'month', acct: 'kotak' }, { id: 's3', name: 'Multi asset fund', amt: 4000, day: 24, every: 'month', acct: 'kotak' }, { id: 's4', name: 'Sector fund', amt: 2500, day: 26, every: 'month', acct: 'kotak', from: '2027-04-01' }];
  S.pots = [{ id: 'p1', name: 'Emergency money', amt: 30000 }, { id: 'p2', name: 'Sam college fees', amt: 12000 }];
  S.goals = [{ id: 'g1', name: 'Pen display for drawing', target: 38000, date: '2027-09-30', monthly: 4000, scene: 'tablet', open: 9000 }, { id: 'g2', name: 'A week in Hampi', target: 24000, date: '2027-12-10', monthly: 2000, scene: 'trip', open: 2000 }, { id: 'g3', name: 'Rainy day', target: 10000, date: '2027-06-30', monthly: 1000, scene: 'umbrella', open: 7500 }];
  S.people.push({ id: 'riya', name: 'Riya', colour: '--c6', open: 0 }); S.people.find(p => p.id === 'dad').open = 1200;
  S.trips = [{ id: 'jaipur', name: 'Jaipur weekend', total: 9000, from: '2027-02-20', to: '2027-02-22' }];
  const op = (card, cyc, amt, others = 0) => T.push({ id: id(), kind: 'open', date: '2027-01-01', card, cyc, amt, others, desc: 'Carried in' });
  op('sbi', '2026-11-29', 6240, 1850); op('axis', '2026-12-04', 1430); op('yes', '2026-12-02', 3120, 640); op('amex', '2026-12-26', 2180, 0); op('sbi', '2026-12-29', 1960, 720); op('yes', '2027-01-01', 870);

  for (const m of ['01', '02', '03']) {
    T.push({ id: id(), kind: 'income', date: `2027-${m}-01`, desc: 'Salary', amt: 41000, type: 'salary', acct: 'kotak', occ: `salary@2027-${m}` }, { id: id(), kind: 'income', date: `2027-${m}-05`, desc: 'Internet reimbursement', amt: 1000, type: 'reimburse', acct: 'kotak', occ: `reimb@2027-${m}` });
    for (const x of S.bills) { if (x.every !== 'month' || !x.amt) continue; const d = `2027-${m}-${String(x.day).padStart(2, '0')}`; if (d <= DEMO) T.push({ id: id(), kind: 'spend', date: d, desc: x.name, amt: x.amt, cat: x.cat, ...(x.card ? { card: x.card } : { acct: x.acct }), splits: [{ who: 'me', amt: x.amt }], occ: `${x.id}@2027-${m}` }); }
    for (const s of S.sips.slice(0, 3)) { const d = `2027-${m}-${String(s.day).padStart(2, '0')}`; if (m === '01') T.push({ id: id(), kind: 'sip', covered: true, date: '2027-01-01', desc: s.name, amt: s.amt, sip: s.id, occ: `${s.id}@2027-01` }); else if (d <= DEMO) T.push({ id: id(), kind: 'sip', date: d, desc: s.name, amt: s.amt, sip: s.id, acct: 'kotak', occ: `${s.id}@2027-${m}` }); }
  }
  S.skips = { 'no@2027-01': true, 'no@2027-02': true };
  const save = (d, goal, amt) => T.push({ id: id(), kind: 'save', date: '2027-' + d, desc: 'Kept aside', amt, goal, acct: 'kotak' });
  save('01-06', 'g1', 4000); save('01-06', 'g2', 2000); save('01-28', 'g3', 1000); save('02-06', 'g1', 4000); save('02-06', 'g3', 1000); save('03-06', 'g1', 3000); save('03-06', 'g2', 1500);
  T.push({ id: id(), kind: 'dip', pot: 'p1', date: '2027-02-17', amt: 1500, desc: 'Geyser repair' }, { id: id(), kind: 'move', date: '2027-02-03', desc: 'Topped up cash', amt: 2000, acct: 'kotak', to: 'cash' }, { id: id(), kind: 'income', date: '2027-01-19', desc: 'Card cashback', amt: 340, type: 'cashback', acct: 'wallet' }, { id: id(), kind: 'income', date: '2027-02-11', desc: 'Logo project, first half', amt: 9000, type: 'freelance', acct: 'kotak' }, { id: id(), kind: 'income', date: '2027-03-02', desc: 'Savings interest', amt: 412, type: 'interest', acct: 'kotak' });

  // January
  sp('01-02', 'New year brunch', 1180, 'dineout', 'sbi', forP('riya', 590, 'back', 590)); sp('01-04', 'Instamart, milk and eggs', 312, 'instamart', 'kotak'); sp('01-05', 'Swiggy, thukpa', 389, 'swiggy', 'sbi'); sp('01-07', 'Sam, Swiggy dinner', 286, 'swiggy', 'sbi', forP('sam', 286, 'back')); sp('01-08', 'Sketchbook and brush pens', 940, 'physical', 'yes');
  sp('01-10', 'Vegetables', 260, 'grocery', 'cash'); sp('01-11', 'Sam, winter jacket', 1650, 'clothes', 'sbi', forP('sam', 1650, 'gift')); sp('01-13', 'Swiggy, biryani night', 612, 'swiggy', 'amex'); sp('01-15', 'Coffee with team', 280, 'dineout', 'kotak'); sp('01-16', 'Manhwa box set', 1799, 'books', 'amex'); sp('01-18', 'Blinkit run', 455, 'blinkit', 'kotak');
  sp('01-19', 'Medicine for Mom', 720, 'medicine', 'yes', forP('mom', 720, 'back')); sp('01-21', 'Swiggy, ramen', 540, 'swiggy', 'sbi'); sp('01-22', 'Sam, Instamart', 344, 'instamart', 'sbi', forP('sam', 344, 'back')); sp('01-24', 'Dinner at Diggin', 890, 'dineout', 'amex'); sp('01-26', 'Kurta', 1350, 'clothes', 'yes'); sp('01-27', 'Contact lenses', 980, 'eyes', 'kotak'); sp('01-30', 'Swiggy, late night fries', 318, 'swiggy', 'sbi');
  T.push({ id: id(), kind: 'back', who: 'riya', dir: 'in', date: '2027-01-05', desc: 'Riya paid back', amt: 590, acct: 'kotak' }, { id: id(), kind: 'back', who: 'sam', dir: 'in', date: '2027-01-31', desc: 'Sam paid back', amt: 400, acct: 'kotak' });
  // February
  sp('02-02', 'Blinkit run', 520, 'blinkit', 'kotak'); sp('02-04', 'Swiggy, momos', 342, 'swiggy', 'sbi'); sp('02-06', 'Sam, Swiggy with friends', 1240, 'swiggy', 'sbi', forP('sam', 1240, 'gift')); sp('02-07', 'BigBasket monthly', 1120, 'bigbasket', 'yes'); sp('02-09', 'Movie, two tickets', 760, 'movies', 'amex', forP('riya', 380, 'back', 380)); sp('02-10', 'Sam, birthday sneakers', 2800, 'clothes', 'sbi', forP('sam', 2800, 'extra'));
  sp('02-12', 'Swiggy, comfort pizza', 689, 'swiggy', 'sbi'); sp('02-13', 'Sam, Blinkit snacks', 228, 'blinkit', 'sbi', forP('sam', 228, 'back')); sp('02-14', 'Dinner for two', 1460, 'dineout', 'amex'); sp('02-16', 'Desk lamp', 1890, 'interior', 'axis'); sp('02-17', 'Geyser repair', 1500, 'unexpected', 'kotak'); sp('02-18', 'Sam, exam form', 600, 'other-shop', 'sbi', forP('sam', 600, 'mom')); sp('02-19', 'Coffee', 240, 'dineout', 'kotak');
  sp('02-20', 'Train to Jaipur', 1480, 'trip', 'yes', { trip: 'jaipur', ...forP('riya', 740, 'back', 740) }); sp('02-20', 'Haveli, two nights', 5200, 'trip', 'yes', { trip: 'jaipur', ...forP('riya', 2600, 'back', 2600) }); T.push({ id: id(), kind: 'spend', date: '2027-02-21', desc: 'Thali at the fort', amt: 1100, cat: 'dineout', payer: 'riya', trip: 'jaipur', splits: [{ who: 'me', amt: 550 }, { who: 'riya', amt: 550, tag: 'own' }] }); sp('02-21', 'Block print fabric', 1650, 'trip', 'cash', { trip: 'jaipur' });
  sp('02-24', 'Haircut', 850, 'hair', 'kotak'); sp('02-25', 'Swiggy, dosa', 268, 'swiggy', 'sbi'); sp('02-26', 'Sam, train ticket', 480, 'trip', 'yes', forP('sam', 480, 'back')); sp('02-27', 'Tote bag', 1290, 'clothes', 'sbi');
  T.push({ id: id(), kind: 'back', who: 'riya', dir: 'in', date: '2027-02-28', desc: 'Riya paid back', amt: 2400, acct: 'kotak' }, { id: id(), kind: 'back', who: 'mom', dir: 'in', date: '2027-02-05', desc: 'Mom paid back', amt: 720, acct: 'cash' });
  // March, so far
  sp('03-02', 'Vegetables and fruit', 340, 'grocery', 'cash'); sp('03-03', 'Sam, Swiggy lunch', 264, 'swiggy', 'sbi', forP('sam', 264, 'back')); sp('03-04', 'Procreate brushes', 599, 'other-shop', 'amex'); sp('03-06', 'Blinkit run', 410, 'blinkit', 'kotak'); sp('03-07', 'Water filter for Dad', 3400, 'amazon', 'amex', forP('dad', 3400, 'back')); sp('03-08', 'Swiggy, sushi treat', 980, 'swiggy', 'sbi');
  sp('03-09', 'Sam, books', 780, 'books', 'sbi', forP('sam', 780, 'gift')); sp('03-11', 'Sunscreen and shampoo', 720, 'toiletries', 'yes'); sp('03-12', 'Coffee and cake', 350, 'dineout', 'amex'); sp('03-13', 'Linen shirt', 1490, 'clothes', 'amex'); sp('03-14', 'Lunch for Mom', 640, 'dineout', 'sbi', forP('mom', 320, 'back', 320)); sp('03-15', 'Sam, Instamart', 312, 'instamart', 'sbi', forP('sam', 312, 'back')); sp('03-16', 'Medicine', 260, 'medicine', 'kotak'); sp('03-17', 'Sam, Swiggy', 198, 'swiggy', 'sbi', forP('sam', 198, 'back')); sp('03-17', 'Manhwa volume 9', 499, 'books', 'axis'); sp('03-18', 'Filter coffee', 80, 'dineout', 'kotak');

  const E = compute(S, DEMO); // every past card bill was paid in full, on its pay-by day
  for (const x of E.allBills) if (x.left > 0 && x.pay <= DEMO) T.push({ id: id(), kind: 'cardpay', date: x.pay, desc: x.card.name + ' bill', card: x.card.id, cyc: cycleRef(x), amt: x.left, acct: 'kotak' });
  T.forEach((t, i) => t.at = i);
  return S;
}
