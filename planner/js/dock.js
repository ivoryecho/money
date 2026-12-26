// The menu on the left, as a dock. After "Dock" by @ibelick (21st.dev), turned upright and written without React.
// The icons near the pointer grow, the ones further off less so, and each one follows on its own small spring.
// What I point at stays under the pointer: the rest of the dock moves out of its way, up and down.
import { $, $$, calm } from './ui.js';
const REACH = 150, GROW = 1.7, PAD = 8, MOST = 42, LEAST = 24, SPRING = { mass: .1, stiff: 150, damp: 12 };
// How much an icon grows, from 0 to 1, when the pointer is this far from its middle.
export const near = far => Math.max(0, 1 - far / REACH);
// Sizes for a window this tall: how big an icon rests, how big it gets, and the space between. The dock always fits, grown or not.
export function sizes(height, n) {
  const gap = height > 860 ? 8 : height > 700 ? 5 : 3; let base = MOST + .5, side;
  do { base -= .5; side = .5; for (let k = 1; k < n; k++) side += near(k * (base + gap)); } while (base > LEAST && base * n + gap * n + PAD * 2 + 2 * side * base * (GROW - 1) > height); // n gaps: the one before Settings is double
  return { base, big: base * GROW, gap };
}
// Where each icon starts, counted from the top of the dock, and how tall the dock is.
export function lay(list, gap) { let y = PAD; const tops = list.map((s, i) => { if (i === list.length - 1) y += gap; const t = y; y += s + gap; return t; }); return { tops, all: y - gap + PAD }; }
// The same spot on the dock once the icons have grown: halfway down an icon stays halfway down it.
export function follow(u, was, now, from, to) {
  let i = was.tops.findLastIndex(t => t <= u); if (i < 0) return u; const over = u - was.tops[i];
  return now.tops[i] + (over <= from[i] ? over / from[i] * to[i] : to[i] + over - from[i]);
}

export function mountDock(root) {
  const slab = $('.slab', root), items = $$('button', slab).map(el => ({ el, s: 0, v: 0 })); let on = false, at = 0, x = 0, raf = 0, last = 0, z, rest, still, high;
  const measure = () => {
    high = root.clientHeight - 32; z = sizes(high, items.length); still = items.map(() => z.base); rest = lay(still, z.gap); slab.style.setProperty('--b', `${z.base}px`); slab.style.setProperty('--g', `${z.gap}px`); slab.style.transform = '';
    for (const i of items) { i.v = 0; i.s = z.base; i.el.style.removeProperty('--s'); }
  };
  const name = el => { for (const i of items) i.el.classList.toggle('named', i.el === el); }, under = () => { const b = document.elementFromPoint(x, at)?.closest('button'); return b && slab.contains(b) ? b : null; };
  const frame = t => {
    const dt = Math.min(.032, (t - last) / 1000 || .016) / 8, raw = at - 16 - (high - rest.all) / 2, u = Math.min(rest.tops.at(-1) + z.base / 2, Math.max(PAD + z.base / 2, raw)); last = t; let busy = false;
    items.forEach((i, k) => {
      const goal = on ? z.base + (z.big - z.base) * near(Math.abs(u - rest.tops[k] - z.base / 2)) : z.base;
      for (let n = 0; n < 8; n++) { i.v += (-SPRING.stiff * (i.s - goal) - SPRING.damp * i.v) / SPRING.mass * dt; i.s += i.v * dt; }
      if (Math.abs(i.s - goal) < .05 && Math.abs(i.v) < 1) { i.s = goal; i.v = 0; } else busy = true; i.el.style.setProperty('--s', `${i.s.toFixed(2)}px`);
    });
    const now = items.map(i => i.s), l = lay(now, z.gap), end = raw > u ? now.at(-1) : now[0], slip = (raw - u) * Math.min(1, Math.max(0, (end - z.base) / (z.big - z.base))); // past either end, the last icon comes along
    const top = (high - rest.all) / 2 + slip + u - follow(u, rest, l, still, now); slab.style.transform = `translateY(${(Math.max(-12, Math.min(high + 12 - l.all, top)) - (high - l.all) / 2).toFixed(2)}px)`;
    raf = busy ? requestAnimationFrame(frame) : 0; if (on) name(under());
  };
  const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const move = e => { at = e.clientY; x = e.clientX; on = !calm(); on ? go() : name(under()); }, leave = () => { from = null; on = false; name(null); go(); };
  let from = null; // a finger can slide along the dock, read the names, and lift on the one it wants
  slab.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || from) move(e); });
  slab.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; from = e.target.closest('button'); move(e); });
  slab.addEventListener('pointerup', e => { if (e.pointerType === 'mouse') return; x = e.clientX; at = e.clientY; const b = under(), was = from; leave(); if (b && was && b !== was) b.click(); });
  slab.addEventListener('pointercancel', leave); slab.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') leave(); });
  slab.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) name(e.target.closest('button')); }); slab.addEventListener('focusout', () => name(null));
  addEventListener('resize', measure); measure();
}
