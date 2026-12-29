// My plan: top 3, today's list, things to buy, habits.
import { store, commit, today, uid, openDay, dayOf } from './store.js';
import { live, jobOf } from './jobs.js';
import { todayTasks, myList, streak, kept, hair, wash, flipDay, flip, taskNote } from './logic.js';
const HAIR = ['hair', 'serum']; // these two come from Self-care, not from the tasks
import { add, weekday, near, short, long, clock } from './dates.js';
import { buyToday, forWhat, mealsOn, mealName, shopToday, slotName } from './food.js';
import { toWatch, finish, start, nextSeason, planFor } from './screen.js';
import { tickTo, openShow } from './watch.js';
import { studyToday, studyName, studySub } from './study.js';
import { editStudy, tickStudy } from './learn.js';
import { aimsToday } from './aims.js';
import { openAim, tickAim } from './dream.js';
import { typeIn } from './fitness.js';
import { icon, mark } from './ink.js';
import { $, $$, esc, on, toast, keyed, setText, sortable } from './ui.js';
import { editTask, editList, topFull } from './forms.js';
const PRI = ['', 'Low', 'Medium', 'High'];
export const row = () => `<li class="task"><button class="tick" aria-pressed="false">${icon('tick')}</button><button class="txt"><span></span><small></small></button><i class="pri" role="img"><b></b><b></b><b></b></i><span class="cal"></span><button class="grip" tabindex="-1" aria-hidden="true">${icon('grip')}</button></li>`;
export const paint = (li, t) => { const T = today(); li.classList.toggle('done', !!t.done); $('.tick', li).setAttribute('aria-pressed', t.done ? true : t.made ? 'mixed' : false); $('.tick', li).setAttribute('aria-label', `Done: ${t.text}`); setText($('.txt span', li), t.text); li.classList.toggle('late', !!t.note || !t.done && !!t.date && t.date < T); setText($('.txt small', li), t.note ?? [!t.done && t.date && t.date < T ? `From ${near(t.date, T)}` : !t.done && t.from && t.date > T ? `Until ${long(t.date)}` : '', taskNote(t)].filter(Boolean).join(', ')); const p = $('.pri', li); p.hidden = !t.pri; p.dataset.p = t.pri || 0; p.setAttribute('aria-label', `${PRI[t.pri || 0]} priority`); const c = !t.cal ? '' : t.cal !== 'work' ? 'Personal' : live(store.S).length > 1 ? jobOf(store.S, t).name : 'Work', k = `${t.cal || ''}:${c}`; if (li.dataset.cal !== k) { li.dataset.cal = k; $('.cal', li).innerHTML = c ? `${mark(t.cal)}<span>${esc(c)}</span>` : ''; } };

// Under the tasks: what the other pages have for today. Each group shows only when it has something.
const ALSO = [['eat', 'Food', 'food'], ['buy', 'Groceries', 'food'], ['shop', 'Shopping', 'shopping'], ['dream', 'Dream', 'dream'], ['learn', 'Learning', 'learn'], ['tv', 'Cinephile', 'watch']];
const FLIP = {
  dream: id => tickAim(id),
  learn: id => tickStudy(id),
  buy: id => commit(S => { const t = S.buy.find(x => x.id === id); t.done = t.done ? null : today(); }),
  eat: id => commit(S => { const m = S.meals.find(x => x.id === id); m.had = m.had ? null : today(); }),
  shop: id => { const back = commit(S => { const t = S.shop.find(x => x.id === id); t.done = t.done ? null : today(); }), x = store.S.shop.find(x => x.id === id); toast(x.done ? `${x.text}. Got it.` : `${x.text} is back on the list.`, back); },
  tv: key => {
    const r = toWatch(store.S, today()).find(x => x.id === key), T = today(); if (!r) return; if (r.how === 'ep') return tickTo(r.show, r.done ? r.ep - 1 : r.ep);
    const back = commit(S => { const x = S.shows.find(y => y.id === r.show); if (r.how === 'back') nextSeason(S, x, T); else if (r.how === 'from') start(S, x, T); else if (!r.done) finish(S, x, T, uid); else { x.state = 'next'; x.ended = null; planFor(S, x, T, uid); } });
    toast(r.how === 'film' ? r.done ? `${r.text} is back on the list.` : `${r.text}, seen. Rate it when you like.` : `${r.text} is in Continue watching.`, back);
  },
};
// The left half of the wide box on Today.
export const own = {
  html: () => `<header><h2>Today’s list</h2><p class="left"></p></header><h3>Top 3</h3><ol class="tasks top"></ol><p class="spot">Drag a task up here, or tap one and choose it.</p><h3 class="then">Then</h3><ol class="tasks rest"></ol><form class="new"><button class="tick" aria-label="Add task">${icon('add')}</button><input name="t" id="new-task" placeholder="Add a task" autocomplete="off" enterkeyhint="done" aria-label="Add a task"></form><div class="alsos">${ALSO.map(([k, n, to]) => `<div class="buys" data-also="${k}"><h3><a class="link" href="#${to}">${n}</a></h3><ul class="tasks also ${k}"></ul>${k === 'buy' ? '<p class="later-buy"></p>' : ''}</div>`).join('')}</div>`,
  mount(el) {
    on(el, 'click', '.tasks .tick', b => { const li = b.closest('li'), id = li.dataset.k; if (id === 'hair') { const h = hair(store.S, today()); commit(S => wash(S, today(), !h.doneToday)); if (!h.doneToday) toast(`Next head shower is ${near(hair(store.S, today()).due, today())}, ${short(hair(store.S, today()).due)}.`); } else if (id === 'serum') commit(S => S.hair.serum = flipDay(S.hair.serum, today())); else (FLIP[li.closest('[data-also]')?.dataset.also] || flipTask)(id); });
    on(el, 'click', '.eat .txt', () => location.hash = 'food'); on(el, 'click', '.shop .txt', () => location.hash = 'shopping'); on(el, 'click', '.dream .txt', b => openAim(b.closest('li').dataset.k.split(':')[0])); on(el, 'click', '.learn .txt', b => editStudy(b.closest('li').dataset.k)); on(el, 'click', '.tv .txt', b => openShow(b.closest('li').dataset.k.split('|')[0]));
    on(el, 'click', '.top .txt, .rest .txt', b => { const id = b.closest('li').dataset.k; if (!HAIR.includes(id)) editTask(id); });
    on(el, 'click', '.buy .txt', b => { const id = b.closest('li').dataset.k, back = commit(S => S.buy = S.buy.filter(x => x.id !== id)); toast('Taken off the list.', back); });
    $('.new', el).onsubmit = e => { e.preventDefault(); const i = e.target.t, v = i.value.trim(); if (!v) return i.focus(); addTask({ text: v }); i.value = ''; };
    sortable(el, '.tasks.top, .tasks.rest', 'li', li => { const toTop = li.parentNode.classList.contains('top'), t = store.S.tasks.find(x => x.id === li.dataset.k); if (toTop && !t?.top && topFull()) { toast('Your top 3 is full. Drag one out first.'); this.redo(el); return; }
      const order = $$('.tasks.top li, .tasks.rest li', el).map(x => x.dataset.k); if (t) commit(S => { S.tasks.find(x => x.id === t.id).top = toTop; order.forEach((id, i) => { const x = S.tasks.find(y => y.id === id); if (x) x.ord = i; }); }); else this.redo(el); });
  },
  redo(el) { $$('.tasks', el).forEach(x => { x.innerHTML = ''; delete x.dataset.ready; }); this.update(el); },
  update(el) {
    const T = today(), S = store.S, all = todayTasks(S, T), h = hair(S, T), top = all.filter(t => t.top), rest = all.filter(t => !t.top);
    if (h.doneToday || h.isDue) rest.unshift({ id: 'hair', text: 'Head shower and scalp oil', cal: 'home', date: T, done: h.doneToday ? T : null, note: h.doneToday ? '' : h.late ? `${h.late} ${h.late === 1 ? 'day' : 'days'} late` : '' });
    if (h.doneToday) rest.splice(1, 0, { id: 'serum', text: 'Hair serum', cal: 'home', date: T, done: S.hair.serum.includes(T) ? T : null, note: S.hair.serum.includes(T) ? '' : 'Right after the wash' });
    keyed($('.top', el), top, t => t.id, row, paint); keyed($('.rest', el), rest, t => t.id, row, (li, t) => { paint(li, t); $('.grip', li).style.visibility = HAIR.includes(t.id) ? 'hidden' : ''; });
    const { now: buy, later } = buyToday(S, T); keyed($('.buy', el), buy, b => b.id, row, (li, b) => { paint(li, { ...b, date: T, pri: 0, note: b.done ? '' : forWhat(S, b, T).replace(/, today$/, '') }); li.classList.remove('late'); $('.txt', li).setAttribute('aria-label', `Take ${b.text} off the list`); $('.grip', li).hidden = true; }); $('[data-also=buy]', el).hidden = !buy.length;
    const also = (k, l) => { keyed($(`.${k}`, el), l, x => x.id, row, (li, x) => { paint(li, { text: x.text, done: x.done, note: x.sub }); li.classList.remove('late'); $('.grip', li).hidden = true; }); $(`[data-also=${k}]`, el).hidden = !l.length; };
    also('eat', mealsOn(S, T).map(m => ({ id: m.id, text: mealName(S, m), sub: `${slotName(m.slot)}${m.out ? `, ${clock(m.start)}` : ''}`, done: m.had }))); also('shop', shopToday(S, T).map(x => ({ id: x.id, text: x.text, done: x.done, sub: '' }))); also('dream', aimsToday(S, T).map(a => ({ id: a.id, text: a.title, done: a.done, sub: [a.sub, !a.done && a.date < T && `from ${near(a.date, T)}`].filter(Boolean).join(', ') }))); also('learn', studyToday(S, T).map(s => ({ id: s.id, text: studyName(S, s), done: s.done, sub: [s.start != null && clock(s.start), studySub(S, s)].filter(Boolean).join(', ') }))); also('tv', toWatch(S, T));
    setText($('.later-buy', el), later ? `${later} more for later days.` : '');
    $('.spot', el).hidden = top.length > 0; const n = [...top, ...rest].filter(t => !t.done).length, any = top.length + rest.length;
    setText($('.left', el), !any ? 'Nothing here yet.' : !n ? 'All done. Rest now.' : n === 1 ? 'One thing left.' : `${n} things left. One at a time.`);
  },
};
export function flipTask(id) {
  let t; const back = commit(S => { t = flip(S, id, today()); });
  if (t.make) toast(t.done ? `${t.text}: ${t.by ? 'published' : 'sent'}.` : t.made ? `${t.text}: scheduled. Tick it again once it is ${t.by ? 'published' : 'sent'}.` : `${t.text} is back to do.`, back);
  else if (t.makes && t.done) toast('All of them are scheduled now. Tick each one on the day it goes out.', back);
}
export function addTask(v) { const id = uid(); commit(S => S.tasks.push({ id, cal: 'home', date: today(), done: null, top: false, pri: 0, ord: Math.max(0, ...S.tasks.map(t => t.ord)) + 1, ...v })); return id; }
export const listCount = () => { const T = today(), a = todayTasks(store.S, T), h = hair(store.S, T), x = h.doneToday || h.isDue ? 1 : 0; return [a.filter(t => t.done).length + (h.doneToday ? 1 : 0) + (h.doneToday && store.S.hair.serum.includes(T) ? 1 : 0), a.length + x + (h.doneToday ? 1 : 0)]; };

// My list: personal things to get to, with or without a date. It lives in the Notebook.
export const mine = {
  id: 'mine', name: 'My list',
  html: () => `<header><h2>My list</h2><p class="left"></p></header><ul class="tasks"></ul><form class="new"><button class="tick" aria-label="Add to my list">${icon('add')}</button><input name="t" placeholder="Add something for whenever" autocomplete="off" enterkeyhint="done" aria-label="Add to my list"></form>`,
  mount(el) {
    on(el, 'click', '.tasks .tick', b => flipTask(b.closest('li').dataset.k)); on(el, 'click', '.txt', b => editTask(b.closest('li').dataset.k));
    on(el, 'click', '[data-now]', b => { const id = b.closest('li').dataset.k, back = commit(S => Object.assign(S.tasks.find(t => t.id === id), { date: today(), mine: true })); toast('On today’s list too.', back); });
    $('.new', el).onsubmit = e => { e.preventDefault(); const i = e.target.t, v = i.value.trim(); if (!v) return i.focus(); addTask({ text: v, date: null, mine: true }); i.value = ''; };
  },
  update(el) {
    const T = today(), all = myList(store.S, T), n = all.filter(t => !t.done).length, done = all.length - n;
    const told = d => { const w = near(d, T), s = short(d); return w === s ? s : `${w}, ${s}`; }, say = t => t.done ? `Done ${t.done < T ? told(t.done) : 'today'}` : !t.date ? '' : t.date < T ? `Was for ${told(t.date)}` : t.from && t.from <= T && t.date > T ? `Working on it until ${long(t.date)}` : t.date === T ? 'Today' : `By ${told(t.date)}`;
    keyed($('.tasks', el), all, t => t.id, () => row().replace('</li>', '<button class="btn" data-now>Do today</button></li>'), (li, t) => { paint(li, { ...t, cal: '', note: [say(t), taskNote(t)].filter(Boolean).join('. ') }); li.classList.toggle('late', !t.done && !!t.date && t.date < T); $('.grip', li).hidden = true; $('[data-now]', li).hidden = !!t.done || !!t.date; });
    setText($('.left', el), !all.length ? 'Nothing here yet.' : `${n ? `${n} to go` : 'All done'}${n && done ? `, ${done} done` : ''}`);
  },
};

export const habits = {
  id: 'habits', name: 'Habits',
  html: () => `<header><h2>Habits</h2><button class="link" data-edit>Edit</button></header><div class="days" aria-hidden="true"></div><ul class="habits"></ul>`,
  mount(el) { $('[data-edit]', el).onclick = () => editList('habits', 'Habits', 'Add a habit'); on(el, 'click', '[data-d]', b => { const id = b.closest('li').dataset.k; if (id === 'steps') return typeIn(b.dataset.d, 'steps'); commit(S => { const d = openDay(S, b.dataset.d), i = d.habits.indexOf(id); i < 0 ? d.habits.push(id) : d.habits.splice(i, 1); }); }); },
  update(el) {
    const T = today(), days = Array.from({ length: 7 }, (_, i) => add(T, i - 6)); $('.days', el).innerHTML = days.map((d, i) => `<span class="${i === 6 ? 'is' : ''}">${weekday(d)[0]}</span>`).join('');
    keyed($('.habits', el), store.S.habits, h => h.id, () => `<li><b></b><small></small><div class="wk">${days.map(() => `<button data-d="">${icon('tick')}</button>`).join('')}</div></li>`, (li, h) => {
      setText($('b', li), h.name); const s = streak(store.S, h.id, T); setText($('small', li), s.now > 1 ? `${s.now} days in a row` : s.best > 1 ? `Best run ${s.best} days. Carry on.` : s.now ? 'Day one.' : 'Start any day.');
      $$('[data-d]', li).forEach((b, i) => { const y = kept(store.S, h.id, days[i]); b.dataset.d = days[i]; b.setAttribute('aria-pressed', y); b.setAttribute('aria-label', `${h.name}, ${i === 6 ? 'today' : weekday(days[i])}`); }); });
  },
};
