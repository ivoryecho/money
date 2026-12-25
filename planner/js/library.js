// The Library: tall books on a shelf. Press one and it opens where it stands.
import { store, commit, tidy, today, uid, openDay, dayOf } from './store.js';
import { STATES, TONES, toneOf, artOf, sizeOf, twoLines, shelfOf, newBook, setState, lines, readHabit, planText } from './shelf.js';
import { add, near, short } from './dates.js';
import { streak } from './logic.js';
import { icon, svg, boat } from './ink.js';
import { shrink } from './month.js';
import { editEvent } from './forms.js';
import { $, $$, esc, on, calm, keyed, setText, seg, sheet, closeSheet, toast, hideToast, field } from './ui.js';
const ART = {
  moon: '<circle cx="60" cy="48" r="30"/><path d="M70 20Q48 36 58 58T84 70"/><path class="hair" d="M18 98h84M30 106h60M14 24v8m-4-4h8M104 84v6m-3-3h6"/>',
  sea: `<g transform="translate(60 46) scale(1.35)">${boat}</g><path class="hair" d="M8 74q9-7 18 0t18 0 18 0 18 0 18 0 18 0M16 88q9-7 18 0t18 0 18 0 18 0 18 0M30 102q9-7 18 0t18 0 18 0"/>`,
  leaf: '<path d="M60 112Q58 62 62 14"/><path d="M61 44Q40 42 32 22 56 22 61 44zM60 70Q38 70 28 50 54 48 60 70zM60 94Q42 96 32 78 54 74 60 94zM61 56Q82 54 90 34 66 34 61 56zM60 82Q82 82 92 62 66 60 60 82z"/>',
  hills: '<path d="M6 92L40 38 58 66 76 30 114 92z"/><path class="hair" d="M40 38l4 16 6-2M76 30l-4 18 8 6M6 102h108"/><circle cx="24" cy="26" r="9"/>',
  compass: '<circle cx="60" cy="60" r="46"/><circle class="hair" cx="60" cy="60" r="38"/><path d="M60 24L68 60 60 96 52 60zM52 60h16"/><path class="hair" d="M60 6v8M60 106v8M6 60h8M106 60h8"/>',
  house: '<path d="M22 60L60 26 98 60M30 54V102H90V54"/><path d="M52 102V76H68V102"/><path class="hair" d="M38 66h10v10H38zM74 66h10v10H74zM76 34V22h8v20M10 102h100"/>',
};
const STAR = '<path d="M12 1.500Q13 11 22.500 12 13 13 12 22.500 11 13 1.500 12 11 11 12 1.500z"/>';
// The lantern is lit on the days I read.
const lantern = '<path class="glow" d="M34 52H86L92 118H28z"/><path d="M60 6v10M46 26Q46 16 60 16T74 26M40 26H80L88 44H32z"/><path d="M34 52H86L92 118H28zM30 44H90V52H30zM24 118H96V128H24z"/><path class="flame" d="M60 74Q72 88 69 98 66 107 60 107T51 98Q48 88 60 74z"/><path class="hair" d="M48 52L45 118M72 52L75 118M34 134h52"/>';
const S_ = () => store.S, get = id => S_().books.find(b => b.id === id), wide = () => matchMedia('(min-width: 860px)').matches, T = today;
let open = null, q = '', dirty = null, saveT, at = 0, root, pageEl;
const cover = b => b.cover ? `<img src="${esc(b.cover)}" alt="Cover of ${esc(b.title)}">` : `<div class="lb-made"><strong class="${b.title.length > 26 ? 'long' : ''}">${esc(b.title)}</strong>${svg(120, 120, ART[artOf(b)])}<span>${esc(b.by)}</span></div>`;
const spine = b => { const { h, w } = sizeOf(b); return `<li class="lb-book" style="--h:${h}px;--w:${w}px"><button class="lb-spine"><b></b><span></span></button></li>`; };
function paint(li, b) { li.className = `lb-book c-${toneOf(b)} ${b.id === open ? 'is-open' : ''} is-${b.state} ${li.classList.contains('new') ? 'new' : ''}`; const s = $('.lb-spine', li); setText($('b', s), b.title.replace(/ (vol|book|part) (?=\d)/gi, '\u00a0$1\u00a0')); setText($('span', s), b.by); s.classList.toggle('two', twoLines(b)); s.setAttribute('aria-expanded', b.id === open); s.setAttribute('aria-label', `${b.title}${b.by ? ` by ${b.by}` : ''}. ${b.state === 'done' ? 'Finished' : b.state === 'now' ? 'Reading' : 'To read'}`); const { h, w, t } = sizeOf(b); li.style.setProperty('--t', `${t}px`); li.style.setProperty('--h', `${h}px`); li.style.setProperty('--w', `${w}px`); }

/* Writing saves by itself, quietly */
function keep() { clearTimeout(saveT); if (!dirty) return; const { id, ...v } = dirty; dirty = null; hideToast(); tidy(S => { const b = S.books.find(x => x.id === id); if (!b) return false; Object.assign(b, v); return true; }); }
const grow = t => { t.style.height = 'auto'; t.style.height = `${t.scrollHeight}px`; };
function build() {
  const el = document.createElement('article'); el.className = 'lb-open';
  el.innerHTML = `<div class="lb-cover"></div><div class="lb-page"><header><div><h2></h2><p class="lb-by"></p></div><button class="round" data-shut aria-label="Close the book">${icon('close')}</button></header>
    <div class="lb-state">${seg('lbstate', [['next', 'To read'], ['now', 'Reading'], ['done', 'Finished']], 'next')}<div class="lb-rate" role="group" aria-label="My rating">${[1, 2, 3, 4, 5].map(i => `<button data-rate="${i}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg></button>`).join('')}</div></div>
    <div class="lb-when"><label data-w="from"><span>Start on</span><input type="date" name="from"></label><label data-w="began"><span>Started</span><input type="date" name="began"></label><label data-w="due"><span>Finish by</span><input type="date" name="due"></label><label data-w="ended"><span>Finished</span><input type="date" name="ended"></label><button class="btn" data-time>${icon('calendar')}Plan a reading time</button></div><p class="lb-plan"></p>
    <label class="lb-write"><span>What it’s about</span><textarea name="about" rows="1" placeholder="A few lines, so you remember why you picked it"></textarea></label><label class="lb-write"><span>My notes</span><textarea name="notes" rows="1" placeholder="Write as you read. It saves by itself."></textarea></label>
    <section class="lb-lines"><h3>Lines I’ve saved</h3><ul></ul><form><textarea name="line" rows="1" maxlength="600" placeholder="Copy a line you want to keep" aria-label="A line to save"></textarea><button class="btn">Save line</button></form></section><footer><button class="link" data-edit>Edit title, cover and colour</button></footer></div>`;
  el.addEventListener('input', e => { const n = e.target.name; if (e.target.tagName === 'TEXTAREA') grow(e.target); if (n !== 'about' && n !== 'notes') return; dirty = { ...(dirty || { id: open }), [n]: e.target.value }; clearTimeout(saveT); saveT = setTimeout(keep, 500); });
  const change = fn => { keep(); const id = open; return commit(S => fn(S.books.find(b => b.id === id), S)); };
  on(el, 'change', '[name=lbstate]', i => { const b = get(open), back = change(b => setState(b, i.value, T())); toast(i.value === 'done' ? `${b.title}. Finished, well read.` : i.value === 'now' ? `${b.title}. Enjoy it.` : 'Back with the ones to read.', back); see(); });
  on(el, 'change', '.lb-when input', i => { const n = i.name, v = i.value || null; if (!v && (n === 'began' || n === 'ended')) return page.update(root); change(b => b[n] = v); if (v && (n === 'from' || n === 'due')) toast(`It’s on your calendar, ${near(v, T())}.`); });
  on(el, 'click', '[data-rate]', b => change(x => x.rate = x.rate === +b.dataset.rate ? 0 : +b.dataset.rate)); on(el, 'click', '[data-shut]', () => toggle(open)); on(el, 'click', '[data-edit]', () => { keep(); editBook(open); });
  on(el, 'click', '[data-time]', () => { keep(); editEvent(null, { title: `Read ${get(open).title}`, date: T(), start: 1260, end: 1290, cal: 'home' }); }); on(el, 'click', '[data-line]', b => editLine(open, b.dataset.line));
  $('form', el).onsubmit = e => { e.preventDefault(); const t = e.target.line, text = t.value.trim(); if (!text) return t.focus(); t.value = ''; at = 0; change(b => b.quotes.push({ id: uid(), text, at: Date.now() })); grow(t); t.focus(); };
  $('[name=line]', el).addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('form', el).requestSubmit(); } });
  return el;
}
function fill(b) {
  const el = pageEl; if (el.dataset.id !== b.id) { el.dataset.id = b.id; $('[name=line]', el).value = ''; } el.className = `lb-open c-${toneOf(b)}`; const c = cover(b), box = $('.lb-cover', el); if (box.dataset.h !== c) { box.dataset.h = c; box.innerHTML = c; } setText($('h2', el), b.title); setText($('.lb-by', el), b.by);
  $(`[name=lbstate][value=${b.state}]`, el).checked = true; $$('[data-rate]', el).forEach((x, i) => { x.classList.toggle('on', i < b.rate); x.setAttribute('aria-pressed', i + 1 === b.rate); x.setAttribute('aria-label', `${i + 1} out of 5`); }); $('.lb-rate', el).hidden = b.state === 'next';
  const has = { from: b.state === 'next', began: b.state !== 'next', due: b.state !== 'done', ended: b.state === 'done' }; for (const l of $$('[data-w]', el)) { const k = l.dataset.w, i = $('input', l); l.hidden = !has[k]; if (i.value !== (b[k] || '')) i.value = b[k] || ''; l.classList.toggle('unset', !b[k]); } $('[data-time]', el).hidden = b.state === 'done'; const p = planText(b, T()); setText($('.lb-plan', el), p); $('.lb-plan', el).hidden = !p;
  for (const k of ['about', 'notes']) { const t = $(`[name=${k}]`, el); if (dirty?.id !== b.id && t.value !== b[k]) t.value = b[k]; }
  keyed($('.lb-lines ul', el), b.quotes, x => x.id, x => `<li><button data-line="${esc(x.id)}"></button></li>`, (li, x) => setText($('button', li), x.text));
}
function toggle(id, still) {
  keep(); const was = open, li = was && $(`.lb-book[data-k="${was}"]`, root); open = was === id ? null : id; const from = open && $(`.lb-book[data-k="${open}"]`, root)?.getBoundingClientRect(); page.update(root); if (li && !open) $('.lb-spine', li).focus({ preventScroll: true }); if (!open) return; see(); if (calm() || still) return;
  const w = pageEl.offsetWidth, slot = pageEl.parentNode; $('.lb-cover', pageEl).animate([{ transform: 'perspective(1400px) rotateY(-82deg)' }, { transform: 'perspective(1400px) rotateY(0)' }], { duration: 400, easing: 'cubic-bezier(.2,.8,.25,1)' }); $('.lb-page', pageEl).animate([{ opacity: 0 }, { opacity: 0, offset: .3 }, { opacity: 1 }], { duration: 400 });
  if (wide() && from) { const a = slot.animate([{ width: `${from.width}px`, height: `${from.height}px`, overflow: 'clip' }, { width: `${w}px`, height: `${pageEl.offsetHeight}px`, overflow: 'clip' }], { duration: 380, easing: 'cubic-bezier(.3,.7,.2,1)' }); a.onfinish = see; }
}
// Bring the open book into view: along the shelf on a big screen, below it on a phone.
function see() { if (!open || !pageEl.isConnected) return; for (const t of $$('textarea', pageEl)) grow(t); const how = calm() ? 'auto' : 'smooth'; if (wide()) { const row = $('.lb-row', root), li = pageEl.parentNode, x = li.getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft - (row.clientWidth - pageEl.offsetWidth) / 2; row.scrollTo({ left: x, behavior: how }); } else scrollTo({ top: pageEl.getBoundingClientRect().top + scrollY - 16, behavior: how }); }
export function openBook(id) { open = id; q = ''; location.hash = 'library'; setTimeout(see, 80); }

function editBook(id) {
  const b = get(id) || newBook('', { state: 'next' }, T()); let pic = b.cover;
  sheet(id ? 'Edit book' : 'Add a book', `<form>${field('Title', `<input name="title" value="${esc(b.title)}" maxlength="140" autocomplete="off" required>`)}${field('Written by', `<input name="by" value="${esc(b.by)}" maxlength="100" autocomplete="off">`)}${id ? '' : `${seg('state', [['next', 'To read'], ['now', 'Reading now'], ['done', 'Finished']], 'next')}<div data-from>${field('When I’d like to start, if I know', '<input type="date" name="from">')}</div>`}
    <fieldset><legend>Colour</legend><div class="lb-tones">${[['', 'Pick for me'], ...TONES].map(([k, n]) => `<label class="${k ? `c-${k}` : 'any'}" title="${n}"><input type="radio" name="tone" value="${k}" aria-label="${n}" ${k === (b.tone || '') ? 'checked' : ''}></label>`).join('')}</div></fieldset><fieldset><legend>Cover</legend><div class="lb-pick"><i></i><label class="btn">Choose a picture<input type="file" accept="image/*"></label><button type="button" class="link" data-nopic>Remove it</button></div></fieldset><p class="err" role="alert"></p><footer>${id ? '<button type="button" class="btn quiet" data-del>Delete</button>' : '<span></span>'}<button class="btn main">${id ? 'Save' : 'Put it on the shelf'}</button></footer></form>`, el => {
    const f = $('form', el), E = f.elements, show = () => { const x = { ...b, title: E.title.value || 'Title', by: E.by.value, tone: E.tone.value, cover: pic }, i = $('.lb-pick i', f); i.className = `lb-cover c-${toneOf(x)}`; i.innerHTML = cover(x); $('[data-nopic]', f).hidden = !pic; if (E.from) $('[data-from]', f).hidden = E.state.value !== 'next'; }; show(); if (!id) E.title.focus(); f.addEventListener('input', show);
    $('[type=file]', f).onchange = async e => { try { pic = await shrink(e.target.files[0], 560); show(); } catch { $('.err', f).textContent = 'That file would not open. Try a JPG or PNG.'; } }; $('[data-nopic]', f).onclick = () => { pic = null; show(); };
    f.onsubmit = e => { e.preventDefault(); const v = { title: E.title.value.trim(), by: E.by.value.trim(), tone: E.tone.value, cover: pic }; if (!v.title) return; const nid = id || uid(), back = commit(S => { if (id) Object.assign(S.books.find(x => x.id === id), v); else S.books.push(newBook(nid, { ...v, state: E.state.value, from: E.state.value === 'next' && E.from.value || null }, T())); }); closeSheet(); if (!id) { q = ''; $('.lb-bar input', root).value = ''; if (open !== nid) toggle(nid); } toast(id ? 'Saved.' : `${v.title} is on the shelf.`, back); };
    const d = $('[data-del]', f); if (d) d.onclick = () => { open = null; const back = commit(S => S.books = S.books.filter(x => x.id !== id)); closeSheet(); toast(`${b.title} taken off the shelf.`, back); };
  });
}
function editLine(id, line) {
  const x = get(id).quotes.find(l => l.id === line);
  sheet('A line I saved', `<form>${field('From ' + esc(get(id).title), `<textarea name="t" rows="4" maxlength="600" required>${esc(x.text)}</textarea>`)}<footer><button type="button" class="btn quiet" data-del>Delete</button><button class="btn main">Save</button></footer></form>`, el => {
    const f = $('form', el), of = S => S.books.find(b => b.id === id); f.onsubmit = e => { e.preventDefault(); const t = f.elements.t.value.trim(); if (!t) return; const back = commit(S => of(S).quotes.find(l => l.id === line).text = t); closeSheet(); toast('Saved.', back); };
    $('[data-del]', f).onclick = () => { const back = commit(S => of(S).quotes = of(S).quotes.filter(l => l.id !== line)); closeSheet(); toast('Line deleted.', back); };
  });
}
export const page = {
  html: bar => `<header class="head"><h1 class="title"><b>Library</b></h1><p class="sum big"></p><div class="side">${bar}</div></header>
    <div class="lb-bar"><label class="nb-find">${icon('search')}<input type="search" placeholder="Find a book" aria-label="Find a book" autocomplete="off"></label><button class="btn main" data-add>${icon('add')}Add a book</button><nav class="lb-jump" aria-label="Go to">${STATES.map(([k, n]) => `<button data-jump="${k}"><b>${n}</b><span></span></button>`).join('')}</nav></div>
    <div class="lb-hall"><div class="lb-row">${STATES.map(([k, n]) => `<section class="lb-set" data-set="${k}" aria-label="${n}"><ul></ul><p><b>${n}</b><span></span></p></section>`).join('')}</div><div class="lb-none"><p></p><button class="btn" data-add>Add the first one</button></div></div><div class="lb-below"></div>
    <div class="lb-under"><section class="lb-read"><button aria-pressed="false">${svg(120, 140, lantern, 'lantern')}<span><b>I read today</b><small></small></span><i class="tick">${icon('tick')}</i></button><div class="lb-days" role="img"></div></section><section class="lb-quote"><h2>Lines I’ve saved</h2><blockquote></blockquote><footer><button class="link" data-from-book></button><div><button class="round" data-q="-1" aria-label="The line before">${icon('back')}</button><button class="round" data-q="1" aria-label="The next line">${icon('on')}</button></div></footer></section></div>`,
  mount(el) {
    root = el; open = null; pageEl = build(); on(el, 'click', '.lb-spine', b => toggle(b.closest('li').dataset.k)); on(el, 'click', '[data-jump]', b => { const row = $('.lb-row', el), s = $(`[data-set="${b.dataset.jump}"]`, row); row.scrollTo({ left: s.getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft - parseFloat(getComputedStyle(row).paddingLeft), behavior: calm() ? 'auto' : 'smooth' }); }); on(el, 'click', '[data-add]', () => { keep(); editBook(null); }); $('.lb-bar input', el).oninput = e => { keep(); q = e.target.value; open = null; page.update(el); };
    $('.lb-read button', el).onclick = () => commit(S => { let h = readHabit(S); if (!h) S.habits.unshift(h = { id: 'read', name: 'I read today' }); const d = openDay(S, T()), i = d.habits.indexOf(h.id); i < 0 ? d.habits.push(h.id) : d.habits.splice(i, 1); });
    on(el, 'click', '[data-q]', b => { const k = lines(S_()).length; at = (at + +b.dataset.q + k) % k; page.quote(el); if (!calm()) $('blockquote', el).animate([{ opacity: 0, transform: `translateX(${12 * b.dataset.q}px)` }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' }); }); on(el, 'click', '[data-from-book]', b => { if (open !== b.dataset.fromBook) toggle(b.dataset.fromBook); else see(); });
    el.addEventListener('keydown', e => { if (e.key === 'Escape' && open && !/TEXTAREA|INPUT/.test(e.target.tagName)) toggle(open); });
    if (!page.wired) { page.wired = true; addEventListener('pagehide', keep); document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); }); let was = wide(); addEventListener('resize', () => { if (!root.offsetParent) return; if (was !== wide()) { was = wide(); page.update(root); } if (open) for (const t of $$('textarea', pageEl)) grow(t); }); }
  },
  flush: keep,
  update(el) {
    const S = S_(); if (open && !get(open)) open = null; let any = 0;
    for (const s of $$('.lb-set', el)) { const l = shelfOf(S, s.dataset.set, q); any += l.length; s.hidden = !l.length; keyed($('ul', s), l, b => b.id, spine, paint); setText($('p span', s), String(l.length)); const j = $(`[data-jump="${s.dataset.set}"]`, el); j.hidden = !l.length; setText($('span', j), String(l.length)); }
    const b = open && get(open), li = b && $(`.lb-book[data-k="${open}"]`, el), home = !li ? null : wide() ? li : $('.lb-below', el); if (home) { if (pageEl.parentNode !== home) home.append(pageEl); fill(b); for (const t of $$('textarea', pageEl)) grow(t); } else pageEl.remove(); $('.lb-row', el).classList.toggle('has-open', !!home);
    const none = $('.lb-none', el); none.hidden = any > 0; $('.lb-row', el).hidden = !any; if (!any) { setText($('p', none), S.books.length ? `No book here called “${q.trim()}”.` : 'An empty shelf is just a list of good evenings to come.'); setText($('button', none), S.books.length ? 'Add it' : 'Add the first one'); }
    const c = k => S.books.filter(b => b.state === k).length, year = T().slice(0, 4), did = S.books.filter(b => b.state === 'done' && b.ended?.startsWith(year)).length; setText($('.sum.big', el), !S.books.length ? 'Nothing on the shelf yet.' : [c('now') ? `Reading ${c('now')} ${c('now') === 1 ? 'book' : 'books'}.` : c('next') ? `${c('next')} waiting for you.` : '', did ? `${did} finished in ${year}.` : c('done') ? `${c('done')} finished so far.` : ''].filter(Boolean).join(' ') || 'All read. What’s next?');
    const h = readHabit(S), yes = !!h && dayOf(S, T()).habits.includes(h.id), r = $('.lb-read button', el), s = h ? streak(S, h.id, T()) : { now: 0, best: 0 }, days = Array.from({ length: 28 }, (_, i) => add(T(), i - 27)), hit = d => !!h && dayOf(S, d).habits.includes(h.id), n = days.filter(hit).length;
    r.setAttribute('aria-pressed', yes); setText($('small', r), s.now > 1 ? `${s.now} days in a row` : yes ? 'The lantern is lit.' : s.best > 1 ? `Best run ${s.best} days. Carry on.` : 'One page counts.'); const D = $('.lb-days', el); D.setAttribute('aria-label', `Read on ${n} of the last 28 days`); D.innerHTML = `<div>${days.map((d, i) => `<i class="${hit(d) ? 'on' : ''}" style="--t:${70 + (i * 37) % 30}%"></i>`).join('')}</div><p><span>${short(days[0])}</span><span>${n} of 28 days</span><span>Today</span></p>`;
    this.quote(el);
  },
  quote(el) { const l = lines(S_()), k = l.length, box = $('.lb-quote', el); if (at >= k) at = 0; const x = l[at], t = $('blockquote', el); setText(t, x ? x.text : 'Open a book and copy a line you want to keep. It will wait for you here.'); t.classList.toggle('none', !x); t.classList.toggle('long', !!x && x.text.length > 150); const b = $('[data-from-book]', el); b.hidden = !x; if (x) { b.dataset.fromBook = x.book.id; setText(b, x.book.title); } for (const r of $$('[data-q]', box)) r.hidden = k < 2; },
};
