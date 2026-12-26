// The Money page. It keeps your Money planner’s own rules and numbers, wears this planner’s look, and has a dock for its pages.
import { home, $, $$, esc, icon, rs, rs0, settle, toast, calm, dots, uid } from './ui.js';
import { store, load, commit, undo, today, entryDay, persist, refresh, replaceAll } from './store.js';
import * as V from './views.js';
import * as F from './forms.js';
import { parse } from './parse.js';
import * as FY from './fy.js';
import { starter } from './starter.js';
import { r2, cycleOf } from './engine.js';
import { short, ym, deviceToday, diff, on, monthName } from './dates.js';
import { PAGES, dock, place } from './dock.js';
import * as Y from './sync.js';
import * as YF from './syncform.js';
import { store as P, commit as saveP } from '../store.js';
import { heldBack, joined, writeDown } from '../purse.js';

const ui = V.ui, after = { dashboard: V.dashboardAfter, cards: V.cardsAfter, reports: V.reportsAfter }, tell = []; let tab = null, root = null, stale = true;
const seen = () => location.hash.split('/')[0] === '#money', wanted = () => { const k = location.hash.split('/')[1]; return PAGES.some(p => p.id === k) ? k : 'dashboard'; };
export const go = k => { location.hash = k === 'dashboard' ? 'money' : `money/${k}`; };
export const onMoney = fn => tell.push(fn); // the rest of the planner hears about every change here

/* ---------- drawing ---------- */
const bring = (label, cls = '') => `<label class="btn ${cls}">${icon('up')}${label}<input type="file" data-imp accept=".xlsx" class="vh"></label>`;
function banner() {
  const s = store.S, g = s.settings, el = $('#banner'), last = g.lastBackup, due = !Y.on() && !s.demo && s.ready && g.changes >= 5 && (!last || diff(last, deviceToday()) >= g.backupEvery) && sessionStorageGet('later') !== '1';
  el.innerHTML = store.where === 'memory' ? `<p>${icon('warn')}This browser is not letting me save. Export to Excel before you close the page.</p><button class="btn" data-act="export">Export</button>` : s.demo ? `<p><b>These numbers are made up.</b> <span>Bring in your own from your Money planner, or start fresh.</span></p><button class="btn main" data-act="howto">Bring in my numbers</button><button class="btn" data-act="clear">Start fresh</button>` : !s.ready ? `<p>${icon('info')}<span>Set your starting balances so day one is right.</span></p><button class="btn main" data-act="setup">Start setup</button>` : s.copy ? `<p>${icon('info')}<span>${esc(s.copy)}</span></p><button class="btn" data-act="clear">Clear and start 1 January</button>` : Y.sync.state === 'ask' ? `<p>${icon('warn')}<span>${esc(Y.sync.text)}</span></p><button class="btn" data-act="syncask">Choose what to keep</button>` : Y.sync.state === 'error' ? `<p>${icon('warn')}<span>Your sheet is not syncing. Everything is still saved on this device.</span></p><button class="btn" data-act="go" data-to="preferences">See why</button>` : due ? `<p>${icon('down')}<span>${last ? `${diff(last, deviceToday())} days since your last backup.` : 'Your money has no backup yet.'}</span></p><button class="btn" data-act="export">Save an Excel file</button><button class="ib" data-act="later" aria-label="Not now">${icon('x')}</button>` : '';
}
// Money written down in the planner before Money was joined. It waits here until you say what to do with it.
const waiting = () => joined() ? heldBack(P.S) : [];
function held() {
  const L = waiting(); $('#held').innerHTML = L.length ? `<p>${icon('info')}<span>${L.length === 1 ? 'One thing' : `${L.length} things`} you wrote down before ${L.length === 1 ? 'is' : 'are'} not in Money yet.</span></p><button class="btn" data-act="held">Look at ${L.length === 1 ? 'it' : 'them'}</button>` : '';
}
const sessionStorageGet = k => { try { return sessionStorage.getItem(k); } catch { return null; } };
function render(dir) { // dir: 'tab', 'l', 'r' play a move; nothing means just update the numbers
  if (!root || !seen()) { stale = true; return; } stale = false;
  const v = $('#view'), a = root.activeElement, keep = a && v.contains(a) && a.id ? [a.id, a.selectionStart] : null, gs = $('.gantt', v)?.scrollLeft, ml = $('.mlist', v)?.scrollLeft, op = $$('details', v).map(d => d.open), tb = $$('.scroll', v).map(x => x.scrollLeft);
  v.className = dir ? 'go-' + dir : ''; v.innerHTML = (tab === 'fy' ? FY : V)[tab](); v.dataset.tab = tab; settle(v); after[tab]?.(v); banner(); held();
  if (!dir) { $$('details', v).forEach((d, i) => { if (op[i] !== undefined) d.open = op[i]; }); const g = $('.gantt', v); if (g && gs != null) g.scrollLeft = gs; $$('.scroll', v).forEach((x, i) => { if (tb[i]) x.scrollLeft = tb[i]; }); }
  const o = $('.mlist .on', v), L = $('.mlist', v); if (o && L) { if (ml != null) L.scrollLeft = ml; L.scrollTo({ left: o.offsetLeft - (L.clientWidth - o.offsetWidth) / 2, behavior: calm() || ml == null ? 'instant' : 'smooth' }); }
  if (keep) { const e = root.getElementById(keep[0]); if (e) { e.focus({ preventScroll: true }); try { e.setSelectionRange(keep[1], keep[1]); } catch { /* not a text field */ } } }
}
let dips = null; const dipSum = () => Object.fromEntries((store.E?.accounts || []).filter(a => a.lock).map(a => [a.id, a.dip]));
store.onchange = dir => { render(typeof dir === 'string' ? dir : undefined); tell.forEach(fn => fn()); if (root) held(); const now = dipSum(), was = dips || now; dips = now;
  const deeper = store.E.accounts.find(a => a.dip > (was[a.id] ?? a.dip)), whole = store.E.accounts.find(a => a.lock && !a.dip && was[a.id] > 0);
  if (deeper) setTimeout(() => toast(`${deeper.name} is now ${rs0(deeper.dip)} into locked money.`, true, 'alarm'), 60); else if (whole) setTimeout(() => toast(`${whole.name} is whole again. Nothing locked is missing.`, true), 60); };
store.onfail = () => { banner(); toast('I could not save that on this device. Please export to Excel now.'); };
function route() {
  const k = wanted(), first = tab === null, was = PAGES.findIndex(p => p.id === tab), changed = k !== tab; if (!changed && !stale) return;
  F.closeSheet(); tab = k; if (changed) { ui.picked.clear(); ui.flip = false; } const p = PAGES.find(p => p.id === k); $('.m-title').textContent = k === 'dashboard' ? 'Money' : p.full || p.name; place(root, k); low(false);
  render(first ? 'tab' : changed ? (PAGES.indexOf(p) > was ? 'r' : 'l') : undefined);
}

/* ---------- quick add ---------- */
let draft = null, fixed = {};
function preview(form) {
  const v = $('input', form).value, box = $('[data-qprev]', form); if (!v.trim()) { box.hidden = true; draft = null; fixed = {}; return; }
  draft = parse(v, store.S, store.E, entryDay(), fixed.way); const S = store.S, came = draft.kind === 'income' || draft.kind === 'back';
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
  go: el => go(el.dataset.to), undo: () => { if (undo()) toast('Undone.'); }, add: () => F.entryForm(null, true), edit: el => { const t = find('txns', el.dataset.id); if (t) F.entryForm(t); }, dup: el => F.duplicate(el.dataset.id), del: el => { const li = el.closest('.tx'); leave(li, () => F.removeEntry(el.dataset.id)); },
  voice: el => commit(s => { s.settings.voice = el.dataset.v; }, { undoable: false }),
  ahead: el => { ui.ahead = +el.dataset.d; render(); }, dueall: () => { ui.dueAll = !ui.dueAll; render(); },
  pay: el => { const li = el.closest('[data-occ]'), o = dueOf(li.dataset.occ); if (!o || li.classList.contains('done')) return; if (!o.amt || o.guess) return F.dueForm(o); li.classList.add('done'); const acctName = o.type === 'income' ? 'received' : 'done'; setTimeout(() => leave(li, () => F.goalCheck(() => { F.payNow(o); toast(o.type === 'card' ? `${o.name} paid. Your spending stays the same.` : `${o.name}: ${acctName}.`, true); })), calm() ? 0 : 420); },
  amount: el => { const o = dueOf(el.closest('[data-occ]').dataset.occ); if (o) F.amountForm(o); }, transfer: () => F.transferForm(), refill: el => { const a = store.E.accounts.find(a => a.id === el.dataset.id); F.transferForm({ to: a.id, amt: a.dip }); },
  due: el => { const o = dueOf(el.closest('[data-occ]').dataset.occ); if (o) F.dueForm(o); },
  why: () => { const e = store.E, s = e.safe, d = e.daily, l = (n, v, t) => `<div class="ln"><span>${n}<small>${t}</small></span><b class="num">${v}</b></div>`; F.openSheet({ title: 'How safe to spend is worked out', body: l('Money in your accounts', rs(s.accounts), 'All accounts together, today') + (s.locked ? l('Locked money', rs(-s.locked), e.pots.map(p => esc(p.name)).join(', ') + (e.pots.some(p => p.putBack) ? `. Includes ${rs0(e.pots.reduce((a, p) => a + p.putBack, 0))} you still have to put back` : '')) : '') + (s.setAside ? l('Kept aside for goals', rs(-s.setAside), 'Still in your accounts, already promised') : '') + l('Everything unpaid on cards', rs(-s.cards), 'Comes off the moment you swipe, other people\'s share included') + l(`Bills before ${short(e.nextSalary.date)}`, rs(-s.bills), s.dueBills.map(o => esc(o.item.name) + (o.amt ? '' : ' (no amount yet)')).join(', ') || 'None left') + l('Savings still planned', rs(-s.savings), [s.sips ? `${rs0(s.sips)} in SIPs` : '', s.extra ? `${rs0(s.extra)} more to reach your plan` : ''].filter(Boolean).join(', ') || 'Done for this month') + `<div class="ln tot2"><span>Safe to spend</span><b class="num">${rs(s.amount)}</b></div><h3>The daily amount</h3><p>I take the lower of two numbers, so neither one can trick you.</p>` + l('Safe to spend, by day', rs0(Math.max(0, d.perSafe)), `Over ${d.days} days until ${short(e.nextSalary.date)}`) + l('Everyday budgets, by day', rs0(Math.max(0, d.perBudget)), `${rs0(d.left)} left in ${store.S.budgets.filter(b => b.everyday).map(b => esc(b.name.toLowerCase())).join(' and ')}`) + (e.owedToMe ? `<h3>Not counted</h3>` + l('Money people owe you', rs(e.owedToMe), `If everyone pays you back, safe to spend becomes ${rs0(s.amount + e.owedToMe)}`) : '') }); },
  guesses: () => F.openSheet({ title: 'What the forecast counts', body: `<p>Your balance today, plus expected income, minus every bill, SIP, card bill and your usual daily spending. Daily spending is taken out the same day, even if you will swipe a card. That is the careful way round.</p><h3>Worth knowing</h3><ul class="plainl">${store.E.guesses.map(g => `<li>${esc(g)}</li>`).join('')}${store.E.owedToMe ? `<li>${rs0(store.E.owedToMe)} people owe you is left out.</li>` : ''}</ul>`, extra: `<button type="button" class="btn ghost" data-act="prefs">Fix these</button>` }), prefs: () => { F.closeSheet(); go('preferences'); },
  month: el => { const m = el.dataset.m; if (!m || m === ui.month) return; const d = m > (ui.month || '') ? 'r' : 'l'; ui.month = m; render(d); }, clearf: () => { ui.q = ui.fcat = ui.fsrc = ui.fwho = ui.fdir = ''; render(); },
  card: el => { const { id, cyc } = el.dataset; if (id === ui.card && !cyc) return; ui.card = id; ui.cyc = cyc || null; ui.flip = false; render(); if (cyc) $('.cyc')?.scrollIntoView({ behavior: calm() ? 'instant' : 'smooth', block: 'center' }); }, gocard: el => { ui.card = el.dataset.id; ui.cyc = el.dataset.cyc; go('cards'); }, cyc: el => { ui.cyc = el.dataset.key; const later = el.getAttribute('aria-label').startsWith('Later'); render(); for (const c of ['.cyc .cy-main', '.cyc .cy-t', '.cyc .tl', '.ctx .cl']) $(c)?.classList.add(later ? 'in-r' : 'in-l'); },
  flip: el => { const id = el.dataset.id; if (id !== ui.card) return act.card(el); ui.flip = !ui.flip; el.closest('.pc').classList.toggle('flip', ui.flip); }, paybill: el => { const b = store.E.bill(el.dataset.id, el.dataset.key); F.dueForm({ type: 'card', name: b.card.name + ' bill', amt: b.left, bill: b, date: b.pay || b.end, late: b.status === 'late', occ: '' }); },
  settle: el => F.settleForm(el.dataset.id), settlepick: el => { const k = [...ui.picked]; F.settleForm(el.dataset.id, k); }, letgo: el => { const k = [...ui.picked]; ui.picked.clear(); F.letGo(el.dataset.id, k); }, paythem: el => F.payThem(el.dataset.id), pickall: () => { const o = store.E.ledger(ui.person).items.filter(i => i.left > 0); const all = o.every(i => ui.picked.has(i.key)); ui.picked.clear(); if (!all) o.forEach(i => ui.picked.add(i.key)); render(); },
  person: el => { ui.person = el.dataset.id; ui.picked.clear(); if (tab === 'people') { render(); $('.pg')?.classList.add('in-r'); } else go('people'); }, 'add-for': el => { const last = [...store.S.txns].reverse().find(t => t.card && t.splits?.some(x => x.who === el.dataset.id)); F.entryForm({ kind: 'spend', splits: [{ who: el.dataset.id, amt: 0, tag: 'back' }], ...(last ? { card: last.card, cat: last.cat } : {}) }, true); },
  sipcell: el => { const s = find('sips', el.dataset.id), o = store.E.occurrences(s, el.dataset.m + '-01', on(el.dataset.m, 31))[0]; if (o) F.dueForm({ ...o, type: 'sip', name: s.name, amt: o.amt, late: o.date < today() }); },
  'save-goal': el => F.editors.saveTo(store.E.goals.find(g => g.id === el.dataset.id)), dip: el => F.editors.dip(store.E.pots.find(p => p.id === el.dataset.id), false), putback: el => F.editors.dip(store.E.pots.find(p => p.id === el.dataset.id), true),
  'keep-extra': el => { const g = find('goals', el.dataset.id), x = ui.extra[g.id] || 0; if (!x) return; ui.extra[g.id] = 0; commit(s => { s.goals.find(y => y.id === g.id).monthly += x; }); toast(`${g.name} now gets ${rs0(g.monthly + x > 0 ? find('goals', g.id).monthly : 0)} a month.`, true); },
  bought: el => { const g = store.E.goals.find(x => x.id === el.dataset.id); commit(s => { s.goals.find(x => x.id === g.id).bought = true; }); toast(`Enjoy it. The ${rs0(g.here)} is free to pay for it now.`, true); F.entryForm({ kind: 'spend', desc: g.name, amt: g.target, cat: 'other-shop', splits: [{ who: 'me', amt: g.target }] }, true); },
  adopt: el => { commit(s => { s.budgets.find(b => b.id === el.dataset.id).limit = +el.dataset.to; }); toast('Limit updated. Now it means something.', true); }, mvgo: () => { const { from, to, amt } = ui.move, m = V.curMonth(), n = id => find('budgets', id).name; if (!amt) return; commit(s => { const x = s.moves[m] ||= {}; x[from] = r2((x[from] || 0) - amt); x[to] = r2((x[to] || 0) + amt); }); toast(`${rs0(amt)} moved from ${n(from)} to ${n(to)}.`, true); },
  'trip-add': el => F.entryForm({ kind: 'spend', trip: el.dataset.id, cat: 'trip' }, true), affgoal: () => { const a = ui.aff; F.editors.goal({ name: a.name || 'New goal', target: F.num(a.price), date: store.E.afford(F.num(a.price), a.date, a.src).when }); },
  howto: () => F.openSheet({ title: 'Bring in my numbers', body: `<p>Everything comes across in one Excel file. Your Money planner stays exactly as it is.</p><ol class="todo"><li><b>Open your Money planner</b><small>The one you use now, on your Mac.</small></li><li><b>Open Preferences, then press Save an Excel file</b><small>It lands in your Downloads folder.</small></li><li><b>Come back here and choose that file</b><small>You see what is in it before anything changes.</small></li></ol><p>${bring('Choose the Excel file', 'main')}</p>` }),
  ...YF.acts, setup: () => F.setup(), later: () => { try { sessionStorage.setItem('later', '1'); } catch { /* fine */ } $('#banner').innerHTML = ''; }, way: el => { fixed = { ...(fixed.date ? { date: fixed.date } : {}), ...(fixed.src?.[0] === 'a' ? { src: fixed.src } : {}), way: el.dataset.v }; preview(el.closest('form')); $(`.way [data-v=${el.dataset.v}]`)?.focus({ preventScroll: true }); }, qmore: () => { const t = { ...draft }; delete t.sure; delete t.auto; if (t.desc === 'Something') t.desc = ''; const i = $('#q'); if (i) i.value = ''; fixed = {}; $('[data-qprev]').hidden = true; F.entryForm(t, true); },
  clear: () => F.openSheet({ title: store.S.copy ? 'Clear this copy of your sheet?' : 'Clear the made-up data?', body: `<p>${store.S.copy ? 'Your Google Sheet is not touched, but the FY report would lose April to December. If you want one full financial year here, keep it. Otherwise all' : 'All sample'} entries, goals, bills and balances go away. Your cards, budget limits, categories${store.S.copy ? ', salary, locked money' : ''} and people stay, ready for 1 January. The setup opens next.</p>${Y.on() ? '<p><b>Your other devices and the synced Google Sheet are cleared too.</b> You can bring the sheet back with File, Version history.</p>' : ''}`, save: 'Clear it', onSave: () => { const old = store.S, th = old.settings, S = starter(); if (!old.demo) { S.start = old.start > S.start ? old.start : S.start; S.settings = { ...old.settings }; for (const k of ['cards', 'cats', 'budgets']) S[k] = structuredClone(old[k]); for (const k of ['accounts', 'people']) S[k] = old[k].map(x => ({ ...x, open: 0 })); S.pots = structuredClone(old.pots); S.incomes = old.incomes.filter(i => i.type === 'salary' && i.every === 'month').map(i => ({ ...i, from: S.start })); } S.settings = { ...S.settings, voice: th.voice }; replaceAll(S); ui.month = ui.card = ui.cyc = ui.person = null; ui.extra = {}; render(); toast('Cleared. A fresh start.', true); setTimeout(() => F.setup(), 350); return undefined; } }),
  fymonth: el => { ui.month = el.dataset.m; go('reports'); }, fyask: el => { const { k, v } = el.dataset, y = ui.fy, was = store.S.fy?.[y]?.[k]?.a; FY.answer(y, k, { a: was === v ? '' : v }); if (v === 'yes' && was !== v) act.fynote(el); },
  fynote: el => { const k = el.dataset.k, y = ui.fy, [, q, hint] = FY.ASK.find(x => x[0] === k); F.openSheet({ title: q, sub: FY.fyName(y), body: F.f.text('note', 'Details for your CA', store.S.fy?.[y]?.[k]?.note, '', '', hint), onSave: v => { FY.answer(y, k, { note: v.note.trim() }); toast('Saved.', true); } }); },
  ca: async el => { el.disabled = true; try { const { load: xl } = await import('./excel.js'), D = await import('./fydata.js'), X = await xl(), y = ui.fy; if (await saveFile(await D.caBook(store.S, store.E, y, X.Workbook), `${FY.fyName(y)} for my CA.xlsx`)) toast('Saved. Income, cards, savings and your answers are in it.'); } catch (e) { toast(e.message || 'The file could not be made. Try again.'); } el.disabled = false; },
  export: async el => { el.disabled = true; try { const { exportBook } = await import('./excel.js'), blob = await exportBook(store.S, store.E), name = `Money 2027, saved ${deviceToday()}.xlsx`; if (await saveFile(blob, name)) { commit(s => { s.settings.lastBackup = deviceToday(); s.settings.changes = -1; }, { undoable: false }); toast('Saved to an Excel file.'); } } catch (e) { toast(e.message || 'The file could not be made. Try again.'); } el.disabled = false; },
};
for (const k of ['account', 'card', 'budget', 'cat', 'person', 'bill', 'income', 'sip', 'pot', 'goal', 'trip']) { const key = { account: 'accounts', card: 'cards', budget: 'budgets', cat: 'cats', person: 'people', bill: 'bills', income: 'incomes', sip: 'sips', pot: 'pots', goal: 'goals', trip: 'trips' }[k]; act['edit-' + k] = el => F.editors[k](el.dataset.id ? find(key, el.dataset.id) : null); }
// On a phone the dock steps aside while you scroll down, and comes back when you scroll up.
const small = matchMedia('(max-width: 699px)'); let lastY = 0;
const low = on => root && $('.dock').classList.toggle('low', on);
const leave = (li, fn) => { if (!li || calm()) return fn(); li.style.height = li.offsetHeight + 'px'; li.offsetWidth; li.classList.add('gone'); setTimeout(fn, 230); };
async function saveFile(blob, filename) { // works on GitHub Pages and inside the Claude preview
  if (window.claude?.use) { const d = await Promise.race([window.claude.use('downloads'), new Promise(r => setTimeout(() => r(null), 4000))]); if (d) { try { await d.save({ filename, data: blob }); return true; } catch { toast('The download was cancelled.'); return false; } } }
  const f = new File([blob], filename, { type: blob.type }); if (/iPhone|iPad|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1 && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); return true;
}
async function bringBack(file) {
  try { const { importBook } = await import('./excel.js'), r = await importBook(await file.arrayBuffer(), store.S), l = (n, v) => `<div class="ln"><span>${n}</span><b class="num">${v}</b></div>`; F.openSheet({ title: 'Bring this file in?', sub: esc(file.name), save: 'Use this file', body: `<p>It replaces what is in the app now. You can undo it.</p>${l('Entries in the file', r.total)}${l('New', r.added)}${l('Changed', r.changed)}${l('In the app but not in the file', r.removed)}${r.problems.length ? `<h3>${r.problems.length} to look at</h3><ul class="plainl">${r.problems.slice(0, 25).map(p => `<li>${esc(p)}</li>`).join('')}</ul>${r.problems.length > 25 ? `<p class="q">And ${r.problems.length - 25} more.</p>` : ''}` : ''}`, onSave: () => { ui.card = ui.cyc = ui.month = ui.person = null; replaceAll(r.S); toast('Your numbers are in.', true); } }); } catch (e) { toast(e.message || 'That file could not be read.'); }
}


function wire() {
  root.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (!el || el.disabled) return; const f = act[el.dataset.act]; if (f) { e.preventDefault(); f(el); } });
  root.addEventListener('submit', e => { if (e.target.matches('[data-quick]')) { e.preventDefault(); quickSave(e.target); } else if (e.target.matches('[data-afford]')) e.preventDefault(); });
  root.addEventListener('input', e => { const el = e.target, d = el.dataset;
    if (el.id === 'q') preview(el.form); else if (el.id === 'find') { ui.q = el.value; $('#txl').innerHTML = V.txnList(); }
    else if (d.more) { const g = store.E.goals.find(g => g.id === d.more), x = +el.value, box = el.closest('.gc'); ui.extra[d.more] = x; el.style.setProperty('--v', x / +el.max); $('[data-extra]', box).textContent = `+${rs0(x)} a month`; $('[data-soon]', box).innerHTML = V.soonText(g, x); $('[data-act=keep-extra]', box).disabled = !x; }
    else if (d.mvr !== undefined) { ui.move.amt = +el.value; el.style.setProperty('--v', el.value / +el.max); $('[data-mvt]').textContent = rs0(+el.value); const b = $('[data-act=mvgo]'); b.disabled = !+el.value; const dt = $('[data-dots=mv]'); dt.dataset.v = el.value; dt.setAttribute('aria-label', rs(+el.value)); settle(dt.parentNode); }
    else if (el.closest('[data-afford]')) { ui.aff[el.name] = el.value; $('[data-verdict]').innerHTML = V.verdict(); } });
  root.addEventListener('change', e => { const el = e.target, d = el.dataset;
    if (d.q) { fixed[d.q] = el.value; preview(el.closest('form')); } else if (d.f) { ui[d.f] = el.value; render(); } else if (d.mv) { ui.move[d.mv] = el.value; render(); } else if (d.pick) { el.checked ? ui.picked.add(d.pick) : ui.picked.delete(d.pick); render(); }
    else if (d.actChange === 'fy') { ui.fy = +el.value; render(); } else if (d.actChange === 'repcard') { ui.repCard = el.value; render(); } else if (d.actChange === 'backup') commit(s => { s.settings.backupEvery = +el.value; }, { undoable: false }); else if (d.set) commit(s => { s.settings[d.set] = F.num(el.value); }); else if ('imp' in d && el.files[0]) { bringBack(el.files[0]); el.value = ''; } });
  $('#sheet').addEventListener('click', e => { if (e.target === e.currentTarget) F.closeSheet(); }); $('#sheet').addEventListener('cancel', e => { e.preventDefault(); F.closeSheet(); });
  if (wired) return; wired = true;
  addEventListener('scroll', () => { if (!seen()) return; const y = scrollY, d = y - lastY; if (Math.abs(d) < 8) return; lastY = y; low(small.matches && d > 0 && y > 120); }, { passive: true });
  addEventListener('keydown', e => { if (!seen() || e.composedPath()[0].closest?.('input,select,textarea') || $('#sheet').open || document.querySelector('dialog[open]') || e.altKey) return; if (e.key === 'n' && !e.metaKey && !e.ctrlKey) { e.preventDefault(); F.entryForm(null, true); } if (e.key === 'z' && (e.metaKey || e.ctrlKey) && !e.shiftKey) { e.preventDefault(); act.undo(); } });
  addEventListener('input', () => { typed = Date.now(); }, true);
}
let typed = 0, was = '', wired = false; Y.sync.busy = () => $('#sheet')?.open || Date.now() - typed < ($('#q')?.value ? 60e3 : 4e3);
Y.sync.onstate = () => { if (!root) return; const b = $('[data-synced]'); if (b) b.innerHTML = YF.status(); if (was !== Y.sync.state && (['ask', 'error', 'off'].includes(Y.sync.state) || ['ask', 'error'].includes(was))) banner(); if (Y.sync.state !== 'busy') was = Y.sync.state; };

/* ---------- its place in the planner ---------- */
let day = null, up = null;
export const start = () => up ||= load().then(() => { dips = dipSum(); day = today(); Y.start(); });
export const page = {
  html: () => '<div class="m-host"></div>',
  mount(el) {
    const host = $('.m-host', el); root = host.attachShadow({ mode: 'open' }); home.root = root; tab = null; stale = true;
    root.innerHTML = `<link rel="stylesheet" href="css/money.css"><div class="m-page"><header class="m-head"><h1 class="m-title">Money</h1>${V.quick()}</header><div id="banner"></div><div id="held"></div><div id="view"></div></div>${dock()}<dialog id="sheet"></dialog><div id="toast" role="status" aria-live="polite"></div>`;
    host.classList.add('wait'); $('link', root).onload = $('link', root).onerror = () => { host.classList.remove('wait'); stale = true; if (seen()) this.update(); }; wire(); place(root, 'dashboard');
  },
  update() { if (day !== today()) { day = today(); refresh(); stale = true; } if (seen()) route(); },
  leave() { if (root && $('#sheet').open) F.closeSheet(); },
  quick() { $('#q').focus(); },
  open(o) { go('dashboard'); setTimeout(() => F.dueForm(o), 260); },
};
