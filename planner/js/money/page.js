// Money, the dashboard only, and only to look at. Money is added and changed in the Money planner. This page keeps the same rules and numbers, and matches itself to
// the Money planner: on the same browser they share one saved copy, and on any other device they meet in your own Google Sheet.
import { home, $, esc, icon, rs, rs0, settle, toast } from './ui.js';
import { store, load, undo, today, refresh, recheck, replaceAll } from './store.js';
import * as V from './views.js';
import * as F from './forms.js';
import { short } from './dates.js';
import * as Y from './sync.js';
import * as YF from './syncform.js';

const ui = V.ui, tell = []; let root = null, stale = true;
const seen = () => location.hash.split('/')[0] === '#money';
export const onMoney = fn => tell.push(fn); // the rest of the planner hears about every change here

/* ---------- drawing ---------- */
const bring = (label, cls = '') => `<label class="btn ${cls}">${icon('up')}${label}<input type="file" data-imp accept=".xlsx" class="vh"></label>`;
function banner() {
  const s = store.S, st = Y.sync.state;
  $('#banner').innerHTML = store.where === 'memory' ? `<p>${icon('warn')}This browser is not letting me save, so these numbers may be gone next time.</p>`
    : s.demo ? Y.possible() ? '<p><b>These numbers are made up.</b> <span>Connect your Money planner once, and this page keeps itself up to date.</span></p><button class="btn main" data-act="synccode">Connect</button>' : '<p><b>These numbers are made up.</b> <span>Bring in your own from your Money planner.</span></p><button class="btn main" data-act="howto">Bring in my numbers</button>'
    : !s.ready ? `<p>${icon('info')}<span>Set your starting balances in your Money planner, and they show here.</span></p><a class="btn main" href="${V.HOME}" target="_blank" rel="noopener">Open Money planner</a>`
    : st === 'ask' ? `<p>${icon('warn')}<span>${esc(Y.sync.text)}</span></p><button class="btn" data-act="syncask">Choose what to keep</button>`
    : st === 'error' ? `<p>${icon('warn')}<span>This page can’t match with your Money planner. ${esc(Y.sync.text)}</span></p><button class="btn" data-act="syncnow">Try again</button>` : '';
}
// Where these numbers come from, and how fresh they are.
function source() {
  $('#source').innerHTML = store.S.demo || !store.S.ready ? '' : Y.on() ? `<p data-synced>${YF.status()}</p><button class="btn sm" data-act="syncnow">Match now</button>` : Y.possible() ? '<p>The same as your Money planner in this browser. What you change there shows here.</p>' : `<p>These are from the file you brought in. In this preview they don’t update by themselves.</p>${bring('Bring in a newer file', 'sm')}`;
}
function render() {
  if (!root || !seen()) { stale = true; return; } const first = stale && !$('#view').innerHTML; stale = false;
  const v = $('#view'); v.className = first ? 'go-tab' : ''; v.innerHTML = V.dashboard(); settle(v); V.dashboardAfter(v); banner(); source();
}
store.onchange = () => { render(); tell.forEach(fn => fn()); };
store.onfail = () => banner();
/* ---------- everything you can press ---------- */
const act = {
  undo: () => { if (undo()) toast('Undone.'); },
  ahead: el => { ui.ahead = +el.dataset.d; render(); }, dueall: () => { ui.dueAll = !ui.dueAll; render(); },
  why: () => { const e = store.E, s = e.safe, d = e.daily, l = (n, v, t) => `<div class="ln"><span>${n}<small>${t}</small></span><b class="num">${v}</b></div>`; F.openSheet({ title: 'How safe to spend is worked out', body: l('Money in your accounts', rs(s.accounts), 'All accounts together, today') + (s.locked ? l('Locked money', rs(-s.locked), e.pots.map(p => esc(p.name)).join(', ') + (e.pots.some(p => p.putBack) ? `. Includes ${rs0(e.pots.reduce((a, p) => a + p.putBack, 0))} you still have to put back` : '')) : '') + (s.setAside ? l('Kept aside for goals', rs(-s.setAside), 'Still in your accounts, already promised') : '') + l('Everything unpaid on cards', rs(-s.cards), 'Comes off the moment you swipe, other people\'s share included') + l(`Bills before ${short(e.nextSalary.date)}`, rs(-s.bills), s.dueBills.map(o => esc(o.item.name) + (o.amt ? '' : ' (no amount yet)')).join(', ') || 'None left') + l('Savings still planned', rs(-s.savings), [s.sips ? `${rs0(s.sips)} in SIPs` : '', s.extra ? `${rs0(s.extra)} more to reach your plan` : ''].filter(Boolean).join(', ') || 'Done for this month') + `<div class="ln tot2"><span>Safe to spend</span><b class="num">${rs(s.amount)}</b></div><h3>The daily amount</h3><p>I take the lower of two numbers, so neither one can trick you.</p>` + l('Safe to spend, by day', rs0(Math.max(0, d.perSafe)), `Over ${d.days} days until ${short(e.nextSalary.date)}`) + l('Everyday budgets, by day', rs0(Math.max(0, d.perBudget)), `${rs0(d.left)} left in ${store.S.budgets.filter(b => b.everyday).map(b => esc(b.name.toLowerCase())).join(' and ')}`) + (e.owedToMe ? `<h3>Not counted</h3>` + l('Money people owe you', rs(e.owedToMe), `If everyone pays you back, safe to spend becomes ${rs0(s.amount + e.owedToMe)}`) : '') }); },
  guesses: () => F.openSheet({ title: 'What the forecast counts', body: `<p>Your balance today, plus expected income, minus every bill, SIP, card bill and your usual daily spending. Daily spending is taken out the same day, even if you will swipe a card. That is the careful way round.</p><h3>Worth knowing</h3><ul class="plainl">${store.E.guesses.map(g => `<li>${esc(g)}</li>`).join('')}${store.E.owedToMe ? `<li>${rs0(store.E.owedToMe)} people owe you is left out.</li>` : ''}</ul>`, extra: `<a class="btn ghost" href="${V.HOME}#preferences" target="_blank" rel="noopener">Fix these in Money planner</a>` }),
  howto: () => F.openSheet({ title: 'Bring in my numbers', body: `<p>Everything comes across in one Excel file. Your Money planner stays exactly as it is.</p><ol class="todo"><li><b>Open your Money planner</b><small>The one you use now, on your Mac.</small></li><li><b>Open Preferences, then press Save an Excel file</b><small>It lands in your Downloads folder.</small></li><li><b>Come back here and choose that file</b><small>You see what is in it before anything changes.</small></li></ol><p>${bring('Choose the Excel file', 'main')}</p>` }),
  ...YF.acts,
};
async function bringBack(file) {
  try { const { importBook } = await import('./excel.js'), r = await importBook(await file.arrayBuffer(), store.S), l = (n, v) => `<div class="ln"><span>${n}</span><b class="num">${v}</b></div>`; F.openSheet({ title: 'Bring this file in?', sub: esc(file.name), save: 'Use this file', body: `<p>It replaces what is in the app now. You can undo it.</p>${l('Entries in the file', r.total)}${l('New', r.added)}${l('Changed', r.changed)}${l('In the app but not in the file', r.removed)}${r.problems.length ? `<h3>${r.problems.length} to look at</h3><ul class="plainl">${r.problems.slice(0, 25).map(p => `<li>${esc(p)}</li>`).join('')}</ul>${r.problems.length > 25 ? `<p class="q">And ${r.problems.length - 25} more.</p>` : ''}` : ''}`, onSave: () => { replaceAll(r.S); toast('Your numbers are in.', true); } }); } catch (e) { toast(e.message || 'That file could not be read.'); }
}

function wire() {
  root.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (!el || el.disabled) return; const f = act[el.dataset.act]; if (f) { e.preventDefault(); f(el); } });
  root.addEventListener('change', e => { const el = e.target; if ('imp' in el.dataset && el.files[0]) { bringBack(el.files[0]); el.value = ''; } });
  $('#sheet').addEventListener('click', e => { if (e.target === e.currentTarget) F.closeSheet(); }); $('#sheet').addEventListener('cancel', e => { e.preventDefault(); F.closeSheet(); });
  if (wired) return; wired = true;
  // Coming back to this tab: read what the Money planner has saved meanwhile. sync.js does the same with the sheet.
  for (const ev of ['focus', 'pageshow']) addEventListener(ev, () => recheck()); document.addEventListener('visibilitychange', () => { if (!document.hidden) recheck(); });
  addEventListener('input', () => { typed = Date.now(); }, true);
}
let typed = 0, was = '', wired = false; Y.sync.busy = () => $('#sheet')?.open || Date.now() - typed < 4e3;
Y.sync.onstate = () => { if (!root) return; const b = $('[data-synced]'); if (b) b.innerHTML = YF.status(); if ($('#source') && !b) source(); if (was !== Y.sync.state && (['ask', 'error', 'off'].includes(Y.sync.state) || ['ask', 'error'].includes(was))) banner(); if (Y.sync.state !== 'busy') was = Y.sync.state; };

/* ---------- its place in the planner ---------- */
let day = null, up = null;
export const start = () => up ||= load().then(() => { day = today(); Y.start(); });
export const page = {
  html: () => '<div class="m-host"></div>',
  mount(el) {
    const host = $('.m-host', el); root = host.attachShadow({ mode: 'open' }); home.root = root; stale = true;
    root.innerHTML = `<link rel="stylesheet" href="css/money.css"><div class="m-page"><header class="m-head"><h1 class="m-title">Money</h1>${V.open()}</header><div id="banner"></div><div id="view"></div><div id="source"></div></div><dialog id="sheet"></dialog><div id="toast" role="status" aria-live="polite"></div>`;
    host.classList.add('wait'); $('link', root).onload = $('link', root).onerror = () => { host.classList.remove('wait'); stale = true; if (seen()) this.update(); }; wire();
  },
  update() { if (day !== today()) { day = today(); refresh(); stale = true; } if (seen() && stale) { F.closeSheet(); render(); } },
  leave() { if (root && $('#sheet').open) F.closeSheet(); },
};
