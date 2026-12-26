// Quick add: type normally, one thought per line. It says where each went, with an undo.
import { store, commit, today, uid, openDay } from './store.js';
import { parse, describe } from './parse.js';
import { writeDown, joined, last, guess } from './purse.js';
import { flipDay, setCare, needed, again, cycle, drink } from './logic.js';
import { fitOf, setFit } from './fit.js';
import { newBook, setState } from './shelf.js';
import { newTitle, planFor, start, watched } from './screen.js';
import { newGoal, newWish } from './aims.js';
import { ahead, open, usual } from './trips.js';
import { newTopic, newStudy } from './study.js';
import { plan, unplan, planOut, newThing } from './food.js';
import { near, nowMin } from './dates.js';
import { icon } from './ink.js';
import { $, $$, esc, on, sheet } from './ui.js';
const read = line => { const p = parse(line, store.S, today()); return p?.to === 'task' && !p.sure && guess(line) || p; };
const without = (key, ids) => S => S[key] = S[key].filter(x => !ids.includes(x.id));

// Do it, and hand back exactly how to take only this one thing back.
function put(p) {
  const T = today(), D = S => openDay(S, T);
  if (p.to === 'water' || p.to === 'drink') { const s = { id: p.id || 'w', name: p.name || 'Water', ml: p.ml, water: p.to === 'water' }, at = Math.floor(nowMin()); commit(S => drink(D(S), s, at)); return S => { const d = D(S), i = (d.sips || []).findLastIndex(x => x.id === s.id && x.at === at && x.ml === s.ml); if (i < 0) return; d.sips = d.sips.filter((_, k) => k !== i); if (s.water) d.water = Math.max(0, d.water - s.ml); }; }
  if (p.to === 'sleep') { const was = openDay(store.S, T).sleep; commit(S => D(S).sleep = p.min); return S => D(S).sleep = was; }
  if (p.to === 'note') { const id = uid(); commit(S => S.notes.push({ id, sec: p.sec || S.secs[0].id, title: '', text: p.text, date: T, at: Date.now(), pin: false })); return without('notes', [id]); }
  if (p.to === 'sticky') { const id = uid(); commit(S => { S.stickies.push({ id, text: p.text, tone: 'straw', cal: 'home', pin: true, done: null, at: Date.now() }); S.board.unshift(`s:${id}`); }); return without('stickies', [id]); }
  if (p.to === 'book') { const id = p.id || uid(), was = p.id && JSON.stringify(store.S.books.find(b => b.id === id)); commit(S => { const b = S.books.find(b => b.id === id); b ? setState(b, p.state, T) : S.books.push(newBook(id, { title: p.title, by: p.by, state: p.state }, T)); }); return S => { const i = S.books.findIndex(b => b.id === id); if (i < 0) return; if (was) { const o = JSON.parse(was); Object.assign(S.books[i], { state: o.state, began: o.began, ended: o.ended }); } else S.books.splice(i, 1); }; }
  if (p.to === 'line') { const id = uid(), of = S => S.books.find(b => b.id === p.id); commit(S => of(S).quotes.push({ id, text: p.text, at: Date.now() })); return S => { const b = of(S); if (b) b.quotes = b.quotes.filter(q => q.id !== id); }; }
  if (p.to === 'watch') {
    const id = p.id || uid(), old = p.id && JSON.stringify(store.S.shows.find(x => x.id === id)), evs = new Set(store.S.events.map(e => e.id)), gone = old && store.S.events.find(e => e.id === JSON.parse(old).ev), keep = gone && JSON.stringify(gone);
    commit(S => { let x = S.shows.find(x => x.id === id); if (!x) S.shows.push(x = newTitle(id, { title: p.title, kind: p.kind })); if (p.do === 'start') start(S, x, T); else if (p.do === 'ep') watched(S, x, p.ep, T, uid); else if (p.date && p.rel && x.kind === 'film') x.out = p.date; else if (p.date) planFor(S, x, p.date, uid); }); const made = store.S.events.filter(e => !evs.has(e.id)).map(e => e.id);
    return S => { S.events = S.events.filter(e => !made.includes(e.id)); if (keep && !S.events.some(e => e.id === gone.id)) S.events.push(JSON.parse(keep)); const i = S.shows.findIndex(x => x.id === id); if (i >= 0) old ? S.shows[i] = JSON.parse(old) : S.shows.splice(i, 1); };
  }
  if (p.to === 'pack') { const e = ahead(store.S, T)[0], ids = p.items.map(uid); if (e) { commit(S => { const t = open(S, e.id); t.from ||= e.date; t.pack.push(...p.items.map((t, i) => ({ id: ids[i], g: 'Bag', t, done: false }))); }); return S => { const t = S.trips.find(t => t.id === e.id); if (t) t.pack = t.pack.filter(x => !ids.includes(x.id)); }; } commit(S => S.packs = [...usual(S), ...p.items.map(t => ({ g: 'Bag', t }))]); return S => S.packs = S.packs.filter(x => !(x.g === 'Bag' && p.items.includes(x.t))); }
  if (p.to === 'goal') { const id = uid(); commit(S => S.goals.push(newGoal(id, { title: p.title, due: p.date }))); return without('goals', [id]); }
  if (p.to === 'wish') { const id = uid(); commit(S => S.wishes.push(newWish(id, { title: p.title, cost: p.cost }))); return without('wishes', [id]); }
  if (p.to === 'learn') { const id = uid(), sid = uid(); commit(S => { S.learn.push(newTopic(id, { title: p.title, shelf: p.shelf })); if (p.date) S.study.push(newStudy(sid, { topic: id, date: p.date })); }); return S => { without('learn', [id])(S); without('study', [sid])(S); }; }
  if (p.to === 'study') { const id = uid(); commit(S => S.study.push(newStudy(id, { kind: p.kind, topic: p.topic, text: p.text, date: p.date, start: p.start }))); return without('study', [id]); }
  if (p.to === 'fit') { const d = p.date || T, was = fitOf(store.S, d)[p.key]; commit(S => setFit(S, d, p.key, p.val)); return S => setFit(S, d, p.key, was); }
  if (p.to === 'move') { const id = uid(); commit(S => S.moves.push({ id, kind: p.kind, min: p.min, date: p.date || T, ...(p.km ? { km: p.km } : {}) })); return without('moves', [id]); }
  if (p.to === 'pill' && store.S.pills.find(x => x.id === p.id)?.how === 'need') { const at = Math.floor(nowMin()); commit(S => D(S).took = [...(D(S).took || []), { id: p.id, name: p.title, at }]); return S => { const d = D(S), i = (d.took || []).findLastIndex(x => x.id === p.id && x.at === at); d.took = (d.took || []).filter((_, k) => k !== i); }; }
  if (p.to === 'pill') { const was = openDay(store.S, T).pills[p.id]; commit(S => D(S).pills[p.id] ??= Math.floor(nowMin())); return S => { if (was == null) delete D(S).pills[p.id]; }; }
  if (p.to === 'habit') { const had = openDay(store.S, T).habits.includes(p.id); commit(S => { if (!had) D(S).habits.push(p.id); }); return S => { if (!had) D(S).habits = D(S).habits.filter(x => x !== p.id); }; }
  if (p.to === 'hair') { const d = p.date || T, had = store.S.hair.log.includes(d); commit(S => { if (!had) S.hair.log = [...S.hair.log, d].sort(); }); return S => { if (!had) S.hair.log = S.hair.log.filter(x => x !== d); }; }
  if (p.to === 'iron' || p.to === 'serum') { const k = p.to, d = p.date || T, had = store.S.hair[k].includes(d); if (!had) commit(S => S.hair[k] = flipDay(S.hair[k], d)); return S => { if (!had) S.hair[k] = S.hair[k].filter(x => x !== d); }; }
  if (p.to === 'parlour') { const d = p.date || T, fresh = p.kinds.filter(k => !store.S.parlour[k].includes(d)); commit(S => fresh.forEach(k => S.parlour[k] = flipDay(S.parlour[k], d))); return S => fresh.forEach(k => S.parlour[k] = S.parlour[k].filter(x => x !== d)); }
  if (p.to === 'again') { const s = store.S.care[p.part].find(x => x.id === p.id); commit(S => again(S, D(S), s, 1, p.part, T)); return S => again(S, D(S), s, -1, p.part, T); }
  if (p.to === 'period') { const d = p.date || T, id = uid(), was = JSON.stringify(store.S.period); commit(S => { const c = cycle(S, d); if (p.end) { if (c.last && !c.last.end) c.last.end = d; } else if (!c.on && !S.period.some(x => x.start <= d && (x.end || x.start) >= d)) S.period.push({ id, start: d, end: null }); }); return S => S.period = JSON.parse(was); }
  if (p.to === 'care') { const was = store.S.days[T]?.care?.[p.part]?.ids || []; commit(S => setCare(D(S), S.care[p.part], p.part, [...new Set([...was, ...needed(S.care[p.part], D(S), T).map(s => s.id)])], T)); return S => setCare(D(S), S.care[p.part], p.part, was, T); }
  if (p.to === 'buy') { const add = p.items.map(text => ({ id: uid(), text, done: null, ...(p.date ? { date: p.date } : {}) })); commit(S => S.buy.push(...add)); return without('buy', add.map(x => x.id)); }
  if (p.to === 'meal') { let id; commit(S => { id = plan(S, p, T, uid).meal.id; }); return S => unplan(S, id); }
  if (p.to === 'out') { let id; commit(S => { id = planOut(S, p, T, nowMin(), uid).id; }); return S => unplan(S, id); }
  if (p.to === 'shop') { const id = uid(); commit(S => S.shop.push(newThing(id, { text: p.text, kind: p.kind || 'home', price: p.price || null, by: p.by || null }, T))); return without('shop', [id]); }
  const id = uid();
  if (p.to === 'money') { const back = writeDown({ title: p.title, amt: p.amt, date: p.date || T }); return Object.assign(() => {}, { back }); }
  if (p.to === 'card') { commit(S => S.pins.push({ id, type: p.type, date: p.date, text: p.title, ...(p.type === 'parcel' ? { from: p.from, courier: p.courier || '', state: 0 } : { items: p.items.map(t => ({ t, done: false })) }) })); return without('pins', [id]); }
  if (p.to === 'event') { commit(S => S.events.push({ id, title: p.title, date: p.date || T, until: p.until || null, start: p.start, end: p.end, cal: p.cal, job: p.job, place: '', note: p.note || '', look: p.look || '', seen: !!p.seen, travel: 0, count: !!p.count, yearly: !!p.yearly, made: T })); return without('events', [id]); }
  commit(S => S.tasks.push({ id, text: p.text, cal: p.cal, job: p.job, project: p.project || null, date: p.date, mine: !!p.mine, done: null, top: false, pri: p.pri || 0, ord: Math.max(0, ...S.tasks.map(t => t.ord)) + 1 })); return without('tasks', [id]);
}
const undoIt = f => f.back ? f.back() : commit(f); // Money keeps its own book, so it takes things back itself
const CHOICE = [['task', 'Tasks'], ['buy', 'Groceries'], ['shop', 'Shopping'], ['event', 'Calendar'], ['note', 'Notebook']];
function results(ul, text) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  for (const line of lines) {
    const p = read(line); if (!p) continue; let back = put(p), cur = p; const li = document.createElement('li'); ul.prepend(li);
    const draw = ask => { const opts = [...(p.amt ? [['money', 'Money']] : []), ...CHOICE]; li.innerHTML = `<div><b>${esc(line)}</b><span>${esc(cur.to === 'money' && joined() ? `Money, ₹${cur.amt.toLocaleString('en-IN')}. ${last()}${cur.date > today() ? `. On the Calendar for ${near(cur.date, today())}` : ''}` : describe(cur, store.S, today()))}</span></div><button class="link" data-undo>Undo</button>${ask ? `<p>Not sure about this one. Is it right?</p><div class="chips">${opts.map(([k, l]) => `<button class="btn" data-to="${k}" aria-pressed="${k === cur.to}">${l}</button>`).join('')}</div>` : ''}`; };
    draw(!p.sure);
    li.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
      if ('undo' in b.dataset) { undoIt(back); li.innerHTML = `<div><b class="off">${esc(line)}</b><span>Taken back</span></div>`; }
      else { const to = b.dataset.to; if (to !== cur.to) { undoIt(back); cur = { ...p, to, ...(to === 'buy' ? { items: [p.text] } : {}) }; back = put(cur); } draw(false); } });
  }
  return lines.length;
}
const hint = (out, v) => { const ls = v.split('\n').map(x => x.trim()).filter(Boolean), p = ls.length ? read(ls.at(-1)) : null; out.textContent = p ? (p.sure ? describe(p, store.S, today()) : `${describe(p, store.S, today())}? I’ll check with you.`) : ''; };

export const bar = () => `<form class="quick" role="search"><textarea rows="1" placeholder="Type anything. Dentist tue 4pm" aria-label="Quick add" autocomplete="off" enterkeyhint="done"></textarea><button class="round go" aria-label="Add">${icon('add')}</button><div class="drop" hidden><p class="hint" aria-live="polite"></p><ul class="went"></ul><footer><span>Shift and Enter for a new line</span><button type="button" class="link" data-empty>Empty my head</button></footer></div></form>`;
export function mountBar(root) {
  const f = $('.quick', root), t = $('textarea', f), drop = $('.drop', f), ul = $('.went', f);
  const grow = () => { t.style.height = 'auto'; t.style.height = Math.min(160, t.scrollHeight) + 'px'; hint($('.hint', f), t.value); };
  t.onfocus = () => drop.hidden = false; t.oninput = grow;
  t.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); f.requestSubmit(); } if (e.key === 'Escape') { t.blur(); drop.hidden = true; } };
  f.onsubmit = e => { e.preventDefault(); if (results(ul, t.value)) { t.value = ''; grow(); } drop.hidden = false; t.focus(); };
  $('[data-empty]', f).onclick = () => { const v = t.value; t.value = ''; grow(); drop.hidden = true; ul.innerHTML = ''; empty(v); };
  addEventListener('pointerdown', e => { if (!drop.hidden && !f.contains(e.target)) { drop.hidden = true; ul.innerHTML = ''; } });
  f.addEventListener('focusout', () => setTimeout(() => { if (!f.contains(document.activeElement) && document.activeElement !== document.body) { drop.hidden = true; ul.innerHTML = ''; } }, 0));
}
export function empty(v = '') {
  sheet('Add anything', `<form class="dump"><textarea id="dump" rows="4" placeholder="Dentist tue 4pm&#10;Milk&#10;Coffee 250" aria-label="One thought per line" autocomplete="off">${esc(v)}</textarea><p class="hint" aria-live="polite"></p><footer><span class="note">One thought per line</span><button class="btn main">Add</button></footer></form><ul class="went"></ul>`, el => {
    const f = $('form', el), t = $('textarea', f); t.focus(); t.setSelectionRange(v.length, v.length); t.oninput = () => hint($('.hint', f), t.value); hint($('.hint', f), v);
    t.onkeydown = e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); f.requestSubmit(); } };
    f.onsubmit = e => { e.preventDefault(); if (results($('.went', el), t.value)) { t.value = ''; hint($('.hint', f), ''); } t.focus(); };
  });
}
