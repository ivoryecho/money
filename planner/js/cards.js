// The four picture cards on the Calendar: what I am watching, a new arrival, a film seen in the cinema, and a parcel.
import { STAR, icon, svg } from './ink.js';
import { tintOf, place } from './screen.js';
import { poster } from './watch.js';
import { diff, long, near, short } from './dates.js';
import { esc } from './ui.js';
export const STAGES = ['Not shipped', 'On the way', 'Delivered'];
export const stars = k => `<i class="stars" role="img" aria-label="${k ? `${k} out of 5 stars` : 'Not rated yet'}">${[1, 2, 3, 4, 5].map(i => `<svg class="ico ${i <= k ? 'full' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join('')}</i>`;
const tack = svg(30, 34, '<ellipse class="shade" cx="18" cy="29" rx="8" ry="3"/><path class="needle" d="M14 20l1 9"/><circle class="base" cx="14" cy="15" r="9"/><circle class="top" cx="13" cy="11.500" r="6.500"/><path class="glint" d="M9.500 10q1-3 4-3.500"/>', 'k-tack');
const rows = list => `<dl>${list.filter(r => r[1]).map(([k, v, c = '']) => `<div class="${c}"><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;

/* A series, or a film at home: its poster on the left, and how far I am */
const HEAD = { now: 'Currently watching', from: 'Starting this one', end: 'Finished', film: 'Film at home', saw: 'Watched at home' };
export function viewing(how, s, { b, season, eps, rate = 0, review = '', note = '' } = {}) {
  const now = how === 'now', done = now ? s.ep || 0 : b, run = now ? s.eps : b && how !== 'end' ? eps : 0;
  return `<i class="k-poster c-${tintOf(s)}">${poster(s)}</i><div><h4>${HEAD[how]}</h4>${rows([['Title', esc(s.title), 'big'], ['Season', !now && season > 1 ? season : ''], [how === 'end' ? 'Episodes' : 'Episode', now ? place(s) : how === 'end' ? eps : b, now ? 'big ep' : 'ep'], ['With', esc(note.replace(/^with /i, '')).replace(/^./, c => c.toUpperCase())]])}${run ? `<p class="k-reel" style="--f:${Math.min(1, done / run)}"><u></u><span>${done} of ${run}</span></p>` : ''}${how === 'end' || how === 'saw' ? stars(rate) : ''}${review ? `<p class="k-said">${esc(review)}</p>` : ''}</div>`;
}

/* Something new is out: the kind of notice a phone shows */
export function arrival(x, today) {
  const at = x.show.where || 'Cinephile', k = diff(today, x.day), film = x.show.kind === 'film';
  return `<header><i>${x.show.where ? esc(at[0].toUpperCase()) : icon('watch')}</i><span>${esc(at)}</span><time datetime="${x.day}">${k ? near(x.day, today) : 'now'}</time></header><div><p><strong>New Arrival</strong><span>${esc(x.title)}${k > 0 ? `, ${film ? 'out' : 'coming'} ${near(x.day, today)}` : film ? ' is out' : ' is here'}</span></p><i class="k-thumb c-${tintOf(x.show)}">${poster(x.show)}</i></div>`;
}

/* A film in the cinema: an art print in a white frame. A name in two parts sits above and below the picture. */
const fit = (tag, s, most) => s ? `<${tag} style="--n:${s.length <= 13 ? s.length : Math.max(9, ...s.split(/\s+/).map(w => w.length))};--most:${most}px">${esc(s)}</${tag}>` : '';
export function print(s, { day, top, seen, note = '', rate = 0, review = '' }) {
  const m = s.title.match(/^(.+?)(?::\s+|,\s+(?=part\b))(.+)$/i), [a, b] = m ? [m[1], m[2]] : [s.title, ''];
  return `${tack}<div class="k-print"><small>${esc(top)}</small>${fit('strong', a, 84)}<i class="k-plate c-${tintOf(s)}">${poster(s)}</i>${fit('b', b, 62)}<footer><span>${esc(note || (b ? '' : long(day)))}</span>${seen ? stars(rate) : `<span>${short(day)}</span>`}</footer></div>${review ? `<p class="k-said">${esc(review)}</p>` : ''}`;
}

/* A parcel: a label pinned to the board. The three rounds at the foot can be pressed. */
export const parcel = (x, key, handle, tilt, today) => `<li class="pinned parcel" style="--tilt:${tilt}deg">${tack}<div class="k-card" role="button" tabindex="0" ${key} ${handle}><h4>Parcel</h4>${rows([['Item', esc(x.title)], ['From', esc(x.from || '')], ['Courier', esc(x.courier || '')], ['Ordered', x.ordered ? short(x.ordered) : ''], [x.state === 2 ? 'Delivered' : 'Est. delivery', x.day === today ? 'Today' : short(x.day)]])}</div><ol>${STAGES.map((s, i) => `<li><button data-step-to="${esc(x.id)}|${i}" aria-pressed="${i === x.state}"><i class="${i <= x.state ? 'on' : ''}">${i <= x.state ? icon('tick') : ''}</i>${s}</button></li>`).join('')}</ol></li>`;
