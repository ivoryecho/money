import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
const { sizes, near, lay, follow } = await import('../js/dock.js');
test('the dock fits every window, resting and grown, and what I point at stays under the pointer', () => {
  for (const h of [600, 648, 700, 768, 836, 868, 1000, 1300]) {
    const z = sizes(h, 17), still = Array(17).fill(z.base), a = lay(still, z.gap), top = (h - a.all) / 2; assert.ok(z.base >= 24 && top >= 0, `${h}`);
    for (let u = 0; u <= a.all; u += 3) {
      const now = a.tops.map(t => z.base + (z.big - z.base) * near(Math.abs(u - t - z.base / 2))), b = lay(now, z.gap), y = follow(u, a, b, still, now), up = top + u - y;
      assert.ok(up >= -4 && up + b.all <= h + 4, `${h} at ${u}: ${up} to ${up + b.all}`);
      const on = (l, s, p) => l.tops.findIndex((t, i) => p >= t && p <= t + s[i]); assert.equal(on(a, still, u), on(b, now, y), 'the same icon as before it grew');
    }
  }
});
test('the icon under the pointer is the biggest, and far ones do not move', () => { assert.equal(near(0), 1); assert.equal(near(150), 0); assert.ok(near(60) > near(90)); });
