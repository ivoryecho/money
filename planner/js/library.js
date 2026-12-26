// The Bibliophile page: tall books on a shelf. Press one and it opens where it stands.
import { store, commit, tidy, today, uid, openDay, dayOf } from './store.js';
import { dyesOf, mark, dyeOf, wear } from './dye.js';
import { STATES, SHELVES, TONES, toneOf, artOf, sizeOf, twoLines, shelfOf, newBook, setState, lines, readHabit, planText, setPage, through } from './shelf.js';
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
// An open book: whether its cover is turned back, and the timer that turns it.
let turned = true, turnT, closing = false;
const tied = t => t.replace(/ (vol|book|part) (?=\d)/gi, ' $1\u00a0');
const cover = b => b.cover ? `<img src="${esc(b.cover)}" alt="Cover of ${esc(b.title)}">` : `<div class="lb-made"><strong class="${b.title.length > 26 ? 'long' : ''}">${esc(tied(b.title))}</strong>${svg(120, 120, ART[artOf(b)])}<span>${esc(b.by)}</span></div>`;
const spine = b => { const { h, w } = sizeOf(b); return `<li class="lb-book" style="--h:${h}px;--w:${w}px"><button class="lb-spine"><b></b><span></span><i class="lb-cover lb-face" aria-hidden="true"></i></button></li>`; };
// The front of a book is drawn the first time it turns to be seen.
function face(li, b) { const f = $('.lb-face', li), c = cover(b); if (f && f.dataset.h !== c) { f.dataset.h = c; f.innerHTML = c; } }
function paint(li, b) { li.className = `lb-book c-${toneOf(b)} ${b.id === open ? 'is-open' : ''} is-${b.state} ${li.classList.contains('new') ? 'new' : ''}`; wear(li, b); const s = $('.lb-spine', li); setText($('b', s), b.title.replace(/ (vol|book|part) (?=\d)/gi, '\u00a0$1\u00a0')); setText($('span', s), b.by); s.classList.toggle('two', twoLines(b)); s.setAttribute('aria-expanded', b.id === open); s.setAttribute('aria-label', `${b.title}${b.by ? ` by ${b.by}` : ''}. ${STATES.find(x => x[0] === b.state)[1]}`); const { h, w, t } = sizeOf(b); li.style.setProperty('--t', `${t}px`); li.style.setProperty('--h', `${h}px`); li.style.setProperty('--w', `${w}px`); if (b.id === open || $('.lb-face', li).dataset.h) face(li, b); }

// A book with a cover wears a colour from it. Covers that have none yet get one here, quietly, once each.
let dyeing = false;
async function dyeAll() {
  const need = () => S_().books.filter(b => b.cover && b.dyed !== mark(b.cover)); if (dyeing || !need().length) return; dyeing = true;
  const got = []; for (const { id, cover } of need()) got.push([id, cover, await dyesOf(cover).then(l => l[0] || '', () => '')]);
  dyeing = false; tidy(S => { let any = false; for (const [id, c, dye] of got) { const b = S.books.find(x => x.id === id); if (b && b.cover === c) { b.dye = dye; b.dyed = mark(c); any = true; } } return any; });
  for (const li of $$('.lb-book, .lb-bars li')) { const b = get(li.dataset.k); if (b) wear(li, b); } if (open && get(open)) wear(pageEl, get(open));
}

/* Writing saves by itself, quietly */
function keep() { clearTimeout(saveT); if (!dirty) return; const { id, ...v } = dirty; dirty = null; hideToast(); tidy(S => { const b = S.books.find(x => x.id === id); if (!b) return false; Object.assign(b, v); return true; }); }
const grow = t => { t.style.height = 'auto'; t.style.height = `${t.scrollHeight}px`; };
function build() {
  const el = document.createElement('article'); el.className = 'lb-open';
  el.innerHTML = `<div class="lb-stage"><i class="lb-scene" aria-hidden="true"></i><div class="lb-fly"><div class="lb-vol" aria-hidden="true"><div class="lb-right"><b></b><p></p><small></small></div>${[3, 2, 1].map(n => `<div class="lb-leaf l${n}"><i></i><i></i></div>`).join('')}<div class="lb-leaf l0"><i class="lb-cover"></i><i></i></div></div><button class="lb-turn" data-turn></button></div><label class="lb-pic btn">${icon('add')}<span></span><input type="file" accept="image/*"></label></div><div class="lb-page"><header><div><h2></h2><p class="lb-by"></p></div><button class="round" data-shut aria-label="Close the book">${icon('close')}</button></header>
    <div class="lb-state">${seg('lbstate', [['next', 'Bucket list'], ['now', 'Reading'], ['done', 'Read']], 'next')}<div class="lb-rate" role="group" aria-label="My rating">${[1, 2, 3, 4, 5].map(i => `<button data-rate="${i}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg></button>`).join('')}</div></div>
    <div class="lb-when"><label data-w="from"><span>Start on</span><input type="date" name="from"></label><label data-w="began"><span>Started</span><input type="date" name="began"></label><label data-w="due"><span>Finish by</span><input type="date" name="due"></label><label data-w="ended"><span>Finished</span><input type="date" name="ended"></label><label data-w="page"><span>On page</span><input type="number" name="page" min="0" inputmode="numeric"></label><label data-w="pages"><span>Pages in all</span><input type="number" name="pages" min="1" inputmode="numeric"></label><button class="btn" data-time>${icon('calendar')}Plan a reading time</button></div><p class="lb-plan"></p>
    <label class="lb-write"><span>What it’s about</span><textarea name="about" rows="1" placeholder="A few lines, so you remember why you picked it"></textarea></label><label class="lb-write"><span>My notes</span><textarea name="notes" rows="1" placeholder="Write as you read. It saves by itself."></textarea></label>
    <section class="lb-lines"><h3>Lines I’ve saved</h3><ul></ul><form><textarea name="line" rows="1" maxlength="600" placeholder="Copy a line you want to keep" aria-label="A line to save"></textarea><button class="btn">Save line</button></form></section><footer><button class="link" data-edit>Edit title, cover and colour</button></footer></div>`;
  el.addEventListener('input', e => { const n = e.target.name; if (e.target.tagName === 'TEXTAREA') grow(e.target); if (n !== 'about' && n !== 'notes') return; dirty = { ...(dirty || { id: open }), [n]: e.target.value }; clearTimeout(saveT); saveT = setTimeout(keep, 500); });
  const change = fn => { keep(); const id = open; return commit(S => fn(S.books.find(b => b.id === id), S)); };
  on(el, 'change', '[name=lbstate]', i => { const b = get(open), back = change(b => setState(b, i.value, T())); toast(i.value === 'done' ? `${b.title}. Finished, well read.` : i.value === 'now' ? `${b.title}. Enjoy it.` : 'Back on the bucket list.', back); see(); });
  on(el, 'change', '.lb-when input', i => { const n = i.name, v = i.value || null; if (i.type === 'number') return change(b => setPage(b, n, v)); if (!v && (n === 'began' || n === 'ended')) return page.update(root); change(b => b[n] = v); if (v && (n === 'from' || n === 'due')) toast(`It’s on your calendar, ${near(v, T())}.`); });
  on(el, 'click', '[data-rate]', b => change(x => x.rate = x.rate === +b.dataset.rate ? 0 : +b.dataset.rate)); on(el, 'click', '[data-shut]', () => toggle(open)); on(el, 'click', '[data-turn]', () => { clearTimeout(turnT); turn(!turned); }); on(el, 'click', '[data-edit]', () => { keep(); editBook(open); });
  on(el, 'click', '[data-time]', () => { keep(); editEvent(null, { title: `Read ${get(open).title}`, date: T(), start: 1260, end: 1290, cal: 'home' }); }); on(el, 'click', '[data-line]', b => editLine(open, b.dataset.line));
  $('form', el).onsubmit = e => { e.preventDefault(); const t = e.target.line, text = t.value.trim(); if (!text) return t.focus(); t.value = ''; at = 0; change(b => b.quotes.push({ id: uid(), text, at: Date.now() })); grow(t); t.focus(); };
  // A cover can be chosen, or dropped straight on the book.
  const pic = async file => { if (!file) return; const id = open; try { const c = await shrink(file, 640), dye = (await dyesOf(c))[0] || '', back = commit(S => { const b = S.books.find(x => x.id === id); if (b) Object.assign(b, { cover: c, dye, dyed: mark(c), plain: false }); }); toast('Cover added.', back); turn(false); turnT = setTimeout(turn, 1800, true); } catch { toast('That file would not open. Try a JPG or PNG.'); } };
  on(el, 'change', '.lb-pic input', i => pic(i.files[0])); const box = $('.lb-stage', el); box.addEventListener('dragover', e => { e.preventDefault(); box.classList.add('over-it'); }); box.addEventListener('dragleave', () => box.classList.remove('over-it')); box.addEventListener('drop', e => { e.preventDefault(); box.classList.remove('over-it'); pic(e.dataTransfer.files[0]); });
  $('[name=line]', el).addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('form', el).requestSubmit(); } });
  return el;
}
function fill(b) {
  const el = pageEl; if (el.dataset.id !== b.id) { el.dataset.id = b.id; $('[name=line]', el).value = ''; } el.className = `lb-open c-${toneOf(b)} ${turned ? 'is-turned' : ''}`; wear(el, b); const c = cover(b), box = $('.lb-cover', el); if (box.dataset.h !== c) { box.dataset.h = c; box.innerHTML = c; shape(box); } inside(el, b); setText($('h2', el), b.title); setText($('.lb-by', el), b.by);
  $(`[name=lbstate][value=${b.state}]`, el).checked = true; $$('[data-rate]', el).forEach((x, i) => { x.classList.toggle('on', i < b.rate); x.setAttribute('aria-pressed', i + 1 === b.rate); x.setAttribute('aria-label', `${i + 1} out of 5`); }); $('.lb-rate', el).hidden = b.state === 'next';
  const has = { from: b.state === 'next', began: b.state !== 'next', due: b.state !== 'done', ended: b.state === 'done', page: b.state === 'now', pages: b.state === 'now' }; for (const l of $$('[data-w]', el)) { const k = l.dataset.w, i = $('input', l); l.hidden = !has[k]; if (i.value !== (b[k] || '')) i.value = b[k] || ''; l.classList.toggle('unset', !b[k]); } $('[data-time]', el).hidden = b.state === 'done'; const p = planText(b, T()); setText($('.lb-plan', el), p); $('.lb-plan', el).hidden = !p;
  for (const k of ['about', 'notes']) { const t = $(`[name=${k}]`, el); if (dirty?.id !== b.id && t.value !== b[k]) t.value = b[k]; }
  keyed($('.lb-lines ul', el), b.quotes, x => x.id, x => `<li><button data-line="${esc(x.id)}"></button></li>`, (li, x) => setText($('button', li), x.text));
}
// The book takes the shape of its cover picture, within what a book can be.
function shape(box) { const i = $('img', box), set = () => pageEl.style.setProperty('--ar', i ? Math.min(.82, Math.max(.56, i.naturalWidth / i.naturalHeight || .68)) : .68); if (!i || i.complete && i.naturalWidth) set(); else i.onload = set; }
// Inside: a picture plate on the left; on the right a line I saved, or what the book is about, and the page I am on.
function inside(el, b) {
  const art = svg(120, 120, ART[artOf(b)]), scene = $('.lb-scene', el); if (scene.dataset.k !== artOf(b)) { scene.dataset.k = artOf(b); scene.innerHTML = art; $('.l3 i:last-child', el).innerHTML = art; }
  const R = $('.lb-right', el), words = b.quotes.at(-1)?.text || b.about; setText($('b', R), tied(b.title)); setText($('p', R), words || b.by); R.classList.toggle('bare', !words); setText($('small', R), b.state === 'now' && b.page ? String(b.page) : '');
  setText($('.lb-pic span', el), b.cover ? 'Change cover' : 'Add cover'); $('.lb-turn', el).setAttribute('aria-label', turned ? 'Show the cover' : 'Open the book');
}
function turn(on) { turned = on; pageEl.classList.toggle('is-turned', on); $('.lb-turn', pageEl).setAttribute('aria-label', on ? 'Show the cover' : 'Open the book'); }
const SLOW = 'cubic-bezier(.3,.7,.2,1)', box = r => ({ width: `${r.width}px`, height: `${r.height}px`, overflow: 'clip' });
// How the shut book has to sit to match its place on the shelf.
function stood(at) { const fly = $('.lb-fly', pageEl), v = $('.lb-vol', fly), k = at.height / v.offsetHeight; return `translate(${Math.max(0, at.width - v.offsetWidth / 2 * k * .7) - fly.offsetLeft - v.offsetWidth / 4 * k}px, ${-fly.offsetTop}px) scale(${k}) rotateY(46deg)`; }
function toggle(id) {
  keep(); clearTimeout(turnT); if (closing && id === open) { closing = false; return turn(true); } closing = false;
  if (open === id) { if (calm()) return shut(); closing = true; const was = turned; turn(false); turnT = setTimeout(away, was ? 560 : 0); return; }
  const from = $(`.lb-book[data-k="${id}"]`, root)?.getBoundingClientRect(); open = id; turned = calm(); page.update(root); see(); if (wide()) $('.lb-turn', pageEl).focus({ preventScroll: true }); if (turned) return;
  // First the book comes off the shelf, then its cover swings back and the pages follow.
  const fly = $('.lb-fly', pageEl), slot = pageEl.parentNode; turnT = setTimeout(turn, 430, true); $('.lb-page', pageEl).animate([{ opacity: 0 }, { opacity: 0, offset: .4 }, { opacity: 1 }], { duration: 620 });
  if (!wide() || !from) return fly.animate([{ transform: 'translateY(-46px) scale(.72) rotateY(40deg)', opacity: 0 }, { opacity: 1, offset: .4 }, { transform: 'none' }], { duration: 480, easing: SLOW });
  const to = slot.getBoundingClientRect(); fly.animate([{ transform: stood(from) }, { transform: 'none' }], { duration: 520, easing: SLOW });
  slot.animate([box(from), box(to)], { duration: 480, easing: SLOW }).onfinish = () => { if (open === id && !closing) see(); };
}
// Closing plays it back: the pages return, the cover shuts, and the book goes back to its place.
function away() { if (!wide()) return shut(); const li = pageEl.parentNode, b = get(open); if (!b || !li) return shut(); const { h, w } = sizeOf(b), end = { width: w, height: h }, how = { duration: 340, easing: SLOW, fill: 'forwards' }, back = (x, f, t) => { const m = x.animate([f, t], how); m.id = 'gone'; return m; }, a = back(li, box(li.getBoundingClientRect()), box(end)); back($('.lb-fly', pageEl), { transform: 'none' }, { transform: stood(end) }); back($('.lb-page', pageEl), { opacity: 1 }, { opacity: 0 }); a.onfinish = () => { if (closing) shut(); }; }
function shut() { const li = $(`.lb-book[data-k="${open}"]`, root); closing = false; open = null; for (const a of (pageEl.closest('.lb-book') || pageEl).getAnimations({ subtree: true })) if (a.id === 'gone') a.cancel(); page.update(root); if (li) $('.lb-spine', li).focus({ preventScroll: true }); }
// Bring the open book into view: along the shelf on a big screen, below it on a phone.
function see() { if (!open || !pageEl.isConnected) return; for (const t of $$('textarea', pageEl)) grow(t); const how = calm() ? 'auto' : 'smooth'; if (wide()) { const li = pageEl.parentNode, row = li.closest('.lb-row'), hall = row.getBoundingClientRect(), x = li.getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft - (row.clientWidth - pageEl.offsetWidth) / 2; row.scrollTo({ left: x, behavior: how }); if (hall.top < 0 || hall.top > innerHeight * .5) scrollTo({ top: hall.top + scrollY - 24, behavior: how }); } else scrollTo({ top: pageEl.getBoundingClientRect().top + scrollY - 16, behavior: how }); }
// The arrows under the books rest at either end, and go away when every book is already in view.
function ends() { for (const hall of $$('.lb-hall', root)) { const row = $('.lb-row', hall), max = row.scrollWidth - row.clientWidth, x = row.scrollLeft, [l, r] = $$('[data-slide]', hall); $('.lb-slide', hall).hidden = row.hidden || max < 4; l.disabled = x < 4; r.disabled = x > max - 4; } }
export function openBook(id) { clearTimeout(turnT); closing = false; open = id; q = ''; turned = calm(); location.hash = 'library'; setTimeout(see, 80); turnT = setTimeout(turn, 620, true); }

function editBook(id) {
  const b = get(id) || newBook('', { state: 'next' }, T()); let pic = b.cover;
  sheet(id ? 'Edit book' : 'Add a book', `<form>${field('Title', `<input name="title" value="${esc(b.title)}" maxlength="140" autocomplete="off" required>`)}${field('Written by', `<input name="by" value="${esc(b.by)}" maxlength="100" autocomplete="off">`)}${id ? '' : `${seg('state', [['next', 'Bucket list'], ['now', 'Reading'], ['done', 'Read']], 'next')}<div data-from>${field('When I’d like to start, if I know', '<input type="date" name="from">')}</div>`}
    <fieldset><legend>Colour</legend><div class="lb-tones">${[['', 'Pick for me'], ...TONES].map(([k, n]) => `<label class="${k ? `c-${k}` : 'any'}" title="${n}"><input type="radio" name="tone" value="${k}" aria-label="${n}" ${k === (b.tone || '') ? 'checked' : ''}></label>`).join('')}</div><div class="lb-tones lb-dyes" hidden></div></fieldset><fieldset><legend>Cover</legend><div class="lb-pick"><i></i><label class="btn">Choose a picture<input type="file" accept="image/*"></label><button type="button" class="link" data-nopic>Remove it</button></div></fieldset><p class="err" role="alert"></p><footer>${id ? '<button type="button" class="btn quiet" data-del>Delete</button>' : '<span></span>'}<button class="btn main">${id ? 'Save' : 'Put it on the shelf'}</button></footer></form>`, el => {
    const f = $('form', el), E = f.elements, picks = $('.lb-dyes', f);
    // With a cover, its own colours are offered first. Without one, or by choice, the cloths.
    let ready = !pic; const worn = () => { if (!ready) return { tone: b.tone }; const v = E.tone.value; return v[0] === '#' ? { tone: b.tone, dye: v, dyed: mark(pic), plain: false } : { tone: v, plain: !!pic }; };
    const offer = async fresh => { const src = pic, l = src ? await dyesOf(src).catch(() => []) : []; if (src !== pic) return; ready = true; const now = fresh ? '' : dyeOf(b); if (now && !l.includes(now)) l.unshift(now); picks.hidden = !l.length; picks.innerHTML = l.length ? `<span>From the cover</span>${l.map((h, i) => `<label style="--cloth:${h}"><input type="radio" name="tone" value="${h}" aria-label="Colour ${i + 1} from the cover"></label>`).join('')}` : ''; const on = l.length && (fresh || !b.plain) ? now || l[0] : null; if (on) $(`[value="${on}"]`, picks).checked = true; else if (!E.tone.value) $(`[value="${b.tone || ''}"]`, f).checked = true; show(); };
    const show = () => { const x = { ...b, title: E.title.value || 'Title', by: E.by.value, ...worn(), cover: pic }, i = $('.lb-pick i', f); i.className = `lb-cover c-${toneOf(x)}`; wear(i, x); i.innerHTML = cover(x); $('[data-nopic]', f).hidden = !pic; if (E.from) $('[data-from]', f).hidden = E.state.value !== 'next'; }; show(); offer(); if (!id) E.title.focus(); f.addEventListener('input', show);
    $('[type=file]', f).onchange = async e => { try { pic = await shrink(e.target.files[0], 560); $('.err', f).textContent = ''; await offer(true); } catch { $('.err', f).textContent = 'That file would not open. Try a JPG or PNG.'; } }; $('[data-nopic]', f).onclick = () => { pic = null; offer(); };
    f.onsubmit = e => { e.preventDefault(); const v = { title: E.title.value.trim(), by: E.by.value.trim(), ...worn(), cover: pic }; if (!v.title) return; const nid = id || uid(), back = commit(S => { if (id) Object.assign(S.books.find(x => x.id === id), v); else S.books.push(newBook(nid, { ...v, state: E.state.value, from: E.state.value === 'next' && E.from.value || null }, T())); }); closeSheet(); if (!id) { q = ''; $('.lb-bar input', root).value = ''; if (open !== nid) toggle(nid); } toast(id ? 'Saved.' : `${v.title} is on the shelf.`, back); };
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
// Where I am in each book: the same bars in the Library and on Today.
function drawBars(ul) {
  const l = shelfOf(S_(), 'now'); dyeAll();
  keyed(ul, l, b => b.id, () => `<li><button class="lb-cover" data-see></button><div><header><button data-see><b></b></button><strong></strong></header><div class="lb-bar-line" role="img"><i></i></div><p><label>Page <input type="number" name="page" min="0" inputmode="numeric"></label> <label>of <input type="number" name="pages" min="1" inputmode="numeric"></label><button class="btn" data-fin>Mark as read</button></p></div></li>`, (li, b) => {
    const f = through(b), c = cover(b), box = $('.lb-cover', li), pc = Math.floor(f * 100); li.className = `c-${toneOf(b)}`; wear(li, b); if (box.dataset.h !== c) { box.dataset.h = c; box.innerHTML = c; } box.setAttribute('aria-label', `Open ${b.title}`); setText($('header b', li), b.title); setText($('header strong', li), f ? `${pc}%` : '');
    const line = $('.lb-bar-line', li); line.style.setProperty('--f', f); line.setAttribute('aria-label', f ? `${pc} percent read` : 'No page yet'); for (const k of ['page', 'pages']) { const i = $(`[name=${k}]`, li); if (i !== document.activeElement || i.dataset.v !== String(b[k] || '')) i.value = b[k] || ''; i.dataset.v = b[k] || ''; i.setAttribute('aria-label', k === 'page' ? `The page I am on in ${b.title}` : `Pages in ${b.title}`); } $('[data-fin]', li).hidden = f < 1;
  });
  return l.length;
}
function wireBars(el, show) {
  const of = x => x.closest('li').dataset.k; on(el, 'click', '.lb-bars [data-see]', b => show(of(b))); on(el, 'change', '.lb-bars input', i => { keep(); const id = of(i), k = i.name, back = commit(S => setPage(S.books.find(b => b.id === id), k, i.value)); const b = get(id); i.value = b[k] || ''; toast(b.page && b.page === b.pages ? 'The last page. Lovely.' : k === 'page' && b.page ? `Page ${b.page}. Saved.` : 'Saved.', back); });
  on(el, 'click', '[data-fin]', x => { keep(); const id = of(x), back = commit(S => setState(S.books.find(b => b.id === id), 'done', T())); toast(`${get(id).title}. Finished, well read.`, back); });
}
export const readingBox = {
  id: 'reading', name: 'Books I’m reading',
  html: () => '<header><h2>Reading</h2><a class="link" href="#library">Bibliophile</a></header><div class="lb-bars"><ul></ul></div><div class="rest"><p>No book open right now.</p><a class="btn" href="#library">Pick one</a></div>',
  mount(el) { wireBars(el, openBook); },
  update(el) { $('.rest', el).hidden = !!drawBars($('ul', el)); },
};
export const page = {
  html: bar => `<header class="head"><h1 class="title"><b>Bibliophile</b></h1><p class="sum big"></p><div class="side">${bar}</div></header>
    <div class="lb-bar"><label class="nb-find">${icon('search')}<input type="search" placeholder="Find a book" aria-label="Find a book" autocomplete="off"></label><button class="btn main" data-add>${icon('add')}Add a book</button></div>
    ${SHELVES.map(([name, states], i) => `<section class="lb-shelf" aria-labelledby="lb-s${i}"><h2 id="lb-s${i}">${name}</h2><div class="lb-hall"><div class="lb-row">${STATES.filter(([k]) => states.includes(k)).map(([k, n]) => `<div class="lb-set" data-set="${k}" role="group" aria-label="${n}"><ul></ul><p><b>${n}</b><span></span></p></div>`).join('')}</div><div class="lb-slide" role="group" aria-label="Move along the shelf"><button class="round" data-slide="-1" aria-label="Books to the left">${icon('back')}</button><button class="round" data-slide="1" aria-label="Books to the right">${icon('on')}</button></div><div class="lb-none"><p></p><button class="btn" data-add>Add a book</button></div></div><div class="lb-below"></div></section>`).join('')}
    <div class="lb-under"><section class="lb-read"><button aria-pressed="false">${svg(120, 140, lantern, 'lantern')}<span><b>I read today</b><small></small></span><i class="tick">${icon('tick')}</i></button><div class="lb-days" role="img"></div></section><div class="lb-side"><section class="lb-bars"><h2>Where I am</h2><ul></ul></section><section class="lb-quote"><h2>Lines I’ve saved</h2><blockquote></blockquote><footer><button class="link" data-from-book></button><div><button class="round" data-q="-1" aria-label="The line before">${icon('back')}</button><button class="round" data-q="1" aria-label="The next line">${icon('on')}</button></div></footer></section></div></div>`,
  mount(el) {
    root = el; open = null; turned = true; pageEl = build(); for (const type of ['pointerover', 'focusin']) on(el, type, '.lb-book', li => { const b = get(li.dataset.k); if (b) face(li, b); }); on(el, 'click', '.lb-spine', b => toggle(b.closest('li').dataset.k)); wireBars(el, id => { if (open !== id) toggle(id); else see(); }); on(el, 'click', '[data-slide]', b => { const row = $('.lb-row', b.closest('.lb-hall')); row.scrollBy({ left: b.dataset.slide * row.clientWidth * .8, behavior: calm() ? 'auto' : 'smooth' }); }); for (const row of $$('.lb-row', el)) { row.addEventListener('scroll', ends, { passive: true }); new ResizeObserver(ends).observe(row); } on(el, 'click', '[data-add]', () => { keep(); editBook(null); }); $('.lb-bar input', el).oninput = e => { keep(); q = e.target.value; clearTimeout(turnT); closing = false; open = null; page.update(el); };
    $('.lb-read button', el).onclick = () => commit(S => { let h = readHabit(S); if (!h) S.habits.unshift(h = { id: 'read', name: 'I read today' }); const d = openDay(S, T()), i = d.habits.indexOf(h.id); i < 0 ? d.habits.push(h.id) : d.habits.splice(i, 1); });
    on(el, 'click', '[data-q]', b => { const k = lines(S_()).length; at = (at + +b.dataset.q + k) % k; page.quote(el); if (!calm()) $('blockquote', el).animate([{ opacity: 0, transform: `translateX(${12 * b.dataset.q}px)` }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' }); }); on(el, 'click', '[data-from-book]', b => { if (open !== b.dataset.fromBook) toggle(b.dataset.fromBook); else see(); });
    el.addEventListener('keydown', e => { if (e.key === 'Escape' && open && !/TEXTAREA|INPUT/.test(e.target.tagName)) toggle(open); });
    if (!page.wired) { page.wired = true; addEventListener('pagehide', keep); document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); }); let was = wide(); addEventListener('resize', () => { if (!root.offsetParent) return; if (was !== wide()) { was = wide(); page.update(root); } if (open) for (const t of $$('textarea', pageEl)) grow(t); }); }
  },
  flush: keep,
  update(el) {
    const S = S_(); if (open && !get(open)) open = null; let any = 0;
    for (const s of $$('.lb-set', el)) { const l = shelfOf(S, s.dataset.set, q); any += l.length; s.hidden = !l.length; keyed($('ul', s), l, b => b.id, spine, paint); setText($('p span', s), String(l.length)); }
    const b = open && get(open), li = b && $(`.lb-book[data-k="${open}"]`, el), home = !li ? null : wide() ? li : $('.lb-below', li.closest('.lb-shelf')); if (home) { if (pageEl.parentNode !== home) home.append(pageEl); fill(b); for (const t of $$('textarea', pageEl)) grow(t); } else pageEl.remove(); for (const sh of $$('.lb-shelf', el)) $('.lb-row', sh).classList.toggle('has-open', !!home && sh.contains(home));
    // An empty shelf says so. While finding a book, a shelf with no match steps aside.
    const w = q.trim(); for (const [i, sh] of $$('.lb-shelf', el).entries()) { const some = $$('.lb-set', sh).some(x => !x.hidden); sh.hidden = !some && !!w && (any > 0 || i > 0); $('.lb-none', sh).hidden = some; $('.lb-row', sh).hidden = !some; $('h2', sh).hidden = !some && !!w; if (some) continue; $('.lb-none button', sh).hidden = i > 0; setText($('.lb-none p', sh), w ? `No book here called “${w}”.` : i ? 'The books you finish will stand here.' : S.books.length ? 'Nothing waiting. What would you like to read next?' : 'An empty shelf is just a list of good evenings to come.'); }
    const c = k => S.books.filter(b => b.state === k).length, year = T().slice(0, 4), did = S.books.filter(b => b.state === 'done' && b.ended?.startsWith(year)).length; setText($('.sum.big', el), !S.books.length ? 'Nothing on the shelf yet.' : [c('now') ? `Reading ${c('now')} ${c('now') === 1 ? 'book' : 'books'}.` : c('next') ? `${c('next')} waiting for you.` : '', did ? `${did} read in ${year}.` : c('done') ? `${c('done')} read so far.` : ''].filter(Boolean).join(' ') || 'All read. What’s next?');
    const h = readHabit(S), yes = !!h && dayOf(S, T()).habits.includes(h.id), r = $('.lb-read button', el), s = h ? streak(S, h.id, T()) : { now: 0, best: 0 }, days = Array.from({ length: 28 }, (_, i) => add(T(), i - 27)), hit = d => !!h && dayOf(S, d).habits.includes(h.id), n = days.filter(hit).length;
    r.setAttribute('aria-pressed', yes); setText($('small', r), s.now > 1 ? `${s.now} days in a row` : yes ? 'The lantern is lit.' : s.best > 1 ? `Best run ${s.best} days. Carry on.` : 'One page counts.'); const D = $('.lb-days', el); D.setAttribute('aria-label', `Read on ${n} of the last 28 days`); D.innerHTML = `<div>${days.map((d, i) => `<i class="${hit(d) ? 'on' : ''}" style="--t:${70 + (i * 37) % 30}%"></i>`).join('')}</div><p><span>${short(days[0])}</span><span>${n} of 28 days</span><span>Today</span></p>`;
    ends(); this.bars(el); this.quote(el);
  },
  bars(el) { $('.lb-bars', el).hidden = !drawBars($('.lb-bars ul', el)); },
  quote(el) { const l = lines(S_()), k = l.length, box = $('.lb-quote', el); if (at >= k) at = 0; const x = l[at], t = $('blockquote', el); setText(t, x ? x.text : 'Open a book and copy a line you want to keep. It will wait for you here.'); t.classList.toggle('none', !x); t.classList.toggle('long', !!x && x.text.length > 150); const b = $('[data-from-book]', el); b.hidden = !x; if (x) { b.dataset.fromBook = x.book.id; setText(b, x.book.title); } for (const r of $$('[data-q]', box)) r.hidden = k < 2; },
};
