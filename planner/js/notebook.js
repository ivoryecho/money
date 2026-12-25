// The Notebook: an open book of notes, and the pinboard beside it.
import { store, commit, tidy, today, uid } from './store.js';
import { findNotes, headOf, restOf, blankNote, setSecs } from './notes.js';
import { short, long } from './dates.js';
import { icon, svg } from './ink.js';
import * as pins from './pinboard.js';
import { mine } from './plan.js';
import { $, $$, esc, on, calm, keyed, setText, seg, sheet, closeSheet, toast, hideToast, sortable } from './ui.js';
const ring = '<svg viewBox="0 0 46 18" aria-hidden="true"><circle class="hole" cx="7" cy="11" r="4"/><circle class="hole" cx="39" cy="11" r="4"/><path class="wire" d="M7 11Q9 1.500 23 1.500T39 11"/><path class="shine" d="M12 5Q16 3 23 3"/></svg>', rings = `<div class="nb-spine" aria-hidden="true">${ring.repeat(13)}</div>`;
const tea = () => svg(120, 96, '<path class="paper" d="M24 44H86Q86 80 66 82H44Q24 80 24 44z"/><path d="M86 50q16-3 15 9-1 12-20 11M18 88q37 5 74 0"/><path class="hair" d="M29 51q26 4 52 0M44 34q-6-7 0-13t0-13M58 34q-6-7 0-13t0-13M70 34q-5-6 0-11"/>');
const S_ = () => store.S, phone = () => matchMedia('(max-width: 859px)').matches;
let sec = null, open = null, q = '', saveT, dirty = null, reading = false;
const list = () => findNotes(S_(), sec, q), note = id => S_().notes.find(n => n.id === id);
const mark = s => { const w = q.trim().split(/\s+/).filter(Boolean); let h = esc(s); if (w.length) h = h.replace(new RegExp(`(${w.map(x => esc(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![^&]*;)`, 'gi'), '<mark>$1</mark>'); return h; };
// While searching, the line shown is the one with the word in it.
const peek = n => { const w = q.toLowerCase().split(/\s+/).filter(Boolean); if (w.length) { const l = n.text.split('\n').find(x => w.some(k => x.toLowerCase().includes(k))); if (l) { const i = Math.max(0, l.toLowerCase().indexOf(w.find(k => l.toLowerCase().includes(k))) - 30); return (i ? '…' : '') + l.slice(i, i + 160); } } return restOf(n); };
const saved = n => n.date === today() ? 'Today' : n.date.slice(0, 4) === today().slice(0, 4) ? long(n.date) : `${long(n.date)} ${n.date.slice(0, 4)}`;

/* Writing is saved as you type, quietly. A page left empty is not kept. */
function keep() { clearTimeout(saveT); if (!dirty) return; const { id, title, text } = dirty; dirty = null; hideToast(); tidy(S => { const n = S.notes.find(x => x.id === id); if (!n) return false; n.title = title; n.text = text; n.at = Date.now(); return true; }); }
function leave() { keep(); const n = open && note(open); if (n && blankNote(n)) tidy(S => { S.notes = S.notes.filter(x => x.id !== n.id); return true; }); }
function turn(el, back) {
  if (calm() || !el.offsetParent) return; const p = $('.nb-right', el), leaf = document.createElement('i'); leaf.className = 'nb-leaf'; p.append(leaf);
  leaf.animate(back ? [{ transform: 'rotateY(-178deg)' }, { transform: 'none', opacity: 1, offset: .92 }, { transform: 'none', opacity: 0 }] : [{ transform: 'none' }, { transform: 'rotateY(-178deg)' }], { duration: 420, easing: 'cubic-bezier(.45,.05,.3,1)' }).onfinish = () => leaf.remove();
}
function show(el, id, focus) {
  const l = list().map(n => n.id), a = l.indexOf(open), b = l.indexOf(id), moved = id !== open; if (moved) leave(); open = id; reading = !!id; page.update(el); if (moved && id) turn(el, a >= 0 && b < a); if (phone()) scrollTo({ top: $('.nb-book', el).getBoundingClientRect().top + scrollY - 14 }); if (focus) $(focus === true ? '.nb-title' : focus, el).focus({ preventScroll: phone() });
}
function fresh(el, text = '') { const id = uid(); keep(); q = ''; $('.nb-find input', el).value = ''; leave(); open = null; commit(S => S.notes.push({ id, sec: sec || S.secs[0].id, title: '', text, date: today(), at: Date.now(), pin: false })); show(el, id, true); }
function grow(t) { t.style.height = 'auto'; t.style.height = `${Math.max(Math.ceil(t.scrollHeight / 32) * 32, 320)}px`; }

function editSecs(el, add) {
  const row = s => `<li data-id="${esc(s.id)}"><button type="button" class="grip" tabindex="-1" aria-hidden="true">${icon('grip')}</button><input name="n" value="${esc(s.name)}" maxlength="24" aria-label="Section" placeholder="Name it" autocomplete="off"><button type="button" class="round" data-mv="-1" aria-label="Move up">${icon('up')}</button><button type="button" class="round" data-mv="1" aria-label="Move down">${icon('down')}</button><button type="button" class="round" data-rm aria-label="Remove">${icon('close')}</button></li>`;
  sheet('Sections', `<form><ul class="edit nb-secs">${S_().secs.map(row).join('')}</ul><button type="button" class="btn quiet" data-more>${icon('add')}Add a section</button><p class="note">Take a section out and its notes move to the first one. Nothing is lost.</p><p class="err" role="alert"></p><footer><span></span><button class="btn main">Save</button></footer></form>`, box => {
    const f = $('form', box), ul = $('ul', f), more = () => { ul.insertAdjacentHTML('beforeend', row({ id: uid(), name: '' })); $('input', ul.lastElementChild).focus(); }; $('[data-more]', f).onclick = more; if (add) more(); sortable(f, '.nb-secs', 'li', () => {});
    on(ul, 'click', '[data-rm]', b => b.closest('li').remove()); on(ul, 'click', '[data-mv]', b => { const li = b.closest('li'); if (b.dataset.mv < 0) li.previousElementSibling?.before(li); else li.nextElementSibling?.after(li); b.focus(); });
    f.onsubmit = e => { e.preventDefault(); const l = $$('li', ul).map(li => ({ id: li.dataset.id, name: $('input', li).value.trim() })).filter(s => s.name); if (!l.length) return $('.err', f).textContent = 'Keep at least one section.'; keep(); const old = new Set(S_().secs.map(s => s.id)), back = commit(S => setSecs(S, l)), added = l.find(s => !old.has(s.id)); if (!l.some(s => s.id === sec)) sec = null; if (added) sec = added.id; closeSheet(); page.update(el); toast('Saved.', back); };
  });
}

const row = n => { const s = S_().secs.find(x => x.id === n.sec); return `<li><button data-note="${esc(n.id)}"><time datetime="${n.date}"><b>${+n.date.slice(8)}</b><small>${short(n.date).split(' ')[1]}${n.date.slice(0, 4) === today().slice(0, 4) ? '' : ` ${n.date.slice(2, 4)}`}</small></time><span><strong>${mark(headOf(n))}</strong><small>${mark(peek(n)) || (blankNote(n) ? 'Start writing' : '')}</small>${!sec || q ? `<em>${esc(s?.name || '')}</em>` : ''}</span>${n.pin ? `<i class="nb-pinned">${icon('pin')}</i>` : ''}</button></li>`; };
export const page = {
  html: bar => `<header class="head"><h1 class="title"><b>Notebook</b></h1><p class="sum big"></p><div class="side">${bar}</div></header>
    <div class="nb-nav">${seg('nbtab', [['notebook', 'Notes'], ['pinboard', 'Pinboard'], ['mylist', 'My list']], 'notebook')}</div>
    <div class="nb-book"><div class="nb-tabs"><ul role="group" aria-label="Sections"></ul><button class="nb-plus" data-secs="add" aria-label="Add a section">${icon('add')}</button></div>
      <div class="nb-cover"><section class="nb-left" aria-label="Notes"><div class="nb-top"><label class="nb-find">${icon('search')}<input type="search" placeholder="Search every note" autocomplete="off" aria-label="Search every note"></label><button class="btn main" data-new>${icon('add')}New note</button></div><p class="nb-say"></p><ol class="nb-list"></ol><button class="link" data-secs>Edit sections</button></section>${rings}
        <section class="nb-right" aria-label="The open note"><div class="nb-page"><div class="nb-tools"><button class="round" data-backto aria-label="Back to all notes">${icon('back')}</button><label class="nb-date"><span></span><input type="date" aria-label="The day of this note"></label><select aria-label="Section"></select><button class="round" data-pin aria-pressed="false" aria-label="Keep at the top">${icon('pin')}</button><button class="round" data-del aria-label="Delete this note">${icon('bin')}</button></div>
          <input class="nb-title" placeholder="Title" maxlength="140" autocomplete="off" aria-label="Title"><textarea class="nb-text" placeholder="Write here. It saves by itself." aria-label="Note" spellcheck="true"></textarea><footer class="nb-foot"><button class="round" data-turn="-1" aria-label="The note before">${icon('back')}</button><span></span><button class="round" data-turn="1" aria-label="The next note">${icon('on')}</button></footer></div>
          <div class="nb-empty">${tea()}<p></p><button class="btn" data-new>Write the first one</button></div></section></div></div>
    ${pins.html()}<section class="box nb-mine" id="mine" aria-label="My list">${mine.html()}</section>`,
  mount(el) {
    const T = $('.nb-text', el), H = $('.nb-title', el); open = null; reading = false; pins.mount($('.pb', el)); mine.mount($('.nb-mine', el));
    on(el, 'change', '[name=nbtab]', i => location.hash = i.value); on(el, 'click', '[data-new]', () => fresh(el)); on(el, 'click', '[data-secs]', b => editSecs(el, b.dataset.secs === 'add'));
    on(el, 'click', '[data-sec]', b => { leave(); sec = b.dataset.sec || null; q = ''; $('.nb-find input', el).value = ''; open = null; reading = false; page.update(el); });
    on(el, 'click', '[data-note]', b => show(el, b.dataset.note)); on(el, 'click', '[data-backto]', () => { leave(); reading = false; page.update(el); scrollTo({ top: 0 }); });
    on(el, 'click', '[data-turn]', b => { const l = list(), i = l.findIndex(n => n.id === open), to = l[i + +b.dataset.turn]; if (to) show(el, to.id); });
    on(el, 'click', '[data-pin]', () => { keep(); const id = open, back = commit(S => { const n = S.notes.find(x => x.id === id); n.pin = !n.pin; }); toast(note(id).pin ? 'It stays at the top.' : 'Back with the others.', back); });
    on(el, 'click', '[data-del]', () => { keep(); const n = note(open), l = list(), i = l.findIndex(x => x.id === n.id), to = l[i + 1] || l[i - 1]; open = to?.id || null; if (phone()) reading = false; const back = commit(S => S.notes = S.notes.filter(x => x.id !== n.id)); if (!blankNote(n)) toast('Note deleted.', () => { open = n.id; back(); }); });
    const type = () => { dirty = { id: open, title: H.value, text: T.value }; grow(T); clearTimeout(saveT); saveT = setTimeout(() => { keep(); page.list(el); }, 500); }; T.addEventListener('input', type); H.addEventListener('input', type);
    H.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); T.focus(); T.setSelectionRange(0, 0); } });
    // Enter after a dash carries the list on. Enter on an empty dash ends it.
    T.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.shiftKey || e.isComposing || T.selectionStart !== T.selectionEnd) return; const at = T.selectionStart, a = T.value.lastIndexOf('\n', at - 1) + 1, m = T.value.slice(a, at).match(/^(\s*[-•] )(.*)$/); if (!m) return; e.preventDefault(); m[2].trim() ? T.setRangeText('\n' + m[1], at, at, 'end') : T.setRangeText('', a, at, 'end'); type(); });
    $('.nb-tools select', el).onchange = e => { keep(); const id = open, to = e.target.value; commit(S => S.notes.find(n => n.id === id).sec = to); if (sec && sec !== to) { sec = to; page.update(el); } toast(`Moved to ${S_().secs.find(s => s.id === to).name}.`); };
    $('.nb-date input', el).onchange = e => { const v = e.target.value; if (!v) return page.update(el); keep(); const id = open; commit(S => S.notes.find(n => n.id === id).date = v); };
    $('.nb-date', el).onclick = e => { try { $('input', e.currentTarget).showPicker?.(); } catch { /* the field itself still works */ } };
    $('.nb-find input', el).oninput = e => { keep(); q = e.target.value; page.list(el); page.tabs(el); };
    addEventListener('pagehide', keep); document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); }); addEventListener('resize', () => { if (T.offsetParent) grow(T); });
  },
  flush() { leave(); },
  update(el) {
    const S = S_(), pin = location.hash === '#pinboard', my = location.hash === '#mylist'; $(`[name=nbtab][value=${pin ? 'pinboard' : my ? 'mylist' : 'notebook'}]`, el).checked = true; $('.nb-book', el).hidden = pin || my; $('.pb', el).hidden = !pin; $('.nb-mine', el).hidden = !my; if (my) { setText($('.sum.big', el), 'Things for whenever.'); return mine.update($('.nb-mine', el)); } if (pin) { setText($('.sum.big', el), pins.sum()); return pins.update($('.pb', el)); }
    if (sec && !S.secs.some(s => s.id === sec)) sec = null; if (open && !note(open)) open = null; if (!open) open = list()[0]?.id || null; const k = S.notes.length;
    setText($('.sum.big', el), !k ? 'Every page is blank. Nice, isn’t it?' : `${k} ${k === 1 ? 'note' : 'notes'}, all yours.`);
    this.tabs(el); this.list(el); this.page(el);
  },
  tabs(el) { const S = S_(); $('.nb-tabs ul', el).innerHTML = [{ id: '', name: 'All' }, ...S.secs].map(s => `<li><button data-sec="${esc(s.id)}" aria-pressed="${!q && (sec || '') === s.id}">${esc(s.name)}</button></li>`).join(''); },
  list(el) {
    const l = list(), S = S_(); keyed($('.nb-list', el), l, n => n.id, row, (li, n) => { const h = row(n).slice(4, -5); if (li.dataset.h !== h) { li.dataset.h = h; li.innerHTML = h; } $('button', li).setAttribute('aria-current', n.id === open); });
    setText($('.nb-say', el), q.trim() ? (l.length ? `${l.length} ${l.length === 1 ? 'note has' : 'notes have'} “${q.trim()}”` : `No note has “${q.trim()}”. Try one word.`) : l.length ? '' : S.notes.length ? 'Nothing in this section yet.' : 'Your notes will be listed here, by date.'); const f = $('.nb-foot', el), i = l.findIndex(n => n.id === open); setText($('span', f), i < 0 || l.length < 2 ? '' : `${i + 1} of ${l.length}`); $('[data-turn="-1"]', f).disabled = i <= 0; $('[data-turn="1"]', f).disabled = i < 0 || i >= l.length - 1;
  },
  page(el) {
    const n = open && note(open), H = $('.nb-title', el), T = $('.nb-text', el); $('.nb-cover', el).classList.toggle('reading', reading && !!n); $('.nb-page', el).hidden = !n; const e = $('.nb-empty', el); e.hidden = !!n; if (!n) { setText($('p', e), S_().notes.length ? 'This section is waiting for its first note.' : 'A quiet page and something warm to drink.'); return; }
    if (!(dirty?.id === n.id)) { if (H.value !== n.title) H.value = n.title; if (T.value !== n.text) T.value = n.text; } grow(T);
    setText($('.nb-date span', el), saved(n)); $('.nb-date input', el).value = n.date; $('.nb-tools select', el).innerHTML = S_().secs.map(s => `<option value="${esc(s.id)}" ${s.id === n.sec ? 'selected' : ''}>${esc(s.name)}</option>`).join(''); const p = $('[data-pin]', el); p.setAttribute('aria-pressed', !!n.pin); p.setAttribute('aria-label', n.pin ? 'Stop keeping it at the top' : 'Keep at the top');
  },
};
