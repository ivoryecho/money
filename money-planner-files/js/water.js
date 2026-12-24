// The living water. A row of springs: poke one and the wave travels. The boat sits on the real surface.
import { calm, recall } from './ui.js';
const live = new Set();
export function water(card) {
  const cv = card.querySelector('canvas'), boat = card.querySelector('.boat-slot'), g = cv.getContext('2d'), key = cv.dataset.key, target = +cv.dataset.level;
  const old = recall('w:' + key, target); let level = old ?? .02, W, H, dpr, N = 64, y = new Float32Array(N), v = new Float32Array(N), on = false, t0 = 0, col;
  const css = k => getComputedStyle(document.documentElement).getPropertyValue(k).trim();
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = card.clientWidth; H = card.clientHeight; cv.width = W * dpr; cv.height = H * dpr; edge = shore(); col = [css('--water-1'), css('--water-2'), css('--water-3')]; };
  const poke = (x, f) => { const i = Math.round(x / W * (N - 1)); for (let k = -3; k <= 3; k++) if (y[i + k] !== undefined) v[i + k] += f * (1 - Math.abs(k) / 4); };
  const scale = () => card.offsetWidth / card.getBoundingClientRect().width || 1; // big screens are zoomed
  const eq = card.querySelector('.eq'), shore = () => eq ? (eq.getBoundingClientRect().top - card.getBoundingClientRect().top) * scale() - 19 : H * .6;
  // what is already promised sits under the surface; what is free lifts it. With nothing free, the water drains to a puddle.
  let edge = 0; const top = lv => lv < .05 ? H * .9 + (edge - H * .9) * Math.max(0, lv / .05) : edge - (lv - .05) * 40;
  const wave = (x, t, k) => Math.sin(x * .013 + t * .9 + k) * 3.2 + Math.sin(x * .027 - t * 1.3 + k * 2) * 1.8;
  function frame(t) {
    t /= 1000; level += (target - level) * (calm() ? 1 : .035);
    for (let r = 0; r < 2; r++) { for (let i = 0; i < N; i++) { const a = y[i ? i - 1 : 0], b = y[i < N - 1 ? i + 1 : i]; v[i] += (a + b - 2 * y[i]) * .19 - y[i] * .012; v[i] *= .982; } for (let i = 0; i < N; i++) y[i] += v[i]; }
    const base = top(level); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const body = (k, off, c, al, m) => { g.beginPath(); g.moveTo(0, H); for (let i = 0; i < N; i++) { const x = i / (N - 1) * W; g.lineTo(x, base + off + wave(x, t, k) + y[i] * m); } g.lineTo(W, H); g.closePath(); g.globalAlpha = al; g.fillStyle = c; g.fill(); };
    body(2.4, -9, col[1], .55, .5); body(1.1, -3, col[2], .35, .8);
    const gr = g.createLinearGradient(0, base, 0, H); gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]); body(0, 3, gr, .96, 1);
    g.globalAlpha = .75; g.strokeStyle = '#fff'; g.lineWidth = 1.4; g.beginPath(); for (let i = 0; i < N; i++) { const x = i / (N - 1) * W; g[i ? 'lineTo' : 'moveTo'](x, base + 3 + wave(x, t, 0) + y[i]); } g.globalAlpha = .35; g.stroke();
    g.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { const p = ((t * .05 * (1 + i % 3 * .4) + i * .137) % 1), bx = (i * 97 % 100) / 100 * W + Math.sin(t + i) * 5, by = H - p * (H - base - 14); g.globalAlpha = .16 * (1 - p); g.beginPath(); g.arc(bx, by, 1.5 + i % 4, 0, 7); g.fill(); }
    if (boat) { const x = boat.offsetLeft + boat.offsetWidth / 2, i = Math.max(1, Math.min(N - 2, Math.round(x / W * (N - 1)))), s = base + 3 + wave(x, t, 0) + y[i], sl = (wave(x + 22, t, 0) - wave(x - 22, t, 0)) / 44 + (y[i + 1] - y[i - 1]) / (2 * W / N); boat.style.transform = `translate3d(0,${(s - boat.offsetHeight * .86).toFixed(1)}px,0) rotate(${(Math.max(-.3, Math.min(.3, sl)) * 38).toFixed(2)}deg)`; }
  }
  const loop = t => { if (!cv.isConnected) return stop(); if (on) { if (t - t0 > 14) { t0 = t; frame(t); } requestAnimationFrame(loop); } };
  const start = () => { if (on || document.hidden) return; if (calm()) { level = target; frame(0); return; } on = true; requestAnimationFrame(loop); };
  const stop = () => { on = false; if (!cv.isConnected) { io.disconnect(); ro.disconnect(); live.delete(api); } };
  const io = new IntersectionObserver(e => e[0].isIntersecting ? start() : (on = false)); const ro = new ResizeObserver(() => { size(); if (calm()) { level = target; } frame(performance.now()); });
  const api = { start, stop, size }; live.add(api); size(); frame(performance.now()); io.observe(cv); ro.observe(card);
  if (old !== undefined && Math.abs(old - target) > .002) { const f = old > target ? 9 : -9; poke(W * .7, f); setTimeout(() => poke(W * .3, f * .6), 90); }
  let px = null; card.addEventListener('pointermove', e => { const r = card.getBoundingClientRect(), x = (e.clientX - r.left) * scale(), yy = (e.clientY - r.top) * scale(); if (px != null && Math.abs(yy - top(level)) < 60) poke(x, Math.max(-2.2, Math.min(2.2, (x - px) * .07))); px = x; }, { passive: true });
  card.addEventListener('pointerdown', e => { const r = card.getBoundingClientRect(); poke((e.clientX - r.left) * scale(), 8); }, { passive: true });
}
document.addEventListener('visibilitychange', () => live.forEach(a => document.hidden ? a.stop() : a.start()));
export const repaintWater = () => live.forEach(a => a.size());
