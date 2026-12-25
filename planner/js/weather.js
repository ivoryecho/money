// The weather where I am, from Open-Meteo (free, no account). It only sends the place's rough position. If it can't be reached, the day can be set by hand.
import { store, commit, tidy, today, dayOf, openDay } from './store.js';

import { near } from './dates.js';
import { svg } from './ink.js';
import { $, $$, esc, on, sheet, closeSheet, setText, toast, field, seg } from './ui.js';
const SKY = {
  sun: '<circle class="paper" cx="24" cy="24" r="8"/><path d="M24 7v5M24 36v5M7 24h5M36 24h5M12 12l3.500 3.500M32.500 32.500L36 36M36 12l-3.500 3.500M15.500 32.500L12 36"/>',
  part: '<circle class="paper" cx="18" cy="18" r="7"/><path d="M18 4v4M4 18h4M8 8l3 3M28 8l-3 3"/><path class="paper" d="M16 39Q8 39 8.500 32.500T16 26Q18 19 25.500 19.500T34 27Q41.500 27 41.500 33T35 39z"/>',
  cloud: '<path class="paper" d="M14 36Q5.500 36 6 29T14 22Q16 13 25 13.500T35 22Q43 22 43 29T36 36z"/><path class="hair" d="M18 28q3-4 7-2"/>',
  fog: '<path d="M8 16h22M35 16h5M12 23h28M6 30h8M19 30h22M10 37h24"/>',
  rain: '<path class="paper" d="M14 30Q5.500 30 6 23.500T14 17Q16 8 25 8.500T35 17Q43 17 43 23.500T36 30z"/><path d="M16 35l-2 6M25 35l-2 6M34 35l-2 6"/>',
  snow: '<path class="paper" d="M14 30Q5.500 30 6 23.500T14 17Q16 8 25 8.500T35 17Q43 17 43 23.500T36 30z"/><path class="dot" d="M15 36v.01M24 36v.01M33 36v.01M19.500 41v.01M28.500 41v.01"/>',
  storm: '<path class="paper" d="M14 30Q5.500 30 6 23.500T14 17Q16 8 25 8.500T35 17Q43 17 43 23.500T36 30z"/><path d="M26 26l-6 9h8l-5 8"/>',
};
const sky = c => c <= 1 ? ['sun', 'Clear'] : c === 2 ? ['part', 'Some cloud'] : c === 3 ? ['cloud', 'Cloudy'] : c <= 48 ? ['fog', 'Foggy'] : c >= 95 ? ['storm', 'Storms'] : c >= 71 && c <= 77 || c === 85 || c === 86 ? ['snow', 'Snow'] : ['rain', 'Rain'];
const FEEL = [['cold', 'Cold'], ['mild', 'Mild'], ['warm', 'Warm']], HOUR = 36e5;
async function get(url) { const c = new AbortController(), t = setTimeout(() => c.abort(), 8000); try { const r = await fetch(url, { signal: c.signal }); if (!r.ok) throw new Error(r.status); return await r.json(); } finally { clearTimeout(t); } }
const find = async name => { const r = (await get(`https://geocoding-api.open-meteo.com/v1/search?count=5&language=en&format=json&name=${encodeURIComponent(name)}`)).results || []; return r.map(x => ({ name: x.name, more: [x.admin1, x.country].filter(Boolean).join(', '), lat: +x.latitude.toFixed(2), lon: +x.longitude.toFixed(2) })); };
const read = async p => { const r = await get(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=auto`); return { t: Math.round(r.current.temperature_2m), code: r.current.weather_code, hi: Math.round(r.daily.temperature_2m_max[0]), lo: Math.round(r.daily.temperature_2m_min[0]), at: Date.now(), day: today() }; };

let busy = false, tried = 0;
// Look again once an hour, and wait ten minutes after a miss.
export async function look(now) {
  const p = store.S.weather.place; if (busy || !p?.name || !now && (Date.now() - (store.S.weather.now?.at || 0) < HOUR || Date.now() - tried < HOUR / 6)) return; busy = true; tried = Date.now();
  try { const at = p.lat == null ? (await find(p.name))[0] : p; if (at) { const w = await read(at); if (store.S.weather.place?.name === p.name) { tidy(S => { S.weather = { place: { ...p, lat: at.lat, lon: at.lon }, now: w }; return true; }); store.onchange(); } } } catch { /* no network, or not allowed to ask from here */ } finally { busy = false; }
}
export const html = '<button class="sky" data-sky><i></i><span><b></b><small></small></span></button>';
export function paint(box) {
  const S = store.S, T = today(), { place, now } = S.weather, w = now?.day === T ? now : null, feel = dayOf(S, T).feel, [pic, word] = w ? sky(w.code) : [feel === 'cold' ? 'fog' : feel === 'warm' ? 'sun' : 'part', ''], k = `${pic}`;
  const i = $('.sky i', box); if (i.dataset.k !== k) { i.dataset.k = k; i.innerHTML = svg(48, 48, SKY[pic]); }
  setText($('.sky b', box), w ? `${w.t}° in ${place.name}` : feel ? `${FEEL.find(f => f[0] === feel)[1]} today` : 'How’s the weather?'); setText($('.sky small', box), w ? `${word}, ${w.lo}° to ${w.hi}°` : feel === 'cold' ? 'Fine to skip the bath' : feel ? 'Set by hand' : 'Tap to set it');
}
export function open() {
  const S = store.S, T = today(), feel = dayOf(S, T).feel || '';
  sheet('Weather', `<form>${field('The place I’m in', `<input name="place" value="${esc(S.weather.place?.name || '')}" placeholder="City or town" autocomplete="off" enterkeyhint="search">`)}<p class="err" role="status"></p><ul class="found"></ul><footer><span class="note">Weather from <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a></span><button class="btn main">Find it</button></footer></form>
    <h3>Or say how today feels</h3><p class="note">On a cold day the bath can wait, and the morning still counts as done.</p><div class="feel">${seg('feel', FEEL, feel)}</div>`, el => {
    const f = $('form', el), say = t => setText($('.err', f), t); let hits = [];
    const pick = async p => { commit(S => S.weather = { place: p, now: null }); say('Looking up the weather…'); await look(true); if (!el.isConnected) return; if (store.S.weather.now) { closeSheet(); toast(`${p.name}, saved.`); } else say(`${p.name} is saved, but live weather can’t load here right now. Say how today feels below.`); };
    f.onsubmit = async e => { e.preventDefault(); const name = f.elements.place.value.trim(); if (!name) return say('Type a city or town.'); say('Looking…'); $('.found', f).innerHTML = '';
      try { hits = await find(name); if (!el.isConnected) return; if (!hits.length) return say('No place by that name. Try the nearest town.'); if (hits.length === 1) return pick(hits[0]); say('Which one?'); $('.found', f).innerHTML = hits.map((h, i) => `<li><button type="button" class="btn" data-hit="${i}"><b>${esc(h.name)}</b> ${esc(h.more)}</button></li>`).join(''); }
      catch { if (!el.isConnected) return; commit(S => S.weather = { place: { name }, now: null }); say(`${name} is saved, but live weather can’t load here. Say how today feels below.`); } };
    on(el, 'click', '[data-hit]', b => pick(hits[+b.dataset.hit]));
    el.addEventListener('change', e => { if (e.target.name === 'feel') { const v = e.target.value; commit(S => openDay(S, T).feel = v); } });
  });
}
