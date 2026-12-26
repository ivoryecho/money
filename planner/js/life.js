// Money and what is coming up.
import { openTopic, editStudy } from './learn.js';
import { openAim } from './dream.js';
import { openTrip } from './travel.js';
import { openBook } from './library.js';
import { openShow } from './watch.js';
import { outToday } from './screen.js';
import { store, commit, today } from './store.js';
import { coming as ahead, countdowns, nextBill, rupees } from './logic.js';
import { near, diff, dim, MON, weekday, short } from './dates.js';
import { boat, mark, wave } from './ink.js';
import { $, esc, on, toast, keyed, setText, calm } from './ui.js';
import { openProject } from './work.js';
import { editBill, editSafe, editEvent } from './forms.js';
import { joined, pay, takeOut } from './purse.js';
import { page as moneyPage } from './money/page.js';

// Mark a bill paid, or money as come in. Money asks first when it doesn’t know the amount yet.
export function settle(id) {
  if (joined()) { const p = pay(id); if (p?.ask) return moneyPage.open(p.ask); if (p) toast(p.came ? `${p.name} came in.` : `${p.name} is paid.`, p.undo); return; }
  const x = store.S.money.bills.find(b => b.id === id), back = commit(S => S.money.bills.find(b => b.id === id).paid = today()); toast(`${x.title} is paid.`, back);
}

export const money = {
  id: 'money', name: 'Money', cls: 'flat',
  html: () => `<h2>Safe to spend</h2><button class="safe" aria-label="Change safe to spend"><b></b></button><p class="per"></p><ul class="spends"></ul><div class="bill"></div>`,
  mount(el) {
    $('.safe', el).onclick = () => { const m = store.S.money; joined() || m.safe == null ? location.hash = 'money' : editSafe(); }; on(el, 'click', '[data-bill]', editBill);
    on(el, 'click', '[data-paid]', b => settle(b.dataset.paid));
    on(el, 'click', '[data-rm]', b => { const back = takeOut(b.closest('li').dataset.k); toast('Taken out.', back); });
  },
  update(el) {
    const { safe, spends, joined: on, day, until, from } = store.S.money, t = today(), b = $('.safe b', el), to = safe ?? 0, days = dim(t.slice(0, 7)) - +t.slice(8) + 1;
    if (safe == null) { b.textContent = 'Bring your money in'; el.classList.add('unset'); this.v = null; } else { el.classList.remove('unset'); this.count(b, to); }
    el.classList.toggle('minus', safe != null && safe < 0);
    setText($('.per', el), safe == null ? 'Your cards, bills and safe to spend, from Money.' : on ? from ? `From ${short(from)}, ${rupees(day)} a day.` : safe < 0 ? `You are ${rupees(-safe)} short until ${short(until)}.` : `${rupees(day)} a day, until ${short(until)}.` : safe < 0 ? `You are ${rupees(-safe)} over. Stop spending until the 1st.` : days === 1 ? 'Today is the last day of the month.' : `${rupees(Math.floor(safe / days))} a day, for ${days} days.`);
    keyed($('.spends', el), spends.filter(x => x.date === t).slice(-3).reverse(), x => x.id, x => `<li><span>${esc(x.title)}</span><b>${rupees(x.amt)}</b><button class="link" data-rm>Undo</button></li>`);
    const n = nextBill(store.S), k = n && diff(t, n.date);
    $('.bill', el).innerHTML = n ? `<div><span>Next bill</span><b>${esc(n.title)}, ${rupees(n.amt)}</b><span class="${k <= 1 ? 'due' : ''}">${k < 0 ? `${-k} ${k === -1 ? 'day' : 'days'} late` : `Due ${near(n.date, t)}`}</span></div><button class="btn" data-paid="${n.id}">Paid</button>` : `<div><b>No bills waiting.</b></div>${on ? '<a class="btn" href="#money">Open Money</a>' : '<button class="btn" data-bill>Add a bill</button>'}`;
  },
  count(b, to) { const from = this.v; this.v = to; if (from == null || from === to || calm()) return b.textContent = rupees(to); const t0 = performance.now(); cancelAnimationFrame(this.raf); const go = t => { const k = Math.min(1, Math.max(0, (t - t0) / 380)); b.textContent = rupees(from + (to - from) * (1 - (1 - k) ** 3)); if (k < 1) this.raf = requestAnimationFrame(go); }; this.raf = requestAnimationFrame(go); },
};

export const coming = {
  id: 'coming', name: 'Coming up', cls: 'flat',
  html: () => `<header><h2>Coming up</h2><span class="ends"><a class="link" href="#calendar">Calendar</a><button class="link" data-new>Add event</button></span></header><ol class="ahead"></ol><p class="none">Nothing planned after today.</p>`,
  mount(el) {
    $('[data-new]', el).onclick = () => editEvent(null, { date: today() }); on(el, 'click', '[data-ev]', b => editEvent(b.dataset.ev)); on(el, 'click', '[data-book]', b => openBook(b.dataset.book)); on(el, 'click', '[data-study]', b => 'page' in b.dataset ? openTopic(b.dataset.study) : editStudy(b.dataset.study)); on(el, 'click', '[data-dream]', b => openAim(b.dataset.dream)); on(el, 'click', '[data-trip]', b => openTrip(b.dataset.trip)); on(el, 'click', '[data-show]', b => openShow(b.dataset.show)); on(el, 'click', '[data-go]', b => { openProject(b.dataset.go); location.hash = 'work'; });
  },
  update(el) {
    const t = today(), list = [...outToday(store.S, t), ...ahead(store.S, t)].slice(0, 4); $('.none', el).hidden = list.length > 0;
    $('.ahead', el).innerHTML = list.map(x => `<li><${x.kind === 'event' ? `button data-ev="${x.id}"` : x.kind === 'project' ? `button data-go="${x.id}"` : x.kind === 'book' ? `button data-book="${x.id}"` : x.kind === 'study' ? `button data-study="${x.id}" ${x.page ? 'data-page' : ''}` : x.kind === 'dream' ? `button data-dream="${x.id}"` : x.kind === 'trip' ? `button data-trip="${x.id}"` : x.kind === 'show' ? `button data-show="${x.id}"` : 'div'} class="up"><time datetime="${x.date}"><b>${+x.date.slice(8)}</b><span>${x.date === t ? 'Today' : diff(t, x.date) === 1 ? 'Tomorrow' : diff(t, x.date) < 7 ? weekday(x.date).slice(0, 3) : MON[+x.date.slice(5, 7) - 1]}</span></time><span class="what"><b>${esc(x.title)}</b><span>${mark(x.cal)}${esc(x.sub)}</span></span></${x.kind === 'hair' ? 'div' : 'button'}></li>`).join('');
  },
};

// Days left to a trip, a wedding, a birthday. With more than one, a tap shows the next.
export const trip = {
  id: 'trip', name: 'Days left', cls: 'flat', pick: 0,
  html: () => `<button class="route"><svg class="ink" viewBox="0 0 400 74" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path class="went"/><path class="rest"/><circle class="paper" cx="12" cy="56" r="3.500"/><path class="flag" d="M388 58V32l-17 6 17 6"/><path class="hair sea" d="${wave(110, 70, 1)}${wave(270, 66, 1)}"/><g class="sail">${boat}</g></svg><span><b></b><em></em></span></button><div class="start"><p>No trip to count down to yet.</p><button class="btn" data-trip>Add one</button></div>`,
  mount(el) {
    $('.route', el).onclick = () => { const c = countdowns(store.S, today()); if (c.length > 1) { this.pick = (this.pick + 1) % c.length; this.update(el); } else if (c[0]) editEvent(c[0].id); };
    $('[data-trip]', el).onclick = () => editEvent(null, { start: null, end: null, count: true });
  },
  update(el) {
    const t = today(), c = countdowns(store.S, t), r = $('.route', el); r.hidden = !c.length; $('.start', el).hidden = c.length > 0; if (!c.length) return; const e = c[this.pick % c.length], total = Math.max(1, diff(e.made, e.date)), f = Math.max(.04, Math.min(.94, 1 - e.days / total));
    const at = q => [12 + q * 374, 56 - Math.sin(q * Math.PI) * 22 - Math.sin(q * Math.PI * 3) * 6], line = (a, b) => Array.from({ length: 41 }, (_, i) => at(a + (b - a) * i / 40)).map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
    $('.went', el).setAttribute('d', line(0, f)); $('.rest', el).setAttribute('d', line(f, .985)); const [x, y] = at(f); $('.sail', el).style.transform = `translate(${x}px, ${y - 11}px)`;
    $('span b', r).textContent = e.days === 0 ? 'Today' : `${e.days} ${e.days === 1 ? 'day' : 'days'} left`; $('span em', r).textContent = e.days === 0 ? e.title : `${e.title}, ${short(e.date)}`; r.setAttribute('aria-label', `${e.days} days to ${e.title}${c.length > 1 ? '. Show the next countdown' : ''}`);
  },
};
