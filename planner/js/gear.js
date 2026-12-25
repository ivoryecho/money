// The drawings for Fitness: a route of footprints, a staircase, a row of standing hours, and one thing for each kind of exercise.
import { svg } from './ink.js';
const r1 = x => Math.round(x * 10) / 10;
const SHOE = 'M-.4-10.500C3.200-10.800 5-7.600 4.600-4 4.300-1.400 3.300.300 3 2.200Q0 3.400-2.700 2.400C-3 .200-4.700-2-4.700-5.200-4.700-8.400-3-10.300-.4-10.500zM-2.400 4.700Q.200 5.600 2.900 4.500C3.500 7.600 2.800 10.300.400 10.400-2 10.500-3 7.800-2.400 4.700z';
export const PRINTS = 20;
// The route winds once or twice. Prints fall left and right of it, evenly spaced along the walk.
export function trail(w, h, turns, size) {
  const at = t => [34 + t * (w - 86), h / 2 + Math.sin(t * turns * Math.PI * 2 + .5) * (h / 2 - 30) * (1 - t * .3)], pts = Array.from({ length: 401 }, (_, i) => at(i / 400)), len = [0]; for (let i = 1; i < pts.length; i++) len[i] = len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  let out = ''; for (let k = 0; k < PRINTS; k++) { const want = len[400] * (k + .5) / PRINTS, i = Math.max(1, len.findIndex(l => l >= want)), [x, y] = pts[i], a = Math.atan2(y - pts[i - 1][1], x - pts[i - 1][0]), s = (k % 2 ? 7.5 : -7.5) * size; out += `<g class="step" transform="translate(${r1(x - Math.sin(a) * s)} ${r1(y + Math.cos(a) * s)}) rotate(${r1(a * 57.3 + 90)}) scale(${k % 2 ? size : -size} ${size})"><circle class="to" r="1.500"/><path class="shoe" d="${SHOE}"/></g>`; }
  const [ex, ey] = pts[400]; return `<svg class="ink trail" viewBox="0 0 ${w} ${h}" aria-hidden="true">${out}<g class="goal" transform="translate(${r1(ex + 18)} ${r1(ey + 12)})"><path d="M0 0V-34"/><path class="cloth" d="M0-34q8-4 14 0t12-1l-5 8 5 7q-6 4-12 1t-14 1z"/><path class="hair" d="M-7 0q7-2.500 14 0"/></g></svg>`;
}
// One stair for each flight climbed. The next one is dotted.
export function stairs(n) {
  const c = Math.min(n, 10), all = Math.max(c + 1, 5), dx = 150 / all, dy = 92 / all, at = i => `${r1(8 + i * dx)} ${r1(108 - i * dy)}`; let done = `M8 108`, next = '';
  for (let i = 0; i < all; i++) { const s = `V${r1(108 - (i + 1) * dy)}H${r1(8 + (i + 1) * dx)}`; i < c ? done += s : next += s; }
  return svg(170, 116, `<path class="fillin" d="${done}V108z"/>${c ? `<path d="${done}"/>` : ''}<path class="dots" d="M${at(c)}${next}"/><path class="hair" d="M2 108.500h166"/>`, 'stairs');
}
// One stroke for each hour: upright once there was some standing in it, lying down until then.
export function hoursUp(n, all) { let d = ''; const gap = 190 / all; for (let i = 0; i < all; i++) { const x = r1(5 + gap * (i + .5)); d += i < n ? `<path class="on" d="M${x} 62V${r1(16 + (i * 7 % 5) * 1.6)}"/>` : `<path d="M${r1(x - gap * .28)} 62h${r1(gap * .56)}"/>`; } return svg(200, 72, `${d}<path class="hair" d="M1 69.500h198"/>`, 'hours'); }

const K = {
  iwalk: '<path d="M8 40.500h34q3 0 3-2.800t-3-2.700H8q-3 0-3 2.700t3 2.800zM38 35L42.500 9H35M42 13l-7 1"/><path class="hair" d="M12 37.700h26M9 44h4M36 44h4"/><path d="M12 32q-1-4 .5-7.500 3 1.500 5-.5l8 5q3.500.500 3.500 3z"/>',
  walk: '<path d="M7 33.500Q5.500 24 8.500 15.500q4 2.500 8.500-.5 3 7 10 10.500 5 2 11 2.500 5.500 1 5 5.500z"/><path d="M6.500 33.500h36.500v2.500q0 2.500-3 2.500H10q-3.500 0-3.500-5z"/><path class="hair" d="M18.500 19l5-2.500M21.500 22.500l5-2.500M25.500 25.500l4-2.500M12 38.500v-2M18 38.500v-2M24 38.500v-2M30 38.500v-2"/>',
  lift: '<path d="M16 22.500h16v4H16zM11 14h5v21h-5zM32 14h5v21h-5zM6.500 18h4.500v13H6.500zM37 18h4.500v13H37zM3.500 24.500h3M41.500 24.500h3"/><path class="hair" d="M13.500 17v8M34.500 17v8"/>',
  cycle: '<circle cx="12" cy="31" r="8.500"/><circle cx="36.500" cy="31" r="8.500"/><path d="M12 31l6.500-14.500h13L23.500 31zM18.500 16.500L23.500 31M31.500 16.500L36.500 31M30 11.500h5M31.500 16.500L30 11.500M15.500 13h6M18.500 16.500l-1-3.500"/><circle class="hair" cx="23.500" cy="31" r="2.500"/>',
  run: '<g transform="rotate(-14 26 28)"><path d="M12 32.500Q10.500 23 13.500 15.500q4 2 7.500-.5 3 6.500 9.500 9.500 4.500 2 9 2.500 5 1 4.500 5.500z"/><path d="M11.500 32.500H44v2q0 2.500-3 2.500H15q-3.500 0-3.500-4.500z"/><path class="hair" d="M22.500 18.500l4.500-2.500M25.500 21.500l4.500-2"/></g><path class="hair" d="M2 24h6M1 30h7.500M4 36h6"/>',
  yoga: '<path d="M10 24.500q0-7 7-7t7 7-7 7-7-7zM17 17.500h22.500q4 1.500 4 7t-4 7H17"/><path class="hair" d="M13.500 24.500q0-3.500 3.500-3.500t3.500 3.500-3 3.200-1.500-3M29 17.500v14M34 17.500v14"/><path d="M4 36.500h36"/>',
  other: '<circle cx="24" cy="27" r="14"/><path d="M20 7.500h8M24 7.500V13M35 14l3-3"/><path d="M24 27l5-7"/><path class="hair" d="M24 16v2M24 36v2M13 27h2M33 27h2"/>',
};
export const gear = k => svg(48, 48, K[k] || K.other, 'gear');
// Small signs beside each reading.
const V = {
  hr: '<path d="M2 21h9l3.500-7 5 18 5.500-26 4.500 19 2.500-4H46"/>', breath: '<path d="M2 27q5.500-17 11 0t11 0 11 0 11 0"/><path class="hair" d="M2 34q5.500-6 11 0t11 0 11 0 11 0"/>',
  temp: '<path d="M20 25V8.500q0-4.500 4-4.500t4 4.500V25q4 2.500 4 7 0 7-8 7t-8-7q0-4.500 4-7z"/><circle class="solid" cx="24" cy="32" r="3.500"/><path d="M24 28.500V14"/><path class="hair" d="M32.500 10H36M32.500 15H35M32.500 20H36"/>',
  o2: '<circle cx="17" cy="25" r="11"/><circle cx="35" cy="15" r="6.500"/><circle cx="34" cy="33" r="3.500"/><path class="hair" d="M10.500 23q1-5 5.500-6M31.500 14q.5-2 2.500-2.500"/>',
};
export const sign = k => svg(48, 42, V[k], 'sign');
