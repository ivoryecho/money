// The Money dashboard. Plain HTML from the engine's numbers. Everything else lives in the Money planner, one press away.
import { esc, rs, rs0, icon, roll, bar, dots, plural, $ } from './ui.js';
import { store, waiting } from './store.js';
import { empty, scene } from './ink.js';
import { headline } from './voice.js';
import { moneyAhead, donut } from './charts.js';
import { short, add, ym, diff } from './dates.js';
import { doneWord } from './forms.js';

export const HOME = 'https://ivoryecho.github.io/money/money-planner-files/';
// A way into one page of the Money planner.
const out = (page, cls, body, attr = '') => `<a class="${cls}" href="${HOME}#${page}" target="_blank" rel="noopener" ${attr}>${body}</a>`;
export const ui = { ahead: 44, dueAll: false };
const S = () => store.S, E = () => store.E;
export const card = (cls, body, attr = '') => `<section class="card ${cls}" ${attr}>${body}</section>`;
export const head = (ic, t, right = '') => `<header class="ch"><h2>${icon(ic)}${t}</h2>${right}</header>`;
export const pill = (t, c = 'good', ic) => `<span class="tagp ${c}">${ic ? icon(ic) : ''}${t}</span>`;
const avatar = p => `<span class="av" style="--c:var(${p.colour || '--c6'})">${esc(p.name[0].toUpperCase())}</span>`;
export const curMonth = () => { const t = ym(E().today), f = ym(S().start); return t < f ? f : t; };

const dueRow = (o, i) => { const first = i === 0, k = o.type, col = { bill: '--c3', sip: '--c4', income: '--c4', card: '--c5' }[k], ic = { bill: 'bill', sip: 'save', income: 'in', card: 'cards' }[k], d = diff(E().today, o.date), when = o.late ? `${plural(-d, 'day')} late` : d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : short(o.date);
  return `<li class="due ${first ? 'next' : ''} ${o.late ? 'late' : ''}" data-occ="${esc(o.occ)}"><span class="when">${when}</span><button class="what" data-act="due" ${o.open ? 'disabled' : ''}><b>${esc(o.name)}</b><small>${o.open ? `So far, bill closes ${short(o.bill.end)}` : k === 'sip' ? 'SIP' : k === 'income' ? (o.guess ? 'Expected, a guess' : 'Expected') : k === 'card' ? `${rs0(o.bill.mine)} yours, ${rs0(o.bill.others)} others` : o.card ? `On your ${esc(S().cards.find(c => c.id === o.card)?.name)} card` : esc(S().cats.find(c => c.id === o.item.cat)?.name || 'Bill')}</small></button><button class="num amt" data-act="amount" aria-label="Change the amount of ${esc(o.name)}, ${rs(o.amt)}">${k === 'income' ? '+' : ''}${o.amt ? rs(o.amt) : 'Amount?'}${icon('edit')}</button>${o.open ? `<span class="openc" title="Still open">${icon('cards')}</span>` : `<button class="tick" data-act="pay" aria-label="${doneWord(o)}: ${esc(o.name)}, ${rs(o.amt)}"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path pathLength="1" d="M7.500 12.500l3 3 6-6.500"/></svg><span>${doneWord(o)}</span></button>`}</li>`; };
const alertMark = t => `<i class="alert" role="img" aria-label="${esc(t)}" title="${esc(t)}">${icon('warn')}</i>`;
function accountsCard() {
  const e = E(), L = e.accounts, many = L.length > 1;
  return card('frost accts', `${head('wave', 'Accounts', many ? `<button class="btn sm" data-act="transfer">${icon('move')}Transfer</button>` : '')}<ul class="acl">${L.map(a => `<li class="${a.dip ? 'dipped' : ''}"><button data-act="edit-account" data-id="${a.id}"><span class="an">${a.dip ? alertMark('Into locked money') : a.lock ? `<i class="lk">${icon('lock')}</i>` : ''}<b>${esc(a.name)}</b></span>${roll('ac' + a.id, a.bal)}</button>${a.dip ? `<p class="lockline bad"><span><b>${rs0(a.dip)} into your locked ${rs0(a.lock)}.</b> Put it back when you can.</span>${many ? `<button class="btn sm" data-act="refill" data-id="${a.id}">Put back</button>` : ''}</p>` : a.lock ? `<p class="lockline">${rs0(a.lock)} is locked, ${rs0(a.free)} is free.${a.next ? ` <span class="soonlow">${icon('warn')}On ${short(a.next.date)}, ${esc(a.next.why.length > 1 ? plural(a.next.why.length, 'payment') : a.next.why[0])} would take ${rs0(a.next.short)} of the locked money.</span>` : ''}</p>` : ''}</li>`).join('')}</ul><div class="act-t"><span>Total</span>${roll('actot', e.safe.accounts)}</div>`);
}
// The receipt hanging out of the dark panel: today, or the last day something was spent.
function recent(e) {
  const mine = t => e.lines(t).reduce((a, l) => a + l.amt, 0), L = e.past.filter(t => t.kind === 'spend').map(t => ({ ...t, mine: mine(t) })).filter(t => t.mine), last = L.reduce((a, t) => t.date > a ? t.date : a, ''), d = L.some(t => t.date === e.today) ? e.today : last, on = L.filter(t => t.date === d);
  return { name: !d || d === e.today ? 'Today' : diff(d, e.today) === 1 ? 'Yesterday' : short(d), sum: on.reduce((a, t) => a + t.mine, 0), list: on.sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 4) };
}
export const top = (bold, line, act = '') => `<div class="top"><div><h1>${bold}</h1><p class="nudge">${line}</p></div>${act}</div>`;
export function dashboard() {
  const many = innerWidth < 1120 ? 7 : innerWidth < 1380 ? 14 : 10, e = E(), s = e.safe, h = headline(S(), e), due = e.upcoming(add(e.today, 45)), toPay = due.filter(o => o.type !== 'income' && o.date < e.nextSalary.date), list = ui.dueAll ? due : due.slice(0, many), F = e.forecast(ui.ahead), room = F.low.bal - e.locked - e.setAside;
  const eq = [['In accounts', s.accounts], [`Locked${e.pots.some(p => p.putBack) ? alertMark('Some locked money is used') : ''}`, -s.locked], ['Goals', -s.setAside], ['On cards', -s.cards], ['Bills', -s.bills], ['Savings', -s.savings]];
  const day = recent(e), promised = [['Locked', s.locked, 'lock'], ['Goals', s.setAside, 'goal'], ['On cards', s.cards, 'card'], ['Bills', s.bills, 'bill'], ['Savings', s.savings, 'sip']].filter(p => p[1] > 0), all = Math.max(s.accounts, promised.reduce((a, p) => a + p[1], 0)) || 1;
  return `<div class="dash">
  ${top(h.bold, `${h.nudge}${e.daily.by === 'budget' && s.amount > 0 && !waiting() ? ' Your budgets set the limit today.' : ''}`, out('dashboard', 'btn', `Open Money planner${icon('right')}`))}
  <section class="card night safe"><div class="sf-main">${head('drop', 'Safe to spend', s.amount < 0 ? pill(`${rs0(-s.amount)} short`, 'bad', 'warn') : pill(e.daily.amount >= 50 ? 'On track' : 'Tight', e.daily.amount >= 50 ? 'good' : 'warn', e.daily.amount >= 50 ? 'check' : 'warn'))}
    ${dots('safe', Math.max(0, s.amount), { h: 'clamp(58px, 8.6vw, 124px)' })}<p class="sub">until payday, ${short(e.nextSalary.date)}${e.nextSalary.known ? '' : ' (a guess)'}</p>
    <div class="cut" aria-hidden="true">${s.amount > 0 ? `<i class="free" style="flex:${s.amount / all}"></i>` : ''}${promised.map(p => `<i class="c-${p[2]}" style="flex:${p[1] / all}"></i>`).join('')}</div>
    <dl class="eq">${eq.filter(([n, v], i) => !i || v || n !== 'Goals').map(([n, v]) => `<div class="q-${n.slice(0, 4).trim().toLowerCase()}"><dt>${n}</dt><dd>${roll('eq' + n.slice(0, 6), v)}</dd></div>`).join('')}</dl>
    <button class="why" data-act="why">${e.owedToMe > 0 ? `If everyone pays you back: ${rs0(Math.max(0, s.amount + e.owedToMe))}` : 'How this is worked out'}${icon('right')}</button></div>
    ${out('transactions', 'slip', `<span class="slip-in"><span class="slip-h"><b>${day.name}</b></span><span class="slip-l">${day.list.map(t => `<span><i>${esc(t.desc || 'Entry')}</i><b class="num">${rs0(t.mine)}</b></span>`).join('') || '<span><i>Nothing written down yet.</i></span>'}</span><span class="slip-t"><i>My share</i><b class="num">${rs0(day.sum)}</b></span></span>`, `aria-label="${day.name}, ${rs0(day.sum)}. See all transactions in the Money planner"`)}</section>
  ${accountsCard()}
  ${card('frost ahead', `${head('line', 'Money ahead', `<div class="seg" role="group" aria-label="How far ahead">${[[20, '3 weeks'], [44, '6 weeks'], [75, '10 weeks']].map(([d, t]) => `<button data-act="ahead" data-d="${d}" class="${ui.ahead === d ? 'on' : ''}" aria-pressed="${ui.ahead === d}">${t}</button>`).join('')}</div>`)}<div class="plot" data-chart="ahead" tabindex="0"></div><p class="note" data-day></p><p class="foot"><i class="${room >= 0 ? 'ok' : 'no'}"></i>${room >= 0 ? `Lowest is ${rs0(F.low.bal)} on ${short(F.low.date)}. ${e.accounts.some(a => a.dip || a.next) ? 'All accounts together cover what is locked.' : 'Your locked money stays untouched.'}` : `On ${short(F.low.date)} you would dip ${rs0(-room)} into locked money.`} <button class="link" data-act="guesses">What this counts</button></p>`)}
  ${card('frost due-card', `${head('cal', 'Coming up', `<div class="cr"><span class="q">${rs0(toPay.reduce((a, o) => a + o.amt, 0))} before payday</span><button class="btn sm" data-act="edit-bill">Add a bill</button></div>`)}${due.length ? `<ul class="dues">${list.map(dueRow).join('')}</ul>${due.length > many ? `<button class="link w" data-act="dueall">${ui.dueAll ? 'Show fewer' : `Show ${due.length - many} more`}</button>` : ''}` : empty('Nothing coming up.', 'Add your bills and SIPs and they will queue here.', `<button class="btn sm" data-act="edit-bill">Add a bill</button>`)}`)}
  ${card('frost budg', `${head('budget', 'Budgets', out('budgets', 'link', `All budgets${icon('right')}`))}${budgetMini()}`)}
  ${card('frost owes', `${head('people', 'Who owes me', out('people', 'link', `Everyone${icon('right')}`))}${oweMini()}`)}
  ${card('frost goals-mini', `${head('star', 'Goals', out('savings', 'link', `All goals${icon('right')}`))}${e.goals.filter(g => !g.bought).length ? `<div class="gm">${e.goals.filter(g => !g.bought).slice(0, 3).map(g => `<button class="gmi" data-act="save-goal" data-id="${g.id}"><span class="pic">${pic(g)}</span><b>${esc(g.name)}</b><small class="num">${rs0(g.saved)} of ${rs0(g.target)}</small>${bar('gm' + g.id, g.pct, 'var(--good)')}<span class="add">${g.hit ? 'Done' + icon('check') : 'Add money' + icon('arrow')}</span></button>`).join('')}</div>` : empty('No goals yet.', 'Pick one thing worth waiting for.', `<button class="btn sm" data-act="edit-goal">Add a goal</button>`)}`)}
  </div>`;
}
const pic = g => g.photo ? `<img src="${g.photo}" alt="">` : scene(g.scene);
const quickHint = () => { const s = S(), last = [...s.txns].reverse().find(t => t.kind === 'spend' && t.card), c = s.cards.find(c => c.id === last?.card) || s.cards[0], p = s.people[0], w = x => esc(x.name.toLowerCase().split(' ')[0]); return `coffee 250${c && p ? `, or swiggy 480 ${w(c)} ${w(p)}` : ''}`; };
export const quick = () => `<form class="quick" data-quick autocomplete="off"><div class="qbox">${icon('plus')}<input id="q" aria-label="Quick add" placeholder="${quickHint()}" enterkeyhint="done" autocapitalize="off" autocorrect="off" spellcheck="false"><button class="btn sm">Add</button></div><div class="qprev" data-qprev hidden></div></form>`;
function budgetMini() { const e = E(), m = e.thisMonth, gone = e.monthGone(curMonth()), L = m.list.filter(b => !b.save), left = L.reduce((a, b) => a + Math.max(0, b.left), 0);
  return `<div class="bm"><div class="ring" data-chart="bdonut"></div><ul>${m.list.map(b => `<li>${out('budgets', 'row', `<span class="k"><i style="--c:var(${b.colour})"></i>${esc(b.name)}</span><span class="num"><b>${rs0(b.used)}</b> of ${rs0(b.limit)}</span>${bar('bm' + b.id, b.pct, `var(${b.colour})`, gone)}`)}</li>`).join('')}</ul></div><p class="q s">The line on each bar is today: ${Math.round(gone * 100)}% of the month is gone.</p>`; }
function oweMini() { const L = E().everyone.filter(p => Math.abs(p.net) >= 1).sort((a, b) => Math.abs(b.net) - Math.abs(a.net)); if (!L.length) return empty('All square.', 'Nobody owes anybody. Enjoy the silence.', '', 'asleep', '');
  return `<div class="ow">${dots('owed', E().owedToMe, { h: '38px' })}<ul>${L.map(p => `<li>${out('people', 'row', `${avatar(p)}<span><b>${esc(p.name)}</b><small>${p.net > 0 ? `${plural(p.items.filter(i => i.left > 0).length, 'item')} pending` : 'You owe them'}</small></span><span class="num"><b>${rs0(Math.abs(p.net))}</b></span>`)}${p.net > 0 ? `<button class="btn sm ghost" data-act="settle" data-id="${p.id}">Paid back</button>` : `<button class="btn sm ghost" data-act="paythem" data-id="${p.id}">Pay</button>`}</li>`).join('')}</ul></div>`; }
export function dashboardAfter(r) {
  const e = E(); moneyAhead($('[data-chart=ahead]', r), e, { ahead: ui.ahead, back: ui.ahead > 30 ? 21 : 14 });
  const L = e.thisMonth.list.filter(b => !b.save), left = L.reduce((a, b) => a + b.left, 0); donut($('[data-chart=bdonut]', r), L.map(b => ({ id: b.id, name: b.name, v: b.used, colour: b.colour })), `<b class="num">${rs0(Math.abs(left))}</b><em>${left >= 0 ? 'left' : 'over'}</em>`, 'bd');
}
