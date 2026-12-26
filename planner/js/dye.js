// The colour of a book's cloth, taken from its cover: up to three that stand out in the picture, the strongest first.
const lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, gam = v => Math.round(255 * Math.min(1, Math.max(0, v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055)));
export function lab(r, g, b) {
  r = lin(r); g = lin(g); b = lin(b); const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
}
function rgb([L, a, b]) {
  const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map(gam);
}
const hex = c => `#${c.map(v => v.toString(16).padStart(2, '0')).join('')}`, from = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lum = ([r, g, b]) => .2126 * lin(r) + .7152 * lin(g) + .0722 * lin(b), against = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const CREAM = [250, 243, 232], NIGHT = [42, 36, 32], ENOUGH = 4.6;
// Dark or cream lettering, whichever reads better on this colour.
export const inkOn = h => against(from(h), CREAM) >= against(from(h), NIGHT) ? 'cream' : 'night';
// Middling colours read badly with either, so those go a little deeper until cream words are clear.
function cloth(c) { let [L, a, b] = c, k = rgb([L, a, b]); while (Math.max(against(k, CREAM), against(k, NIGHT)) < ENOUGH && L > .2) k = rgb([L -= .01, a, b]); return hex(k); }

// px: the picture's pixels, four numbers each, as a canvas gives them.
export function dyes(px) {
  const bins = new Map(), all = [0, 0, 0]; let n = 0;
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 128) continue; const [L, a, b] = lab(px[i], px[i + 1], px[i + 2]), C = Math.hypot(a, b); n++; all[0] += L; all[1] += a; all[2] += b; if (C < .045 || L < .2 || L > .93) continue;
    // Strong colours count for more. Very pale ones count for less, as cloth is seldom pale, and so does skin: covers are full of faces.
    const h = Math.atan2(b, a), skin = h > .2 && h < 1.35 && C < .12 && L > .45, w = C * C * (skin ? .2 : L > .74 ? .45 : 1), k = Math.floor((h / Math.PI + 1) * 9) % 18, o = bins.get(k) || [0, 0, 0, 0]; o[0] += w; o[1] += w * L; o[2] += w * a; o[3] += w * b; bins.set(k, o);
  }
  if (!n) return []; const total = [...bins.values()].reduce((s, o) => s + o[0], 0), out = [];
  for (const [k, o] of [...bins].sort((x, y) => y[1][0] - x[1][0])) { if (out.length === 3 || o[0] < total * .06) break; if (out.some(([j]) => Math.min(Math.abs(j - k), 18 - Math.abs(j - k)) < 2)) continue; out.push([k, cloth([o[1] / o[0], o[2] / o[0], o[3] / o[0]])]); }
  // A cover with next to no colour in it gives its own grey.
  return total < n * .0004 || !out.length ? [cloth(all.map(v => v / n))] : out.map(x => x[1]);
}
export async function dyesOf(src) {
  const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'); c.width = 60; c.height = 90; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 60, 90); return dyes(x.getImageData(0, 0, 60, 90).data);
}
// Which cover a colour was taken from, so a new cover gets a new one.
export const mark = cover => cover ? `${cover.length}${cover.slice(-16)}` : '';
// The colour a book wears. One picked by hand (`plain`) wins over the cover's.
export const dyeOf = b => b.cover && !b.plain && b.dye || '';
export function wear(el, b) { const d = dyeOf(b); if (el.dataset.dye === d) return; el.dataset.dye = d; if (d) { el.style.setProperty('--cloth', d); el.style.setProperty('--on-cloth', `var(--${inkOn(d) === 'cream' ? 'on-night' : 'night'})`); } else { el.style.removeProperty('--cloth'); el.style.removeProperty('--on-cloth'); } }
