import test from 'node:test';
import assert from 'node:assert/strict';
import { dyes, inkOn, dyeOf, mark } from '../js/dye.js';

const picture = (...parts) => parts.flatMap(([n, ...c]) => Array.from({ length: n }, () => [...c, 255]).flat());
const num = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lum = h => num(h).map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
const against = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

test('a blue cover gives a blue cloth, whatever black and white is on it', () => {
  const [r, g, b] = num(dyes(picture([500, 0, 0, 0], [300, 255, 255, 255], [400, 40, 70, 160]))[0]); assert.ok(b > g && b > r);
});
test('strong colours come before faces', () => {
  const [r, g, b] = num(dyes(picture([900, 226, 180, 158], [300, 25, 60, 130]))[0]); assert.ok(b > r && b > g);
});
test('up to three colours, no two alike', () => {
  const l = dyes(picture([300, 190, 40, 30], [300, 195, 50, 35], [300, 30, 60, 170], [300, 30, 130, 60], [300, 210, 160, 30])); assert.equal(l.length, 3); assert.equal(new Set(l).size, 3);
});
test('a grey cover gives a grey, and an empty one gives nothing', () => {
  const [r, g, b] = num(dyes(picture([500, 30, 30, 30], [500, 120, 120, 120]))[0]); assert.ok(Math.max(r, g, b) - Math.min(r, g, b) < 4); assert.deepEqual(dyes([]), []);
});
test('the lettering is always easy to read', () => {
  for (let r = 0; r < 256; r += 51) for (let g = 0; g < 256; g += 51) for (let b = 0; b < 256; b += 51) for (const h of dyes(picture([50, r, g, b]))) assert.ok(against(h, inkOn(h) === 'cream' ? '#FAF3E8' : '#2A2420') >= 4.5, h);
});
test('a colour picked by hand wins, and no cover means the cloth', () => {
  const b = { cover: 'data:x', dye: '#112233', tone: 'slate' }; assert.equal(dyeOf(b), '#112233'); assert.equal(dyeOf({ ...b, plain: true }), ''); assert.equal(dyeOf({ ...b, cover: null }), ''); assert.notEqual(mark('data:one'), mark('data:two'));
});
