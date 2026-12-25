// The day line: a shallow arc from morning to night on wide screens, a tall one on the phone.
// The sun (or the moon) sits at now. Work events stand above the line, personal ones hang below.
import { store, commit, today } from './store.js';
import { eventsOn, headline } from './logic.js';
import { nowMin, clock } from './dates.js';
import { sun, moon, mark } from './ink.js';
import { $, $$, esc, on, calm, toast, setText } from './ui.js';
import { editEvent } from './forms.js';
let el, W = 0, geo, shown = null, drag = null, pinned = null;
const phone = () => matchMedia('(max-width: 699px)').matches;
const span = () => { const { start, end } = store.S.settings; return [start * 60, end * 60]; };
const frac = m => { const [a, b] = span(); return Math.max(0, Math.min(1, (m - a) / (b - a))); };
const isNight = m => m < 360 || m >= 1110;

export const html = () => `<section class="day" aria-label="My day"><div class="line"><svg class="ink"><path class="gone"/><path class="rest"/><path class="ticks"/><g class="stems"></g><g class="hrs"></g><g class="now"><g class="s">${sun()}</g><g class="m">${moon()}</g></g></svg><div class="tags"></div></div><p class="next" aria-live="polite"><b></b><span></span></p><ol class="later"></ol></section>`;

function shape() {
  W = $('.line', el).clientWidth; const isPhone = phone(), p = isPhone ? 24 : 20;
  if (isPhone) { const rx = W / 2 - p, ry = Math.min(150, rx * .92), cy = ry + 34; geo = { phone: true, h: cy + 34, pos: f => ({ x: W / 2 - Math.cos(f * Math.PI) * rx, y: cy - Math.sin(f * Math.PI) * ry, a: f }), inv: (x, y) => { const a = Math.atan2((cy - y) / ry, (W / 2 - x) / rx); return a < 0 ? (x < W / 2 ? 0 : 1) : a / Math.PI; } }; }
  else geo = { phone: false, rise: 30, inv: x => (x - p) / (W - 2 * p), pos: f => ({ x: p + f * (W - 2 * p), y: geo.base - geo.rise * (1 - (2 * f - 1) ** 2) }) };
}
const curve = (a, b) => { if (b <= a) return ''; const n = Math.max(2, Math.ceil((b - a) * 60)); let d = ''; for (let i = 0; i <= n; i++) { const q = geo.pos(a + (b - a) * i / n); d += `${i ? 'L' : 'M'}${q.x.toFixed(1)} ${q.y.toFixed(1)}`; } return d; };

export function update() {
  if (!el || drag || !$('.line', el).clientWidth) return; shape(); const S = store.S, ev = eventsOn(S, today()), now = nowMin(), box = $('.tags', el);
  const next = ev.find(e => e.start > now), [a, b] = span();
  el.classList.toggle('dome', geo.phone);
  // keep focus on the same event when things are redrawn
  const focus = document.activeElement?.closest?.('.tag')?.dataset.id;
  box.innerHTML = ev.map(e => `<button class="tag ${e.cal} ${e.end <= now ? 'past' : ''} ${e === next ? 'soon' : ''}" data-id="${e.id}" aria-label="${esc(e.title)}, ${clock(e.start)}, ${e.cal === 'work' ? 'work' : 'personal'}. Arrow keys move it.">${mark(e.cal)}<b>${clock(e.start, false)}</b><span>${esc(e.title)}</span></button>`).join('');
  const lanes = { work: [], home: [] };
  const tags = $$('.tag', box).map((t, i) => { const e = ev[i], x = geo.phone ? 0 : geo.pos(frac(e.start)).x, w = t.offsetWidth, flip = x + w > W; const L = lanes[e.cal], l = flip ? x - w : x; let k = L.findIndex(r => r <= l - 6); if (k < 0) k = L.push(0) - 1; L[k] = l + w; return { t, e, k, flip, w }; });
  if (!geo.phone) { const up = Math.max(1, lanes.work.length), dn = Math.max(1, lanes.home.length); geo.base = 2 + up * 42 + 30 + geo.rise; geo.h = geo.base + 40 + dn * 42; geo.up = 30; geo.dn = 42; }
  const s = $('svg', el); s.setAttribute('viewBox', `0 0 ${W} ${geo.h}`); s.style.height = $('.line', el).style.height = geo.h + 'px';
  let tk = '', hr = ''; for (let m = a; m <= b; m += 30) {
    const f = frac(m), q = geo.pos(f), h = m % 60 === 0, big = (m / 60) % 3 === 0;
    if (geo.phone) { const ux = Math.cos(f * Math.PI), uy = Math.sin(f * Math.PI), l = big ? 9 : h ? 5 : 0; if (l) tk += `M${q.x + ux * 6} ${q.y + uy * 6}l${ux * l} ${uy * l}`; }
    else tk += `M${q.x.toFixed(1)} ${(q.y + 5).toFixed(1)}v${big ? 9 : h ? 5 : 2.5}`;
    if (big && h) { const H = m / 60 % 24, lab = H === 12 ? 'noon' : H === 0 ? 'midnight' : `${H % 12} ${H < 12 ? 'am' : 'pm'}`, first = m === a, last = m === b;
      if (geo.phone) { const ux = Math.cos(f * Math.PI), uy = Math.sin(f * Math.PI); if (first || last) hr += `<text x="${q.x}" y="${q.y + 24}" text-anchor="${first ? 'start' : 'end'}" dx="${first ? -14 : 14}">${lab}</text>`; else if (H === 12 || H === 18) hr += `<text x="${q.x + ux * 24}" y="${q.y + uy * 24 + 4}" text-anchor="middle">${lab}</text>`; }
      else hr += `<text x="${q.x + (first ? -8 : last ? 8 : 0)}" y="${q.y + 30}" text-anchor="${first ? 'start' : last ? 'end' : 'middle'}">${lab}</text>`; }
  }
  $('.ticks', el).setAttribute('d', tk); $('.hrs', el).innerHTML = hr;
  let st = ''; for (const { t, e, k, flip, w } of tags) {
    const f = frac(e.start), q = geo.pos(f); t._f = f;
    if (geo.phone) { t.style.transform = `translate(${q.x}px, ${q.y}px)`; st += `<path class="run ${e.cal}" d="${curve(f, frac(e.end))}"/>`; continue; }
    const work = e.cal === 'work', y = work ? geo.base - geo.rise - geo.up - k * 42 - 36 : geo.base + geo.dn + k * 42 - 6; t._y = y; t._flip = flip; t._w = w; t.classList.toggle('flip', flip);
    t.style.transform = `translate(${flip ? q.x - w : q.x}px, ${y}px)`;
    st += `<path class="stem" d="M${q.x.toFixed(1)} ${q.y.toFixed(1)}V${work ? y + 36 : y}"/><path class="run ${e.cal}" d="${curve(f, frac(e.end))}"/>`;
  }
  $('.later', el).innerHTML = geo.phone ? ev.filter(e => e.end > now && e !== next).slice(0, 3).map(e => `<li><button data-id="${e.id}"><b>${clock(e.start)}</b>${mark(e.cal)}<span>${esc(e.title)}</span></button></li>`).join('') : '';
  $('.stems', el).innerHTML = st; if (focus) $(`[data-id="${focus}"]`, box)?.focus({ preventScroll: true });
  if (shown == null) sail(); else place(frac(now)); tick();
}
function place(f) {
  shown = f; const q = geo.pos(f), now = nowMin(); $('.gone', el).setAttribute('d', curve(0, f)); $('.rest', el).setAttribute('d', curve(f, 1));
  $('.now', el).setAttribute('transform', `translate(${q.x.toFixed(2)} ${q.y.toFixed(2)})`); $('.now', el).classList.toggle('night', isNight(now));
}
// Once, on opening: the sun travels from the morning to now.
function sail() {
  const to = frac(nowMin()); if (calm() || document.hidden) return place(to); const t0 = performance.now(), T = 1300; shown = 0;
  const step = t => { const k = Math.max(0, Math.min(1, (t - t0) / T)), e = 1 - (1 - k) ** 3.2; place(frac(nowMin()) * e); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
  setTimeout(() => place(frac(nowMin())), T + 200);
}
let past = '';
export function tick() {
  const ev = eventsOn(store.S, today()), now = nowMin(), h = headline(ev, now); setText($('.next b', el), h.big); setText($('.next span', el), h.small); $('.next', el).classList.toggle('go', !!h.go);
  const k = ev.map(e => +(e.end <= now) + '' + +(e.start <= now)).join(); if (past && k !== past) { past = k; update(); } past = k;
}
export const glide = () => { if (el && !drag && geo && shown != null) { place(frac(nowMin())); tick(); } };

const when = e => `${clock(e.start)} to ${clock(e.end)}`;
function peek(tag, pin) {
  const e = store.S.events.find(x => x.id === tag.dataset.id), p = $('#peek'); if (!e) return; pinned = pin ? e.id : null;
  p.innerHTML = `<b>${esc(e.title)}</b><p>${when(e)}</p><p class="who">${mark(e.cal)}${e.cal === 'work' ? 'Work' : 'Personal'}${e.place ? `<br>${esc(e.place)}` : ''}${e.travel ? `<br>Leave by ${clock(e.start - e.travel)}` : ''}</p>${pin ? `<div class="acts"><button class="btn" data-by="-15">15 min earlier</button><button class="btn" data-by="15">15 min later</button><button class="btn" data-edit>Edit</button></div>` : ''}`;
  p.classList.toggle('pin', pin); p.hidden = false; const r = tag.getBoundingClientRect(), pr = p.getBoundingClientRect(), up = r.top - pr.height - 10, below = r.bottom + 10;
  const y = geo.phone || tag.classList.contains('home') ? (below + pr.height < innerHeight - 90 ? below : up) : (up > 8 ? up : below);
  p.style.left = Math.max(12, Math.min(innerWidth - pr.width - 12, r.left + (geo.phone ? r.width / 2 - pr.width / 2 : 0))) + 'px'; p.style.top = y + scrollY + 'px';
}
export const hidePeek = () => { pinned = null; $('#peek').hidden = true; };
const move = (id, start) => { const e0 = store.S.events.find(x => x.id === id), len = e0.end - e0.start; start = Math.max(0, Math.min(1439 - len, start)); if (start === e0.start) return; const back = commit(S => { const e = S.events.find(x => x.id === id); e.start = start; e.end = start + len; }); toast(`${e0.title} is now at ${clock(start)}.`, back); };

export function mount(root) {
  el = $('.day', root); const line = $('.line', el);
  new ResizeObserver(() => { if (line.clientWidth !== W) { hidePeek(); update(); } }).observe(line);
  on($('.later', el), 'click', 'button', b => editEvent(b.dataset.id));
  on(line, 'pointerover', '.tag', (t, e) => { if (e.pointerType === 'mouse' && !drag && !pinned) peek(t, false); });
  on(line, 'pointerout', '.tag', () => { if (!pinned && !drag) hidePeek(); });
  on(line, 'click', '.tag', t => { if (t._moved) { t._moved = false; return; } if (pinned === t.dataset.id) hidePeek(); else peek(t, true); });
  on(line, 'keydown', '.tag', (t, e) => { const by = { ArrowLeft: -15, ArrowRight: 15 }[e.key]; if (by) { e.preventDefault(); hidePeek(); move(t.dataset.id, store.S.events.find(x => x.id === t.dataset.id).start + by); } });
  on(line, 'pointerdown', '.tag', (t, e) => {
    if (e.button) return; const ev = store.S.events.find(x => x.id === t.dataset.id), r = line.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY, len = ev.end - ev.start, [a, b] = span(); let start = ev.start;
    const p0 = geo.pos(frac(ev.start)), mv = m => {
      if (!drag) { if (Math.hypot(m.clientX - x0, m.clientY - y0) < 6) return; drag = t; t.setPointerCapture(e.pointerId); hidePeek(); t.classList.add('held'); el.classList.add('moving'); }
      const f = geo.inv(p0.x + m.clientX - x0, p0.y + m.clientY - y0); start = Math.max(a, Math.min(b - Math.min(len, 60), Math.round((a + f * (b - a)) / 15) * 15)); start = Math.min(start, 1439 - len);
      const q = geo.pos(frac(start)); t.style.transform = geo.phone ? `translate(${q.x}px, ${q.y}px)` : `translate(${t._flip ? q.x - t._w : q.x}px, ${t._y}px)`;
      setText($('b', t), clock(start, false)); if (geo.phone) { setText($('.next b', el), clock(start)); setText($('.next span', el), ev.title); }
    };
    const up = m => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (!drag) return; drag = null; t.classList.remove('held'); el.classList.remove('moving'); t._moved = true; setTimeout(() => t._moved = false, 50); if (m.type === 'pointerup' && start !== ev.start) move(ev.id, start); else update(); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  $('#peek').addEventListener('click', e => { const b = e.target.closest('button'), id = pinned; if (!b) return; const ev = store.S.events.find(x => x.id === id); if ('edit' in b.dataset) { hidePeek(); editEvent(id); } else { move(id, ev.start + +b.dataset.by); const t = $(`.tag[data-id="${id}"]`, el); t ? peek(t, true) : hidePeek(); } });
  addEventListener('pointerdown', e => { if (pinned && !e.target.closest('#peek, .tag')) hidePeek(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') hidePeek(); });
}
