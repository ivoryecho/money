// Puts the Today page together and keeps it in step with what is saved.
import { store, load, commit, tidy, today, dayOf } from './store.js';
import { blank, sample, real } from './sample.js';
import { weekday, monthName, hours } from './dates.js';
import { dueToday, litres } from './logic.js';
import { fill } from './repeat.js';
import * as line from './dayline.js';
import { sleep, water, mood } from './body.js';
import { pills } from './meds.js';
import { money, coming, trip } from './life.js';
import { habits, listCount } from './plan.js';
import { list } from './desk.js';
import { page as workPage } from './work.js';
import { care, page as carePage } from './care.js';
import { page as fitPage } from './fitness.js';
import { page as bookPage } from './notebook.js';
import { page as libPage, readingBox } from './library.js';
import { page as foodPage, mealBox } from './kitchen.js';
import { page as shopPage } from './shopping.js';
import { page as tvPage, watchBox } from './watch.js';
import { page as learnPage, learnBox } from './learn.js';
import { page as dreamPage, medalBox } from './dream.js';
import { syncLearn } from './study.js';
import { sync } from './screen.js';
import { syncOuts } from './food.js';
import { period } from './cycle.js';
import { page as backPage } from './back.js';
import { page as tripPage } from './travel.js';
import { page as moneyPage, start as startMoney, onMoney } from './money/page.js';
import { mirror } from './purse.js';
import { follow } from './trips.js';
import { month } from './month.js';
import { page as calPage } from './calendar.js';
import { spread } from './cal.js';
import { feast, wedding, isBig } from './feast.js';
import { bar, mountBar, empty } from './quick.js';
import * as hello from './hello.js';
import { icon, ring } from './ink.js';
import { $, $$, on, calm, sheet, closeSheet, wireSheet, toast, hideToast, sortable, setText, field } from './ui.js';
const BOX = Object.fromEntries([sleep, water, pills, mood, money, coming, trip, list, mealBox, medalBox, habits, readingBox, month, care, period, learnBox, watchBox].map(b => [b.id, b]));
let day = null; const live = new Map(), roomy = matchMedia('(min-width: 1000px)');

const railBtn = (act, name, cls = '') => `<button data-act="${act}" class="${cls}" >${icon(act)}<span>${name}</span></button>`;
function shell() {
  $('#rail').innerHTML = `<div class="slab">${railBtn('add', 'Add anything', 'plus')}${railBtn('today', 'Today')}${railBtn('calendar', 'Calendar')}${railBtn('work', 'Work')}${railBtn('care', 'Self-care')}${railBtn('fitness', 'Fitness')}${railBtn('notebook', 'Notebook')}${railBtn('look', 'Looking back')}${railBtn('money', 'Money')}${railBtn('dream', 'Dream')}${railBtn('travel', 'Travel')}${railBtn('learn', 'Learning')}${railBtn('library', 'Bibliophile')}${railBtn('watch', 'Cinephile')}${railBtn('food', 'Food')}${railBtn('shopping', 'Shopping')}<span class="gap"></span>${railBtn('settings', 'Settings')}<button data-act="names" class="names" aria-label="Show names" aria-expanded="false">${icon('names')}</button></div>`;
  $('#bar').innerHTML = `${railBtn('today', 'Today')}${railBtn('calendar', 'Calendar')}<button data-act="add" class="plus" aria-label="Add anything">${icon('add')}</button>${railBtn('notebook', 'Notebook')}${railBtn('more', 'More')}`;
  const act = b => ({ add: () => empty(), today: () => go('today'), work: () => go('work'), care: () => go('care'), fitness: () => go('fitness'), notebook: () => go('notebook'), dream: () => go('dream'), money: () => go('money'), travel: () => go('travel'), look: () => go('look'), learn: () => go('learn'), library: () => go('library'), watch: () => go('watch'), food: () => go('food'), shopping: () => go('shopping'), more, calendar: () => { if (view() === 'calendar') calPage.home($('#v-calendar')); go('calendar'); }, settings, names: () => b.setAttribute('aria-expanded', $('#rail').classList.toggle('open')) })[b.dataset.act]();
  for (const n of ['#rail', '#bar']) on($(n), 'click', '[data-act]', act);
  addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(e.composedPath()[0].tagName) && !$('#sheet').open) { e.preventDefault(); if (view() === 'money') return moneyPage.quick(); const q = $$('.quick textarea').find(x => x.offsetParent); q ? q.focus() : empty(); } });
  addEventListener('pointerdown', e => { if (!e.target.closest('#rail')) { $('#rail').classList.remove('open'); $('.names')?.setAttribute('aria-expanded', false); } });
}
function build() {
  day = today(); tidy(S => fill(S, day)); live.clear(); line.hidePeek();
  $('#page').innerHTML = `<section id="v-today"><header class="hello"><div class="hi"><h2></h2><div class="hi-day"><h1><b>${+day.slice(8)}</b><span><strong>${weekday(day)}</strong><em>${monthName(day.slice(0, 7), true)}</em><em class="h-name"></em></span><i class="h-feast"></i></h1></div></div><img alt="" hidden>
    <div class="side">${bar()}<div class="rings" role="group" aria-label="So far today">${ring('sleep', 'Sleep')}${ring('water', 'Water')}${ring('pills', 'Medicine')}${ring('list', 'List')}</div></div></header><div class="dawn">${line.html()}</div><div class="boxes"></div><footer class="foot"></footer></section><section id="v-work">${workPage.html(bar())}</section><section id="v-calendar">${calPage.html(bar())}</section><section id="v-care">${carePage.html(bar())}</section><section id="v-fitness">${fitPage.html(bar())}</section><section id="v-notebook">${bookPage.html(bar())}</section><section id="v-look">${backPage.html(bar())}</section><section id="v-money">${moneyPage.html()}</section><section id="v-dream">${dreamPage.html(bar())}</section><section id="v-travel">${tripPage.html(bar())}</section><section id="v-learn">${learnPage.html(bar())}</section><section id="v-library">${libPage.html(bar())}</section><section id="v-watch">${tvPage.html(bar())}</section><section id="v-food">${foodPage.html(bar())}</section><section id="v-shopping">${shopPage.html(bar())}</section>`;
  line.mount($('#v-today')); mountBar($('#v-today')); mountBar($('#v-work')); workPage.mount($('#v-work')); mountBar($('#v-care')); carePage.mount($('#v-care')); mountBar($('#v-fitness')); fitPage.mount($('#v-fitness')); mountBar($('#v-notebook')); bookPage.mount($('#v-notebook')); mountBar($('#v-look')); backPage.mount($('#v-look')); moneyPage.mount($('#v-money')); mountBar($('#v-dream')); dreamPage.mount($('#v-dream')); mountBar($('#v-travel')); tripPage.mount($('#v-travel')); mountBar($('#v-learn')); learnPage.mount($('#v-learn')); mountBar($('#v-library')); libPage.mount($('#v-library')); mountBar($('#v-watch')); tvPage.mount($('#v-watch')); mountBar($('#v-food')); foodPage.mount($('#v-food')); mountBar($('#v-shopping')); shopPage.mount($('#v-shopping')); mountBar($('#v-calendar')); calPage.mount($('#v-calendar')); layout(); show(); update(); if (view() === 'food') foodPage.arrive($('#v-food'));
  $('.foot').addEventListener('click', e => { if (e.target.closest('button')) clearAll(); });
}
function make(id, into) { const b = BOX[id], el = document.createElement('section'); el.className = `box ${b.cls || ''}`; el.id = id; el.setAttribute('aria-label', b.name); el.innerHTML = b.html(); live.set(id, el); into.append(el); b.mount(el); b.update(el); return el; }
function layout() {
  const wrap = $('.boxes'), all = store.S.boxes.filter(b => b.on && BOX[b.id] && (BOX[b.id].when?.(store.S) ?? true)).map(b => b.id);
  for (const [id, el] of live) if (!all.includes(id)) { el.remove(); live.delete(id); }
  // With room for it, the month pad stands at the end of the day line. On smaller screens it goes back among the boxes.
  const up = roomy.matches && all.includes('month'), want = up ? all.filter(id => id !== 'month') : all; wrap.classList.toggle('pad-up', up);
  if (up) { const dawn = $('.dawn'), el = live.get('month') || make('month', dawn); if (el.parentNode !== dawn) dawn.append(el); }
  want.forEach((id, i) => { const el = live.get(id) || make(id, wrap); el.style.order = i; if (wrap.children[i] !== el) wrap.insertBefore(el, wrap.children[i] || null); });
}
const view = () => ({ '#work': 'work', '#calendar': 'calendar', '#care': 'care', '#fitness': 'fitness', '#notebook': 'notebook', '#pinboard': 'notebook', '#mylist': 'notebook', '#dream': 'dream', '#money': 'money', '#travel': 'travel', '#look': 'look', '#learn': 'learn', '#library': 'library', '#watch': 'watch', '#food': 'food', '#shopping': 'shopping' })[location.hash.split('/')[0]] || 'today';
const go = v => view() === v && !location.hash.includes('/') && !['#pinboard', '#mylist'].includes(location.hash) ? scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }) : location.hash = v;
function show() { const v = view(); line.hidePeek(); calPage.hide(); for (const x of ['today', 'calendar', 'work', 'care', 'fitness', 'notebook', 'look', 'money', 'dream', 'travel', 'learn', 'library', 'watch', 'food', 'shopping']) $(`#v-${x}`).hidden = x !== v; $$('[data-act]').forEach(b => b.dataset.act === v || b.dataset.act === 'more' && ['care', 'fitness', 'work', 'look', 'money', 'dream', 'travel', 'learn', 'library', 'watch', 'food', 'shopping'].includes(v) ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); }
function update() {
  if (day !== today()) return build(); tidy(S => { const a = sync(S, day), b = syncOuts(S), c = syncLearn(S, day), d = follow(S), e = mirror(S); return a || b || c || d || e; }); if (view() === 'money') return moneyPage.update(); if (view() === 'travel') return tripPage.update($('#v-travel')); if (view() === 'look') return backPage.update($('#v-look')); if (view() === 'dream') return dreamPage.update($('#v-dream')); if (view() === 'learn') return learnPage.update($('#v-learn')); if (view() === 'work') return workPage.update($('#v-work')); if (view() === 'notebook') return bookPage.update($('#v-notebook')); if (view() === 'library') return libPage.update($('#v-library')); if (view() === 'watch') return tvPage.update($('#v-watch')); if (view() === 'food') return foodPage.update($('#v-food')); if (view() === 'shopping') return shopPage.update($('#v-shopping')); if (view() === 'calendar') return calPage.update($('#v-calendar')); if (view() === 'care') { const el = $('#v-care'), mine = ['water', 'mood', 'cycle']; carePage.borrow(el, id => live.get(id) || make(id, el)); for (const id of mine) BOX[id].update(live.get(id)); return carePage.update(el); } if (view() === 'fitness') { const el = $('#v-fitness'); fitPage.borrow(el, id => live.get(id) || make(id, el)); for (const id of ['sleep', 'pills']) BOX[id].update(live.get(id)); return fitPage.update(el); } hello.update($('.hello')); layout(); for (const [id, el] of live) BOX[id].update(el); line.update(); rings(); const now = spread(store.S, day, day, day).get(day), h = now.find(isBig) || now.find(x => x.look === 'holiday' || x.look === 'wedding'), was = $('.h-name').textContent; if (was !== (h?.title || '')) { $('.h-name').textContent = h?.title || ''; $('.h-feast').innerHTML = !h ? '' : h.look === 'wedding' ? wedding(h) : feast(h.title); }
  $('.foot').innerHTML = store.S.sample ? '<p>The days here are made up, so you can feel the page.</p><button class="btn">Clear the made-up days</button>' : '';
}
function rings() {
  const d = dayOf(store.S, today()), { goal } = store.S.settings, due = dueToday(store.S, today()), took = due.filter(p => d.pills[p.id] != null).length, [done, all] = listCount();
  const set = (id, f, s, say) => { const r = $(`#ring-${id}`); $('.on', r).style.strokeDashoffset = 1 - Math.min(1, f || 0); r.classList.toggle('full', f >= 1); setText($('b', r), s); r.setAttribute('role', 'img'); r.setAttribute('aria-label', say); };
  set('sleep', d.sleep / 480, d.sleep == null ? '0h' : `${Math.round(d.sleep / 6) / 10}h`.replace('.0', ''), `Sleep ${d.sleep == null ? 'not logged' : hours(d.sleep)}`); set('water', d.water / goal, `${Math.floor(d.water / 100) / 10}L`, `Water ${litres(d.water)} of ${litres(goal)}`);
  set('pills', due.length ? took / due.length : 0, due.length ? `${took}/${due.length}` : 'None', due.length ? `Medicine ${took} of ${due.length}` : 'No medicine today'); set('list', done / all, `${done}/${all}`, `List ${done} of ${all}`);
}
function clearAll() { const back = commit(S => { const keep = { boxes: S.boxes, settings: S.settings, covers: S.covers }, own = real(S); for (const k in S) delete S[k]; Object.assign(S, blank(today()), keep, own); }); scrollTo({ top: 0, behavior: 'smooth' }); toast('Cleared. What you added yourself is still here.', back); }
// The phone’s bottom bar has room for four. Everything else lives behind More.
function more() {
  sheet('More', `<ul class="mores">${[['work', 'Work', 'Meetings, tasks and projects'], ['care', 'Self-care', 'Skin, hair and parlour'], ['fitness', 'Fitness', 'Steps, exercise, readings and sleep'], ['look', 'Looking back', 'The week, the month and my year in days'], ['money', 'Money', 'Safe to spend, cards, savings and budgets'], ['dream', 'Dream', 'Goals, bucket list and medals'], ['travel', 'Travel', 'Trips, packing and long weekends'], ['learn', 'Learning', 'Courses, work skills and history'], ['library', 'Bibliophile', 'Books, notes and saved lines'], ['watch', 'Cinephile', 'Watching, up next and finished'], ['food', 'Food', 'Meals, my dishes and groceries'], ['shopping', 'Shopping', 'For the house, and things I want'], ['settings', 'Settings', 'Boxes on Today, my day']].map(([k, n, s]) => `<li><button data-to="${k}">${icon(k)}<span><b>${n}</b><small>${s}</small></span></button></li>`).join('')}</ul>`, el => on(el, 'click', '[data-to]', b => b.dataset.to === 'settings' ? settings() : (closeSheet(), go(b.dataset.to))));
}
function settings() {
  const S = store.S, s = S.settings, num = (n, l, min, max) => field(l, `<input name="${n}" type="number" inputmode="numeric" min="${min}" max="${max}" value="${s[n]}">`), hr = (n, a, b) => `<select name="${n}">${Array.from({ length: b - a + 1 }, (_, i) => a + i).map(h => `<option value="${h}" ${h === s[n] ? 'selected' : ''}>${h % 12 || 12} ${h % 24 < 12 ? 'am' : 'pm'}</option>`).join('')}</select>`;
  sheet('Settings', `<h3>Boxes on Today</h3><p class="note">Drag to change the order. Switch off what you don’t want.</p><ul class="arr">${S.boxes.map(b => `<li data-id="${b.id}"><button class="grip" aria-hidden="true" tabindex="-1">${icon('grip')}</button><span>${BOX[b.id].name}</span><button class="round" data-mv="-1" aria-label="Move ${BOX[b.id].name} up">${icon('up')}</button><button class="round" data-mv="1" aria-label="Move ${BOX[b.id].name} down">${icon('down')}</button><label class="switch"><input type="checkbox" aria-label="Show ${BOX[b.id].name}" ${b.on ? 'checked' : ''}><i></i></label></li>`).join('')}</ul>
    ${hello.setHtml()}<h3>My day</h3><form class="set"><div class="two">${field('Day line starts', hr('start', 3, 11))}${field('Day line ends', hr('end', 18, 24))}</div><div class="two">${num('goal', 'Water a day, in ml', 250, 6000)}${num('hair', 'Head shower every, in days', 1, 14)}</div></form>
    <h3>Made-up days</h3><div class="two acts">${S.sample ? '<button class="btn" data-clear>Clear the made-up days</button>' : '<button class="btn" data-fill>Show made-up days again</button>'}</div><p class="note">Everything is saved in this browser only. Your phone, iPad and Mac won’t match yet.</p>`, el => {
    const save = () => commit(S => { const old = new Map(S.boxes.map(b => [b.id, b])); S.boxes = $$('.arr li', el).map(li => ({ ...old.get(li.dataset.id), on: $('input', li).checked })); });
    sortable(el, '.arr', 'li', save); $('.arr', el).addEventListener('change', save);
    on(el, 'click', '[data-mv]', b => { const li = b.closest('li'); if (b.dataset.mv < 0) li.previousElementSibling?.before(li); else li.nextElementSibling?.after(li); b.focus(); save(); });
    $('.set', el).addEventListener('change', e => { const i = e.target, v = Math.round(+i.value), lo = +i.min || 0, hi = +i.max || 99; if (!v || v < lo || v > hi) { i.value = store.S.settings[i.name]; return toast(`Pick a number from ${lo} to ${hi}.`); } commit(S => S.settings[i.name] = v); });
    hello.setWire(el, settings); $('.set', el).addEventListener('submit', e => e.preventDefault());
    on(el, 'click', '[data-clear]', () => { clearAll(); settings(); }); on(el, 'click', '[data-fill]', () => { const back = commit(S => { const keep = { boxes: S.boxes, settings: S.settings, covers: S.covers }, own = real(S); for (const k in S) delete S[k]; const x = sample(today()); Object.assign(S, x, keep, own, Object.fromEntries(['tasks', 'events', 'projects', 'pills', 'trips'].map(k => [k, [...own[k], ...x[k]]])), { days: { ...x.days, ...own.days } }); }); settings(); toast('Made-up days are back.', back); });
  });
}
await Promise.all([load(), startMoney()]); wireSheet(); shell(); build();
onMoney(() => { if (view() !== 'money') update(); else tidy(mirror); });
store.onchange = () => { hideToast(); update(); }; store.onfail = () => toast('This browser would not save that. Keep this tab open.');
addEventListener('hashchange', () => { workPage.flush($('#v-work')); calPage.flush(); bookPage.flush(); libPage.flush(); learnPage.flush(); if (view() !== 'money') moneyPage.leave(); show(); update(); if (view() === 'food') foodPage.arrive($('#v-food')); scrollTo(0, 0); });
setInterval(() => { if (day !== today()) build(); else { line.glide(); if (view() === 'calendar') calPage.glide(); } }, 5000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (day !== today()) build(); else line.glide(); } });
roomy.addEventListener('change', () => { if (view() === 'today') update(); });
document.fonts?.ready.then(() => line.update());
