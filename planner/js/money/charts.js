// Charts, drawn by hand in SVG. Round shapes, solid past, dotted future, white labels that follow you.
import { rs0, rsk, esc, recall, calm } from './ui.js';
import { short, add, MON } from './dates.js';
const P = a => a.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
const onSize = (el, draw) => { let w = 0; const ro = new ResizeObserver(() => { if (!el.isConnected) return ro.disconnect(); if (el.clientWidth && el.clientWidth !== w) { w = el.clientWidth; draw(w, el.clientHeight); } }); ro.observe(el); };
const label = (x, y, big, small, W) => { const t = `${big} ${small}`, w = t.length * 6.7 + 20, lx = Math.max(2, Math.min(W - w - 2, x - w / 2)), ly = Math.max(2, y); return `<g class="tag"><rect x="${lx}" y="${ly}" width="${w}" height="25" rx="12.500"/><text x="${lx + w / 2}" y="${ly + 17}" text-anchor="middle"><tspan class="b">${esc(big)}</tspan> ${esc(small)}</text></g>`; };
const nice = m => { const p = Math.pow(10, Math.floor(Math.log10(m || 1))), k = m / p; return (k <= 1 ? 1 : k <= 2 ? 2 : k <= 2.5 ? 2.5 : k <= 5 ? 5 : 10) * p; };
const reveal = (svg, key) => { if (recall('c:' + key, 1) || calm()) return; svg.classList.add('draw'); setTimeout(() => svg.classList.remove('draw'), 1300); };

export function moneyAhead(el, E, { back = 17, ahead = 44, key = 'ahead' } = {}) {
  const from = add(E.today, -back) < E.S.start ? (E.today < E.S.start ? E.today : E.S.start) : add(E.today, -back);
  const past = E.today > from ? E.history(from) : [{ date: E.today, bal: E.inAccounts() }], F = E.forecast(ahead), fut = F.days, all = [...past.slice(0, -1).map(d => ({ ...d, past: 1, ev: [] })), ...fut], floor = E.locked + E.setAside, spent = {};
  for (const t of E.past) if (t.date >= from) for (const l of E.lines(t)) spent[t.date] = (spent[t.date] || 0) + l.amt;
  let pos = null;
  onSize(el, (W, H) => {
    const T = 38, B = H - 26, X = i => 6 + i / (all.length - 1) * (W - 12), hi = Math.max(...all.map(d => d.bal), floor), lo = Math.min(0, ...all.map(d => d.bal)), Y = v => B - 26 - (v - lo) / (hi - lo || 1) * (B - 26 - T), k = past.length - 1, pts = all.map((d, i) => [X(i), Y(d.bal)]), li = k + fut.indexOf(F.low), smax = Math.max(1, ...Object.values(spent)), step = Math.max(1, Math.round(46 / (W / all.length))), bw = Math.max(3, Math.min(9, W / all.length * .55));
    const axis = all.map((d, i) => d.date.endsWith('-01') ? [i, MON[+d.date.slice(5, 7) - 1]] : null).filter(Boolean);
    el.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="Money in accounts. Today ${rs0(all[k].bal)}. Lowest ${rs0(F.low.bal)} on ${short(F.low.date)}.">
      <defs><linearGradient id="fa-${key}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".34"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
      ${all.map((d, i) => { const s = spent[d.date] || 0, out = d.past || i === k ? s : -d.ev.reduce((a, e) => a + Math.min(0, e.amt), 0); if (!out) return ''; const h = 5 + Math.min(1, out / (d.past || i === k ? smax : Math.max(...fut.map(f => -f.ev.reduce((a, e) => a + Math.min(0, e.amt), 0)), 1))) * (B - T) * .42; return `<rect class="col" x="${X(i) - bw / 2}" y="${B - h}" width="${bw}" height="${Math.max(0, h)}" rx="${Math.min(4, bw / 2)}" opacity="${d.past || i === k ? .3 : .18}"/>`; }).join('')}
      ${floor ? `<line class="floor" x1="0" x2="${W}" y1="${Y(floor)}" y2="${Y(floor)}"/><text class="ax" x="${pts[li][0] > W / 2 ? 8 : W - 6}" y="${Y(floor) + 15}" text-anchor="${pts[li][0] > W / 2 ? 'start' : 'end'}">${rsk(floor)} locked and set aside</text>` : ''}
      <path class="area" fill="url(#fa-${key})" d="${P(pts.slice(0, k + 1))}L${X(k)} ${B}L${X(0)} ${B}z"/>
      <path class="solid" pathLength="1" d="${P(pts.slice(0, k + 1))}"/><path class="dotted" d="${P(pts.slice(k))}"/>
      ${axis.map(([i, t]) => X(i) > 16 && X(i) < W - 30 && Math.abs(X(i) - X(k)) > 44 ? `<text class="ax" x="${X(i)}" y="${H - 6}" text-anchor="middle">1 ${t}</text>` : '').join('')}<text class="ax b" x="${Math.min(W - 24, Math.max(22, X(k)))}" y="${H - 6}" text-anchor="middle">Today</text>
      <circle class="halo" cx="${X(k)}" cy="${pts[k][1]}" r="11"/><circle class="knob" cx="${X(k)}" cy="${pts[k][1]}" r="5.500"/>
      <g class="lowest"><line x1="${pts[li][0]}" x2="${pts[li][0]}" y1="${pts[li][1] + 7}" y2="${B}"/><circle class="ring" cx="${pts[li][0]}" cy="${pts[li][1]}" r="5"/>${label(pts[li][0], pts[li][1] + 12, 'Lowest ' + rs0(F.low.bal), short(F.low.date), W)}</g><g class="cur"></g></svg>`;
    const svg = el.firstChild, cur = svg.querySelector('.cur'), lowG = svg.querySelector('.lowest'); reveal(svg, key);
    const show = i => { pos = i; if (i == null) { cur.innerHTML = ''; lowG.style.opacity = ''; el.parentNode.querySelector('[data-day]')?.replaceChildren(); return; } i = Math.max(0, Math.min(all.length - 1, i)); const d = all[i], [x, y] = pts[i]; lowG.style.opacity = i === li ? '' : .25; cur.innerHTML = `<line x1="${x}" x2="${x}" y1="${T - 8}" y2="${B}"/><circle class="knob" cx="${x}" cy="${y}" r="5"/>` + (i === li ? '' : label(x, y - 38 < 2 ? y + 14 : y - 38, rs0(d.bal), short(d.date), W)); const note = el.parentNode.querySelector('[data-day]'); if (note) note.textContent = d.past || i === k ? (spent[d.date] ? `${short(d.date)}: you spent ${rs0(spent[d.date])}` : `${short(d.date)}: nothing spent`) : `${short(d.date)}: ${d.ev.length ? d.ev.map(e => `${e.name} ${e.amt > 0 ? '+' : ''}${rs0(e.amt)}`).join(', ') : 'just daily spending'}`; };
    const at = e => Math.round((inside(e, svg, W) - 6) / (W - 12) * (all.length - 1));
    svg.onpointermove = e => show(at(e)); svg.onpointerdown = e => show(at(e)); svg.onpointerleave = e => { if (e.pointerType === 'mouse') show(null); };
    el.onkeydown = e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); show((pos ?? k) + (e.key === 'ArrowRight' ? 1 : -1)); } if (e.key === 'Escape') show(null); };
  });
}

const inside = (e, svg, W) => { const r = svg.getBoundingClientRect(); return (e.clientX - r.left) * W / r.width; }; // also right when a big screen is zoomed
export function donut(el, parts, centre, key, onpick) { // round ended ring, gaps between
  const tot = parts.reduce((s, p) => s + p.v, 0) || 1, R = 42, C = 2 * Math.PI * R; let a = 0; const sw = 11, vis = parts.filter(p => p.v > 0), gap = vis.length > 1 ? sw + 3.500 : 0, free = C - gap * vis.length, min = 1.500, big = vis.filter(p => p.v / tot * free >= min).reduce((s, p) => s + p.v, 0) || 1, small = vis.filter(p => p.v / tot * free < min).length * min;
  el.innerHTML = `<svg viewBox="0 0 100 100" role="img" aria-label="${esc(parts.map(p => p.name + ' ' + rs0(p.v)).join(', '))}"><circle class="track" cx="50" cy="50" r="${R}" stroke-width="${sw}"/>${vis.map(p => { const len = p.v / tot * free < min ? min : p.v / big * (free - small), s = `<circle class="seg" data-id="${p.id}" cx="50" cy="50" r="${R}" stroke-width="${sw}" stroke="var(${p.colour})" stroke-dasharray="${len.toFixed(2)} ${C}" stroke-dashoffset="${(-a - gap / 2).toFixed(2)}" transform="rotate(-90 50 50)"/>`; a += len + gap; return s; }).join('')}</svg><div class="hole">${centre}</div>`;
  reveal(el.firstChild, key); if (onpick) el.onclick = e => { const id = e.target.dataset?.id; if (id) onpick(id); };
}
