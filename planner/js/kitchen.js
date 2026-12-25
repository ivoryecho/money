// Food: the week as seven tiffins, my dishes to fill them with, and the groceries that follow.
import { store, commit, today, uid } from './store.js';
import { SLOTS, slotName, STARTERS, USUAL, plan, unplan, mealsAt, mealName, weekMeals, repeatWeek, buyList, openBuy, forWhat, fetchFor, findDish, setItems } from './food.js';
import { weekStart } from './cal.js';
import { add, diff, near, short, weekday, long } from './dates.js';
import { icon, svg } from './ink.js';
import { dishArt, thingArt } from './pantry.js';
import { seedOf } from './shelf.js';
import { $, $$, esc, on, calm, keyed, setText, seg, sheet, closeSheet, toast, field } from './ui.js';
const T = today, S_ = () => store.S, TONE = ['straw', 'sage', 'clay', 'mist'];
// Things that have a colour of their own keep it. The rest get one that never changes.
const OWN = [['straw', /egg|omelette|banana|lemon|potato|aloo|paratha|butter|biscuit|bread|sandwich|pasta|poha|dal\b|atta/i], ['clay', /tomato|rajma|chole|chai|tea\b|apple|onion/i], ['sage', /palak|coriander|methi|bhindi|mint|spinach|cabbage|pulao/i], ['mist', /milk|curd|paneer|rice/i]];
const toneOf = name => `f-${OWN.find(o => o[1].test(name))?.[0] || TONE[seedOf(name) % 4]}`;
let from = null, show = 'all', pick = null, root, drag = null;
const dish = id => S_().dishes.find(d => d.id === id), names = l => l.map(m => mealName(S_(), m)).join(', ');
const when = (date, slot) => `${near(date, T()).replace(/^./, c => c.toUpperCase())}, ${slotName(slot).toLowerCase()}`;
const HANDLE = svg(120, 46, '<path d="M14 46V24Q14 4 60 4t46 20v22"/><path class="hair" d="M21 46V26Q22 11 60 11t39 15v20M52 4v7M68 4v7"/>', 'fd-handle');

function put(v) {
  let r; const back = commit(S => { r = plan(S, v, T(), uid); }), n = r.added.length; land(v.date, v.slot);
  toast(`${mealName(S_(), r.meal)}. ${when(v.date, v.slot)}.${n ? ` ${n === 1 ? `${r.added[0]} went` : `${n} things went`} to groceries.` : ''}`, back);
}
const cellOf = (date, slot) => $(`[data-cell="${date}|${slot}"]`, root);
function land(date, slot) { const c = cellOf(date, slot); if (c && !calm()) c.animate([{ transform: 'translateY(-14px)' }, { transform: 'translateY(2px)', offset: .7 }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.3,.7,.3,1)' }); }

/* One meal: what is in it, and what else could be */
function openCell(date, slot) {
  const draw = el => {
    const S = S_(), l = mealsAt(S, date, slot), fit = S.dishes.filter(d => !l.some(m => m.dish === d.id)).sort((a, b) => b.slots.includes(slot) - a.slots.includes(slot));
    $('.fd-in', el).innerHTML = l.map(m => `<li><span class="${toneOf(mealName(S, m))}">${dishArt(mealName(S, m))}</span><b>${esc(mealName(S, m))}</b>${m.dish ? `<button class="link" data-see="${esc(m.dish)}">Look</button>` : ''}<button class="round" data-out="${esc(m.id)}" aria-label="Take out ${esc(mealName(S, m))}">${icon('close')}</button></li>`).join('');
    $('.fd-pick', el).innerHTML = fit.map(d => `<button class="btn" data-add="${esc(d.id)}">${esc(d.name)}</button>`).join(''); $('.fd-or', el).hidden = !fit.length;
  };
  sheet(`${weekday(date)} ${slotName(slot).toLowerCase()}`, `<ul class="fd-in"></ul><form>${field('What’s cooking?', '<input name="t" maxlength="80" autocomplete="off" placeholder="Leftovers, dinner out, anything">')}<label class="switch"><span>Keep it in my dishes too</span><input type="checkbox" name="keep"><i></i></label><footer><span></span><button class="btn main">Add</button></footer></form><h3 class="fd-or">Or one of my dishes</h3><div class="fd-pick chips"></div>`, el => {
    draw(el); const f = $('form', el);
    f.onsubmit = e => { e.preventDefault(); const text = f.elements.t.value.trim(); if (!text) return f.elements.t.focus(); let d = findDish(S_(), text)?.id; const keep = f.elements.keep.checked && !d; if (keep) { d = uid(); commit(S => S.dishes.push({ id: d, name: text, slots: [slot], items: [], note: '' })); } closeSheet(); put({ date, slot, dish: d, text: d ? '' : text }); if (keep) setTimeout(() => editDish(d), 220); };
    on(el, 'click', '[data-add]', b => { closeSheet(); put({ date, slot, dish: b.dataset.add }); });
    on(el, 'click', '[data-out]', b => { const m = S_().meals.find(x => x.id === b.dataset.out), name = mealName(S_(), m), back = commit(S => unplan(S, m.id)); draw(el); toast(`${name} is off the menu.`, () => { back(); draw(el); }); });
    on(el, 'click', '[data-see]', b => openDish(b.dataset.see));
  });
}
/* One dish: put it on a day, or change it */
function openDish(id) {
  const d = dish(id); if (!d) return; const start = from < T() && !(add(from, 6) < T()) ? T() : from, days = Array.from({ length: 7 }, (_, i) => add(start, i));
  sheet(esc(d.name), `<p class="note">Tap where it should go.</p><table class="fd-where"><thead><tr><th></th>${days.map(x => `<th class="${x === T() ? 'is' : ''}">${weekday(x).slice(0, 3)}<b>${+x.slice(8)}</b></th>`).join('')}</tr></thead><tbody>${SLOTS.map(([k, n]) => `<tr><th>${n}</th>${days.map(x => { const l = mealsAt(S_(), x, k), here = l.find(m => m.dish === id); return `<td><button data-at="${x}|${k}" class="${here ? 'here' : l.length ? 'some' : ''}" aria-pressed="${!!here}" aria-label="${weekday(x)} ${n.toLowerCase()}${l.length ? `, ${esc(names(l))}` : ', free'}" title="${l.length ? esc(names(l)) : 'Free'}">${here ? icon('tick') : ''}</button></td>`; }).join('')}</tr>`).join('')}</tbody></table>
    ${d.items.length ? `<h3>What it needs</h3><ul class="fd-needs">${d.items.map(t => `<li>${thingArt(t)}<span>${esc(t)}</span></li>`).join('')}</ul>` : ''}${d.note ? `<h3>How I make it</h3><p class="fd-how">${esc(d.note)}</p>` : ''}<footer><button class="btn quiet" data-edit>Edit this dish</button>${d.items.length ? '<button class="btn" data-fetch>Add it all to groceries</button>' : ''}</footer>`, el => {
    on(el, 'click', '[data-at]', b => { const [date, slot] = b.dataset.at.split('|'), here = mealsAt(S_(), date, slot).find(m => m.dish === id); if (here) { const back = commit(S => unplan(S, here.id)); openDish(id); return toast(`Taken off ${weekday(date)}.`, back); } closeSheet(); put({ date, slot, dish: id }); });
    on(el, 'click', '[data-edit]', () => editDish(id)); on(el, 'click', '[data-fetch]', () => { let l; const back = commit(S => { l = fetchFor(S, d, null, T(), uid); }); closeSheet(); toast(l.length ? `${l.join(', ')} added to groceries.` : 'You have it all, or it is already on the list.', l.length ? back : null); });
  });
}
function editDish(id) {
  const d = id ? dish(id) : { name: '', slots: show === 'all' ? ['pm'] : [show], items: [], note: '' };
  sheet(id ? 'Edit dish' : 'A new dish', `<form>${field('Name', `<input name="name" value="${esc(d.name)}" maxlength="80" autocomplete="off" required>`)}<fieldset><legend>Good for</legend><div class="fd-for">${SLOTS.map(([k, n]) => `<label><input type="checkbox" name="slot" value="${k}" ${d.slots.includes(k) ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div></fieldset>
    <div class="dump">${field('What it needs, one on each line', `<textarea name="items" rows="5" placeholder="Rice&#10;Moong dal&#10;Ghee">${esc(d.items.join('\n'))}</textarea>`)}</div><div class="dump">${field('How I make it, if I want to remember', `<textarea name="note" rows="3">${esc(d.note)}</textarea>`)}</div><footer>${id ? '<button type="button" class="btn quiet" data-del>Delete</button>' : '<span></span>'}<button class="btn main">Save</button></footer></form>`, el => {
    const f = $('form', el), E = f.elements; if (!id) E.name.focus();
    f.onsubmit = e => { e.preventDefault(); const name = E.name.value.trim(); if (!name) return; const v = { name, slots: $$('[name=slot]:checked', f).map(x => x.value), items: setItems(E.items.value), note: E.note.value.trim() }; const back = commit(S => { if (id) Object.assign(S.dishes.find(x => x.id === id), v); else S.dishes.push({ id: uid(), ...v }); }); if (!id) { show = 'all'; page.update(root); } closeSheet(); toast(id ? 'Saved.' : `${name} is in your dishes. Drag it onto a day.`, back); };
    const x = $('[data-del]', f); if (x) x.onclick = () => { const back = commit(S => { for (const m of S.meals) if (m.dish === id) { m.dish = null; m.text = d.name; } S.dishes = S.dishes.filter(y => y.id !== id); }); closeSheet(); toast(`${d.name} is gone from your dishes. Days you planned it keep the name.`, back); };
  });
}
function starters() {
  sheet('Dishes to start with', '<p class="note">Tap the ones you eat at home. You can change what goes in them later.</p><div class="fd-start"></div><footer><span></span><button class="btn main" data-close>Done</button></footer>', el => {
    const draw = () => $('.fd-start', el).innerHTML = STARTERS.map(([n], i) => { const have = findDish(S_(), n); return `<button data-i="${i}" aria-pressed="${!!have}" class="${toneOf(n)}">${dishArt(n)}<b>${n}</b><i>${icon('tick')}</i></button>`; }).join(''); draw();
    on(el, 'click', '[data-i]', b => { const [name, slots, items] = STARTERS[b.dataset.i], have = findDish(S_(), name); if (have) commit(S => { for (const m of S.meals) if (m.dish === have.id) { m.dish = null; m.text = name; } S.dishes = S.dishes.filter(d => d.id !== have.id); }); else commit(S => S.dishes.push({ id: uid(), name, slots: [...slots], items: items.split(', '), note: '' })); draw(); $(`[data-i="${b.dataset.i}"]`, el).focus(); });
  });
}
function editUsual() {
  sheet('My usuals', `<form><div class="dump">${field('What I tap to add, one on each line', `<textarea name="usual" rows="8">${esc(S_().usual.join('\n'))}</textarea>`)}</div><div class="dump">${field('Always at home, so never added for a dish', `<textarea name="pantry" rows="5">${esc(S_().pantry.join('\n'))}</textarea>`)}</div><footer><button type="button" class="btn quiet" data-back>Start again</button><button class="btn main">Save</button></footer></form>`, el => {
    const f = $('form', el), E = f.elements; $('[data-back]', f).onclick = () => { E.usual.value = USUAL.join('\n'); };
    f.onsubmit = e => { e.preventDefault(); const back = commit(S => { S.usual = setItems(E.usual.value); S.pantry = setItems(E.pantry.value); }); closeSheet(); toast('Saved.', back); };
  });
}

/* Groceries */
function toss(b, name) {
  const had = openBuy(S_(), name); if (had) { const back = commit(S => S.buy = S.buy.filter(x => x.id !== had.id)); return toast(`${name} is off the list.`, back); }
  const a = $('svg', b)?.getBoundingClientRect(), id = uid(); commit(S => S.buy.push({ id, text: name, done: null })); const li = $(`.fd-list [data-k="${id}"]`, root); if (!a || !li || calm()) return;
  // It hops off the shelf and lands on the list.
  const to = $('.tick', li).getBoundingClientRect(), g = document.createElement('div'); g.className = `fd-fly ${b.className}`; g.innerHTML = thingArt(name); g.style.cssText = `left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px`; document.body.append(g); const x = to.left - a.left, y = Math.min(innerHeight, to.top) - a.top;
  g.animate([{ transform: 'none' }, { transform: `translate(${x * .5}px, ${Math.min(0, y) - 60}px) rotate(-14deg)`, offset: .45 }, { transform: `translate(${x}px, ${y}px) scale(.6) rotate(8deg)`, opacity: 1, offset: .92 }, { transform: `translate(${x}px, ${y}px) scale(.4)`, opacity: 0 }], { duration: 460, easing: 'ease-in-out' }).onfinish = () => g.remove();
}
async function shareList() {
  const text = buyList(S_(), T()).map(g => [g, g.items.filter(b => !b.done)]).filter(([, l]) => l.length).map(([g, l]) => `${g.name}\n${l.map(b => `- ${b.text}`).join('\n')}`).join('\n\n');
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { return await navigator.share({ text }); } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text); toast('Copied. Paste it to whoever is going to the shop.'); } catch { sheet('My grocery list', `<div class="dump"><textarea rows="12" readonly>${esc(text)}</textarea></div>`, el => $('textarea', el).select()); }
}

/* Dragging a dish onto a day, or a meal to another day. With a finger, hold it for a moment first. */
function grab(el) {
  el.addEventListener('pointerdown', e => {
    const src = e.target.closest('.fd-dish, .fd-tier.full'); if (!src || e.button || drag) return; const x0 = e.clientX, y0 = e.clientY, touch = e.pointerType === 'touch'; let hold, ghost, over;
    const meals = src.dataset.cell && mealsAt(S_(), ...src.dataset.cell.split('|')), did = src.dataset.k;
    const begin = () => { drag = src; ghost = document.createElement('div'); const name = did ? dish(did).name : names(meals); ghost.className = `fd-ghost ${toneOf(name)}`; ghost.innerHTML = `${dishArt(name)}<b>${esc(name)}</b>`; document.body.append(ghost); src.classList.add('lifted'); root.classList.add('fd-moving'); };
    const mv = m => {
      if (!drag) { const far = Math.hypot(m.clientX - x0, m.clientY - y0) > 7; if (touch) { if (far) stop(); return; } if (!far) return; begin(); }
      ghost.style.transform = `translate(${m.clientX}px, ${m.clientY}px) translate(-50%, -60%) rotate(-3deg)`; const c = document.elementFromPoint(m.clientX, m.clientY)?.closest?.('.fd-tier'); if (c !== over) { over?.classList.remove('over'); over = c && c !== src ? c : null; over?.classList.add('over'); }
      if (m.clientY < 70) scrollBy(0, -12); else if (m.clientY > innerHeight - 70) scrollBy(0, 12);
    };
    const block = t => { if (drag) t.preventDefault(); };
    const stop = () => { clearTimeout(hold); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('touchmove', block); ghost?.remove(); over?.classList.remove('over'); src.classList.remove('lifted'); root.classList.remove('fd-moving'); if (drag) setTimeout(() => drag = null, 40); };
    const up = m => { const hit = m.type === 'pointerup' && drag && over?.dataset.cell; stop(); if (!hit) return; const [date, slot] = hit.split('|'); if (did) return put({ date, slot, dish: did }); const ids = meals.map(x => x.id), back = commit(S => S.meals.forEach(x => { if (ids.includes(x.id)) { x.date = date; x.slot = slot; } })); land(date, slot); toast(`Moved. ${when(date, slot)}.`, back); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('touchmove', block, { passive: false });
    if (touch) hold = setTimeout(() => { begin(); ghost.style.transform = `translate(${x0}px, ${y0}px) translate(-50%, -60%) rotate(-3deg)`; navigator.vibrate?.(8); }, 280);
  });
  el.addEventListener('contextmenu', e => { if (drag) e.preventDefault(); });
  el.addEventListener('click', e => { if (drag) { e.stopPropagation(); e.preventDefault(); } }, true);
}

export const page = {
  html: bar => `<header class="head"><h1 class="title"><b>Food</b></h1><p class="sum big"></p><div class="side">${bar}</div></header>
    <section class="night fd-week" aria-labelledby="fd-w"><header><div><h2 id="fd-w"></h2><p class="fd-span"></p></div><div class="fd-nav"><button class="btn" data-same>Same as last week</button><button class="btn" data-now>This week</button><button class="round" data-go="-7" aria-label="The week before">${icon('back')}</button><button class="round" data-go="7" aria-label="The next week">${icon('on')}</button></div></header><div class="fd-days" role="tablist" aria-label="Day"></div><ol class="fd-row"></ol></section>
    <section class="fd-dishes" aria-labelledby="fd-d"><header><h2 id="fd-d">My dishes</h2>${seg('fdshow', [['all', 'All'], ...SLOTS], 'all')}<div class="fd-more"><button class="btn" data-starters>Ideas</button><button class="btn main" data-new>${icon('add')}Add a dish</button></div></header><p class="fd-tip"></p><ul></ul><div class="fd-bare"><p></p><button class="btn main" data-starters>Pick some to start with</button></div></section>
    <div class="fd-shop"><section class="box fd-list" aria-labelledby="fd-g"><header><h2 id="fd-g">Groceries</h2><button class="link" data-share>Send this list</button></header><p class="left"></p><form class="new"><button class="tick" aria-label="Add to groceries">${icon('add')}</button><input name="t" placeholder="Add something" autocomplete="off" enterkeyhint="done" aria-label="Add to groceries"></form><div class="fd-aisles"></div></section>
    <section class="fd-usual" aria-labelledby="fd-u"><header><h2 id="fd-u">My usuals</h2><button class="link" data-usual>Edit</button></header><p class="left">Tap one and it drops onto the list.</p><ul></ul></section></div>`,
  mount(el) {
    root = el; from = weekStart(T()); pick = T(); grab(el);
    on(el, 'click', '[data-go]', b => { from = add(from, +b.dataset.go); pick = from <= T() && diff(from, T()) < 7 ? T() : from; page.update(el); if (!calm()) $('.fd-row', el).animate([{ opacity: .2, transform: `translateX(${b.dataset.go > 0 ? 30 : -30}px)` }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.25,1)' }); });
    on(el, 'click', '[data-now]', () => { from = weekStart(T()); pick = T(); page.update(el); }); on(el, 'click', '[data-day]', b => { pick = b.dataset.day; page.update(el); });
    on(el, 'click', '[data-same]', () => { const n = S_().meals.length, back = commit(S => repeatWeek(S, from, T(), uid)), k = S_().meals.length - n; toast(k ? `${k} ${k === 1 ? 'meal' : 'meals'} brought over from last week.` : 'Those days have already gone by.', k ? back : null); });
    on(el, 'click', '.fd-tier', b => openCell(...b.dataset.cell.split('|'))); on(el, 'click', '.fd-dish', b => openDish(b.dataset.k)); on(el, 'click', '[data-new]', () => editDish(null)); on(el, 'click', '[data-starters]', starters);
    on(el, 'change', '[name=fdshow]', i => { show = i.value; page.update(el); }); on(el, 'click', '[data-usual]', editUsual); on(el, 'click', '[data-share]', shareList); on(el, 'click', '[data-toss]', b => toss(b, b.dataset.toss));
    on(el, 'click', '.fd-list li .tick', b => { const id = b.closest('li').dataset.k; commit(S => { const x = S.buy.find(y => y.id === id); x.done = x.done ? null : T(); }); if (!buyList(S_(), T()).some(g => g.items.some(x => !x.done))) toast('That’s everything. Home now.'); });
    on(el, 'click', '.fd-list li .txt', b => { const x = S_().buy.find(y => y.id === b.closest('li').dataset.k); sheet('On the list', `<form>${field('What to buy', `<input name="t" value="${esc(x.text)}" maxlength="80" autocomplete="off" required>`)}<footer><button type="button" class="btn quiet" data-del>I have it</button><button class="btn main">Save</button></footer></form>`, s => { const f = $('form', s); f.onsubmit = e => { e.preventDefault(); const t = f.elements.t.value.trim(); if (!t) return; const back = commit(S => S.buy.find(y => y.id === x.id).text = t); closeSheet(); toast('Saved.', back); }; $('[data-del]', s).onclick = () => { const back = commit(S => S.buy = S.buy.filter(y => y.id !== x.id)); closeSheet(); toast(`${x.text} is off the list.`, back); }; }); });
    $('.fd-list .new', el).onsubmit = e => { e.preventDefault(); const i = e.target.t, l = setItems(i.value); if (!l.length) return i.focus(); const fresh = l.filter(t => !openBuy(S_(), t)); i.value = ''; if (fresh.length) commit(S => S.buy.push(...fresh.map(text => ({ id: uid(), text, done: null })))); if (fresh.length < l.length) toast('Already on the list.'); i.focus(); };
  },
  // On a tablet the week is wider than the screen, so it opens at today.
  arrive(el) { const r = $('.fd-row', el), li = $('.is', r); if (li) r.scrollLeft = li.offsetLeft - r.offsetLeft - 28; },
  update(el) {
    const S = S_(), t = T(), days = Array.from({ length: 7 }, (_, i) => add(from, i)), here = weekStart(t) === from, k = Math.round(diff(weekStart(t), from) / 7), tonight = mealsAt(S, t, 'pm'), left = S.buy.filter(b => !b.done).length;
    setText($('.sum.big', el), [tonight.length ? `Dinner tonight: ${names(tonight)}.` : S.meals.length ? 'Nothing planned for dinner yet.' : 'What shall we eat this week?', left ? `${left} ${left === 1 ? 'thing' : 'things'} to buy.` : ''].filter(Boolean).join(' '));
    setText($('#fd-w', el), here ? 'Meals this week' : k === 1 ? 'Meals next week' : k === -1 ? 'Meals last week' : 'Meals that week'); setText($('.fd-span', el), `${short(from)} to ${short(days[6])}`); $('[data-now]', el).hidden = here; $('[data-same]', el).hidden = weekMeals(S, from).length > 0 || !weekMeals(S, add(from, -7)).length || days[6] < t;
    const strip = $('.fd-days', el), at = days.includes(pick) ? pick : days[0]; strip.innerHTML = days.map(d => `<button role="tab" data-day="${d}" aria-selected="${d === at}" class="${d === t ? 'is' : ''}" aria-label="${long(d)}">${weekday(d).slice(0, 1)}<b>${+d.slice(8)}</b><i class="${S.meals.some(m => m.date === d) ? 'on' : ''}"></i></button>`).join('');
    keyed($('.fd-row', el), days.map((d, i) => ({ d, i })), x => x.i, () => `<li><h3></h3><div class="fd-tiffin">${HANDLE}${SLOTS.map(([s]) => `<button class="fd-tier" data-s="${s}"><small>${slotName(s)}</small><span></span></button>`).join('')}</div></li>`, (li, { d }) => {
      li.className = `${d === t ? 'is' : ''} ${d < t ? 'fd-gone' : ''} ${d === at ? 'at' : ''}`; $('h3', li).innerHTML = `${weekday(d).slice(0, 3)} <b>${+d.slice(8)}</b>`;
      for (const b of $$('.fd-tier', li)) { const l = mealsAt(S, d, b.dataset.s), n = names(l); b.dataset.cell = `${d}|${b.dataset.s}`; b.className = `fd-tier ${l.length ? `full ${toneOf(mealName(S, l[0]))}` : ''} ${n.length > 26 ? 'long' : ''}`; const s = $('span', b), h = n ? esc(n) : icon('add'); if (s.dataset.h !== h) { s.dataset.h = h; s.innerHTML = h; } b.setAttribute('aria-label', `${weekday(d)} ${slotName(b.dataset.s).toLowerCase()}, ${n || 'nothing planned. Add something'}`); }
    });
    const D = S.dishes.filter(d => show === 'all' || d.slots.includes(show)).sort((a, b) => a.name.localeCompare(b.name)), any = S.dishes.length > 0; keyed($('.fd-dishes ul', el), D, d => d.id, () => '<li><button class="fd-dish"><i></i><b></b><small></small></button></li>', (li, d) => { const b = $('.fd-dish', li); b.dataset.k = d.id; b.className = `fd-dish ${toneOf(d.name)}`; const h = dishArt(d.name), i = $('i', b); if (i.dataset.h !== h) { i.dataset.h = h; i.innerHTML = h; } setText($('b', b), d.name); const next = S.meals.filter(m => m.dish === d.id && m.date >= t).sort((a, z) => a.date.localeCompare(z.date))[0]; setText($('small', b), next ? near(next.date, t).replace(/^./, c => c.toUpperCase()) : ''); });
    $('.fd-dishes .seg', el).hidden = !any; $('.fd-more', el).hidden = !any; $('.fd-tip', el).hidden = !D.length; setText($('.fd-tip', el), matchMedia('(pointer: coarse)').matches ? 'Hold one and carry it up to a day, or tap it.' : 'Drag one up to a day, or click it.'); $('.fd-bare', el).hidden = D.length > 0; setText($('.fd-bare p', el), any ? `No ${slotName(show).toLowerCase()} dishes yet.` : 'The dishes you cook live here. Drag one onto a day, and what it needs goes to your groceries.'); $('.fd-bare button', el).hidden = any;
    const G = buyList(S, t), n = G.reduce((a, g) => a + g.items.length, 0); setText($('.fd-list .left', el), !n ? 'Nothing to buy. Lovely.' : !left ? 'All bought.' : `${left} left to buy.`); $('[data-share]', el).hidden = !left;
    keyed($('.fd-aisles', el), G, g => g.id, g => `<section><h3>${g.name}</h3><ul></ul></section>`, (s, g) => keyed($('ul', s), g.items, b => b.id, () => `<li class="task"><button class="tick">${icon('tick')}</button><button class="txt"><span></span><small></small></button></li>`, (li, b) => { li.classList.toggle('done', !!b.done); const k = $('.tick', li); k.setAttribute('aria-pressed', !!b.done); k.setAttribute('aria-label', `Bought: ${b.text}`); setText($('.txt span', li), b.text); setText($('.txt small', li), b.done ? '' : forWhat(S, b, t)); }));
    keyed($('.fd-usual ul', el), S.usual, x => x, x => `<li><button data-toss="${esc(x)}" class="${toneOf(x)}">${thingArt(x)}<span>${esc(x)}</span></button></li>`, (li, x) => $('button', li).setAttribute('aria-pressed', !!openBuy(S, x)));
  },
};
