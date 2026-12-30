// Charts, drawn by hand in SVG. Round shapes, solid past, dotted future, white labels that follow you.
import { rs, rs0, rsk, esc, recall, calm, tween } from './ui.js';
import { short, diff, add, n, iso, MON, ym, monthName, dim, addM } from './dates.js';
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
      <defs><linearGradient id="fa-${key}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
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

export function race(el, E, m, key) { // this month against last month, day by day
  const p = addM(m, -1), run = mm => { let s = 0; const now = mm === ym(E.today), last = now ? +E.today.slice(8) : dim(mm), by = {}; for (const t of E.inMonth(mm)) for (const l of E.lines(t)) by[+t.date.slice(8)] = (by[+t.date.slice(8)] || 0) + l.amt; return Array.from({ length: last }, (_, i) => s += by[i + 1] || 0); }, A = run(m), B = p >= ym(E.S.start) || p >= E.first && m < ym(E.S.start) ? run(p) : [], plan = E.S.budgets.filter(b => !b.save).reduce((s, b) => s + E.limitOf(b, m), 0);
  onSize(el, (W, H) => {
    const D = Math.max(dim(m), 31), hi = Math.max(plan, ...A, ...B), X = d => 8 + (d - 1) / (D - 1) * (W - 16), Y = v => H - 26 - v / hi * (H - 74), now = m === ym(E.today), rate = A.length ? A[A.length - 1] / A.length : 0, end = now ? Math.min(hi * 1.08, A[A.length - 1] + rate * (dim(m) - A.length)) : 0;
    el.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="My spending, day by day. ${rs0(A[A.length - 1] || 0)} so far."><defs><linearGradient id="fr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
      <line class="floor" x1="8" x2="${W - 8}" y1="${Y(0)}" y2="${Y(plan)}"/><text class="ax" x="${W - 8}" y="${Y(plan) + (Y(Math.max(A[A.length - 1] || 0, end)) < Y(plan) + 4 ? 18 : -7)}" text-anchor="end">Plan ${rs0(plan)}</text>
      ${B.length ? `<path class="prevl" d="${P(B.map((v, i) => [X(i + 1), Y(v)]))}"/><text class="ax" x="${X(B.length) - 4}" y="${Y(B[B.length - 1]) + (Math.abs(Y(B[B.length - 1]) - Y(plan)) < 26 ? 18 : -8)}" text-anchor="end">${monthName(p)}</text>` : ''}
      <path class="area" fill="url(#fr)" d="${P(A.map((v, i) => [X(i + 1), Y(v)]))}L${X(A.length)} ${H - 26}L8 ${H - 26}z"/><path class="solid" pathLength="1" d="${P(A.map((v, i) => [X(i + 1), Y(v)]))}"/>${now ? `<path class="dotted" d="M${X(A.length)} ${Y(A[A.length - 1])}L${X(dim(m))} ${Y(end)}"/>` : ''}
      <circle class="halo" cx="${X(A.length)}" cy="${Y(A[A.length - 1])}" r="10"/><circle class="knob" cx="${X(A.length)}" cy="${Y(A[A.length - 1])}" r="5"/><text class="ax" x="8" y="${H - 6}">1 ${MON[+m.slice(5) - 1]}</text><text class="ax" x="${W - 8}" y="${H - 6}" text-anchor="end">${dim(m)} ${MON[+m.slice(5) - 1]}</text><g class="cur"></g></svg>`;
    const svg = el.firstChild, cur = svg.querySelector('.cur'); reveal(svg, key);
    const mv = e => { const d = Math.max(1, Math.min(D, Math.round((inside(e, svg, W) - 8) / (W - 16) * (D - 1)) + 1)), a = A[d - 1], b = B[d - 1]; if (a == null && b == null) return cur.innerHTML = ''; const y = Y(a ?? b); cur.innerHTML = `<line x1="${X(d)}" x2="${X(d)}" y1="30" y2="${H - 26}"/><circle class="knob" cx="${X(d)}" cy="${y}" r="5"/>` + label(X(d), 2, a != null ? rs0(a) : `${monthName(p)} ${rs0(b)}`, a != null && b != null ? `on day ${d}, was ${rs0(b)}` : `by day ${d}`, W); };
    svg.onpointermove = mv; svg.onpointerdown = mv; svg.onpointerleave = e => { if (e.pointerType === 'mouse') cur.innerHTML = ''; };
  });
}

export function flow(el, E, cardId) { // which month I swiped in, and which month the cash leaves
  const map = {}; for (const b of E.allBills) if (!cardId || b.card.id === cardId) for (const t of b.list) { if (!b.pay) continue; const a = t.kind === 'open' ? 'Before' : ym(t.date) < ym(E.S.start) ? 'Before' : ym(t.date), z = ym(b.pay), k = a + '|' + z; (map[k] ||= { a, z, amt: 0, col: {} }).amt += t.amt; map[k].col[b.card.id] = (map[k].col[b.card.id] || 0) + t.amt; }
  const L = Object.values(map).filter(x => x.amt > 0), sum = (k, v) => L.filter(x => x[k] === v).reduce((s, x) => s + x.amt, 0), left = [...new Set(L.map(x => x.a))].sort((a, b) => a === 'Before' ? -1 : b === 'Before' ? 1 : a < b ? -1 : 1), right = [...new Set(L.map(x => x.z))].sort(); if (!L.length) { el.innerHTML = ''; return false; }
  onSize(el, W => {
    const gap = 16, tot = L.reduce((s, x) => s + x.amt, 0), H = Math.max(260, Math.max(left.length, right.length) * 74), sc = (H - 30 - gap * (Math.max(left.length, right.length) - 1)) / tot, bw = 13, lx = W < 520 ? 92 : 130, rx = W - lx, place = (list, k) => { const h = list.map(v => Math.max(6, sum(k, v) * sc)), all = h.reduce((a, b) => a + b, 0) + gap * (list.length - 1); let y = (H - all) / 2; return Object.fromEntries(list.map((v, i) => { const o = { y, h: h[i], at: y }; y += h[i] + gap; return [v, o]; })); }, A = place(left, 'a'), Z = place(right, 'z');
    el.style.height = H + 'px'; const name = v => v === 'Before' ? `Before ${short(E.S.start)}` : monthName(v);
    const paths = L.sort((p, q) => left.indexOf(p.a) - left.indexOf(q.a) || (p.z < q.z ? -1 : 1)).map(x => { const h = Math.max(2, x.amt * sc), y1 = A[x.a].at, y2 = Z[x.z].at; A[x.a].at += h; Z[x.z].at += h; const m = (lx + rx) / 2, a = lx + bw + 3, b = rx - bw - 3; return `<path class="rib ${x.a === x.z ? 'same' : ''}" data-t="${esc(`${rs0(x.amt)} swiped ${x.a === 'Before' ? `before ${short(E.S.start)}` : 'in ' + name(x.a)}, leaves in ${name(x.z)}`)}" tabindex="0" d="M${a} ${y1}C${m} ${y1} ${m} ${y2} ${b} ${y2}V${y2 + h}C${m} ${y2 + h} ${m} ${y1 + h} ${a} ${y1 + h}z"/>`; }).join('');
    const node = (o, v, side) => `<rect class="node" x="${side ? rx - bw : lx}" y="${o.y}" width="${bw}" height="${o.h}" rx="6"/><text class="t b" x="${side ? rx + 10 : lx - 10}" y="${o.y + o.h / 2 - 2}" text-anchor="${side ? 'start' : 'end'}">${name(v)}</text><text class="t" x="${side ? rx + 10 : lx - 10}" y="${o.y + o.h / 2 + 15}" text-anchor="${side ? 'start' : 'end'}">${rs0(sum(side ? 'z' : 'a', v))}</text>`;
    el.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="${esc(L.map(x => `${rs0(x.amt)} from ${name(x.a)} leaves in ${name(x.z)}`).join('. '))}">${paths}${left.map(v => node(A[v], v, 0)).join('')}${right.map(v => node(Z[v], v, 1)).join('')}</svg>`; reveal(el.firstChild, 'flow');
    const note = el.parentNode.querySelector('[data-flow]'), base = note?.textContent, tell = e => { const t = e.target.dataset?.t; if (note) note.textContent = t || base; el.querySelectorAll('.rib').forEach(r => r.classList.toggle('dim', !!t && r !== e.target)); }; el.onpointerover = tell; el.onfocusin = tell; el.onpointerleave = () => tell({ target: {} });
  }); return true;
}

export function inOut(el, E, cur, onpick) { // month by month, money in and out
  const S = E.S, ms = []; const y = cur.slice(0, 4); for (let m = y === E.first.slice(0, 4) ? E.first : y + '-01'; m <= y + '-12'; m = addM(m, 1)) ms.push(m); // the calendar year you are looking at
  const D = ms.map(m => ({ m, ...E.totals(m), on: m <= ym(E.today) })), hi = Math.max(1, ...D.map(d => Math.max(d.cameIn, d.wentOut + d.saved)));
  el.innerHTML = `<div class="io">${D.map(d => `<button class="${d.m === cur ? 'sel' : ''}" data-m="${d.m}" ${d.on ? '' : 'disabled'} aria-label="${monthName(d.m)}: ${rs0(d.cameIn)} in, ${rs0(d.wentOut)} spent, ${rs0(d.saved)} saved"><span class="io-b"><i class="in" style="height:${d.cameIn / hi * 100}%"></i><i class="ou"><u style="height:${Math.max(0, d.saved) / hi * 100}%"></u><s style="height:${Math.max(0, d.wentOut) / hi * 100}%"></s></i></span><span>${MON[+d.m.slice(5) - 1]}</span></button>`).join('')}</div>`; el.onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled) onpick(b.dataset.m); };
}

export function allCards(E, days = 84) { // every card on one calendar
  const from = add(E.today, -24), W = 100 / days, X = d => (diff(from, d)) * W, ticks = []; for (let i = 0; i < days; i++) { const d = add(from, i), k = +d.slice(8); if (k === 1 || k === 15) ticks.push(d); }
  const rows = E.S.cards.map(c => { const L = E.cycles(c.id).filter(b => b.end >= from || b.pay >= from).reverse(), last = L[L.length - 1]; let nx = last ? E.bill(c.id, add(last.end, 1)) : null; while (nx && nx.start < add(from, days)) { L.push(nx); nx = E.bill(c.id, add(nx.end, 1)); } return { c, L }; });
  const pct = v => Math.max(0, Math.min(100, v)) + '%';
  return `<div class="gantt" tabindex="0" aria-label="All card cycles on one calendar"><div class="g-in"><div class="g-ax"><span></span><div>${ticks.map(d => `<span style="left:${X(d)}%">${short(d)}</span>`).join('')}</div></div>
    ${rows.map(({ c, L }) => `<div class="g-row"><button class="g-name" data-act="card" data-id="${c.id}">${esc(c.name.replace('Amazon ', ''))}</button><div class="g-lane"><div class="g-today" style="left:${X(E.today)}%"></div>${L.map(b => { const a = Math.max(0, X(b.start)), z = Math.min(100, X(add(b.end, 1))); return z > 0 && a < 100 ? `<button class="g-cyc s-${b.status}" data-act="card" data-id="${c.id}" data-cyc="${b.key}" ${b.status === 'future' ? 'disabled' : ''} style="left:calc(${a}% + 2px);width:calc(${z - a}% - 4px);--c:var(--${c.skin}-b)" aria-label="${esc(c.name)} cycle ${short(b.start)} to ${short(b.end)}, ${rs0(b.total)}"><span>${z - a > 11 ? `${short(b.start)} to ${short(b.end)}` : ''}</span></button>` : ''; }).join('')}${L.map(b => b.pay && b.left > 0 && b.pay >= from && X(b.pay) < 99 ? `<span class="g-pay" style="left:${X(b.pay)}%;--c:var(--${c.skin}-b)"><i></i><b>${rsk(b.left)}</b><small>${short(b.pay)}</small></span>` : '').join('')}</div></div>`).join('')}<div class="g-flag" ><span></span><div><b style="left:${X(E.today)}%">Today</b></div></div></div></div>`;
}

// One account, day by day through a month. Steps, because a balance only changes when something happens.
export function poolLine(el, M, lock, key) {
  const D = M.days; if (!D.length) return; let pos = null;
  onSize(el, (W, H) => {
    const T = 40, B = H - 24, N = +M.end.slice(8), X = d => 7 + (+d.slice(8) - 1) / Math.max(1, N - 1) * (W - 14), vals = D.map(d => d.bal), hi = Math.max(...vals, lock || 0, 1), lo = Math.min(0, ...vals), Y = v => B - 6 - (v - lo) / (hi - lo || 1) * (B - 6 - T), pts = []; D.forEach((d, i) => { if (i) pts.push([X(d.date), Y(D[i - 1].bal)]); pts.push([X(d.date), Y(d.bal)]); });
    const last = D.at(-1), x1 = X(last.date), at0 = X(D[0].date);
    el.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="From ${rs0(M.start)} to ${rs0(M.left)}."><defs><linearGradient id="pl-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
      ${lock ? `<line class="floor" x1="0" x2="${W}" y1="${Y(lock)}" y2="${Y(lock)}"/><text class="ax" x="${W - 4}" y="${Y(lock) + 16}" text-anchor="end">${rsk(lock)} locked</text>` : ''}
      <path class="area" fill="url(#pl-g)" d="${P(pts)}L${x1} ${B}L${at0} ${B}z"/><path class="solid" pathLength="1" d="${P(pts)}"/>
      <text class="ax" x="2" y="${H - 5}">${short(D[0].date)}</text><text class="ax" x="${W - 2}" y="${H - 5}" text-anchor="end">${short(M.end)}</text>
      <circle class="halo" cx="${x1}" cy="${Y(last.bal)}" r="10"/><circle class="knob" cx="${x1}" cy="${Y(last.bal)}" r="5"/><g class="cur"></g></svg>`;
    const svg = el.firstChild, cur = svg.querySelector('.cur'); reveal(svg, 'pool' + key);
    const show = i => { pos = i; if (i == null) { cur.innerHTML = ''; return; } pos = i = Math.max(0, Math.min(D.length - 1, i)); const d = D[i], x = X(d.date), y = Y(d.bal); cur.innerHTML = `<line x1="${x}" x2="${x}" y1="${T - 6}" y2="${B}"/><circle class="knob" cx="${x}" cy="${y}" r="5"/>${label(x, y - 38 < 2 ? y + 12 : y - 38, rs0(d.bal), short(d.date), W)}`; };
    const at = e => Math.round((inside(e, svg, W) - 7) / (W - 14) * (N - 1)) - (+D[0].date.slice(8) - 1);
    svg.onpointermove = e => show(at(e)); svg.onpointerdown = e => show(at(e)); svg.onpointerleave = e => { if (e.pointerType === 'mouse') show(null); };
    el.onkeydown = e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); show((pos ?? D.length - 1) + (e.key === 'ArrowRight' ? 1 : -1)); } if (e.key === 'Escape') show(null); };
  });
}
