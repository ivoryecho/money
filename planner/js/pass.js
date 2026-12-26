// The ticket for a ride, drawn after the boarding pass Alex sent: the route, a tinted band, a tear line and a stub.
import { band, foot, stop, takes, arrives, codeName, rideName, rode } from './ride.js';
import { clock, short, weekday } from './dates.js';
import { icon } from './ink.js';
import { esc } from './ui.js';
// The stub's lines come from the ticket's own words, so each ticket keeps its pattern. It is a drawing: nothing can scan it.
export function bars(text, w = 200, h = 40) {
  let k = 7, x = 0, d = ''; for (const c of text) k = (k * 31 + c.charCodeAt(0)) >>> 0; const next = () => (k = (k * 1103515245 + 12345) >>> 0) >>> 16;
  while (x < w) { const a = 1 + next() % 4, b = 1 + next() % 3; d += `M${x} 0h${Math.min(a, w - x)}v${h}h-${Math.min(a, w - x)}z`; x += a + b; }
  return `<svg class="pa-bars" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>`;
}
const widest = t => Math.max(3, ...t.split(/\s+/).map(w => w.length));
const large = (r, text) => { const s = stop(text, r.way); return s.code || s.name; };
const end = (r, text, day, time, cls) => { const s = stop(text, r.way), big = large(r, text), own = Math.max(widest(large(r, r.from)), widest(large(r, r.to))) > 12; return `<div class="${cls}">${big ? `<strong${own ? ` style="--n:${widest(big)}"` : ''}>${esc(big)}</strong>${s.code && s.name ? `<span class="pa-place">${esc(s.name)}</span>` : ''}` : ''}${time != null ? `<b>${clock(time)}</b>` : ''}${time != null || cls === 'pa-from' ? `<span>${weekday(day).slice(0, 3)}, ${short(day)}</span>` : ''}</div>`; };
const facts = (r, list, cls) => { const l = list.map(([k, n]) => [n, k === 'board' ? r.board && clock(+r.board) : r[k]]).filter(f => f[1]); const three = l.length === 3 && l.reduce((a, f) => a + Math.max(f[0].length, String(f[1]).length), 0) < 23; return l.length ? `<dl class="${cls} ${three ? 'pa-three' : ''}">${l.map(([n, v]) => `<div><dt>${n}</dt><dd>${esc(String(v))}</dd></div>`).join('')}</dl>` : ''; };
export function ticket(r, today, now) {
  const long = takes(r), used = rode(r, today, now), mid = [long && `<span>${esc(long)}</span>`, r.stops && `<em>${esc(r.stops)}</em>`].filter(Boolean).join('');
  return `<div class="pa-line"><span>From</span><u></u><i class="pa-${r.way}" role="img" aria-label="${rideName(r.way)}">${icon(r.way)}</i><u></u><span>To</span></div><div class="pa-ends" style="--n:${Math.max(widest(large(r, r.from)), widest(large(r, r.to)))}">${mid ? `<div class="pa-mid">${mid}</div>` : ''}${end(r, r.from, r.date, r.start, 'pa-from')}${end(r, r.to, arrives(r), r.end, 'pa-to')}</div>${facts(r, band(r.way), 'pa-band')}${facts(r, foot(r.way), 'pa-foot')}${used ? '' : `<div class="pa-stub">${bars([r.way, r.from, r.to, r.date, r.code].join())}${r.code ? `<span>${codeName(r.way)} <b>${esc(r.code)}</b></span>` : ''}</div>`}`;
}
