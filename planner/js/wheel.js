// The life wheel, in the month on Looking back. Each part of my life is a slice, and it reaches as far out as I mark it.
import { store, commit, today } from './store.js';
import { monthName } from './dates.js';
import { markOf, before, change, setMark, fact, saying } from './parts.js';
import { editList } from './forms.js';
import { $, $$, esc, on, setText, toast } from './ui.js';
const R = 150, TINTS = ['clay', 'mist', 'straw', 'sage'], S_ = () => store.S, r1 = v => Math.round(v * 10) / 10;
const tint = (i, n) => i && i === n - 1 && i % 4 === 0 ? 'petal' : TINTS[i % 4];
const at = (a, r) => `${r1(Math.sin(a) * r)} ${r1(-Math.cos(a) * r)}`, turn = (i, n) => i / n * Math.PI * 2;
const moved = by => by == null ? '' : by ? `${by > 0 ? 'up' : 'down'} ${Math.abs(by)}` : 'the same';

function art(S, m) {
  const P = S.parts, n = P.length, mid = i => turn(i + .5, n), was = P.some(p => markOf(S, before(m), p.id));
  // Names run along the rim. Those in the lower half are turned round, so they never stand on their heads.
  const name = (p, i) => { const low = Math.cos(mid(i)) < -.01, r = low ? R + 23 : R + 11, a = turn(i, n), b = turn(i + 1, n), size = Math.min(15, (b - a) * r * .94 / (p.name.length * .56)); return `<path id="wl-${i}" class="wl-rail" d="${low ? `M${at(b, r)}A${r} ${r} 0 0 0 ${at(a, r)}` : `M${at(a, r)}A${r} ${r} 0 0 1 ${at(b, r)}`}"/><text style="font-size:${r1(size)}px"><textPath href="#wl-${i}" startOffset="50%">${esc(p.name)}</textPath></text>`; };
  return `<svg class="wl-art" viewBox="-184 -184 368 368" aria-hidden="true"><circle class="wl-face" r="${R}"/>
    ${P.map((p, i) => `<path class="wl-slice" data-w="${esc(p.id)}" style="--v:${markOf(S, m, p.id) / 10};--c:var(--${tint(i, n)})" d="M0 0L${at(turn(i, n), R)}A${R} ${R} 0 0 1 ${at(turn(i + 1, n), R)}z"/>`).join('')}
    ${Array.from({ length: 9 }, (_, i) => `<circle class="wl-ring ${i === 4 ? 'half' : ''}" r="${(i + 1) * R / 10}"/>`).join('')}${P.map((_, i) => `<path class="wl-spoke" d="M0 0L${at(turn(i, n), R)}"/>`).join('')}
    ${was ? P.map((p, i) => { const v = markOf(S, before(m), p.id) * R / 10; return v ? `<path class="wl-was" d="M${at(turn(i, n) + .03, v)}A${v} ${v} 0 0 1 ${at(turn(i + 1, n) - .03, v)}"/>` : ''; }).join('') : ''}
    <circle class="wl-rim" r="${R}"/><circle class="wl-hub" r="4.500"/>${P.map((p, i) => `<text class="wl-num" data-n="${esc(p.id)}" style="--c:var(--${tint(i, n)});${spot(i, n, markOf(S, m, p.id))}">${markOf(S, m, p.id) || ''}</text>`).join('')}${P.map(name).join('')}</svg>`;
}
const spot = (i, n, v) => { const [x, y] = at(turn(i + .5, n), Math.max(34, v * R / 10 - 15)).split(' '); return `--x:${x}px;--y:${y}px`; };

export function wheel(m) {
  const S = S_(), T = today(), P = S.parts, any = P.some(p => markOf(S, m, p.id)), was = P.some(p => markOf(S, before(m), p.id));
  return `<section class="box wl ${P.length < 3 ? 'few' : ''}" aria-label="Life wheel">${P.length < 3 ? '' : `<div class="wl-turn">${art(S, m)}${was ? `<p class="wl-key"><i></i>${monthName(before(m))}</p>` : ''}</div>`}
    <div class="wl-side"><header><h2>Life wheel</h2><button class="link" data-parts data-fk="parts">Edit the parts</button></header><p class="wl-say">${esc(saying(S, m))}</p>
    <ul>${P.map((p, i) => { const v = markOf(S, m, p.id), f = fact(S, m, p.id, T); return `<li style="--c:var(--${tint(i, P.length)})" data-row="${esc(p.id)}"><i></i><div><b>${esc(p.name)}</b>${f ? `<small>${esc(f)}</small>` : ''}</div><input type="range" min="0" max="10" step="1" value="${v}" style="--f:${v * 10}%" data-part="${esc(p.id)}" data-fk="p${esc(p.id)}" aria-label="${esc(p.name)}" aria-valuetext="${v ? `${v} out of 10` : 'Not marked yet'}"><p><b>${v || '–'}</b><small>${moved(change(S, m, p.id))}</small></p></li>`; }).join('')}</ul>${any ? `<button class="link" data-unmark data-fk="unmark">Take the marks off</button>` : ''}</div></section>`;
}

/* While I slide, only the slice, its number and its row move. It saves when I let go. */
function paint(el, m, id, v) {
  const S = S_(), i = S.parts.findIndex(p => p.id === id), n = S.parts.length, by = markOf(S, before(m), id), row = $(`[data-row="${CSS.escape(id)}"]`, el), inp = $('input', row);
  $(`[data-w="${CSS.escape(id)}"]`, el)?.style.setProperty('--v', v / 10); const t = $(`[data-n="${CSS.escape(id)}"]`, el); if (t) { t.textContent = v || ''; t.style.cssText = `--c:var(--${tint(i, n)});${spot(i, n, v)}`; }
  inp.value = v; inp.style.setProperty('--f', `${v * 10}%`); inp.setAttribute('aria-valuetext', v ? `${v} out of 10` : 'Not marked yet'); setText($('p b', row), v ? String(v) : '–'); setText($('p small', row), moved(by && v ? v - by : null));
}
export function mountWheel(el, month) {
  const save = (id, v) => { if (v !== markOf(S_(), month(), id)) commit(S => setMark(S, month(), id, v)); };
  el.addEventListener('input', e => { const id = e.target.dataset.part; if (id) paint(el, month(), id, +e.target.value); }); el.addEventListener('change', e => { const id = e.target.dataset.part; if (id) save(id, +e.target.value); });
  on(el, 'click', '[data-parts]', () => editList('parts', 'Parts of my life', 'Add a part')); on(el, 'click', '[data-unmark]', () => { const m = month(); toast(`${monthName(m)} is blank again.`, commit(S => { delete S.wheel[m]; })); });
  // Press anywhere on the wheel, or pull a slice in and out. It stays on the slice it started from.
  el.addEventListener('pointerdown', e => {
    const w = e.target.closest('.wl-art'); if (!w || e.button) return; const b = w.getBoundingClientRect(), P = S_().parts, m = month(), k = 368 / b.width, x0 = e.clientX, y0 = e.clientY;
    const pos = q => { const x = (q.clientX - b.left) * k - 184, y = (q.clientY - b.top) * k - 184; return [Math.hypot(x, y), (Math.atan2(x, -y) + Math.PI * 2) % (Math.PI * 2)]; }, [r, a] = pos(e); if (r > R + 4) return;
    const p = P[Math.min(P.length - 1, Math.floor(a / (Math.PI * 2) * P.length))], val = q => Math.min(10, Math.max(1, Math.ceil(pos(q)[0] / R * 10))), touch = e.pointerType === 'touch'; let v = val(e), far = false;
    if (!touch) { e.preventDefault(); paint(el, m, p.id, v); }
    const mv = q => { if (touch && !far && Math.hypot(q.clientX - x0, q.clientY - y0) < 8) return; far = true; const y = val(q); if (y !== v || touch) paint(el, m, p.id, v = y); };
    const end = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', no); }, up = () => { end(); paint(el, m, p.id, v); save(p.id, v); }, no = () => { end(); paint(el, m, p.id, markOf(S_(), m, p.id)); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', no);
  });
}
