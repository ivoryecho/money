// The pinboard: sticky notes, and tasks pinned beside them. Ticking a task here ticks it everywhere.
import { store, commit, today, uid } from './store.js';
import { board, keyOf, arrange, TONES } from './notes.js';
import { near, short } from './dates.js';
import { icon, mark } from './ink.js';
import { flipTask } from './plan.js';
import { editTask } from './forms.js';
import { $, $$, esc, on, calm, keyed, setText, seg, sheet, closeSheet, toast, field, toggle } from './ui.js';
let tab = 'pins', who = 'all', far = false, tone = 'straw', quiet = false;
const S_ = () => store.S, tones = (name, val) => `<div class="pb-tones" role="radiogroup" aria-label="Colour">${TONES.map(([k, n]) => `<label class="t-${k}" title="${n}"><input type="radio" name="${name}" value="${k}" aria-label="${n}" ${k === val ? 'checked' : ''}></label>`).join('')}</div>`;
export const html = () => `<div class="pb" hidden><div class="pb-bar">${seg('pbtab', [['pins', 'Pinned'], ['all', 'All'], ['done', 'Completed']], tab)}${seg('pbwho', [['all', 'Both'], ['home', 'Personal'], ['work', 'Work']], who)}</div>
  <div class="pb-board"><form class="pb-pad"><textarea name="t" rows="3" maxlength="400" placeholder="Write a sticky note" aria-label="Write a sticky note"></textarea><footer>${tones('padtone', tone)}<button class="btn main">Stick it</button></footer></form><ul class="pb-notes"></ul><p class="pb-none"></p></div><p class="pb-later"><button class="link" data-far></button></p></div>`;
const seen = () => board(S_(), tab, who, today(), far);
export const sum = () => { const k = board(S_(), 'pins', 'all', today()).list.length; return k ? `${k} ${k === 1 ? 'thing' : 'things'} pinned where you can see ${k === 1 ? 'it' : 'them'}.` : 'Pin what you don’t want to lose sight of.'; };
const tilt = id => { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 997; return (h % 25 - 12) / 10; };
const draw = () => `<li><button class="pb-pin" aria-pressed="false">${icon('pin')}</button><button class="pb-txt"><b></b><small></small></button><footer><span></span><button class="tick" aria-pressed="false">${icon('tick')}</button></footer></li>`;
function paint(li, x) {
  const T = today(); li.className = `pb-note t-${x.tone || 'straw'} ${x.done ? 'done' : ''} ${li.classList.contains('new') ? 'new' : ''}`; li.style.setProperty('--tilt', `${tilt(x.id)}deg`); setText($('b', li), x.text); setText($('small', li), x.note);
  const late = !x.done && x.date && x.date < T, w = x.done ? `Done ${near(x.done, T)}` : x.date ? (late ? `Was for ${near(x.date, T)}` : near(x.date, T).replace(/^./, c => c.toUpperCase()) + (/^\d/.test(near(x.date, T)) || x.date === T ? '' : `, ${short(x.date)}`)) : x.cal === 'work' ? 'Work' : 'Personal', h = `${mark(x.cal)}${w}`, f = $('footer span', li); if (f.dataset.h !== h) { f.dataset.h = h; f.innerHTML = h; } f.classList.toggle('late', !!late);
  const p = $('.pb-pin', li); p.setAttribute('aria-pressed', x.pin); p.setAttribute('aria-label', `${x.pin ? 'Unpin' : 'Pin'} ${x.text}`); p.hidden = !!x.done; const t = $('.tick', li); t.setAttribute('aria-pressed', x.done ? true : x.made ? 'mixed' : false); t.setAttribute('aria-label', `Done: ${x.text}`);
}
function edit(id) {
  const s = S_().stickies.find(x => x.id === id), cap = s.text.split('\n')[0];
  sheet('Sticky note', `<form>${field('What it says', `<textarea name="t" rows="4" maxlength="400" required>${esc(s.text)}</textarea>`)}<fieldset><legend>Colour</legend>${tones('tone', s.tone)}</fieldset>${seg('cal', [['home', 'Personal'], ['work', 'Work']], s.cal)}${s.done ? '' : toggle('pin', 'Pinned', s.pin)}${s.done ? '' : `<div>${toggle('task', 'Make it a task on my lists', false)}<div data-day hidden>${field('Day', `<input type="date" name="date" value="${today()}">`)}</div></div>`}<footer><button type="button" class="btn quiet" data-del>Delete</button><button class="btn main">Save</button></footer></form>`, el => {
    const f = $('form', el), E = f.elements; if (E.task) E.task.onchange = () => $('[data-day]', f).hidden = !E.task.checked;
    $('[data-del]', f).onclick = () => { const back = commit(S => S.stickies = S.stickies.filter(x => x.id !== id)); closeSheet(); toast('Taken down.', back); };
    f.onsubmit = e => { e.preventDefault(); const text = E.t.value.trim(); if (!text) return; const cal = E.cal.value, pin = E.pin ? E.pin.checked : s.pin;
      if (E.task?.checked) { if (cal === 'work' && !E.date.value) return toast('Pick a day for a work task.'); const [first, ...more] = text.split('\n'), back = commit(S => { S.stickies = S.stickies.filter(x => x.id !== id); S.board = S.board.map(k => k === `s:${id}` ? `t:${id}` : k); S.tasks.push({ id, text: first, memo: more.join(' ').trim(), cal, date: E.date.value || null, mine: cal === 'home' && !E.date.value, pinned: pin, done: null, top: false, pri: 0, ord: Math.max(0, ...S.tasks.map(t => t.ord)) + 1 }); }); closeSheet(); return toast(`${first.slice(0, 40)}. It’s a task now.`, back); }
      const back = commit(S => Object.assign(S.stickies.find(x => x.id === id), { text, tone: E.tone.value, cal, pin })); closeSheet(); toast(`${cap.slice(0, 40)}. Saved.`, back); };
  });
}
export function mount(el) {
  const ul = $('.pb-notes', el), pad = $('.pb-pad', el), item = li => { const [kind, id] = [li.dataset.k[0], li.dataset.k.slice(2)]; return { kind, id }; }, get = (S, x) => (x.kind === 's' ? S.stickies : S.tasks).find(y => y.id === x.id);
  el.addEventListener('change', e => { const n = e.target.name; if (n === 'pbtab') tab = e.target.value; else if (n === 'pbwho') who = e.target.value; else if (n === 'padtone') { tone = e.target.value; return pad.className = `pb-pad t-${tone}`; } else return; update(el); });
  pad.classList.add(`t-${tone}`); pad.t.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); pad.requestSubmit(); } });
  pad.onsubmit = e => { e.preventDefault(); const text = pad.t.value.trim(); if (!text) return pad.t.focus(); if (tab === 'done') { tab = 'pins'; $('[name=pbtab][value=pins]', el).checked = true; } pad.t.value = ''; const id = uid(); commit(S => { S.stickies.push({ id, text, tone, cal: who === 'work' ? 'work' : 'home', pin: true, done: null, at: Date.now() }); S.board.unshift(`s:${id}`); }); };
  on(el, 'click', '[data-far]', () => { far = !far; update(el); });
  on(ul, 'click', '.pb-pin', b => { const x = item(b.closest('li')); let is; const back = commit(S => { const y = get(S, x); is = x.kind === 's' ? y.pin = !y.pin : y.pinned = !y.pinned; }); toast(is ? 'Pinned.' : 'Unpinned. It’s still under All.', back); });
  on(ul, 'click', '.pb-txt', b => { if (quiet) return; const x = item(b.closest('li')); x.kind === 's' ? edit(x.id) : editTask(x.id); });
  on(ul, 'click', '.tick', async b => { const li = b.closest('li'), x = item(li), y = get(S_(), x), goes = !y.done && !(y.make && !y.made); if (li.dataset.going) return;
    if (goes) { li.dataset.going = 1; b.setAttribute('aria-pressed', true); li.classList.add('done'); if (!calm()) await li.animate([{ transform: 'none', opacity: 1 }, { transform: 'none', opacity: 1, offset: .4 }, { transform: 'translateY(70px) rotate(9deg)', opacity: 0 }], { duration: 560, easing: 'cubic-bezier(.4,0,.8,.6)' }).finished.catch(() => {}); delete li.dataset.going; }
    if (x.kind === 't') { const text = y.text; flipTask(x.id); if (goes && !y.make && !y.makes) toast(`${text.slice(0, 40)}. Done.`, () => flipTask(x.id)); return; } const back = commit(S => { const s = get(S, x); s.done = s.done ? null : today(); }); toast(goes ? 'Done. It’s under Completed.' : 'Back on the board.', back); });
  drag(ul, el);
}
// Pick a note up and set it down somewhere else. With a finger, hold it for a moment first, so the page still scrolls.
function drag(ul, el) {
  let h = null; const stop = e => { if (h?.up) e.preventDefault(); }; ul.addEventListener('touchmove', stop, { passive: false }); ul.addEventListener('contextmenu', e => { if (h) e.preventDefault(); });
  ul.addEventListener('pointerdown', e => {
    const li = e.target.closest('.pb-note'); if (!li || h || e.button || tab === 'done' || e.target.closest('.tick, .pb-pin')) return; const x0 = e.clientX, y0 = e.clientY; let timer, moved = false, px = x0, py = y0; h = { up: false };
    const base = () => { li.style.transform = 'none'; const r = li.getBoundingClientRect(); li.style.transform = ''; return r; }, r0 = li.getBoundingClientRect(), gx = x0 - r0.left, gy = y0 - r0.top;
    const place = () => { const r = base(); li.style.transform = `translate(${px - gx - r.left}px, ${py - gy - r.top}px) rotate(2deg) scale(1.03)`; }, lift = () => { h.up = true; quiet = true; li.setPointerCapture(e.pointerId); li.classList.add('held'); place(); };
    if (e.pointerType !== 'mouse') timer = setTimeout(lift, 260);
    const move = m => { px = m.clientX; py = m.clientY; const far = Math.hypot(px - x0, py - y0) > 6; if (!h.up) { if (!far) return; if (e.pointerType === 'mouse') lift(); else return end(); } moved ||= far; place();
      const others = $$('.pb-note', ul).filter(x => x !== li), best = others.map(o => { const r = { l: ul.offsetLeft + o.offsetLeft, t: ul.offsetTop + o.offsetTop, w: o.offsetWidth, h: o.offsetHeight }, b = ul.getBoundingClientRect(), X = px - b.left, Y = py - b.top; return { o, over: X > r.l - ul.offsetLeft && X < r.l - ul.offsetLeft + r.w && Y > r.t - ul.offsetTop && Y < r.t - ul.offsetTop + r.h }; }).find(x => x.over); if (!best) return;
      const was = new Map(others.map(o => [o, [o.offsetLeft, o.offsetTop]])), kids = [...ul.children]; kids.indexOf(li) < kids.indexOf(best.o) ? best.o.after(li) : best.o.before(li); place();
      if (!calm()) for (const [o, [l, t]] of was) { const dx = l - o.offsetLeft, dy = t - o.offsetTop; if (dx || dy) o.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.25,1)' }); } };
    const end = () => { clearTimeout(timer); removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); const up = h?.up; h = null; if (!up) return; li.classList.remove('held'); li.style.transform = ''; setTimeout(() => quiet = false, 60); if (moved) { const keys = $$('.pb-note', ul).map(x => x.dataset.k); commit(S => arrange(S, keys)); } };
    addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  });
  // The same with the keyboard: Alt and an arrow.
  ul.addEventListener('keydown', e => { const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key], li = e.target.closest('.pb-note'); if (!by || !e.altKey || !li || tab === 'done') return; e.preventDefault(); const keys = $$('.pb-note', ul).map(x => x.dataset.k), i = keys.indexOf(li.dataset.k), j = i + by; if (j < 0 || j >= keys.length) return; [keys[i], keys[j]] = [keys[j], keys[i]]; commit(S => arrange(S, keys)); $('.pb-txt', ul.children[j]).focus(); });
}
export function update(el) {
  const { list, later } = seen(), ul = $('.pb-notes', el); keyed(ul, list, keyOf, draw, paint);
  const none = $('.pb-none', el); none.hidden = list.length > 0; setText(none, tab === 'done' ? 'Nothing finished yet. No hurry.' : tab === 'pins' ? 'Nothing pinned. Write a note, or pin a task from All.' : 'All clear.');
  const b = $('[data-far]', el); b.parentNode.hidden = tab !== 'all' || !later && !far; setText(b, far ? 'Hide what is more than two weeks away' : `Show ${later} more, further away`);
}
