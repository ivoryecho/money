// Acc: every account as a card you can tap, turn over and read like a passbook.
import { $, esc, rs, rs0, icon, roll, dots, plural, chip } from './ui.js';
import { store } from './store.js';
import { card, head, pill, ui, rackMoves, KIND_ICON, facts } from './views.js';
import { empty } from './ink.js';
import { poolLine } from './charts.js';
import { short, monthName } from './dates.js';
import { accountMonth, accountMonths } from './accdata.js';
import { ownTag } from './home.js';
import { label } from './two.js';

const SKINS = ['tide', 'ember', 'dusk', 'plum', 'fern', 'amber', 'slate'];
const ART = [
  '<path d="M-10 128q44-34 88 0t88 0 88 0 88 0V230H-10z"/><path d="M-10 166q44-34 88 0t88 0 88 0 88 0V230H-10z"/>',
  '<path d="M150 230a120 120 0 0 1 240 0M190 230a80 80 0 0 1 160 0M230 230a40 40 0 0 1 80 0" fill="none" stroke="currentColor" stroke-width="18"/>',
  '<path d="M284 44c36 44 54 72 54 100a54 54 0 0 1-108 0c0-28 18-56 54-100z"/><path d="M196 128c20 25 30 40 30 56a30 30 0 0 1-60 0c0-16 10-31 30-56z"/>',
  '<path d="M-10 214L110 94l60 60L290 34l60 60M-10 262l120-120 60 60L290 82l60 60" fill="none" stroke="currentColor" stroke-width="20"/>',
  '<circle cx="292" cy="62" r="52"/><circle cx="222" cy="150" r="34"/><circle cx="302" cy="176" r="24"/><circle cx="160" cy="78" r="16"/>',
  '<path d="M170 230V150h34v80zM216 230V112h34v118zM262 230V74h34v156zM308 230V36h34v194z"/>',
  '<path d="M340-10A170 170 0 0 1 170 160M340 40A120 120 0 0 1 220 160M340 90a70 70 0 0 1-70 70M340-60A220 220 0 0 1 120 160" fill="none" stroke="currentColor" stroke-width="14"/>'];
const S = () => store.V, E = () => store.E, skin = i => SKINS[i % SKINS.length];
const NUM = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

const plastic = (a, i) => { const M = accountMonth(S(), E(), a.id, accountMonths(S(), E()).at(-1)), on = ui.acc === a.id;
  return `<div class="pc ${on ? 'mine1' : ''} ${on && ui.accflip ? 'flip' : ''}" data-pc="${a.id}" style="--a:var(--${skin(i)}-a);--b:var(--${skin(i)}-b)"><button class="pc-in" data-act="accflip" data-id="${a.id}" aria-label="${esc(a.name)}, ${rs(a.bal)}. ${on ? 'Tap to turn it over.' : 'Tap to open it.'}"><span class="pc-f"><svg class="art" viewBox="0 0 340 214" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${ART[i % ART.length]}</svg><span class="pc-t"><b>${esc(a.name)}${ownTag(a)}</b>${icon('flip')}</span>${a.dip ? `<span class="pc-l bad">${icon('warn')}${rs0(a.dip)} into locked</span>` : a.lock ? `<span class="pc-l">${icon('lock')}${rs0(a.lock)} locked</span>` : ''}<span class="pc-b"><span><small>Balance</small><strong class="num">${rs0(a.bal)}</strong></span><span class="r mio"><small>${monthName(M.m)}</small><span class="num">${icon('in')}${rs0(M.came)}</span><span class="num">${icon('out')}${rs0(M.went)}</span></span></span></span>
    <span class="pc-k"><span class="stripe"></span><dl><div><dt>Free to use</dt><dd>${rs0(a.free)}</dd></div><div><dt>Locked</dt><dd>${a.lock ? rs0(a.lock) : 'Nothing'}</dd></div><div><dt>${short(S().start)} balance</dt><dd>${rs0(a.open || 0)}</dd></div><div><dt>Main account</dt><dd>${a.main ? 'Yes' : 'No'}</dd></div></dl></span></button></div>`; };

const row = ({ t, x, left }, id) => { const e = S(), bud = t.kind === 'spend' ? e.budgets.find(b => b.id === e.cats.find(c => c.id === t.cat)?.budget) : null, name = k => store.S.accounts.find(a => a.id === k)?.name || 'another account', f = facts(t), who = f.who.map(w => w.name).join(' and ');
  const sub = t.kind === 'move' ? (x > 0 ? `From ${name(t.acct)}` : `To ${name(t.to)}`) : t.kind === 'cardpay' ? `${e.cards.find(c => c.id === t.card)?.name || 'Card'} bill` : f.cat;
  return `<li class="tx" data-id="${t.id}"><button class="tx-m pb" data-act="edit" data-id="${t.id}">${chip(x > 0 ? '--c4' : bud?.colour || '--c3', t.kind === 'move' ? 'move' : x > 0 ? 'in' : KIND_ICON[t.kind] || 'out')}<span class="tx-d"><b>${esc(t.desc || sub)}</b><small>${esc([short(t.date), sub !== t.desc && sub, who].filter(Boolean).join(', '))}</small></span><span class="num tx-a ${x > 0 ? 'in' : ''}">${x > 0 ? '+' : '−'}${rs(Math.abs(x))}${left === undefined ? '' : `<small>${rs(left)} left</small>`}</span></button></li>`; };

export function acc() {
  const e = E(), L = e.accounts; if (!L.length) return `<div class="page"><h1>No accounts yet.</h1>${card('frost', empty('Nowhere to keep it.', 'Add your bank, or just cash.', '<button class="btn sm" data-act="edit-account">Add an account</button>'))}</div>`;
  if (!L.some(a => a.id === ui.acc)) { ui.acc = (L.find(a => a.main) || L[0]).id; ui.accflip = false; }
  const Ms = accountMonths(S(), e); if (!Ms.includes(ui.accm)) ui.accm = Ms.at(-1);
  const i = L.findIndex(a => a.id === ui.acc), a = L[i], M = accountMonth(S(), e, a.id, ui.accm), k = Ms.indexOf(ui.accm), sk = `--a:var(--${skin(i)}-a);--b:var(--${skin(i)}-b)`, net = M.came - M.went, most = [...L].sort((x, y) => y.bal - x.bal)[0], tot = e.safe.accounts;
  const side = ui.accdir || '', rows = [...M.rows].reverse().filter(r => !side || (side === 'in') === r.x > 0), n = d => M.rows.filter(r => (d === 'in') === r.x > 0).length, g = list => list.length > 1 ? list.map(([t, v]) => `<div class="in"><dt>${t}</dt><dd class="num">${rs0(v)}</dd></div>`).join('') : list.length ? `<div class="in"><dt>${list[0][0]}</dt></div>` : '';
  const step = (m, ic, label) => `<button class="ib g" data-act="accm" data-m="${m || ''}" ${m ? '' : 'disabled'} aria-label="${label}">${icon(ic)}</button>`, yr = M.m.slice(0, 4) !== e.today.slice(0, 4);
  return `<div class="page cardsp accp"><div class="top"><div><h1>${rs0(tot)} in ${L.length === 1 ? 'one account' : `${NUM[L.length] || L.length} accounts`}.</h1><p class="nudge">${L.length > 1 && tot > 0 && most.bal > 0 ? `${esc(most.name)} holds ${most.bal >= tot ? 'all' : `${rs0(most.bal)}`} of it.` : 'Tap a card to see what moved.'}</p></div><button class="btn ghost" data-act="edit-account">${icon('plus')}Add account</button></div>
  <div class="rack racc ${L.length > 8 ? 'lots' : ''}" data-rack tabindex="0" aria-label="Your accounts, swipe or use arrow keys">${L.map(plastic).join('')}</div>
  <div class="cdots" role="tablist" aria-label="Pick an account">${L.map(x => `<button role="tab" aria-selected="${x.id === a.id}" class="${x.id === a.id ? 'on' : ''}" data-act="acc" data-id="${x.id}">${esc(x.name)}${L.some(y => y !== x && y.name === x.name) && x.own ? ` (${esc(label(store.S, x.own))})` : ''}</button>`).join('')}</div>
  <div class="cg">
  ${card('cyc', `<header class="ch cy-h">${step(Ms[k - 1], 'left', 'Month before')}<div class="cy-t" aria-live="polite"><h2>${monthName(M.m)}${yr ? ' ' + M.m.slice(0, 4) : ''}</h2></div>${step(Ms[k + 1], 'right', 'Month after')}</header>
    <div class="cy-main"><div><p class="sub">${M.live ? `In ${esc(a.name)} now` : `In ${esc(a.name)} on ${short(M.end)}`}</p>${dots('acc' + a.id, M.left, { h: 'clamp(40px,4.600vw,54px)' })}<div class="cy-s">${net > 0 ? pill(`${rs0(net)} more came in than went out`, 'good', 'in') : net < 0 ? pill(`${rs0(-net)} more went out than came in`, 'warn', 'out') : pill(M.rows.length ? 'As much in as out' : 'Nothing moved', 'plain')}</div></div><div class="acb">${L.length > 1 ? `<button class="btn lt" data-act="accmove" data-id="${a.id}">${icon('move')}Transfer</button>` : ''}<button class="btn glass" data-act="edit-account" data-id="${a.id}">${icon('edit')}Edit balance</button></div></div>
    <div class="plot pool" data-chart="pool" tabindex="0" aria-label="${esc(a.name)} balance, day by day"></div>`, `style="${sk}"`)}
  ${card('frost shares', `${head('wave', 'In and out')}${M.came + M.went > 0 ? `<div class="split2" role="img" aria-label="${rs0(M.came)} in, ${rs0(M.went)} out">${M.came ? `<span style="flex:${M.came};--c:var(--c4)"></span>` : ''}${M.went ? `<span style="flex:${M.went};--c:var(--${skin(i)}-b)"></span>` : ''}</div>` : ''}<dl class="kv"><div><dt>${short(M.from)}, started with</dt><dd>${roll('as', M.start)}</dd></div><div><dt><i style="--c:var(--c4)"></i>Money in</dt><dd class="num">${M.came ? '+' : ''}${rs(M.came)}</dd></div>${g(M.groups.in)}<div><dt><i style="--c:var(--${skin(i)}-b)"></i>Money out</dt><dd class="num">${M.went ? '−' : ''}${rs(M.went)}</dd></div>${g(M.groups.out)}<div class="sumr"><dt>${M.live ? 'Now' : `${short(M.end)}, ended with`}</dt><dd>${roll('ae', M.left)}</dd></div></dl>
    ${a.lock ? `<div class="allow">${a.dip ? `<p><b>${rs0(a.dip)} into your locked ${rs0(a.lock)}.</b> Put it back when you can.</p><button class="btn sm" data-act="refill" data-id="${a.id}">Put back</button>` : `<p><b>${rs0(a.free)} is free.</b> ${rs0(a.lock)} is locked.${a.next ? ` <span class="soonlow">${icon('warn')}On ${short(a.next.date)}, ${esc(a.next.why.length > 1 ? plural(a.next.why.length, 'payment') : a.next.why[0])} would take ${rs0(a.next.short)} of the locked money.</span>` : ''}</p>`}</div>` : ''}`)}
  </div>
  ${M.later.length ? card('frost ctx', `${head('cal', 'Dated ahead', '<span class="q">Not counted yet</span>')}<ul class="cl">${M.later.map(r => row(r, a.id)).join('')}</ul>`) : ''}
  ${card('frost ctx', `${head('list', `${esc(a.name)} in ${monthName(M.m)}`, `<div class="seg" role="group" aria-label="Show">${[['', 'All', M.rows.length], ['in', 'In', n('in')], ['out', 'Out', n('out')]].map(([v, t, c]) => `<button data-act="accdir" data-v="${v}" class="${side === v ? 'on' : ''}" aria-pressed="${side === v}">${t} ${c}</button>`).join('')}</div>`)}${rows.length ? `<ul class="cl">${rows.map(r => row(r, a.id)).join('')}</ul>` : M.rows.length ? empty(side === 'in' ? 'Nothing came in.' : 'Nothing went out.', `Not in ${monthName(M.m)}, anyway.`, '', 'asleep', '') : empty('Still water.', `Nothing moved in ${esc(a.name)} in ${monthName(M.m)}.`, '', 'asleep', '')}`)}</div>`;
}

export function accAfter(r) {
  const el = $('[data-chart=pool]', r); if (el) { const a = E().accounts.find(x => x.id === ui.acc), M = accountMonth(S(), E(), a.id, ui.accm); poolLine(el, M, a.lock, a.id + M.m); }
  const tabs = $('.cdots', r), on = $('.on', tabs); if (on) tabs.scrollLeft = on.offsetLeft - tabs.offsetLeft - (tabs.clientWidth - on.offsetWidth) / 2;
  rackMoves(r, () => ui.acc, id => { ui.acc = id; ui.accflip = false; }, E().accounts);
}
