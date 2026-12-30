// The financial year in numbers, April to March, and the Excel file for the CA. No screen code here, so it can be tested.
// Rules used here were checked in December 2026 for April 2026 to March 2027.
import { INCOME_TYPES } from './starter.js';
import { ym, addM, monthName, short } from './dates.js';
const inr = v => '₹' + Math.round(v).toLocaleString('en-IN');

export const fyName = y => `FY ${y}-${String(y + 1).slice(2)}`;
export const fyOf = d => +d.slice(0, 4) - (d.slice(5, 7) < '04' ? 1 : 0);
export const LINE = 1200000, STANDARD = 75000, CARD_LINE = 1000000, GIFT_LINE = 50000;
const TAXED = ['salary', 'bonus', 'freelance', 'interest'];
export const ASK = [['loan', 'Did you take or give a loan?', 'Who, how much, and when'], ['change', 'Did anything big change?', 'New job, new bank account, new address'], ['sold', 'Did you sell shares or mutual funds?', 'Which ones, and when'], ['else', 'Any income that is not in this app?', 'Fixed deposits, rent, money from abroad']];
export const add2 = (L, f) => Math.round(L.reduce((a, x) => a + f(x), 0) * 100) / 100, name = (l, id) => l.find(x => x.id === id)?.name || '';

export function fyReport(S, E, y) { // every number on the tab and in the file comes from here
  const from = `${y}-04-01`, end = `${y + 1}-03-31`, to = E.today < end ? E.today : end, L = E.past.filter(t => t.date >= from && t.date <= to), months = [];
  for (let m = ym(from); m <= ym(to); m = addM(m, 1)) {
    const t = E.totals(m), B = E.budgetMonth(m).list.filter(b => !b.save), over = B.filter(b => b.used > b.limit), used = add2(B, b => b.used), limit = add2(B, b => b.limit);
    if (m >= ym(S.start)) months.push({ m, ...t, used, limit, over, inBudget: used <= limit });
  }
  const income = Object.keys(INCOME_TYPES).map(k => { const list = L.filter(t => t.kind === 'income' && (t.type || 'other') === k); return { k, name: INCOME_TYPES[k], list, total: add2(list, t => t.amt), tds: add2(list, t => t.tds || 0) }; }).filter(x => x.list.length).sort((a, b) => b.total - a.total);
  const cards = S.cards.map(c => {
    const sw = L.filter(t => t.kind === 'spend' && t.card === c.id), mine = add2(sw, t => E.mine(t)), all = add2(sw, t => t.amt), pays = L.filter(t => t.kind === 'cardpay' && t.card === c.id);
    return { id: c.id, name: c.name, skin: c.skin, all, mine, others: Math.round((all - mine) * 100) / 100, pays, paid: add2(pays, t => t.amt) };
  }).filter(c => c.all || c.paid);
  const parts = {}; for (const t of L) for (const l of E.lines(t)) { const k = l.budget || 'none'; parts[k] = (parts[k] || 0) + l.amt; }
  const spend = [...S.budgets.filter(b => !b.save).map(b => ({ name: b.name, colour: b.colour, v: parts[b.id] || 0 })), { name: 'Trips', colour: '--water-3', v: parts.trip || 0 }, { name: 'Extra gifts and treats', colour: '--ink-3', v: parts.none || 0 }].filter(p => Math.abs(p.v) > .5).map(p => ({ ...p, v: Math.round(p.v * 100) / 100 })).sort((a, b) => b.v - a.v);
  const inv = {}; for (const t of L) if (t.kind === 'sip' && !t.covered || t.kind === 'save') { const k = t.kind === 'sip' ? name(S.sips, t.sip) || t.desc : t.goal ? name(S.goals, t.goal) : 'Kept aside'; (inv[k] ||= { name: k, n: 0, total: 0, fund: t.kind === 'sip' }).n++; inv[k].total = Math.round((inv[k].total + t.amt) * 100) / 100; }
  const of = k => income.find(x => x.k === k)?.total || 0, tds = add2(income, x => x.tds), counted = add2(income.filter(x => TAXED.includes(x.k)), x => x.total + x.tds), pay = of('salary') + of('bonus');
  const estimate = Math.max(0, Math.round((counted - Math.min(STANDARD, pay)) * 100) / 100), cameIn = add2(income, x => x.total);
  return { y, name: fyName(y), from, to, end, done: E.today >= end, late: S.start > from ? S.start : null, L, months, income, cards, spend, invest: Object.values(inv).sort((a, b) => b.total - a.total), tds, counted, pay, estimate, room: Math.round((LINE - estimate) * 100) / 100, taxed: TAXED,
    cameIn, spent: add2(months, m => m.wentOut), saved: add2(months, m => m.saved), paidCards: add2(cards, c => c.paid), swiped: add2(cards, c => c.all), cardMine: add2(cards, c => c.mine), lent: add2(months, m => m.others), gotBack: add2(L.filter(t => t.kind === 'back' && t.dir !== 'out'), t => t.amt), answers: S.fy?.[y] || {} };
}
/* the Excel file for the CA: income, cards, savings and answers, never the everyday shopping list */
export async function caBook(S, E, y, Workbook) {
  const R = fyReport(S, E, y), wb = new Workbook(); wb.creator = 'Money planner'; wb.created = new Date();
  const money = '[>=10000000]##\\,##\\,##\\,##0.##;[>=100000]##\\,##\\,##0.##;##,##0.##', day = d => new Date(d + 'T00:00:00Z');
  const sheet = (n, cols, rows, total) => { const ws = wb.addWorksheet(n, { views: [{ state: 'frozen', ySplit: 1 }], pageSetup: { paperSize: 9, orientation: cols.length > 5 ? 'landscape' : 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } }); ws.columns = cols.map(([h, w, f]) => ({ header: h, width: w, style: f === 'n' ? { numFmt: money } : f === 'd' ? { numFmt: 'd mmm yyyy' } : { alignment: { wrapText: true, vertical: 'top' } } })); rows.forEach(r => ws.addRow(r)); const h = ws.getRow(1); h.height = 22; h.eachCell(c => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF15122E' } }; }); if (total && rows.length) { ws.addRow(total).font = { bold: true }; } return ws; };
  const rows = [[`${R.name} summary`, null, `1 April ${y} to ${short(R.to)} ${R.to.slice(0, 4)}${R.done ? '' : ', year not finished'}`], ...(R.late ? [['Records begin', null, `${short(R.late)} ${R.late.slice(0, 4)}. Earlier months are not in this file.`]] : []),
    ['Money received', R.cameIn, 'Everything that came in, before sorting what is taxable'], ...R.income.map(x => [`   ${x.name}`, x.total, x.k === 'salary' ? 'As received in the bank, after any cuts. See Form 130 for the gross.' : R.taxed.includes(x.k) ? '' : 'Please check if any of this is taxable']), ['TDS written down', R.tds, 'Cut before the money arrived. Not included above.'], ['Estimated taxable income', R.estimate, 'Salary, bonus, freelance and interest with TDS, less the standard deduction. Estimate only.'],
    ['My spending', R.spent, 'My own share only'], ['Invested and saved', R.saved, ''], ['Credit card bills paid', R.paidCards, `${inr(R.swiped - R.cardMine)} of swipes were for other people`], ['Paid for other people', R.lent, 'Not my spending'], ['Received back from them', R.gotBack, 'Not income'], ['Months within budget', R.months.filter(m => m.inBudget).length, `of ${R.months.length}`], ...ASK.map(([k, q]) => [q, null, R.answers[k]?.a ? `${R.answers[k].a === 'yes' ? 'Yes' : 'No'}${R.answers[k].note && R.answers[k].a === 'yes' ? `. ${R.answers[k].note}` : ''}` : 'Not answered'])];
  const sm = sheet('Summary', [['', 38], ['Rupees', 16, 'n'], ['Notes', 62]], rows); sm.getRow(2).font = { bold: true, size: 14 };
  const inc = R.income.flatMap(x => x.list.map(t => [day(t.date), x.name, t.desc, name(S.accounts, t.acct), t.amt, t.tds || null, t.amt + (t.tds || 0), t.notes || ''])).sort((a, b) => a[0] - b[0]);
  sheet('Income', [['Date', 13, 'd'], ['Type', 18], ['From', 44], ['Account', 16], ['Received', 14, 'n'], ['TDS cut', 12, 'n'], ['Before TDS', 14, 'n'], ['Notes', 28]], inc, [null, 'Total', '', '', R.cameIn, R.tds, R.cameIn + R.tds, '']);
  sheet('Month by month', [['Month', 16], ['Came in', 14, 'n'], ['I spent', 14, 'n'], ['Saved', 14, 'n'], ['Left', 14, 'n'], ['In budget?', 12]], R.months.map(m => [monthName(m.m, true), m.cameIn, m.wentOut, m.saved, m.left, m.inBudget ? 'Yes' : 'No']), ['Total', R.cameIn, R.spent, R.saved, add2(R.months, m => m.left), '']);
  sheet('Credit cards', [['Card', 22], ['Swiped', 14, 'n'], ['My share', 14, 'n'], ['For others', 14, 'n'], ['Bills paid', 14, 'n']], R.cards.map(c => [c.name, c.all, c.mine, c.others, c.paid]), ['Total', R.swiped, R.cardMine, R.swiped - R.cardMine, R.paidCards]);
  sheet('Card bills paid', [['Date', 13, 'd'], ['Card', 22], ['Paid from', 18], ['Amount', 14, 'n']], R.cards.flatMap(c => c.pays.map(t => [day(t.date), c.name, name(S.accounts, t.acct), t.amt])).sort((a, b) => a[0] - b[0]), [null, 'Total', '', R.paidCards]);
  sheet('Investments', [['Date', 13, 'd'], ['Fund or goal', 32], ['From account', 18], ['Amount', 14, 'n']], R.L.filter(t => t.kind === 'sip' && !t.covered || t.kind === 'save').map(t => [day(t.date), t.kind === 'sip' ? name(S.sips, t.sip) || t.desc : name(S.goals, t.goal) || t.desc, name(S.accounts, t.acct), t.amt]).sort((a, b) => a[0] - b[0]), [null, 'Total', '', add2(R.invest, x => x.total)]);
  return new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
