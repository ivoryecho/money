// Money, the dashboard only. The Money planner stays the full app. This page keeps the same rules and numbers, and matches itself to
// the Money planner: on the same browser they share one saved copy, and on any other device they meet in your own Google Sheet.
import { home, $, esc, icon, rs, rs0, settle, toast, calm, uid } from './ui.js';
import { store, load, commit, undo, today, entryDay, refresh, recheck, replaceAll } from './store.js';
import * as V from './views.js';
import * as F from './forms.js';
import { parse } from './parse.js';
import { short } from './dates.js';
import * as Y from './sync.js';
import * as YF from './syncform.js';
import { store as P, commit as saveP, today as realDay } from '../store.js';
import { soon } from '../parse.js';
import { heldBack, joined, writeDown } from '../purse.js';

const ui = V.ui, tell = []; let root = null, stale = true;
const seen = () => location.hash.split('/')[0] === '#money';
export const onMoney = fn => tell.push(fn); // the rest of the planner hears about every change here

/* ---------- drawing ---------- */
const bring = (label, cls = '') => `<label class="btn ${cls}">${icon('up')}${label}<input type="file" data-imp accept=".xlsx" class="vh"></label>`;
function banner() {
  const s = store.S, st = Y.sync.state;
  $('#banner').innerHTML = store.where === 'memory' ? `<p>${icon('warn')}This browser is not letting me save. Write things down in your Money planner for now.</p>`
    : s.demo ? Y.possible() ? '<p><b>These numbers are made up.</b> <span>Connect your Money planner once, and this page keeps itself up to date.</span></p><button class="btn main" data-act="synccode">Connect</button>' : '<p><b>These numbers are made up.</b> <span>Bring in your own from your Money planner.</span></p><button class="btn main" data-act="howto">Bring in my numbers</button>'
    : !s.ready ? `<p>${icon('info')}<span>Set your starting balances in your Money planner, and they show here.</span></p><a class="btn main" href="${V.HOME}" target="_blank" rel="noopener">Open Money planner</a>`
    : st === 'ask' ? `<p>${icon('warn')}<span>${esc(Y.sync.text)}</span></p><button class="btn" data-act="syncask">Choose what to keep</button>`
    : st === 'error' ? `<p>${icon('warn')}<span>This page can’t match with your Money planner. ${esc(Y.sync.text)}</span></p><button class="btn" data-act="syncnow">Try again</button>` : '';
}
// Where these numbers come from, and how fresh they are.
function source() {
  $('#source').innerHTML = store.S.demo || !store.S.ready ? '' : Y.on() ? `<p data-synced>${YF.status()}</p><button class="btn sm" data-act="syncnow">Match now</button>` : Y.possible() ? '<p>Same money as your Money planner in this browser. A change in one shows in the other.</p>' : `<p>These are from the file you brought in. In this preview they don’t update by themselves.</p>${bring('Bring in a newer file', 'sm')}`;
}
// Money written down in the planner before Money was joined. It waits here until you say what to do with it.
const waiting = () => joined() ? heldBack(P.S) : [];
function held() {
  const L = waiting(); $('#held').innerHTML = L.length ? `<p>${icon('info')}<span>${L.length === 1 ? 'One thing' : `${L.length} things`} you wrote down before ${L.length === 1 ? 'is' : 'are'} not in Money yet.</span></p><button class="btn" data-act="held">Look at ${L.length === 1 ? 'it' : 'them'}</button>` : '';
}
function render() {
  if (!root || !seen()) { stale = true; return; } const first = stale && !$('#view').innerHTML; stale = false;
  const v = $('#view'); v.className = first ? 'go-tab' : ''; v.innerHTML = V.dashboard(); settle(v); V.dashboardAfter(v); banner(); held(); source();
}
let dips = null; const dipSum = () => Object.fromEntries((store.E?.accounts || []).filter(a => a.lock).map(a => [a.id, a.dip]));
store.onchange = () => { render(); tell.forEach(fn => fn()); if (root) held(); const now = dipSum(), was = dips || now; dips = now;
  const deeper = store.E.accounts.find(a => a.dip > (was[a.id] ?? a.dip)), whole = store.E.accounts.find(a => a.lock && !a.dip && was[a.id] > 0);
  if (deeper) setTimeout(() => toast(`${deeper.name} is now ${rs0(deeper.dip)} into locked money.`, true, 'alarm'), 60); else if (whole) setTimeout(() => toast(`${whole.name} is whole again. Nothing locked is missing.`, true), 60); };
store.onfail = () => { banner(); toast('I could not save that on this device. Write it down in your Money planner too.'); };
/* ---------- quick add ---------- */
let draft = null, fixed = {};
function preview(form) {
  const v = $('input', form).value, box = $('[data-qprev]', form); if (!v.trim()) { box.hidden = true; draft = null; fixed = {}; return; }
  const at = soon(v, realDay()); draft = parse(at ? at.rest : v, store.S, store.E, entryDay(), fixed.way); if (at) draft.date = at.date; const S = store.S, came = draft.kind === 'income' || draft.kind === 'back';
  if (came && fixed.intype) F.setIn(draft, fixed.intype); if (draft.kind === 'income' && draft.auto) draft.desc = F.inName(draft); if (draft.kind === 'back') draft.desc = `${S.people.find(p => p.id === draft.who).name} paid back`;
  if (fixed.cat && draft.kind === 'spend') draft.cat = fixed.cat; if (fixed.src && draft.kind !== 'move') { F.setSrc(draft, draft.kind === 'spend' || fixed.src[0] === 'a' ? fixed.src : F.srcVal(draft)); if (draft.payer) draft.splits = [{ who: 'me', amt: draft.amt }]; } if (fixed.date) draft.date = fixed.date;
  if (fixed.who !== undefined && draft.kind === 'spend' && !draft.payer) draft.splits = fixed.who === 'me' ? [{ who: 'me', amt: draft.amt }] : [{ who: fixed.who, amt: draft.amt, tag: draft.splits.find(s => s.who === fixed.who)?.tag || 'back' }]; if (fixed.tag) draft.splits.forEach(s => { if (s.who !== 'me') s.tag = fixed.tag; });
  const chip = (k, ic, html, sure) => `<label class="qc ${sure ? '' : 'maybe'}">${icon(ic)}<span class="sel">${html}</span></label>`, one = draft.splits[0], many = draft.splits.length > 1, ppl = S.people.map(p => `<option value="${p.id}" ${!many && one?.who === p.id ? 'selected' : ''}>For ${esc(p.name)}</option>`).join('');
  box.hidden = false; box.innerHTML = `<div class="qr"><b class="num">${draft.amt ? (draft.kind === 'income' || draft.kind === 'back' ? '+' : '') + rs(draft.amt) : 'How much?'}</b><span class="qd">${esc(draft.desc)}</span></div>${draft.kind === 'move' ? '' : `<div class="seg way" role="group" aria-label="Did it go out or come in?">${[['out', 'Spent'], ['in', 'Came in']].map(([k, l]) => `<button type="button" data-act="way" data-v="${k}" class="${came === (k === 'in') ? 'on' : ''}" aria-pressed="${came === (k === 'in')}">${icon(k)}${l}</button>`).join('')}</div>`}<div class="qcs">
    ${draft.kind === 'move' ? `<span class="qc">${icon('move')}Transfer, not spending</span>` : draft.kind === 'spend' ? chip('cat', 'bag', `<select data-q="cat" id="q-cat" aria-label="Category">${F.catOpts(draft.cat)}</select>`, draft.sure.cat || fixed.cat) : chip('intype', draft.kind === 'income' ? 'in' : 'heart', `<select data-q="intype" id="q-intype" aria-label="Where it came from">${F.inOpts(F.inVal(draft))}</select>`, !(draft.kind === 'income' && draft.type === 'other') || fixed.intype)}
    ${draft.kind === 'move' ? `<span class="qc">${esc(S.accounts.find(a => a.id === draft.acct).name)} to ${esc(S.accounts.find(a => a.id === draft.to).name)}</span>` : chip('src', 'cards', F.selectSrc(`data-q="src" id="q-src" aria-label="${came ? 'Goes into' : 'Paid with'}"`, F.srcVal(draft), draft.kind === 'spend'), true)}
    ${draft.kind === 'spend' && !draft.payer ? many ? `<button type="button" class="qc" data-act="qmore">${icon('people')}Split ${draft.splits.length} ways</button>` : chip('who', 'people', `<select data-q="who" id="q-who" aria-label="Who it was for"><option value="me">For me</option>${ppl}</select>`, true) : ''}
    ${!many && one && one.who !== 'me' ? chip('tag', 'gift', `<select data-q="tag" id="q-tag" aria-label="Who pays in the end">${F.tagOpts(one.who).map(([a, b]) => `<option value="${a}" ${one.tag === a ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>`, true) : ''}
    <label class="qc">${icon('cal')}<input type="date" data-q="date" id="q-date" aria-label="Date" value="${draft.date}"></label><button type="button" class="link" data-act="qmore">More</button></div>`;
}
function quickSave(form) {
  preview(form); const i = $('#q', form); if (!draft) { i.focus(); return; } if (!draft.amt) { form.classList.remove('nope'); form.offsetWidth; form.classList.add('nope'); i.focus(); return; }
  const t = { id: uid(), at: Date.now() }; for (const k of ['kind', 'date', 'desc', 'amt', 'cat', 'card', 'acct', 'payer', 'splits', 'type', 'who', 'dir', 'to']) if (draft[k] !== undefined && draft[k] !== null) t[k] = draft[k]; if (t.kind !== 'spend') { delete t.splits; delete t.cat; }
  i.value = ''; $('[data-qprev]', form).hidden = true; fixed = {}; draft = null; F.saveEntry(t, true); $('#q')?.focus({ preventScroll: true });
}

/* ---------- everything you can press ---------- */
const find = (k, id) => store.S[k].find(x => x.id === id), dueOf = occ => store.E.upcoming(horizon()).find(o => o.occ === occ);
const horizon = () => { const d = today(); return `${+d.slice(0, 4) + 1}${d.slice(4)}`.replace('-02-29', '-02-28'); };
const act = {
  held: () => { const L = waiting(), one = L.length === 1; F.openSheet({ title: 'Written down before', sub: 'From Today, Shopping and Travel', save: one ? 'Add it to Money' : 'Add them to Money', delText: 'Leave out', body: L.map(x => `<div class="ln"><span>${esc(x.title)}<small>${short(x.date)}</small></span><b class="num">${rs(x.amt)}</b></div>`).join('') + '<p class="q">If you already have these in Money, leave them out so they are not counted twice.</p>',
    onSave: () => { L.forEach(x => writeDown({ title: x.title, amt: x.amt, date: x.date, trip: x.trip && P.S.trips.find(t => t.id === x.trip) ? { id: x.trip, name: P.S.events.find(e => e.id === x.trip)?.title || '' } : null })); saveP(S => { S.money.hand.spends = []; }); held(); toast(one ? 'Added to Money.' : `${L.length} added to Money.`); }, onDelete: () => { saveP(S => { S.money.hand.spends = []; }); held(); toast('Left out. Money stays as it was.'); } }); },
  undo: () => { if (undo()) toast('Undone.'); },
  ahead: el => { ui.ahead = +el.dataset.d; render(); }, dueall: () => { ui.dueAll = !ui.dueAll; render(); },
  pay: el => { const li = el.closest('[data-occ]'), o = dueOf(li.dataset.occ); if (!o || li.classList.contains('done')) return; if (!o.amt || o.guess) return F.dueForm(o); li.classList.add('done'); const acctName = o.type === 'income' ? 'received' : 'done'; setTimeout(() => leave(li, () => F.goalCheck(() => { F.payNow(o); toast(o.type === 'card' ? `${o.name} paid. Your spending stays the same.` : `${o.name}: ${acctName}.`, true); })), calm() ? 0 : 420); },
  amount: el => { const o = dueOf(el.closest('[data-occ]').dataset.occ); if (o) F.amountForm(o); }, transfer: () => F.transferForm(), refill: el => { const a = store.E.accounts.find(a => a.id === el.dataset.id); F.transferForm({ to: a.id, amt: a.dip }); },
  due: el => { const o = dueOf(el.closest('[data-occ]').dataset.occ); if (o) F.dueForm(o); },
  why: () => { const e = store.E, s = e.safe, d = e.daily, l = (n, v, t) => `<div class="ln"><span>${n}<small>${t}</small></span><b class="num">${v}</b></div>`; F.openSheet({ title: 'How safe to spend is worked out', body: l('Money in your accounts', rs(s.accounts), 'All accounts together, today') + (s.locked ? l('Locked money', rs(-s.locked), e.pots.map(p => esc(p.name)).join(', ') + (e.pots.some(p => p.putBack) ? `. Includes ${rs0(e.pots.reduce((a, p) => a + p.putBack, 0))} you still have to put back` : '')) : '') + (s.setAside ? l('Kept aside for goals', rs(-s.setAside), 'Still in your accounts, already promised') : '') + l('Everything unpaid on cards', rs(-s.cards), 'Comes off the moment you swipe, other people\'s share included') + l(`Bills before ${short(e.nextSalary.date)}`, rs(-s.bills), s.dueBills.map(o => esc(o.item.name) + (o.amt ? '' : ' (no amount yet)')).join(', ') || 'None left') + l('Savings still planned', rs(-s.savings), [s.sips ? `${rs0(s.sips)} in SIPs` : '', s.extra ? `${rs0(s.extra)} more to reach your plan` : ''].filter(Boolean).join(', ') || 'Done for this month') + `<div class="ln tot2"><span>Safe to spend</span><b class="num">${rs(s.amount)}</b></div><h3>The daily amount</h3><p>I take the lower of two numbers, so neither one can trick you.</p>` + l('Safe to spend, by day', rs0(Math.max(0, d.perSafe)), `Over ${d.days} days until ${short(e.nextSalary.date)}`) + l('Everyday budgets, by day', rs0(Math.max(0, d.perBudget)), `${rs0(d.left)} left in ${store.S.budgets.filter(b => b.everyday).map(b => esc(b.name.toLowerCase())).join(' and ')}`) + (e.owedToMe ? `<h3>Not counted</h3>` + l('Money people owe you', rs(e.owedToMe), `If everyone pays you back, safe to spend becomes ${rs0(s.amount + e.owedToMe)}`) : '') }); },
  guesses: () => F.openSheet({ title: 'What the forecast counts', body: `<p>Your balance today, plus expected income, minus every bill, SIP, card bill and your usual daily spending. Daily spending is taken out the same day, even if you will swipe a card. That is the careful way round.</p><h3>Worth knowing</h3><ul class="plainl">${store.E.guesses.map(g => `<li>${esc(g)}</li>`).join('')}${store.E.owedToMe ? `<li>${rs0(store.E.owedToMe)} people owe you is left out.</li>` : ''}</ul>`, extra: `<a class="btn ghost" href="${V.HOME}#preferences" target="_blank" rel="noopener">Fix these in Money planner</a>` }),
  settle: el => F.settleForm(el.dataset.id), paythem: el => F.payThem(el.dataset.id), 'save-goal': el => F.editors.saveTo(store.E.goals.find(g => g.id === el.dataset.id)),
  howto: () => F.openSheet({ title: 'Bring in my numbers', body: `<p>Everything comes across in one Excel file. Your Money planner stays exactly as it is.</p><ol class="todo"><li><b>Open your Money planner</b><small>The one you use now, on your Mac.</small></li><li><b>Open Preferences, then press Save an Excel file</b><small>It lands in your Downloads folder.</small></li><li><b>Come back here and choose that file</b><small>You see what is in it before anything changes.</small></li></ol><p>${bring('Choose the Excel file', 'main')}</p>` }),
  ...YF.acts, way: el => { fixed = { ...(fixed.date ? { date: fixed.date } : {}), ...(fixed.src?.[0] === 'a' ? { src: fixed.src } : {}), way: el.dataset.v }; preview(el.closest('form')); $(`.way [data-v=${el.dataset.v}]`)?.focus({ preventScroll: true }); }, qmore: () => { const t = { ...draft }; delete t.sure; delete t.auto; if (t.desc === 'Something') t.desc = ''; const i = $('#q'); if (i) i.value = ''; fixed = {}; $('[data-qprev]').hidden = true; F.entryForm(t, true); },
};
for (const [k, key] of [['account', 'accounts'], ['bill', 'bills'], ['goal', 'goals']]) act['edit-' + k] = el => F.editors[k](el.dataset.id ? find(key, el.dataset.id) : null);
const leave = (li, fn) => { if (!li || calm()) return fn(); li.style.height = li.offsetHeight + 'px'; li.offsetWidth; li.classList.add('gone'); setTimeout(fn, 230); };
async function bringBack(file) {
  try { const { importBook } = await import('./excel.js'), r = await importBook(await file.arrayBuffer(), store.S), l = (n, v) => `<div class="ln"><span>${n}</span><b class="num">${v}</b></div>`; F.openSheet({ title: 'Bring this file in?', sub: esc(file.name), save: 'Use this file', body: `<p>It replaces what is in the app now. You can undo it.</p>${l('Entries in the file', r.total)}${l('New', r.added)}${l('Changed', r.changed)}${l('In the app but not in the file', r.removed)}${r.problems.length ? `<h3>${r.problems.length} to look at</h3><ul class="plainl">${r.problems.slice(0, 25).map(p => `<li>${esc(p)}</li>`).join('')}</ul>${r.problems.length > 25 ? `<p class="q">And ${r.problems.length - 25} more.</p>` : ''}` : ''}`, onSave: () => { replaceAll(r.S); toast('Your numbers are in.', true); } }); } catch (e) { toast(e.message || 'That file could not be read.'); }
}

function wire() {
  root.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (!el || el.disabled) return; const f = act[el.dataset.act]; if (f) { e.preventDefault(); f(el); } });
  root.addEventListener('submit', e => { if (e.target.matches('[data-quick]')) { e.preventDefault(); quickSave(e.target); } });
  root.addEventListener('input', e => { if (e.target.id === 'q') preview(e.target.form); });
  root.addEventListener('change', e => { const el = e.target, d = el.dataset; if (d.q) { fixed[d.q] = el.value; preview(el.closest('form')); } else if ('imp' in d && el.files[0]) { bringBack(el.files[0]); el.value = ''; } });
  $('#sheet').addEventListener('click', e => { if (e.target === e.currentTarget) F.closeSheet(); }); $('#sheet').addEventListener('cancel', e => { e.preventDefault(); F.closeSheet(); });
  if (wired) return; wired = true;
  // Coming back to this tab: read what the Money planner has saved meanwhile. sync.js does the same with the sheet.
  for (const ev of ['focus', 'pageshow']) addEventListener(ev, () => recheck()); document.addEventListener('visibilitychange', () => { if (!document.hidden) recheck(); });
  addEventListener('keydown', e => { if (!seen() || e.composedPath()[0].closest?.('input,select,textarea') || $('#sheet').open || document.querySelector('dialog[open]') || e.altKey) return; if (e.key === 'n' && !e.metaKey && !e.ctrlKey) { e.preventDefault(); F.entryForm(null, true); } if (e.key === 'z' && (e.metaKey || e.ctrlKey) && !e.shiftKey) { e.preventDefault(); act.undo(); } });
  addEventListener('input', () => { typed = Date.now(); }, true);
}
let typed = 0, was = '', wired = false; Y.sync.busy = () => $('#sheet')?.open || Date.now() - typed < ($('#q')?.value ? 60e3 : 4e3);
Y.sync.onstate = () => { if (!root) return; const b = $('[data-synced]'); if (b) b.innerHTML = YF.status(); if ($('#source') && !b) source(); if (was !== Y.sync.state && (['ask', 'error', 'off'].includes(Y.sync.state) || ['ask', 'error'].includes(was))) banner(); if (Y.sync.state !== 'busy') was = Y.sync.state; };

/* ---------- its place in the planner ---------- */
let day = null, up = null;
export const start = () => up ||= load().then(() => { dips = dipSum(); day = today(); Y.start(); });
export const page = {
  html: () => '<div class="m-host"></div>',
  mount(el) {
    const host = $('.m-host', el); root = host.attachShadow({ mode: 'open' }); home.root = root; stale = true;
    root.innerHTML = `<link rel="stylesheet" href="css/money.css"><div class="m-page"><header class="m-head"><h1 class="m-title">Money</h1>${V.quick()}</header><div id="banner"></div><div id="held"></div><div id="view"></div><div id="source"></div></div><dialog id="sheet"></dialog><div id="toast" role="status" aria-live="polite"></div>`;
    host.classList.add('wait'); $('link', root).onload = $('link', root).onerror = () => { host.classList.remove('wait'); stale = true; if (seen()) this.update(); }; wire();
  },
  update() { if (day !== today()) { day = today(); refresh(); stale = true; } if (seen() && stale) { F.closeSheet(); render(); } },
  leave() { if (root && $('#sheet').open) F.closeSheet(); },
  quick() { $('#q').focus(); },
  open(o) { location.hash = 'money'; setTimeout(() => F.dueForm(o), 260); },
};
