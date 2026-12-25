// Period days on the month and the year: one line of ink that runs from day to day, thicker on heavier days.
const HEAVY = [1.9, 1.3, 2, 3], W = 40, STEP = 4, r = x => +x.toFixed(2);
// days: [{ flow, first, last }], one for each cell the line crosses. from and to are the flows just outside, so cells join up.
export function stream(days, from, to) {
  const half = (i, u) => { const at = k => k < 0 ? HEAVY[from ?? 0] : k >= days.length ? HEAVY[to ?? 0] : HEAVY[days[k].flow || 0], t = u - .5, near = at(i + Math.sign(t || 1)), e = Math.abs(t), h = at(i) + (near - at(i)) * e * e * 2; // half way to its neighbour at the edge
    return Math.max(.3, h * (days[i].first ? Math.min(1, u * 2.2) : 1) * (days[i].last ? Math.min(1, (1 - u) * 2.2) : 1)); };
  const up = [], low = []; days.forEach((_, i) => { for (let x = i ? STEP : 0; x <= W; x += STEP) { const u = x / W, y = 6 - Math.sin(u * 6.283) * 2.3, h = half(i, u); up.push(`${i * W + x} ${r(y - h)}`); low.unshift(`${i * W + x} ${r(y + h)}`); } });
  return `<svg class="flows" viewBox="0 0 ${days.length * W} 12" preserveAspectRatio="none" aria-hidden="true"><path d="M${up.join('L')}L${low.join('L')}z"/></svg>`;
}
export const bead = (cls = '') => `<svg class="bead ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3q6.500 7.500 6.500 11.500a6.500 6.500 0 0 1-13 0Q5.500 10.500 12 3z"/></svg>`;
