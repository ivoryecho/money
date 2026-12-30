// Small shared helpers: safe text, rupees, icons, dot-matrix numbers, and values that roll.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const rs = x => (x < 0 ? '−' : '') + '₹' + Math.abs(x).toLocaleString('en-IN', { maximumFractionDigits: Number.isInteger(x) ? 0 : 2, minimumFractionDigits: Number.isInteger(x) ? 0 : 2 });
export const rs0 = x => rs(Math.round(x));
export const rsk = x => { const a = Math.abs(x), s = x < 0 ? '−' : ''; return a >= 1e5 ? `${s}₹${+(a / 1e5).toFixed(1)}L` : a >= 1e3 ? `${s}₹${+(a / 1e3).toFixed(a < 1e4 ? 1 : 0)}k` : `${s}₹${Math.round(a)}`; };
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const plural = (k, one, many = one + 's') => `${k} ${k === 1 ? one : many}`;

/* icons: one drawn set, 24px, 1.7 stroke */
const I = {
  home: 'M4 11.500L12 4.500l8 7M6 10v9.500h12V10M10 19.500v-5h4v5',
  dash: 'M4 5.5C4 4.6 4.6 4 5.5 4H9v7H4zM13 4h5.5c.9 0 1.5.6 1.5 1.5V8h-7zM13 12h7v6.5c0 .9-.6 1.5-1.5 1.5H13zM4 15h5v5H5.5C4.6 20 4 19.4 4 18.5z',
  list: 'M6 3.5h12v17l-3-2-3 2-3-2-3 2zM9.5 8.5h5M9.5 12.5h5', cards: 'M3.5 7.5c0-1.1.9-2 2-2h13c1.1 0 2 .9 2 2v9c0 1.1-.9 2-2 2h-13c-1.1 0-2-.9-2-2zM3.5 10h17M7 15h3.5',
  bank: 'M4 9.500L12 4.500l8 5zM6 9.500v7.500M10 9.500v7.500M14 9.500v7.500M18 9.500v7.500M4 19.500h16', save: 'M12 20.5s-8-1-8-9c5 0 8 2.500 8 9zM12 20.500c0-9 3-13 8.500-14.500.5 8-3 13-8.500 14.500zM12 9.500C12 6.500 10.500 4.500 8.500 3.500', report: 'M5 20V12.500M12 20V4M19 20V9', budget: 'M12 3.500v8.500h8.500A8.500 8.500 0 1 1 12 3.500zM15.500 3.800a8.500 8.500 0 0 1 4.700 4.700h-4.700z',
  people: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.800 20c.3-3.800 2.700-6 6.200-6s5.900 2.200 6.200 6M15.500 4.300a3.500 3.500 0 0 1 0 6.400M17.500 14.500c2.200.7 3.500 2.600 3.700 5.500',
  gear: 'M4 7h9M17.500 7H20M4 17h2.500M11 17h9M15.200 9.200a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400zM8.800 19.200a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400z', plus: 'M12 5v14M5 12h14', more: 'M5.500 12h.01M12 12h.01M18.500 12h.01',
  moon: 'M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z', sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.800v1.700M12 19.500v1.700M2.800 12h1.700M19.500 12h1.700M5.500 5.500l1.200 1.200M17.300 17.300l1.200 1.200M18.500 5.500l-1.200 1.200M6.700 17.300l-1.200 1.200',
  check: 'M5 12.500l4.500 4.500L19 7.500', x: 'M6 6l12 12M18 6L6 18', left: 'M14.500 5.500L8 12l6.500 6.500', right: 'M9.500 5.500L16 12l-6.500 6.500', arrow: 'M5 12h14M13 6l6 6-6 6', search: 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500L20 20',
  trash: 'M4.500 7h15M9.500 7V4.500h5V7M6.500 7l.8 12.500h9.400L17.500 7M10 11v5M14 11v5', copy: 'M8.500 8.500h11v11h-11zM15.500 8.500v-4h-11v11h4', edit: 'M4.500 19.500l1-4.500L16 4.500l3.500 3.500L9 18.500zM13.500 7l3.500 3.500', lock: 'M6 10.500h12v9H6zM8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.500M12 14v2', cal: 'M4 6.500h16v13H4zM4 10.500h16M8.500 4v4M15.500 4v4',
  drop: 'M12 3.500c4 4.500 6 7.600 6 10.500a6 6 0 0 1-12 0c0-2.900 2-6 6-10.500z', wave: 'M3 9c3 0 3 2 6 2s3-2 6-2 3 2 6 2M3 15c3 0 3 2 6 2s3-2 6-2 3 2 6 2', line: 'M4 5v14h16M7.500 14.500l3.500-4 3 2.500 5-6', star: 'M12 4l2.300 5 5.400.6-4 3.700 1.100 5.400L12 16l-4.800 2.700 1.100-5.400-4-3.700 5.400-.6z', flip: 'M4 12a8 8 0 0 1 14-5.300L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.300L4 15M4 20v-5h5', move: 'M4 8.500h15M15.500 5l3.500 3.500-3.500 3.500M20 16H5M8.500 12.500L5 16l3.500 3.500', down: 'M12 4v11M7 10.500l5 5 5-5M5 20h14', up: 'M12 16V5M7 9.500l5-5 5 5M5 20h14', bell: 'M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15zM10 20.500h4', undo: 'M8.500 5L4.500 9l4 4M4.500 9H14a5 5 0 0 1 0 10H9', info: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 11v5M12 8h.01', warn: 'M12 4l9 15.500H3zM12 10v4.500M12 17h.01',
  food: 'M7 3.500v6M4.500 3.500v4a2.500 2.500 0 0 0 5 0v-4M7 10v10.500M17 20.500v-7h-3c0-5 1-9 3-10z', bag: 'M5 8.500h14l1 12H4zM8.500 11V7a3.500 3.500 0 0 1 7 0v4', bill: 'M4 12c3-8 13-8 16 0M7 14c2-4.500 8-4.500 10 0M12 18.500h.01', shield: 'M12 3.500l7.500 2.500v6c0 4.500-3 7.300-7.500 8.500-4.500-1.200-7.500-4-7.500-8.500V6z', gift: 'M4 9h16v4H4zM5.500 13v7.500h13V13M12 9v11.500M12 9c-5 0-5.500-5-2.500-5C11.500 4 12 9 12 9zM12 9c5 0 5.500-5 2.500-5C12.500 4 12 9 12 9z', trip: 'M3.500 13.500l17-8-5 15-3.500-6.500z', in: 'M18 6L7 17M7 8.500V17h8.500', out: 'M6 18L17 7M8.500 7H17v8.500', heart: 'M12 19.500C5 15 3.500 11.500 4 8.500c.6-3.500 5.500-4.500 8-.8 2.500-3.700 7.400-2.700 8 .8.5 3-1 6.500-8 11z',
};
export const icon = (k, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[k] || I.star}"/></svg>`;
export const BUDGET_ICON = { food: 'food', shopping: 'bag', bills: 'bill', cushion: 'shield', savings: 'save' };
export const chip = (colour, ic) => `<span class="chip-i" style="--c:var(${colour})">${icon(ic)}</span>`;

/* values remember what they were, so a change always moves from the old number to the new one */
const mem = new Map();
export const recall = (k, v) => { const o = mem.has(k) ? mem.get(k) : undefined; mem.set(k, v); return o; };
export const roll = (k, v, f = 'rs') => `<span class="num" data-roll="${esc(k)}" data-v="${v}" data-f="${f}">${f === 'rs' ? rs(v) : f === 'pct' ? Math.round(v) + '%' : Math.round(v)}</span>`;
export const bar = (k, p, colour, mark) => `<span class="bar" data-bar="${esc(k)}" data-v="${Math.max(0, Math.min(1, p)) || 0}" style="--c:${colour}"><i></i>${mark != null ? `<b style="left:${mark * 100}%"></b>` : ''}</span>`;

/* the dot-matrix face: 5 by 7 dots per digit, drawn for this app so the ₹ belongs to it */
const G = {
  0: '01110 10001 10001 10001 10001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110', 2: '01110 10001 00001 00110 01000 10000 11111', 3: '11110 00001 00001 01110 00001 00001 11110', 4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110', 6: '00110 01000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000', 8: '01110 10001 10001 01110 10001 10001 01110', 9: '01110 10001 10001 01111 00001 00010 01100',
  '₹': '11111 00010 11111 00010 11100 01000 00110', ',': '00 00 00 00 00 01 10', '−': '000 000 000 111 000 000 000', ' ': '00 00 00 00 00 00 00',
};
function dotSvg(text) {
  let x = 0, out = '';
  for (const ch of text) { const rows = (G[ch] || G[' ']).split(' '), w = rows[0].length; for (let r = 0; r < 7; r++) for (let c = 0; c < w; c++) if (rows[r][c] === '1' || w === 5) out += `<circle cx="${x + c + .5}" cy="${r + .5}" r=".46"${rows[r][c] === '1' ? '' : ' class="o"'}/>`; x += w + 1; }
  return { w: x - 1, out };
}
export const dots = (k, v, opts = {}) => `<span class="dots ${opts.cls || ''}" role="img" aria-label="${rs(v)}" data-dots="${esc(k)}" data-v="${v}" data-plain="${opts.plain ? 1 : ''}" style="${opts.h ? `--h:${opts.h}` : ''}"></span>`;
const paintDots = (el, v) => { const t = (el.dataset.plain ? '' : v < 0 ? '−₹' : '₹') + Math.abs(Math.round(v)).toLocaleString('en-IN'); if (el._t === t) return; const { w, out } = dotSvg(t);
  if (el._t?.length === t.length && el._w === w) { const a = el.querySelectorAll('circle'), d = document.createElement('div'); d.innerHTML = `<svg>${out}</svg>`; const b = d.querySelectorAll('circle'); if (a.length === b.length) { a.forEach((c, i) => c.setAttribute('class', b[i].getAttribute('class') || '')); el._t = t; return; } }
  el._t = t; el._w = w; el.innerHTML = `<svg viewBox="0 0 ${w} 7" aria-hidden="true">${out}</svg>`; };

const ease = t => 1 - Math.pow(1 - t, 3);
export function tween(from, to, ms, fn) { if (calm() || from === to || document.hidden) return fn(to); const t0 = performance.now(); const step = t => { const p = Math.min(1, (t - t0) / ms); fn(p < 1 ? from + (to - from) * ease(p) : to); if (p < 1) requestAnimationFrame(step); }; fn(from); requestAnimationFrame(step); }
export function settle(root) { // run after every render
  for (const el of $$('[data-dots]', root)) { const v = +el.dataset.v, o = recall('d:' + el.dataset.dots, v); tween(o ?? Math.round(v * .6), v, 700, x => paintDots(el, x)); }
  for (const el of $$('[data-roll]', root)) { const v = +el.dataset.v, f = el.dataset.f, o = recall('r:' + el.dataset.roll, v); const show = f === 'rs' ? rs : f === 'pct' ? x => Math.round(x) + '%' : x => String(Math.round(x)); if (o !== undefined && o !== v) tween(o, v, 450, x => el.textContent = x === v ? show(v) : show(Math.round(x))); }
  const bars = $$('[data-bar]', root).map(el => { const v = +el.dataset.v, o = recall('b:' + el.dataset.bar, v) ?? 0; el.style.setProperty('--p', o); return [el, v]; });
  if (bars.length) { root.offsetWidth; bars.forEach(([el, v]) => el.style.setProperty('--p', v)); }
}

/* messages */
let toastT; export function toast(msg, undo, cls = '') {
  const el = $('#toast'); el.innerHTML = `${cls === 'alarm' ? `<i class="alert">${icon('warn')}</i>` : ''}<span>${esc(msg)}</span>${undo ? `<button data-act="undo">${icon('undo')}Undo</button>` : ''}`; el.className = `on ${cls}`; clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), undo ? 6500 : 3500);
}
