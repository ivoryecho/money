// TV and Movies: a set with one title on it, and three rows underneath to browse.
import { store, commit, today, uid } from './store.js';
import { KINDS, ROWS, TINTS, SCENES, tintOf, sceneOf, serial, newTitle, findTitle, rowOf, waiting, nextAir, airText, placeText, planFor, finish, start, shelve, drop, watched, nextSeason, push, featured } from './screen.js';
import { near, short, diff } from './dates.js';
import { shrink } from './month.js';
import { scene } from './scenes.js';
import { icon, STAR } from './ink.js';
import { $, $$, esc, on, calm, keyed, setText, seg, sheet, closeSheet, toast, field } from './ui.js';
const S_ = () => store.S, T = today, get = (id, S = S_()) => S.shows.find(x => x.id === id), cap = s => s.replace(/^./, c => c.toUpperCase());
let root = null, cur = null, kind = 'all', q = '', shown = '';
const face = x => x.pic ? `<i class="tv-pic" style="background-image:url(${x.pic})"></i>` : scene(sceneOf(x)), faceKey = x => x.pic ? x.pic.slice(-40) : sceneOf(x);
const past = (d, t) => diff(d, t) > 1 ? short(d) : near(d, t); // "Saturday" would sound like the one to come
const kindName = x => KINDS.find(k => k[0] === x.kind)[1];
const change = (fn, say) => { const back = commit(S => fn(S, get(cur, S))); if (say) toast(say, back); };

/* Changing what is on: the picture shrinks to a line, as an old set does, and opens on the next one. */
function tune(id, scroll = true) {
  if (scroll && $('.tv-set', root).getBoundingClientRect().top < 0) scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' });
  if (cur === id && shown) return; const g = $('.tv-glass > div', root); cur = id; if (calm()) return page.update(root);
  g.getAnimations().forEach(a => a.cancel()); g.animate([{ transform: 'none' }, { transform: 'scale(1, .012)', filter: 'brightness(2)', offset: .7 }, { transform: 'scale(.02, .008)', filter: 'brightness(3)' }], { duration: 170, easing: 'ease-in' }).onfinish = () => { page.update(root); g.animate([{ transform: 'scale(.02, .008)', filter: 'brightness(3)' }, { transform: 'scale(1, .012)', filter: 'brightness(2)', offset: .35 }, { transform: 'none', filter: 'none' }], { duration: 230, easing: 'ease-out' }); $('.tv-say', root).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 }); };
}
export function openShow(id) { cur = id; shown = ''; if (location.hash !== '#watch') location.hash = 'watch'; else page.update(root); }

function done(date) { let x; change((S, y) => { finish(S, y, date, uid); x = y; }, `${get(cur).title}. Finished. How was it?`); return x; }
function pickDay() {
  const x = get(cur), film = !serial(x), was = x.state === 'done';
  sheet(was ? 'When did I watch it?' : film ? 'When shall I watch it?' : 'When shall I start it?', `<p class="note">${film || was ? 'It goes on the Calendar as a ticket.' : 'It shows on the Calendar that day.'}</p><form>${field('Day', `<input type="date" name="d" value="${(was ? x.ended : x.from) || T()}" ${was ? `max="${T()}"` : `min="${T()}"`} required>`)}<footer>${(was ? x.ended : x.from) ? `<button type="button" class="btn quiet" data-no>${was ? 'I don’t remember' : 'No day yet'}</button>` : '<span></span>'}<button class="btn main">Save</button></footer></form>`, el => {
    const f = $('form', el), put = d => { closeSheet(); change((S, y) => was ? finish(S, y, d, uid) : planFor(S, y, d, uid), d ? `${x.title}, ${near(d, T())}.` : 'No day set.'); };
    f.onsubmit = e => { e.preventDefault(); if (f.elements.d.value) put(f.elements.d.value); }; const n = $('[data-no]', f); if (n) n.onclick = () => put(null);
  });
}
function airing() {
  const x = get(cur), a = nextAir(x, T()) || x.air;
  sheet('New episodes', `<p class="note">Each one shows on the Calendar on its day, and under Coming up on Today.</p><form><div class="two">${field('Next one comes out', `<input type="date" name="d" value="${a?.date || ''}" required>`)}${field('Episode number', `<input name="n" type="number" inputmode="numeric" min="1" max="2000" value="${a?.ep || x.ep + 1}" required>`)}</div><div class="field"><span>And after that</span>${seg('gap', [[7, 'Every week'], [1, 'Every day'], [0, 'Just this one']], x.air?.gap ?? 7)}</div>${field('Episodes in this season, if I know', `<input name="eps" type="number" inputmode="numeric" min="1" max="2000" value="${x.eps ?? ''}">`)}<p class="err" role="alert"></p><footer>${x.air ? '<button type="button" class="btn quiet" data-no>Stop showing them</button>' : '<span></span>'}<button class="btn main">Save</button></footer></form>`, el => {
    const f = $('form', el), E = f.elements;
    f.onsubmit = e => { e.preventDefault(); const n = +E.n.value, eps = +E.eps.value || null; if (eps && n > eps) return $('.err', f).textContent = `That season has ${eps} episodes, so episode ${n} can’t come out.`; closeSheet(); change((S, y) => { y.air = { date: E.d.value, ep: n, gap: +E.gap.value }; y.eps = eps; }, `Episode ${n}, ${near(E.d.value, T())}. It’s on the Calendar.`); };
    const no = $('[data-no]', f); if (no) no.onclick = () => { closeSheet(); change((S, y) => y.air = null, 'No more new episode days.'); };
  });
}
function edit(id) {
  const x = id ? get(id) : newTitle('', { kind: kind === 'all' ? 'film' : kind }); let pic = x.pic;
  sheet(id ? 'Edit' : 'Add a title', `<form>${field('Title', `<input name="title" value="${esc(x.title)}" maxlength="140" autocomplete="off" required>`)}<div class="field"><span>It’s a</span>${seg('kind', KINDS, x.kind)}</div>${id ? '' : `<div class="field"><span>Where it goes</span>${seg('state', ROWS, 'next')}</div>`}
    <div class="two">${field('Where I watch it', `<input name="where" value="${esc(x.where)}" maxlength="60" autocomplete="off" placeholder="Netflix, cinema">`)}${field('With whom', `<input name="note" value="${esc(x.note)}" maxlength="120" autocomplete="off" placeholder="With my brother">`)}</div>
    <div class="tv-three" data-serial>${field('Season', `<input name="season" type="number" inputmode="numeric" min="1" max="99" value="${x.season ?? ''}">`)}${field('Watched up to', `<input name="ep" type="number" inputmode="numeric" min="0" max="2000" value="${x.ep || ''}">`)}${field('Episodes', `<input name="eps" type="number" inputmode="numeric" min="1" max="2000" value="${x.eps ?? ''}">`)}</div>
    <div class="dump">${field('What it’s about', `<textarea name="about" rows="3">${esc(x.about)}</textarea>`)}</div>${x.state === 'done' && id ? `<div class="dump">${field('How it was', `<textarea name="review" rows="3">${esc(x.review)}</textarea>`)}</div>` : ''}
    <fieldset><legend>Picture</legend><div class="tv-pick"><label class="btn">Use a poster<input type="file" accept="image/*"></label><button type="button" class="link" data-nopic>Go back to a drawing</button></div><div class="tv-draw"><div class="tv-tints">${TINTS.map(k => `<label class="c-${k}"><input type="radio" name="tone" value="${k}" aria-label="${k}" ${k === tintOf(x) ? 'checked' : ''}></label>`).join('')}</div><div class="tv-scenes">${SCENES.map(k => `<label><input type="radio" name="scene" value="${k}" aria-label="${k}" ${k === sceneOf(x) ? 'checked' : ''}><i>${scene(k)}</i></label>`).join('')}</div></div></fieldset><p class="err" role="alert"></p><footer>${id ? '<button type="button" class="btn quiet" data-del>Delete</button>' : '<span></span>'}<button class="btn main">${id ? 'Save' : 'Add it'}</button></footer></form>`, el => {
    const f = $('form', el), E = f.elements, err = $('.err', f); let touched = !!(id && (x.tone || x.scene));
    const draw = () => { const guess = { title: E.title.value.trim() }; if (!touched && !id) { E.tone.value = tintOf(guess); E.scene.value = sceneOf(guess); } $('[data-serial]', f).hidden = E.kind.value === 'film'; $('.tv-draw', f).hidden = !!pic; $('.tv-draw', f).className = `tv-draw c-${E.tone.value}`; $('[data-nopic]', f).hidden = !pic; $('.tv-pick', f).style.setProperty('--p', pic ? `url(${pic})` : 'none'); $('.tv-pick', f).classList.toggle('has', !!pic); };
    draw(); if (!id) E.title.focus(); f.addEventListener('input', e => { if (/tone|scene/.test(e.target.name)) touched = true; draw(); });
    $('[type=file]', f).onchange = async e => { try { pic = await shrink(e.target.files[0], 760); err.textContent = ''; draw(); } catch { err.textContent = 'That file would not open. Try a JPG or PNG.'; } }; $('[data-nopic]', f).onclick = () => { pic = null; draw(); };
    f.onsubmit = e => {
      e.preventDefault(); const film = E.kind.value === 'film', num = k => Math.max(0, Math.round(+E[k].value || 0)) || null, v = { title: E.title.value.trim(), kind: E.kind.value, where: E.where.value.trim(), note: E.note.value.trim(), about: E.about.value.trim(), pic, season: film ? null : num('season'), ep: film ? 0 : num('ep') || 0, eps: film ? null : num('eps') }; if (!v.title) return;
      if (touched) Object.assign(v, { tone: E.tone.value, scene: E.scene.value }); if (E.review) v.review = E.review.value.trim(); if (v.eps && v.ep > v.eps) return err.textContent = `There are ${v.eps} episodes, so I can’t have watched ${v.ep}.`;
      const same = !id && findTitle(S_(), v.title); if (same) { closeSheet(); tune(same.id); return toast(`${same.title} is already here.`); }
      const nid = id || uid(), back = commit(S => { if (id) { const y = get(id, S); delete y.auto; Object.assign(y, v); push(S, y); } else { const y = newTitle(nid, v); S.shows.push(y); if (E.state.value === 'now') start(S, y, T()); if (E.state.value === 'done') finish(S, y, null, uid); } }); closeSheet(); if (!id) { kind = 'all'; q = ''; $('.tv-bar input[type=search]', root).value = ''; $(`[name=tvkind][value=all]`, root).checked = true; page.update(root); setTimeout(() => tune(nid), calm() ? 0 : 200); } toast(id ? 'Saved.' : `${v.title} is on your list.`, back);
    };
    const d = $('[data-del]', f); if (d) d.onclick = () => { const back = commit(S => drop(S, get(id, S))); closeSheet(); toast(`${x.title} is off your list.${x.ev ? ' Its ticket is off the Calendar too.' : ''}`, back); };
  });
}
// Leave it to chance: a few flicks through what is up next, and it stops on one.
async function surprise() {
  const l = rowOf(S_(), 'next', { kind, q }, T()).filter(x => x.id !== cur); if (!l.length) return; const x = l[Math.floor(Math.random() * l.length)]; scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' });
  if (!calm()) { const g = $('.tv-glass > div', root); for (let i = 0; i < Math.min(5, l.length + 1); i++) { const y = l[(i + 1) % l.length]; g.className = `c-${tintOf(y)}`; g.innerHTML = face(y); await new Promise(r => setTimeout(r, 90 + i * 25)); } shown = ''; }
  tune(x.id, false); toast(`${x.title}, then?`);
}

function stage(el) {
  const S = S_(), t = T(); let x = cur && get(cur); if (!x) { x = featured(S, t); cur = x?.id || null; } const box = $('.tv-stage', el), g = $('.tv-glass > div', el), say = $('.tv-say', el); box.classList.toggle('off', !x);
  if (!x) { g.className = ''; g.innerHTML = '<p>Nothing on yet</p>'; say.innerHTML = '<h2>What shall we watch?</h2><p class="tv-about">Add something you’re watching, something you mean to, or something you loved.</p><div class="tv-acts"><button class="btn main" data-add>Add a title</button></div>'; shown = 'none'; return; }
  const w = waiting(x, t), film = !serial(x), now = x.state === 'now', status = w ? airText(x, t) : now ? 'Watching' : x.state === 'done' ? (x.ended ? `Finished ${past(x.ended, t)}` : 'Finished') : x.from ? `${film ? 'Planned for' : 'Starting'} ${near(x.from, t)}` : 'Up next';
  const facts = [kindName(x), placeText(x), x.where && (/cinema|theatre/i.test(x.where) ? `at the ${x.where.replace(/^the /i, '').toLowerCase()}` : `on ${x.where}`), x.note.replace(/^anime\b[.,]?\s*/i, '').replace(/^(With|Started)/, m => m.toLowerCase())].filter(Boolean).join(', '), key = JSON.stringify([x, status, t]); if (key === shown) return; const fk = `${x.id}${faceKey(x)}${tintOf(x)}`; if (g.dataset.k !== fk || !shown) { g.dataset.k = fk; g.className = `c-${tintOf(x)}`; g.innerHTML = face(x); } shown = key;
  const strip = !film && now && x.eps && x.eps <= 26 ? `<div class="tv-strip" role="group" aria-label="Episodes watched">${Array.from({ length: x.eps }, (_, i) => i + 1).map(k => `<button data-ep="${k}" class="${k === x.ep + 1 ? 'nx' : ''}" aria-pressed="${k <= x.ep}" aria-label="Episode ${k}${k <= x.ep ? ', watched' : ''}">${k}</button>`).join('')}</div>` : !film && now && x.ep ? `<p class="tv-count"><button class="round" data-less aria-label="One episode back">${icon('minus')}</button><b>${x.ep}</b><span>${x.eps ? `of ${x.eps} ` : ''}episodes watched</span></p>` : '';
  const acts = now ? `${film ? '<button class="btn main" data-fin>Finished it</button>' : `<button class="btn main" data-one>Watched episode ${x.ep + 1}</button><button class="btn" data-air>${x.air ? 'New episode days' : 'When’s the next one?'}</button>${x.eps ? '' : '<button class="btn" data-fin>Finished it</button>'}`}` : x.state === 'next' ? `${film ? '<button class="btn main" data-fin>Watched it today</button>' : '<button class="btn main" data-start>Start watching</button>'}<button class="btn" data-day>${x.from ? 'Change the day' : 'Pick a day'}</button>` : `${film ? '' : '<button class="btn" data-season>Start the next season</button>'}<button class="btn" data-day>${x.ended ? 'Change the day' : 'When was it?'}</button>`;
  const had = say.contains(document.activeElement) && document.activeElement; const back = had && [...had.attributes].find(a => a.name.startsWith('data-'));
  say.innerHTML = `<p class="tv-status ${w ? 'new' : ''}">${esc(cap(status))}</p><h2 class="${x.title.length > 26 ? 's' : x.title.length > 13 ? 'm' : ''}">${esc(x.title)}</h2><p class="tv-facts">${esc(facts)}${!w && now && airText(x, t) ? `. ${esc(airText(x, t))}` : ''}</p>
    ${x.state === 'done' ? `<div class="tv-stars" role="group" aria-label="My rating">${[1, 2, 3, 4, 5].map(k => `<button data-star="${k}" aria-pressed="${k <= x.rate}" aria-label="${k} ${k === 1 ? 'star' : 'stars'}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg></button>`).join('')}</div>` : strip}${x.state === 'done' && x.review ? `<p class="tv-about">${esc(x.review)}</p>` : x.about ? `<p class="tv-about">${esc(x.about)}</p>` : ''}
    <div class="tv-acts">${acts}<button class="btn" data-edit>${x.state === 'done' && !x.review ? 'Say how it was' : 'Edit'}</button>${x.state === 'next' ? '' : '<button class="link" data-shelve>Put back in up next</button>'}</div>`; if (back) $(`.tv-say [${back.name}="${CSS.escape(back.value)}"]`, el)?.focus({ preventScroll: true });
}
const under = (x, t) => x.state === 'now' ? (airText(x, t) || cap(placeText(x)) || 'Watching') : x.state === 'next' ? (x.from ? cap(near(x.from, t)) : x.where || kindName(x)) : x.ended ? cap(past(x.ended, t)) : kindName(x);
const stars = k => k ? `<i class="stars" role="img" aria-label="${k} out of 5 stars">${[1, 2, 3, 4, 5].map(i => `<svg class="ico ${i <= k ? 'full' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join('')}</i>` : '';
function ends() { for (const r of $$('.tv-row', root)) { const l = $('ul', r), over = l.scrollWidth - l.clientWidth > 4; $('.tv-slide', r).hidden = !over; $('[data-slide="-1"]', r).disabled = l.scrollLeft < 4; $('[data-slide="1"]', r).disabled = l.scrollLeft > l.scrollWidth - l.clientWidth - 4; } }

export const page = {
  html: bar => `<header class="head"><h1 class="title"><b>TV and Movies</b></h1><p class="sum big"></p><div class="side">${bar}</div></header>
    <section class="night tv-stage" aria-label="On now"><div class="tv-say" aria-live="polite"></div><div class="tv-set" aria-hidden="true"><svg class="tv-ears ink" viewBox="0 0 200 90"><path d="M100 88L58 8M100 88l52-70"/><circle class="solid" cx="58" cy="8" r="4"/><circle class="solid" cx="152" cy="18" r="4"/><path class="solid" d="M78 88q22-22 44 0z"/></svg><div class="tv-glass"><div></div></div><i></i><i></i></div></section>
    <div class="tv-bar">${seg('tvkind', [['all', 'All'], ['film', 'Films'], ['show', 'Series'], ['anime', 'Anime']], 'all')}<label class="nb-find">${icon('search')}<input type="search" placeholder="Find a title" aria-label="Find a title" autocomplete="off"></label><button class="btn main" data-add>${icon('add')}Add a title</button></div>
    ${ROWS.map(([k, n]) => `<section class="tv-row" data-row="${k}" aria-labelledby="tv-${k}"><header><h2 id="tv-${k}">${n}</h2><span></span>${k === 'next' ? '<button class="btn" data-luck>Pick one for me</button>' : ''}<div class="tv-slide"><button class="round" data-slide="-1" aria-label="${n}, to the left">${icon('back')}</button><button class="round" data-slide="1" aria-label="${n}, to the right">${icon('on')}</button></div></header><ul></ul><p class="none"></p></section>`).join('')}`,
  mount(el) {
    root = el; shown = ''; for (const l of $$('.tv-row ul', el)) { l.addEventListener('scroll', ends, { passive: true }); new ResizeObserver(ends).observe(l); }
    on(el, 'click', '[data-slide]', b => { const l = $('ul', b.closest('.tv-row')); l.scrollBy({ left: b.dataset.slide * l.clientWidth * .8, behavior: calm() ? 'auto' : 'smooth' }); }); on(el, 'click', '.tv-card', b => tune(b.closest('li').dataset.k)); on(el, 'click', '[data-add]', () => edit(null)); on(el, 'click', '[data-edit]', () => edit(cur)); on(el, 'click', '[data-luck]', surprise);
    on(el, 'change', '[name=tvkind]', i => { kind = i.value; page.update(el); }); $('input[type=search]', el).oninput = e => { q = e.target.value; page.update(el); };
    const upTo = k => { const x = get(cur); let last; const back = commit(S => last = watched(S, get(cur, S), k, T(), uid)); toast(last ? `That was the last one. ${x.title} is finished.` : k > x.ep || k >= get(cur).ep ? `Episode ${k}, watched.` : `Back to episode ${k}.`, back); };
    on(el, 'click', '[data-one]', () => upTo(get(cur).ep + 1)); on(el, 'click', '[data-less]', () => upTo(get(cur).ep - 1)); on(el, 'click', '[data-ep]', b => { const k = +b.dataset.ep; upTo(k === get(cur).ep ? k - 1 : k); });
    on(el, 'click', '[data-fin]', () => done(T())); on(el, 'click', '[data-start]', () => change((S, x) => start(S, x, T()), `${get(cur).title}. Enjoy.`)); on(el, 'click', '[data-day]', pickDay); on(el, 'click', '[data-air]', airing); on(el, 'click', '[data-season]', () => change((S, x) => nextSeason(S, x, T()), 'A new season. Enjoy.')); on(el, 'click', '[data-shelve]', () => change((S, x) => shelve(S, x), `${get(cur).title} is up next again.`));
    on(el, 'click', '[data-star]', b => change((S, x) => { const k = +b.dataset.star; x.rate = x.rate === k ? 0 : k; push(S, x); }));
  },
  update(el) {
    const S = S_(), t = T(), n = S.shows.filter(x => x.state === 'now').length, fresh = S.shows.filter(x => x.state === 'now' && waiting(x, t)).length; stage(el);
    setText($('.sum.big', el), fresh ? `${fresh === 1 ? 'A new episode is' : `New episodes of ${fresh} shows are`} waiting.` : n ? `${n} on the go.` : S.shows.length ? 'Nothing on the go. Pick something.' : '');
    for (const [k] of ROWS) {
      const r = $(`[data-row="${k}"]`, el), l = rowOf(S, k, { kind, q }, t), any = S.shows.some(x => x.state === k); setText($('header span', r), l.length ? String(l.length) : ''); const luck = $('[data-luck]', r); if (luck) luck.hidden = l.length < 2;
      setText($('.none', r), l.length ? '' : any ? 'Nothing here with that filter.' : { now: 'Nothing half-watched.', next: 'Things you mean to watch wait here.', done: 'What you finish lands here, with your stars.' }[k]); $('.none', r).hidden = l.length > 0; $('ul', r).hidden = !l.length;
      keyed($('ul', r), l, x => x.id, () => '<li><button class="tv-card"><span class="tv-poster"><i></i><b></b><em>New</em></span><strong></strong><small></small></button><div></div></li>', (li, x) => { const b = $('.tv-card', li), p = $('.tv-poster', li), i = $('.tv-poster > i', li), fk = faceKey(x); p.className = `tv-poster c-${tintOf(x)} ${x.pic ? 'pic' : ''}`; if (i.dataset.k !== fk) { i.dataset.k = fk; i.innerHTML = face(x); } const w = x.title.split(/\s+/).reduce((a, s) => Math.max(a, s.length), 0); const h = $('.tv-poster > b', li); h.className = w > 10 || x.title.length > 24 ? 's' : ''; setText(h, x.title); $('.tv-poster > em', li).hidden = !(x.state === 'now' && waiting(x, t)); setText($('strong', li), x.pic ? x.title : ''); setText($('small', li), under(x, t)); b.setAttribute('aria-label', `${x.title}, ${under(x, t)}`); b.setAttribute('aria-current', x.id === cur); const f = $('div', li); const bar = x.state === 'now' && x.eps ? `<u style="--f:${x.ep / x.eps}"></u>` : x.state === 'done' ? stars(x.rate) : ''; if (f.dataset.h !== bar) { f.dataset.h = bar; f.innerHTML = bar; } });
    }
    ends();
  },
};
