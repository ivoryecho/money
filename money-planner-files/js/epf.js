// Provident fund (EPF): what is already there, plus your part and the company's part each month.
// It never touches your accounts, spending or safe to spend, because it is cut before the salary reaches you.
import { esc, icon, rs, toast } from './ui.js';
import { store, commit, mineV, pk } from './store.js';
import { openSheet, f, num } from './forms.js';
import { ym, addM, monthName } from './dates.js';

const r2 = x => Math.round(x * 100) / 100, name = m => monthName(m, true);
const FROM_YOU = 'From you', FROM_CO = 'From the company';
// S.settings.epf = { me, co, upto: 'YYYY-MM', rates: { 'YYYY-MM': { me, co } }, fix: { 'YYYY-MM': { me, co } } }
// A month counts once its salary is marked received, or once the month is over. "fix" is a month you set by hand.
export function epf(S, today) {
  const p = S.settings.epf; if (!p?.upto) return null;
  const rates = Object.entries(p.rates || {}).sort(([a], [b]) => a < b ? -1 : 1), rate = m => (rates.filter(([k]) => k <= m).pop() || rates[0])?.[1] || { me: 0, co: 0 };
  const now = ym(today), paid = S.txns.some(t => t.kind === 'income' && t.type === 'salary' && t.date <= today && ym(t.date) === now), months = [];
  for (let m = addM(p.upto, 1); m <= now; m = addM(m, 1)) { const own = p.fix?.[m], x = own || rate(m); months.push({ m, me: x.me || 0, co: x.co || 0, own: !!own, in: m < now || !!own || paid }); }
  const got = months.filter(x => x.in), me = r2((p.me || 0) + got.reduce((a, x) => a + x.me, 0)), co = r2((p.co || 0) + got.reduce((a, x) => a + x.co, 0)), last = months.at(-1);
  return { me, co, total: r2(me + co), months, upto: got.length ? got.at(-1).m : p.upto, wait: last && !last.in && last.me + last.co > 0 ? last : null, rate: rate(now), next: Object.keys(p.rates || {}).find(k => k > now), open: p };
}
const mine = () => epf(mineV(), store.E.today), set = fn => commit(s => { const p = structuredClone(s.settings[pk('epf')] || {}); p.rates ||= {}; p.fix ||= {}; s.settings = { ...s.settings, [pk('epf')]: fn(p) || p }; });
const pair = (a, b, me, co, cls) => `<div class="row2">${f.money(a, FROM_YOU, me, '', cls)}${f.money(b, FROM_CO, co, '', cls)}</div>`;
const pick = (from, to, v) => { const L = []; for (let m = to; m >= from; m = addM(m, -1)) L.push([m, name(m)]); return f.sel('m', 'Up to the end of', L, v); };

function setup() {
  const now = ym(store.E.today);
  openSheet({ title: 'EPF', sub: 'Employee Provident Fund', save: 'Start tracking', body: `<h3>What is there already</h3><p class="hint">Copy the two totals from your EPF passbook.</p>${pair('me', 'co')}${pick(addM(now, -24), now, addM(now, -1))}<h3>What goes in every month</h3>${pair('mme', 'mco')}<p class="hint">It is added after that month, each time your salary comes. It was cut before your salary reached you, so it never changes your accounts or spending.</p>`,
    onSave: v => { const me = num(v.mme), co = num(v.mco); if (me + co <= 0) return 'Add what goes in every month.'; if ([v.me, v.co, v.mme, v.mco].some(x => num(x) < 0)) return 'Amounts can’t be below zero.'; set(() => ({ me: num(v.me), co: num(v.co), upto: v.m, rates: { [addM(v.m, 1)]: { me, co } }, fix: {} })); toast('Your EPF is here now.', true); } });
}
function match() { // what the portal says wins, which is also how the yearly interest gets in
  const e = mine(), now = ym(store.E.today);
  openSheet({ title: 'Match my passbook', save: 'Match it', body: `<p>Once a year the government adds interest. Type the two totals your passbook shows, and this carries on from there.</p>${pair('me', 'co', e.me, e.co)}${pick(addM(now, -24), now, e.upto)}`,
    onSave: v => { if (num(v.me) < 0 || num(v.co) < 0) return 'Amounts can’t be below zero.'; const d = r2(num(v.me) + num(v.co)); if (!d) return 'Add the two totals first.'; set(p => { p.me = num(v.me); p.co = num(v.co); p.upto = v.m; for (const k in p.fix) if (k <= v.m) delete p.fix[k]; }); toast(`Matched at ${rs(mine().total)}.`, true); } });
}
function change() {
  const e = mine(), now = ym(store.E.today), first = e.wait ? now : addM(now, 1), L = []; for (let i = -11; i <= 6; i++) { const m = addM(now, i); if (m > e.open.upto) L.push([m, name(m)]); }
  openSheet({ title: 'Change the monthly amount', save: 'Save', body: `<p>For a raise or a new company. Months before it stay as they are.</p>${pair('me', 'co', e.rate.me, e.rate.co)}${f.sel('m', 'Starting with', L, first)}<p class="hint">If nothing goes in any more, put 0 in both.</p>`,
    onSave: v => { if (num(v.me) < 0 || num(v.co) < 0) return 'Amounts can’t be below zero.'; set(p => { for (const k in p.rates) if (k > v.m) delete p.rates[k]; p.rates[v.m] = { me: num(v.me), co: num(v.co) }; }); toast(`${rs(num(v.me) + num(v.co))} a month from ${name(v.m)}.`, true); } });
}
function month(m) {
  const x = mine().months.find(x => x.m === m); if (!x) return;
  openSheet({ title: name(m), sub: 'What went into your EPF', save: 'Save', body: `${pair('me', 'co', x.me, x.co)}<p class="hint">Only this month changes. Put 0 in both if nothing went in.</p>`, onSave: v => { if (num(v.me) < 0 || num(v.co) < 0) return 'Amounts can’t be below zero.'; set(p => { p.fix[m] = { me: num(v.me), co: num(v.co) }; }); toast('Saved.', true); } });
}
function details() {
  const e = mine(); if (!e) return setup(); const L = [...e.months].reverse(), row = (a, b, c, m) => `<li>${m ? `<button type="button" data-act="epf-month" data-m="${m}">` : '<div>'}<span><b>${a}</b><small>${b}</small></span><span class="num">${c}</span>${m ? `${icon('right')}</button>` : '</div>'}</li>`, split = x => `${rs(x.me)} you, ${rs(x.co)} company`;
  openSheet({ title: 'EPF', sub: 'Employee Provident Fund', cls: 'epfs', body: `<div class="epft"><span>In your fund<small>up to ${name(e.upto)}</small></span><b class="num">${rs(e.total)}</b></div><ul class="set">${L.map(x => row(name(x.m), x.in ? split(x) : 'Comes with your salary', `${x.in ? '+' : ''}${rs(x.me + x.co)}`, x.m)).join('')}${row(`Up to ${name(e.open.upto)}`, split({ me: e.open.me || 0, co: e.open.co || 0 }), rs((e.open.me || 0) + (e.open.co || 0)))}</ul><div class="hb"><button type="button" class="btn ghost" data-act="epf-change">Change the monthly amount</button><button type="button" class="btn ghost" data-act="epf-match">Match my passbook</button></div>` });
}
export const acts = { epf: details, 'epf-month': el => month(el.dataset.m), 'epf-change': change, 'epf-match': match,
  'epf-now': () => { const w = mine().wait; if (!w) return; set(p => { p.fix[w.m] = { me: w.me, co: w.co }; }); toast(`${rs(w.me + w.co)} added for ${monthName(w.m)}.`, true); } };
