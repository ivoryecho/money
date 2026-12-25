// A picture and how it sits in a card. Tall and wide cards each keep their own view of it:
// x and y say which part shows (0 to 100), z how close it is, and whole shows all of it with nothing cut.
// Tall cards can also have a picture of their own.
import { $, esc, on } from './ui.js';
export const SHAPES = [['tall', 'On tall cards'], ['wide', 'On wide cards']];
export const viewOf = (x, k) => ({ x: x.focus ?? 50, y: 28, z: 1, whole: false, ...x.crop?.[k] });
const css = (v, p) => `--${p}p:${v.x}% ${v.y}%;--${p}z:${v.whole ? 1 : v.z};--${p}f:${v.whole ? 'contain' : 'cover'};--${p}b:${v.whole ? 'block' : 'none'}`;
export function picture(x) {
  const t = viewOf(x, 'tall'), w = viewOf(x, 'wide'), src = esc(x.pic), own = x.picTall ? esc(x.picTall) : '', img = (s, c) => `<img class="${c}" src="${s}" alt="" draggable="false">`;
  return `<i class="tv-pic" style="${css(t, 't')};${css(w, 'w')}">${own ? `${t.whole ? img(own, 'behind on-tall') : ''}${w.whole ? img(src, 'behind on-wide') : ''}${img(own, 'on-tall')}${img(src, 'on-wide')}` : `${t.whole || w.whole ? img(src, 'behind') : ''}${img(src, '')}`}</i>`;
}
export const frames = () => `<div class="tv-frames">${SHAPES.map(([k, n]) => `<div data-shape="${k}"><b>${n}</b><div class="tv-frame ${k}" tabindex="0" role="group" aria-label="${n}. Drag the picture, or use the arrow keys."></div><label class="tv-zoom"><span>Zoom</span><input type="range" min="1" max="3" step=".02" aria-label="Zoom, ${n.toLowerCase()}"></label><button type="button" class="btn" data-whole>Show it all</button>${k === 'tall' ? '<label class="link tv-own"><span>Use another here</span><input type="file" name="own" accept="image/*"></label>' : ''}</div>`).join('')}<p class="note">Drag a picture to move it, or tap the part you want in the middle.</p></div>`;
// Wires both frames. `crop` is changed in place, `pic(shape)` gives the picture now chosen and `title()` the name on the card.
export function wireFrames(el, crop, pic, title) {
  const box = k => $(`[data-shape=${k}]`, el);
  const draw = () => SHAPES.forEach(([k]) => {
    const b = box(k), f = $('.tv-frame', b), v = crop[k]; const src = pic(k); if (f.dataset.p !== src.slice(-60)) { f.dataset.p = src.slice(-60); f.innerHTML = `${picture({ pic: src, crop: { tall: { whole: true }, wide: { whole: true } } })}<strong></strong>`; }
    $('.tv-pic', f).style.cssText = `${css(crop.tall, 't')};${css(crop.wide, 'w')}`; $('strong', f).textContent = title(); $('[type=range]', b).value = v.z; b.classList.toggle('is-whole', v.whole); $('[data-whole]', b).setAttribute('aria-pressed', v.whole); $('[type=range]', b).disabled = v.whole;
  });
  // How far the picture spills past the frame, each way.
  const room = k => { const f = $('.tv-frame', box(k)), i = $('img:not(.behind)', f), W = f.clientWidth, H = f.clientHeight, s = Math.max(W / i.naturalWidth, H / i.naturalHeight) * crop[k].z, w = i.naturalWidth * s, h = i.naturalHeight * s; return { W, H, w, h, x: w - W, y: h - H }; };
  const put = (k, x, y) => { const c = n => Math.round(Math.min(100, Math.max(0, n)) * 10) / 10; crop[k].x = c(x); crop[k].y = c(y); draw(); };
  const push = (k, dx, dy, from = crop[k]) => { const r = room(k); put(k, r.x > .5 ? from.x - dx / r.x * 100 : from.x, r.y > .5 ? from.y - dy / r.y * 100 : from.y); };
  SHAPES.forEach(([k]) => {
    const f = $('.tv-frame', box(k)); let from = null;
    f.addEventListener('pointerdown', e => { if (e.button || crop[k].whole) return; f.setPointerCapture(e.pointerId); from = { x: crop[k].x, y: crop[k].y, px: e.clientX, py: e.clientY, far: false }; });
    f.addEventListener('pointermove', e => { if (!from) return; const dx = e.clientX - from.px, dy = e.clientY - from.py; if (!from.far && Math.hypot(dx, dy) < 5) return; from.far = true; f.classList.add('held'); push(k, dx, dy, from); });
    const end = e => {
      if (!from) return; const tap = !from.far && e.type === 'pointerup'; from = null; f.classList.remove('held'); if (!tap) return;
      const b = f.getBoundingClientRect(); push(k, b.width / 2 - (e.clientX - b.left), b.height / 2 - (e.clientY - b.top));
    };
    f.addEventListener('pointerup', end); f.addEventListener('pointercancel', end);
    f.addEventListener('keydown', e => { const d = { ArrowLeft: [8, 0], ArrowRight: [-8, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[e.key]; if (!d || crop[k].whole) return; e.preventDefault(); push(k, ...d); });
  });
  el.addEventListener('input', e => { if (e.target.type !== 'range') return; crop[e.target.closest('[data-shape]').dataset.shape].z = +e.target.value; draw(); });
  on(el, 'click', '[data-whole]', b => { const v = crop[b.closest('[data-shape]').dataset.shape]; v.whole = !v.whole; draw(); });
  return draw;
}
