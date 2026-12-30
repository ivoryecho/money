// What you have put into funds so far: a total you typed once, plus every SIP you mark paid after that day, less the small cut on each one.
import { esc, icon, rs, toast } from './ui.js';
import { store, commit, mineV, pk } from './store.js';
import { openSheet, f, num } from './forms.js';
import { long, short } from './dates.js';

const r2 = x => Math.round(x * 100) / 100;
export const day = d => `${long(d).replace(/^\w+ /, '')} ${d.slice(0, 4)}`;
// S.settings.invested = { amt, on: 'YYYY-MM-DD', since: 'YYYY-MM-DD', cut }
export function invested(S, today) {
  const p = S.settings.invested; if (!p?.on) return null;
  const list = S.txns.filter(t => t.kind === 'sip' && !t.covered && t.date > p.on && t.date <= today).map(t => ({ id: t.id, date: t.date, name: S.sips.find(s => s.id === t.sip)?.name || t.desc, paid: t.amt, got: Math.max(0, r2(t.amt - (p.cut || 0))) })).sort((a, b) => a.date < b.date ? 1 : -1);
  return { total: r2(p.amt + list.reduce((a, x) => a + x.got, 0)), list, cut: p.cut || 0, open: p };
}
export function howLong(from, to) { // "3 years, 1 month"
  const m = (+to.slice(0, 4) - +from.slice(0, 4)) * 12 + +to.slice(5, 7) - +from.slice(5, 7) - (to.slice(8) < from.slice(8) ? 1 : 0), y = Math.floor(m / 12), k = m % 12, n = (x, w) => x ? `${x} ${w}${x > 1 ? 's' : ''}` : '';
  return m < 1 ? 'Just started' : [n(y, 'year'), n(k, 'month')].filter(Boolean).join(', ');
}
const mine = () => invested(mineV(), store.E.today);
function edit() {
  const e = mine(), p = e?.open, today = store.E.today;
  openSheet({ title: e ? 'Set my invested total' : 'Invested so far', sub: 'Only what you put in, not what it earned.', save: 'Save', body: `${f.money('amt', 'Total I have put in', e?.total, '', 'big')}<div class="row2">${f.date('on', 'As of', today)}${f.date('since', 'Investing since', p?.since)}</div>${f.money('cut', 'Cut from each SIP', p ? p.cut : 1, 'For example, ₹10,000 paid with a ₹1 cut adds ₹9,999.')}<p class="hint">SIPs you mark paid after the “As of” day are added on their own.</p>`,
    onSave: v => { const amt = num(v.amt), cut = num(v.cut); if (amt <= 0) return 'Add your total first.'; if (cut < 0) return 'The cut can’t be below zero.'; if (!v.on || v.on > today) return 'Pick today or an earlier day.'; if (v.since && v.since > v.on) return 'The start is after the “As of” day.';
      commit(s => { s.settings = { ...s.settings, [pk('invested')]: { amt, on: v.on, since: v.since || '', cut } }; }); toast(`${rs(mine().total)} invested so far.`, true); } });
}
function details() {
  const e = mine(); if (!e) return edit(); const row = (a, b, c) => `<li><div><span><b>${a}</b><small>${b}</small></span><span class="num">${c}</span></div></li>`;
  openSheet({ title: 'Invested so far', sub: 'Only what you put in, not what it earned.', cls: 'epfs', body: `<div class="epft"><span>In total${e.open.since ? `<small>since ${day(e.open.since)}</small>` : ''}</span><b class="num">${rs(e.total)}</b></div><ul class="set">${e.list.map(x => row(esc(x.name), `${short(x.date)} ${x.date.slice(0, 4)}, you paid ${rs(x.paid)}`, '+' + rs(x.got))).join('')}${row('What you typed in', `Up to ${day(e.open.on)}`, rs(e.open.amt))}</ul><div class="hb"><button type="button" class="btn ghost" data-act="inv-edit">${icon('edit')}Correct the total</button></div>` });
}
export const acts = { inv: details, 'inv-edit': edit };
