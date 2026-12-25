// TV and Movies: one title across the top of a dark page, rows of cards to slide through, and a page of its own for each title.
import { store, commit, today, uid } from './store.js';
import { KINDS, ROWS, TINTS, SCENES, tintOf, sceneOf, serial, newTitle, findTitle, rowOf, waiting, airs, nextAir, airText, placeText, planFor, finish, start, shelve, drop, watched, nextSeason, push, featured, soon, topTen, playAt, seenText, seenFrom } from './screen.js';
import { near, short, diff, weekday } from './dates.js';
import { shrink } from './month.js';
import { scene } from './scenes.js';
import { icon, STAR } from './ink.js';
import { $, $$, esc, on, calm, keyed, setText, seg, sheet, closeSheet, toast, field } from './ui.js';
const S_ = () => store.S, T = today, get = (id, S = S_()) => S.shows.find(x => x.id === id), cap = s => s.replace(/^./, c => c.toUpperCase());
let root = null, cur = null, lead = null, kind = 'all', q = '', pend = null, wide = null, every = false, popT, popFor = null;
const face = x => x.pic ? `<i class="tv-pic" style="background-image:url(${x.pic})"></i>` : scene(sceneOf(x)), faceKey = x => x.pic ? x.pic.slice(-40) : sceneOf(x);
const past = (d, t) => d.slice(0, 4) < t.slice(0, 4) && diff(d, t) > 300 ? `${short(d)} ${d.slice(0, 4)}` : diff(d, t) > 1 ? short(d) : near(d, t); // "Saturday" would sound like the one to come
const kindName = x => KINDS.find(k => k[0] === x.kind)[1];
const change = (fn, say) => { const back = commit(S => fn(S, get(cur, S))); if (say) toast(say, back); };
const D = () => $('#sheet'), inMore = () => D().open && !!$('.nf-title', D());
// The small forms look like the page they came from. From a title's own page they go back to it.
let from = false; const form = (...a) => { from = inMore(); unpop(); sheet(...a); D().classList.add('nf'); }, leave = () => from && get(cur) ? more(cur) : closeSheet();
export function openShow(id) { if (location.hash === '#watch') return more(id); pend = id; location.hash = 'watch'; }

function done(date) { let x; change((S, y) => { finish(S, y, date, uid); x = y; }, `${get(cur).title}. Finished. How was it?`); return x; }
function pickDay() {
  const x = get(cur), film = !serial(x), was = x.state === 'done';
  form(was ? 'When did I watch it?' : film ? 'When shall I watch it?' : 'When shall I start it?', `<p class="note">${film || was ? 'It goes on the Calendar as a ticket.' : 'It shows on the Calendar that day.'}</p><form>${field('Day', `<input type="date" name="d" value="${(was ? x.ended : x.from) || T()}" ${was ? `max="${T()}"` : `min="${T()}"`} required>`)}<footer>${(was ? x.ended : x.from) ? `<button type="button" class="btn quiet" data-no>${was ? 'I don’t remember' : 'No day yet'}</button>` : '<span></span>'}<button class="btn main">Save</button></footer></form>`, el => {
    const f = $('form', el), put = d => { leave(); change((S, y) => was ? finish(S, y, d, uid) : planFor(S, y, d, uid), d ? `${x.title}, ${near(d, T())}.` : 'No day set.'); };
    f.onsubmit = e => { e.preventDefault(); if (f.elements.d.value) put(f.elements.d.value); }; const n = $('[data-no]', f); if (n) n.onclick = () => put(null);
  });
}
function airing() {
  const x = get(cur), a = nextAir(x, T()) || x.air;
  form('New episodes', `<p class="note">Each one shows on the Calendar on its day, and under Coming up on Today.</p><form><div class="two">${field('Next one comes out', `<input type="date" name="d" value="${a?.date || ''}" required>`)}${field('Episode number', `<input name="n" type="number" inputmode="numeric" min="1" max="2000" value="${a?.ep || x.ep + 1}" required>`)}</div><div class="field"><span>And after that</span>${seg('gap', [[7, 'Every week'], [1, 'Every day'], [0, 'Just this one']], x.air?.gap ?? 7)}</div>${field('Episodes in this season, if I know', `<input name="eps" type="number" inputmode="numeric" min="1" max="2000" value="${x.eps ?? ''}">`)}<p class="err" role="alert"></p><footer>${x.air ? '<button type="button" class="btn quiet" data-no>Stop showing them</button>' : '<span></span>'}<button class="btn main">Save</button></footer></form>`, el => {
    const f = $('form', el), E = f.elements;
    f.onsubmit = e => { e.preventDefault(); const n = +E.n.value, eps = +E.eps.value || null; if (eps && n > eps) return $('.err', f).textContent = `That season has ${eps} episodes, so episode ${n} can’t come out.`; leave(); change((S, y) => { y.air = { date: E.d.value, ep: n, gap: +E.gap.value }; y.eps = eps; }, `Episode ${n}, ${near(E.d.value, T())}. It’s on the Calendar.`); };
    const no = $('[data-no]', f); if (no) no.onclick = () => { leave(); change((S, y) => y.air = null, 'No more new episode days.'); };
  });
}
function edit(id) {
  const x = id ? get(id) : newTitle('', { kind: kind === 'all' ? 'film' : kind }); let pic = x.pic;
  form(id ? 'Edit' : 'Add a title', `<form>${field('Title', `<input name="title" value="${esc(x.title)}" maxlength="140" autocomplete="off" required>`)}<div class="field"><span>It’s a</span>${seg('kind', KINDS, x.kind)}</div>${id ? '' : `<div class="field"><span>Where it goes</span>${seg('state', ROWS, 'next')}</div>`}
    <div class="two">${field('Where I watch it', `<input name="where" value="${esc(x.where)}" maxlength="60" autocomplete="off" placeholder="Netflix, cinema">`)}${field('With whom', `<input name="note" value="${esc(x.note)}" maxlength="120" autocomplete="off" placeholder="With my brother">`)}</div>
    <div class="tv-three" data-serial>${field('Season', `<input name="season" type="number" inputmode="numeric" min="1" max="99" value="${x.season ?? ''}">`)}${field('Watched up to', `<input name="ep" type="number" inputmode="numeric" min="0" max="2000" value="${x.ep || ''}">`)}${field('Episodes', `<input name="eps" type="number" inputmode="numeric" min="1" max="2000" value="${x.eps ?? ''}">`)}</div>
    <div class="two" data-serial>${field('Coming back with', `<input name="what" value="${esc(x.back?.what || '')}" maxlength="40" autocomplete="off" placeholder="Season 4, or Part 2">`)}${field('On', `<input type="date" name="back" value="${x.back?.date || ''}">`)}</div><div class="dump" data-serial>${field('Seasons I’ve seen before this one', `<textarea name="seen" rows="2" placeholder="Season 1, 24 episodes">${esc(seenText(x))}</textarea>`)}</div>
    <div class="dump">${field('What it’s about', `<textarea name="about" rows="3">${esc(x.about)}</textarea>`)}</div>${x.state === 'done' && id ? `<div class="dump">${field('How it was', `<textarea name="review" rows="3">${esc(x.review)}</textarea>`)}</div>` : ''}
    <fieldset><legend>Picture</legend><div class="tv-pick"><label class="btn">Use a poster<input type="file" accept="image/*"></label><button type="button" class="link" data-nopic>Go back to a drawing</button></div><div class="tv-draw"><div class="tv-tints">${TINTS.map(k => `<label class="c-${k}"><input type="radio" name="tone" value="${k}" aria-label="${k}" ${k === tintOf(x) ? 'checked' : ''}></label>`).join('')}</div><div class="tv-scenes">${SCENES.map(k => `<label><input type="radio" name="scene" value="${k}" aria-label="${k}" ${k === sceneOf(x) ? 'checked' : ''}><i>${scene(k)}</i></label>`).join('')}</div></div></fieldset><p class="err" role="alert"></p><footer>${id ? '<button type="button" class="btn quiet" data-del>Delete</button>' : '<span></span>'}<button class="btn main">${id ? 'Save' : 'Add it'}</button></footer></form>`, el => {
    const f = $('form', el), E = f.elements, err = $('.err', f); let touched = !!(id && (x.tone || x.scene));
    const draw = () => { const guess = { title: E.title.value.trim() }; if (!touched && !id) { E.tone.value = tintOf(guess); E.scene.value = sceneOf(guess); } $$('[data-serial]', f).forEach(d => d.hidden = E.kind.value === 'film'); $('.tv-draw', f).hidden = !!pic; $('.tv-draw', f).className = `tv-draw c-${E.tone.value}`; $('[data-nopic]', f).hidden = !pic; $('.tv-pick', f).style.setProperty('--p', pic ? `url(${pic})` : 'none'); $('.tv-pick', f).classList.toggle('has', !!pic); };
    draw(); if (!id) E.title.focus(); f.addEventListener('input', e => { if (/tone|scene/.test(e.target.name)) touched = true; draw(); });
    $('[type=file]', f).onchange = async e => { try { pic = await shrink(e.target.files[0], 760); err.textContent = ''; draw(); } catch { err.textContent = 'That file would not open. Try a JPG or PNG.'; } }; $('[data-nopic]', f).onclick = () => { pic = null; draw(); };
    f.onsubmit = e => {
      e.preventDefault(); const film = E.kind.value === 'film', num = k => Math.max(0, Math.round(+E[k].value || 0)) || null, v = { title: E.title.value.trim(), kind: E.kind.value, where: E.where.value.trim(), note: E.note.value.trim(), about: E.about.value.trim(), pic, season: film ? null : num('season'), ep: film ? 0 : num('ep') || 0, eps: film ? null : num('eps'), seen: film ? [] : seenFrom(E.seen.value, x.seen), back: !film && E.back.value ? { what: E.what.value.trim() || 'New season', date: E.back.value } : null }; if (!v.title) return;
      if (touched) Object.assign(v, { tone: E.tone.value, scene: E.scene.value }); if (E.review) v.review = E.review.value.trim(); if (v.eps && v.ep > v.eps) return err.textContent = `There are ${v.eps} episodes, so I can’t have watched ${v.ep}.`;
      const same = !id && findTitle(S_(), v.title); if (same) { more(same.id); return toast(`${same.title} is already here.`); }
      const nid = id || uid(), back = commit(S => { if (id) { const y = get(id, S); delete y.auto; Object.assign(y, v); push(S, y); } else { const y = newTitle(nid, v); S.shows.push(y); if (E.state.value === 'now') start(S, y, T()); if (E.state.value === 'done') finish(S, y, null, uid); } }); if (id) leave(); else { closeSheet(); lead = nid; kind = 'all'; q = ''; $('.nf-top input[type=search]', root).value = ''; $('[name=tvkind][value=all]', root).checked = true; page.update(root); scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); } toast(id ? 'Saved.' : `${v.title} is on your list.`, back);
    };
    const d = $('[data-del]', f); if (d) d.onclick = () => { const back = commit(S => drop(S, get(id, S))); closeSheet(); toast(`${x.title} is off your list.${x.ev ? ' Its ticket is off the Calendar too.' : ''}`, back); };
  });
}

const stars = x => `<div class="nf-stars" role="group" aria-label="My rating">${[1, 2, 3, 4, 5].map(k => `<button data-star="${k}" aria-pressed="${k <= x.rate}" aria-label="${k} ${k === 1 ? 'star' : 'stars'}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg></button>`).join('')}</div>`;
const on_ = (d, t) => `${/^\d/.test(near(d, t)) ? 'on ' : ''}${near(d, t)}`;
const status = (x, t) => waiting(x, t) ? airText(x, t) : x.state === 'now' ? airText(x, t) || 'Watching' : x.state === 'done' ? (x.back ? x.back.date > t ? `${x.back.what} ${on_(x.back.date, t)}` : `${x.back.what} is out` : x.ended ? `Finished ${past(x.ended, t)}` : 'Finished') : x.from && x.season > 1 ? (x.from > t ? `Season ${x.season} ${on_(x.from, t)}` : `Season ${x.season} is out`) : x.from ? `${serial(x) ? 'Starting' : 'Planned for'} ${near(x.from, t)}` : 'Up next';
const facts = x => [kindName(x), cap(placeText(x)), x.where].filter(Boolean).map(s => `<span>${esc(s)}</span>`).join('');
const size = t => t.length > 26 ? 's' : t.length > 13 ? 'm' : '';
// The things I can do with a title, the likeliest one first.
function acts(x) {
  const film = !serial(x), url = playAt(x), l = [];
  if (url && x.state !== 'done') l.push(`<a class="btn" href="${esc(url)}" target="_blank" rel="noopener">${icon('play')}Play on ${esc(x.where)}</a>`);
  if (x.state === 'now') l.push(film ? `<button class="btn" data-fin>${icon('tick')}Finished it</button>` : `<button class="btn" data-one>${icon('tick')}Watched episode ${x.ep + 1}</button>`);
  if (x.state === 'next') l.push(film ? `<button class="btn" data-fin>${icon('tick')}Watched it</button>` : `<button class="btn" data-start>${url ? '' : icon('play')}Start watching</button>`, `<button class="btn" data-day>${icon('calendar')}${x.from ? 'Change the day' : 'Pick a day'}</button>`);
  if (x.state === 'done') l.push(film ? '' : `<button class="btn" data-season>${icon('play')}Start ${x.back && /part/i.test(x.back.what) ? esc(x.back.what.toLowerCase()) : 'the next season'}</button>`, `<button class="btn" data-edit>${x.review ? 'Edit' : 'Say how it was'}</button>`);
  return l.filter(Boolean);
}

/* The big one at the top */
function bill(el) {
  const S = S_(), t = T(), pool = { shows: S.shows.filter(x => kind === 'all' || x.kind === kind) }, x = pool.shows.find(y => y.id === lead) || featured(pool, t), b = $('.nf-bill', el); b.hidden = !!q.trim(); lead = x?.id || null; el.classList.toggle('nf-find', !!q.trim()); b.classList.toggle('none', !x);
  const key = x ? JSON.stringify([x, t]) : `none${kind}`; if (b.dataset.key === key) return; b.dataset.key = key; b.dataset.id = x?.id || '';
  const art = $('.nf-art', b), k = x ? `${x.id}${faceKey(x)}${tintOf(x)}` : ''; if (art.dataset.k !== k) { art.dataset.k = k; art.className = `nf-art ${x ? `c-${tintOf(x)} ${x.pic ? 'pic' : ''}` : ''}`; art.innerHTML = x ? `<div>${face(x)}</div>` : ''; if (!calm()) art.firstChild?.animate([{ opacity: 0, transform: 'scale(1.05)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.2,.8,.25,1)' }); }
  $('.nf-say', b).innerHTML = x ? `<p class="nf-status ${waiting(x, t) ? 'fresh' : ''}">${esc(cap(status(x, t)))}</p><h2 class="${size(x.title)}">${esc(x.title)}</h2><p class="nf-facts">${facts(x)}</p>${x.about || x.review ? `<p class="nf-about">${esc(x.state === 'done' && x.review || x.about)}</p>` : ''}<div class="nf-acts">${acts(x).slice(0, 2).join('')}<button class="btn" data-more>${icon('info')}More</button></div>`
    : `<h2 class="m">What shall we watch?</h2><p class="nf-about">Add something you’re watching, something you mean to, or something you loved.</p><div class="nf-acts"><button class="btn" data-add>${icon('add')}Add a title</button></div>`;
}
// Leave it to chance: a few flicks through what is up next, and it stops on one.
async function surprise() {
  const l = rowOf(S_(), 'next', { kind }, T()), rest = l.filter(x => x.id !== $('.nf-bill', root).dataset.id); if (!rest.length) return; const x = rest[Math.floor(Math.random() * rest.length)], art = $('.nf-art', root); scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' });
  if (!calm()) for (let i = 0; i < 6; i++) { const y = l[i % l.length]; art.className = `nf-art c-${tintOf(y)} ${y.pic ? 'pic' : ''}`; art.innerHTML = `<div>${face(y)}</div>`; setText($('.nf-say h2', root), y.title); art.dataset.k = ''; await new Promise(r => setTimeout(r, 90 + i * 28)); }
  lead = x.id; $('.nf-bill', root).dataset.key = ''; bill(root); toast(`${x.title}, then?`);
}

/* Resting on a card makes it grow, with the quick things underneath */
function unpop() { clearTimeout(popT); popFor = null; const p = root && $('.nf-pop', root); if (p) { p.hidden = true; p.innerHTML = ''; } }
function grow(card, x) {
  const p = $('.nf-pop', root), t = T(), c = card.getBoundingClientRect(), v = root.getBoundingClientRect(), w = Math.max(320, c.width * 1.32), left = Math.max(8 + 84, Math.min(innerWidth - w - 24, c.left + c.width / 2 - w / 2)); popFor = x.id; p.dataset.id = x.id;
  const quick = x.state === 'now' ? (serial(x) ? `<button class="round" data-one aria-label="Watched episode ${x.ep + 1}" title="Watched episode ${x.ep + 1}">${icon('tick')}</button>` : `<button class="round" data-fin aria-label="Finished it" title="Finished it">${icon('tick')}</button>`) : x.state === 'next' ? `${serial(x) ? `<button class="round" data-start aria-label="Start watching" title="Start watching">${icon('add')}</button>` : `<button class="round" data-fin aria-label="Watched it" title="Watched it">${icon('tick')}</button>`}<button class="round" data-day aria-label="Pick a day" title="Pick a day">${icon('calendar')}</button>` : '', url = playAt(x);
  p.innerHTML = `<button class="nf-face c-${tintOf(x)} ${x.pic ? 'pic' : ''}" data-more tabindex="-1" aria-label="${esc(x.title)}"><i>${face(x)}</i><b class="${size(x.title)}">${esc(x.title)}</b></button><div class="nf-under"><div class="nf-row-acts">${url ? `<a class="round on" href="${esc(url)}" target="_blank" rel="noopener" aria-label="Play on ${esc(x.where)}" title="Play on ${esc(x.where)}">${icon('play')}</a>` : ''}${quick}${x.state === 'done' ? stars(x) : ''}<button class="round" data-more aria-label="More" title="More">${icon('down')}</button></div><p class="nf-status ${waiting(x, t) ? 'fresh' : ''}">${esc(cap(status(x, t)))}</p><p class="nf-facts">${facts(x)}</p></div>`;
  p.hidden = false; p.style.cssText = `width:${w}px;left:${left - v.left}px;top:${c.top - v.top - (w * 9 / 16 - c.height) / 2}px`; const r = p.getBoundingClientRect(), s = c.width / w;
  if (!calm()) p.animate([{ transform: `translate(${c.left - r.left}px, ${c.top - r.top}px) scale(${s})`, transformOrigin: '0 0', opacity: .5 }, { transform: 'none', transformOrigin: '0 0', opacity: 1 }], { duration: 240, easing: 'cubic-bezier(.2,.8,.25,1)' });
}

/* A title's own page */
function episodes(x, t) {
  if (!serial(x) || x.state === 'next' && !x.eps) return ''; const out = new Map(airs(x).map(a => [a.ep, a.date])), n = x.eps || x.ep + 4, all = Array.from({ length: n }, (_, i) => i + 1), some = every || n <= 10 ? all : all.filter(k => k >= Math.min(x.ep, n - 6) - 1 && k <= Math.max(x.ep, 2) + 5);
  const line = k => k <= x.ep ? 'Watched' : out.has(k) ? `${out.get(k) <= t ? 'Came out' : 'Comes out'} ${out.get(k) <= t ? past(out.get(k), t) : near(out.get(k), t)}` : k === x.ep + 1 ? 'Next one' : '';
  return `<section class="nf-eps"><header><h3>Episodes</h3><span>${esc([x.season && `Season ${x.season}`, x.eps && `${x.eps} episodes`].filter(Boolean).join(', '))}</span></header><ol>${some.map(k => `<li class="${k === x.ep + 1 && x.state !== 'done' ? 'nx' : ''}"><button data-ep="${k}" aria-pressed="${k <= x.ep}"><b>${k}</b><i class="c-${tintOf(x)}">${face(x)}<u>${icon(k <= x.ep ? 'tick' : 'play')}</u></i><span><strong>Episode ${k}</strong><small>${esc(line(k))}</small></span></button></li>`).join('')}</ol>${some.length < n ? `<button class="btn" data-every>${icon('down')}All ${n} episodes</button>` : ''}</section>`;
}
function moreHtml(x) {
  const t = T(), rows = [['Where', x.where], ['With', x.note.replace(/^with /i, '')], ['Started', x.began && past(x.began, t)], ['Finished', x.ended && past(x.ended, t)], [x.season > 1 && serial(x) ? 'Comes out' : 'Planned for', x.state === 'next' && x.from && near(x.from, t)], [x.back?.what, x.back && near(x.back.date, t)]].filter(r => r[1]), like = S_().shows.filter(y => y.id !== x.id && y.kind === x.kind).sort((a, b) => (a.state === 'done') - (b.state === 'done')).slice(0, 6), l = acts(x);
  return `<div class="nf-title" data-id="${esc(x.id)}"><div class="nf-hero c-${tintOf(x)} ${x.pic ? 'pic' : ''}"><i>${face(x)}</i><div><h2 class="${size(x.title)}">${esc(x.title)}</h2><div class="nf-acts">${l.join('')}</div></div></div>
    <div class="nf-body"><div class="nf-two"><div><p class="nf-status ${waiting(x, t) ? 'fresh' : ''}">${esc(cap(status(x, t)))}</p><p class="nf-facts">${facts(x)}</p>${x.about ? `<p class="nf-text">${esc(x.about)}</p>` : ''}${x.state === 'done' ? `${stars(x)}${x.review ? `<p class="nf-text nf-mine">${esc(x.review)}</p>` : ''}` : ''}</div>${rows.length ? `<dl>${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(cap(b))}</dd></div>`).join('')}</dl>` : ''}</div>
    ${episodes(x, t)}${x.seen?.length ? `<section class="nf-was"><h3>Seen before</h3><ul>${x.seen.map(s => `<li>${icon('tick')}<b>${esc(s.name)}</b><span>${esc([s.eps && `${s.eps} ${s.eps === 1 ? 'episode' : 'episodes'}`, s.ended ? (s.began === s.ended ? `all on ${past(s.ended, t)}` : `finished ${past(s.ended, t)}`) : s.say].filter(Boolean).join(', '))}</span></li>`).join('')}</ul></section>` : ''}<div class="nf-also">${serial(x) && x.state === 'now' ? `<button class="btn" data-air>${icon('calendar')}${x.air ? 'New episode days' : 'When’s the next one?'}</button>${x.eps ? '' : '<button class="btn" data-fin>Finished it</button>'}` : x.state === 'done' ? `<button class="btn" data-day>${x.ended ? 'Change the day' : 'When was it?'}</button>` : ''}<button class="btn" data-edit>Edit</button>${x.state === 'next' ? '' : '<button class="link" data-shelve>Put back in up next</button>'}</div>
    ${like.length ? `<section class="nf-like"><h3>More ${{ film: 'films', show: 'series', anime: 'anime' }[x.kind]} on my list</h3><ul>${like.map(y => `<li><button data-go="${esc(y.id)}">${card(y)}<small>${esc(cap(status(y, t)))}</small></button></li>`).join('')}</ul></section>` : ''}</div></div>`;
}
const card = x => `<span class="nf-face c-${tintOf(x)} ${x.pic ? 'pic' : ''}"><i>${face(x)}</i><b class="${size(x.title)}">${esc(x.title)}</b></span>`;
function more(id, at) {
  const x = get(id); if (!x) return; cur = id; every = false; unpop(); const was = D().open; sheet(esc(x.title), moreHtml(x), el => { wire(el); on(el, 'click', '[data-go]', b => more(b.dataset.go)); on(el, 'click', '[data-every]', () => { every = true; fresh(); }); }); D().classList.add('nf', 'nf-more');
  if (was || calm()) return; const d = D(), r = d.getBoundingClientRect(); if (!at?.width || innerWidth < 700) return;
  d.style.animation = 'none'; d.animate([{ transform: `translate(${at.left - r.left}px, ${at.top - r.top}px) scale(${at.width / r.width}, ${at.height / r.height})`, transformOrigin: '0 0', opacity: .3 }, { transform: 'none', transformOrigin: '0 0', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.2,.8,.25,1)' }).onfinish = () => d.style.animation = '';
}
// After something changed: redraw it where it stands, without losing the place.
function fresh() {
  if (!inMore()) return; const x = get(cur), old = $('.nf-title', D()); if (!x) return closeSheet(); const y = D().scrollTop, had = old.contains(document.activeElement) && [...document.activeElement.attributes].find(a => a.name.startsWith('data-'));
  const t = document.createElement('template'); t.innerHTML = moreHtml(x); const next = t.content.firstElementChild; if (next.outerHTML === old.outerHTML) return; old.replaceWith(next); D().scrollTop = y; if (had) $(`[${had.name}="${CSS.escape(had.value)}"]`, next)?.focus({ preventScroll: true });
}
// The same buttons work at the top of the page, on a grown card and on a title's own page.
function wire(el) {
  const act = (sel, fn) => on(el, 'click', sel, (b, e) => { const h = b.closest('[data-id]'); if (h) cur = h.dataset.id; fn(b, e); });
  const upTo = k => { const x = get(cur), was = x.ep; let last; const back = commit(S => last = watched(S, get(cur, S), k, T(), uid)); toast(last ? `That was the last one. ${x.title} is finished.` : k > was ? `Episode ${k}, watched.` : k ? `Back to episode ${k}.` : 'Back to the start.', back); };
  act('[data-one]', () => upTo(get(cur).ep + 1)); act('[data-ep]', b => { const k = +b.dataset.ep; upTo(k === get(cur).ep ? k - 1 : k); }); act('[data-fin]', () => done(T())); act('[data-start]', () => change((S, x) => start(S, x, T()), `${get(cur).title}. Enjoy.`)); act('[data-day]', pickDay); act('[data-air]', airing); act('[data-edit]', () => edit(cur));
  act('[data-season]', () => change((S, x) => nextSeason(S, x, T()), 'A new season. Enjoy.')); act('[data-shelve]', () => change((S, x) => shelve(S, x), `${get(cur).title} is up next again.`)); act('[data-star]', b => change((S, x) => { const k = +b.dataset.star; x.rate = x.rate === k ? 0 : k; push(S, x); }));
}

function ends() {
  for (const r of $$('.nf-row', root)) { const l = $('ul', r), w = l.clientWidth, n = w ? Math.ceil((l.scrollWidth - 4) / w) : 1, at = Math.round(l.scrollLeft / (w || 1)), dots = $('.nf-dots', r), on = l.scrollLeft > l.scrollWidth - w - 4 ? n - 1 : at; $('[data-slide="-1"]', r).hidden = l.scrollLeft < 4; $('[data-slide="1"]', r).hidden = l.scrollLeft > l.scrollWidth - w - 4; const h = n > 1 ? Array.from({ length: n }, (_, i) => `<i class="${i === on ? 'on' : ''}"></i>`).join('') : ''; if (dots.innerHTML !== h) dots.innerHTML = h; }
}
const LINES = [['now', 'Continue watching'], ['soon', 'Coming soon'], ['next', 'Up next'], ['top', 'My top 10'], ['done', 'Finished']];
function patch(li, x, k, i, t) {
  if (x.id === '+') return; const b = $('.nf-card', li), h = card(x), w = waiting(x, t), f = $('.nf-hold', b); if (f.dataset.h !== `${faceKey(x)}${tintOf(x)}${x.title}`) { f.dataset.h = `${faceKey(x)}${tintOf(x)}${x.title}`; f.innerHTML = h; }
  const date = k === 'soon' && (nextAir(x, t)?.date || x.from || x.back?.date), tag = date ? cap(near(date, t)) : k !== 'top' && x.state === 'now' && w ? (w === 1 ? 'New episode' : `${w} new episodes`) : ''; const e = $('em', b); setText(e, tag); e.hidden = !tag; e.classList.toggle('day', !!date);
  const rate = $('.nf-rate', b); rate.hidden = k !== 'done' || !x.rate; $('span', rate).textContent = x.rate || ''; const u = $('u', b); u.hidden = k !== 'now' || !x.eps; u.style.setProperty('--f', x.eps ? x.ep / x.eps : 0); const no = $('.nf-no', li); no.hidden = k !== 'top'; setText(no, String(i + 1)); b.setAttribute('aria-label', [k === 'top' && `Number ${i + 1}`, x.title, tag || status(x, t), k === 'done' && x.rate && `${x.rate} out of 5 stars`].filter(Boolean).join(', '));
}
const tile = x => x.id === '+' ? `<li class="nf-add"><button data-add>${icon('add')}<span>Add a title</span></button></li>` : `<li><b class="nf-no" aria-hidden="true" hidden></b><button class="nf-card"><span class="nf-hold"></span><em hidden></em><span class="nf-rate" hidden>${icon('star')}<span></span></span><u hidden></u></button></li>`;

export const page = {
  html: bar => `<div class="nf-top"><h1>TV and Movies</h1>${seg('tvkind', [['all', 'All'], ['show', 'Series'], ['film', 'Films'], ['anime', 'Anime']], 'all')}<label class="nb-find">${icon('search')}<input type="search" placeholder="Find a title" aria-label="Find a title" autocomplete="off"></label><button class="btn main" data-add>${icon('add')}<span>Add a title</span></button><div class="side">${bar}</div></div>
    <section class="nf-bill" aria-label="On now"><div class="nf-art" aria-hidden="true"></div><div class="nf-say" aria-live="polite"></div></section>
    <div class="nf-rows">${LINES.map(([k, n]) => `<section class="nf-row" data-row="${k}" aria-labelledby="nf-${k}"><header><h2 id="nf-${k}"><button data-all aria-expanded="false">${n}<span>See all</span>${icon('on')}</button></h2>${k === 'next' ? '<button class="btn" data-luck>Pick one for me</button>' : ''}<div class="nf-dots" aria-hidden="true"></div></header><div class="nf-slide"><button data-slide="-1" aria-label="${n}, to the left" hidden>${icon('back')}</button><ul></ul><button data-slide="1" aria-label="${n}, to the right" hidden>${icon('on')}</button></div></section>`).join('')}</div>
    <section class="nf-found" aria-label="Found" hidden><ul></ul><p class="none"></p></section><div class="nf-pop" hidden></div>`,
  mount(el) {
    root = el; for (const l of $$('.nf-row ul', el)) { l.addEventListener('scroll', () => { unpop(); ends(); }, { passive: true }); new ResizeObserver(ends).observe(l); } wire(el);
    on(el, 'click', '[data-slide]', b => { const l = $('ul', b.parentNode); l.scrollBy({ left: b.dataset.slide * l.clientWidth, behavior: calm() ? 'auto' : 'smooth' }); });
    on(el, 'click', '[data-all]', b => { const r = b.closest('.nf-row').dataset.row; wide = wide === r ? null : r; for (const s of $$('.nf-row', el)) { const is = s.dataset.row === wide; s.classList.toggle('all', is); $('[data-all]', s).setAttribute('aria-expanded', is); setText($('[data-all] span', s), is ? 'Show less' : 'See all'); } unpop(); ends(); });
    on(el, 'click', '.nf-card', b => more(b.closest('li').dataset.k, b.getBoundingClientRect())); on(el, 'click', '[data-more]', b => more(b.closest('[data-id]').dataset.id, b.closest('.nf-pop')?.getBoundingClientRect())); on(el, 'click', '[data-add]', () => { cur = null; edit(null); }); on(el, 'click', '[data-luck]', surprise);
    on(el, 'change', '[name=tvkind]', i => { kind = i.value; lead = null; page.update(el); }); $('input[type=search]', el).oninput = e => { q = e.target.value; page.update(el); };
    if (matchMedia('(hover: hover) and (min-width: 700px)').matches) {
      el.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const c = e.target.closest('.nf-card'); if (!c) { if (!e.target.closest('.nf-pop')) clearTimeout(popT); return; } if (c.closest('[data-row=top]')) return; clearTimeout(popT); const id = c.closest('li').dataset.k; popT = setTimeout(() => { const x = get(id); if (x && c.isConnected && !D().open) grow(c, x); }, 380); });
      $('.nf-pop', el).addEventListener('pointerleave', unpop); addEventListener('wheel', () => { if (popFor) unpop(); }, { passive: true }); addEventListener('keydown', e => { if (e.key === 'Escape' && popFor) unpop(); });
    }
  },
  update(el) {
    const S = S_(), t = T(), f = { kind, q }, find = !!q.trim(); unpop(); bill(el); $('.nf-rows', el).hidden = find; $('.nf-found', el).hidden = !find;
    if (find) { const l = ROWS.flatMap(([k]) => rowOf(S, k, f, t)); keyed($('.nf-found ul', el), l, x => x.id, tile, (li, x) => patch(li, x, x.state, 0, t)); setText($('.nf-found .none', el), l.length ? '' : 'Nothing on your list by that name.'); }
    else for (const [k] of LINES) {
      const r = $(`[data-row="${k}"]`, el), l = k === 'soon' ? soon(S, t, kind) : k === 'top' ? topTen(S, kind) : rowOf(S, k, f, t); r.hidden = !l.length && k !== 'next'; const luck = $('[data-luck]', r); if (luck) luck.hidden = l.length < 2;
      let i = 0; keyed($('ul', r), k === 'next' ? [...l, { id: '+' }] : l, x => x.id, tile, (li, x) => patch(li, x, k, i++, t));
    }
    ends(); fresh(); if (pend) { const id = pend; pend = null; more(id); }
  },
};
