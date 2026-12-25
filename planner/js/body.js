// How I am: sleep, water, medicine, mood.
import { store, commit, today, dayOf, openDay } from './store.js';
import { sleepWord, drink, undrink, litres, others, layers } from './logic.js';
import { n as N, add, nowMin, weekday, dim, ym, pad, long, short, monthName } from './dates.js';
import { icon, moonLit, face, mouth, energy } from './ink.js';
import { $, $$, on, calm, keyed, setText, seg, sheet } from './ui.js';
import { drawing, tone, editDrinks } from './drinks.js';
const D = () => dayOf(store.S, today()), log = fn => commit(S => fn(openDay(S, today())));

/* Sleep: drag the moon along the arc. */
const CX = 200, CY = 186, R = 146, MAX = 720, at = (m, r = R) => { const a = Math.PI * (1 - m / MAX); return [CX + Math.cos(a) * r, CY - Math.sin(a) * r]; };
const p2 = q => q.map(v => v.toFixed(1)).join(' '), arc = (a, b) => `M${p2(at(a))}A${R} ${R} 0 0 1 ${p2(at(b))}`;
const WORDS = [['poor', 150], ['fair', 345], ['good', 435], ['great', 555]], LINE = { poor: 'A rough night. Go easy today.', fair: 'A little short. An early night, maybe.', good: 'A good night.', great: 'A great night.' };
export const sleep = {
  id: 'sleep', name: 'Sleep', cls: 'night',
  html: () => { let t = ''; for (let m = 0; m <= MAX; m += 30) t += `M${p2(at(m, R - 13))}L${p2(at(m, R - (m % 60 ? 16 : 20)))}`;
    return `<header><h2>Sleep</h2><button class="link" data-nights>Edit nights</button></header><svg class="ink dial" viewBox="0 0 400 210"><path class="hair ticks" d="${t}"/><path class="dots" d="${arc(0, MAX)}"/><path class="fill"/>${WORDS.map(([w, m]) => { const [x, y] = at(m, R + 37); return `<text data-w="${w}" x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle">${w}</text>`; }).join('')}<path class="band" d="${arc(0, MAX)}"/>
      <g class="knob" role="slider" tabindex="0" aria-label="Hours slept" aria-valuemin="0" aria-valuemax="720"><circle class="hit" r="34"/><circle class="back" r="21"/><path class="lit"/><path class="hair crater" d="M4-9a3.500 3.500 0 1 0 .1 0M-7 4a2.200 2.200 0 1 0 .1 0M7 8a1.500 1.500 0 1 0 .1 0"/></g></svg>
      <output><b></b></output><div class="hrs"><button class="round" data-by="-15" aria-label="15 minutes less">${icon('minus')}</button><p class="say"></p><button class="round" data-by="15" aria-label="15 minutes more">${icon('add')}</button></div>
      <ol class="week" aria-label="The last seven nights"></ol>`; },
  draw(el, m) {
    const v = m ?? 0, [x, y] = at(v), w = m == null ? null : sleepWord(m); $('.fill', el).setAttribute('d', v > 2 ? arc(0, v) : '');
    const k = $('.knob', el); k.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); k.setAttribute('aria-valuenow', v); k.setAttribute('aria-valuetext', m == null ? 'Not logged yet' : `${Math.floor(v / 60)} hours ${v % 60} minutes, ${w}`); $('.lit', el).setAttribute('d', moonLit(21, v / 480));
    $('output b', el).innerHTML = m == null ? '<i>How long?</i>' : `${Math.floor(v / 60)}<small>h</small>${v % 60 ? ` ${v % 60}<small>m</small>` : ''}`; setText($('.say', el), m == null ? 'Drag the moon along the arc.' : LINE[w]);
    $$('[data-w]', el).forEach(t => t.classList.toggle('is', t.dataset.w === w));
  },
  mount(el) {
    const s = $('.dial', el), k = $('.knob', el); let val = null;
    const from = e => { const r = s.getBoundingClientRect(), x = (e.clientX - r.left) * 400 / r.width - CX, y = CY - (e.clientY - r.top) * 400 / r.width; let a = Math.atan2(y, x); if (a < 0) a = x < 0 ? Math.PI : 0; return Math.max(0, Math.min(MAX, Math.round((1 - a / Math.PI) * MAX / 15) * 15)); };
    $('[data-nights]', el).onclick = () => nights();
    const set = v => { log(d => d.sleep = Math.max(0, Math.min(MAX, v))); };
    const down = e => { if (e.button) return; e.preventDefault(); s.setPointerCapture(e.pointerId); el.classList.add('drag'); val = from(e); sleep.draw(el, val);
      const mv = m => { val = from(m); sleep.draw(el, val); }, up = m => { s.removeEventListener('pointermove', mv); s.removeEventListener('pointerup', up); s.removeEventListener('pointercancel', up); el.classList.remove('drag'); m.type === 'pointerup' ? set(val) : sleep.update(el); };
      s.addEventListener('pointermove', mv); s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up); };
    k.addEventListener('pointerdown', down); $('.band', el).addEventListener('pointerdown', down);
    k.addEventListener('keydown', e => { const by = { ArrowRight: 15, ArrowUp: 15, ArrowLeft: -15, ArrowDown: -15 }[e.key]; if (by) { e.preventDefault(); set((D().sleep ?? 420) + by); } });
    on(el, 'click', '[data-by]', b => set((D().sleep ?? 420 - b.dataset.by) + +b.dataset.by));
  },
  update(el) {
    if (el.classList.contains('drag')) return; sleep.draw(el, D().sleep);
    $('.week', el).innerHTML = Array.from({ length: 7 }, (_, i) => { const d = add(today(), i - 6), m = dayOf(store.S, d).sleep; return `<li class="${i === 6 ? 'is' : ''}"><svg class="ink" viewBox="-11 -11 22 22" role="img" aria-label="${weekday(d)}, ${m == null ? 'not logged' : `${Math.floor(m / 60)} hours ${m % 60} minutes`}"><circle class="back" r="9"/>${m == null ? '' : `<path class="lit" d="${moonLit(9, m / 480)}"/>`}</svg><span>${weekday(d)[0]}</span></li>`; }).join('');
  },
};

// Nights that were missed or logged wrong. Only on Fitness.
function nights(count = 7) {
  const T = today(), opt = (l, v, f) => l.map(x => `<option value="${x}" ${x === v ? 'selected' : ''}>${f(x)}</option>`).join('');
  const row = d => { const m = dayOf(store.S, d).sleep, k = N(T) - N(d); return `<li data-d="${d}"><p><b>${k === 0 ? 'Last night' : k === 1 ? 'The night before' : `${weekday(add(d, -1))} night`}</b><small>Woke up ${k === 0 ? 'today' : k === 1 ? 'yesterday' : `on ${weekday(d)}`}, ${short(d)}</small></p><select name="h" aria-label="Hours"><option value="">Not logged</option>${opt(Array.from({ length: 13 }, (_, i) => i), m == null ? null : Math.floor(m / 60), x => `${x} h`)}</select><select name="m" aria-label="Minutes" ${m == null ? 'disabled' : ''}>${opt([...new Set([0, 15, 30, 45, ...(m == null ? [] : [m % 60])])].sort((a, b) => a - b), m == null ? 0 : m % 60, x => `${x} min`)}</select></li>`; };
  sheet('Past nights', `<ul class="nights">${Array.from({ length: count }, (_, i) => row(add(T, -i))).join('')}</ul><footer>${count < 28 ? '<button class="btn quiet" data-older>Show older nights</button>' : '<span></span>'}<button class="btn main" data-close>Done</button></footer>`, el => {
    el.addEventListener('change', e => { const li = e.target.closest('li'), h = $('[name=h]', li).value, m = $('[name=m]', li); m.disabled = h === ''; if (h === '' || h === '12') m.value = 0; commit(S => openDay(S, li.dataset.d).sleep = h === '' ? null : +h * 60 + +m.value); });
    const o = $('[data-older]', el); if (o) o.onclick = () => { const y = $('#sheet').scrollTop; nights(count + 7); $('#sheet').scrollTop = y; };
  });
}

/* Water: the jug tips, the glass fills, and a koi comes when it is full. */
const G = { l: 30, r: 158, top: 78, bot: 246, in: 12 }; // the big glass
const inner = `M${G.l + 3} ${G.top}L${G.l + G.in + 2} ${G.bot - 12}Q${G.l + G.in + 3} ${G.bot - 5} ${G.l + G.in + 11} ${G.bot - 5}H${G.r - G.in - 11}Q${G.r - G.in - 3} ${G.bot - 5} ${G.r - G.in - 2} ${G.bot - 12}L${G.r - 3} ${G.top}z`;
const JUG = 'M-27-42L-40-49Q-31-52-22-50H24Q28-50 28-46L31 38Q31 47 22 47H-22Q-31 47-31 38z', surf = f => G.bot - 6 - f * (G.bot - G.top - 22);
export const water = {
  id: 'water', name: 'Water',
  html: () => `<header><h2>Water</h2><button class="link" data-edit>Edit</button></header><div class="tot"><p class="count"><b></b><span></span></p><button class="round" data-less>${icon('minus')}</button></div>
    <button class="scene" aria-label="Pour some water"><svg class="ink" viewBox="0 0 300 262"><defs><clipPath id="cg"><path d="${inner}"/></clipPath><clipPath id="cw"><path class="cw"/></clipPath><clipPath id="cj"><path d="${JUG}"/></clipPath></defs>
      <path class="hair" d="M8 251q70-3 142 0t142-1"/>
      <g clip-path="url(#cg)"><path class="wet gw"/><g class="lays" clip-path="url(#cw)"></g><g class="koi"><path class="tail paper"/><path class="fins paper"/><path class="body paper"/><path class="patch"/><path class="hair scale"/><path class="dot eye"/></g><path class="hair dash"/></g><path class="top"/><path class="hair" d="M${G.r - 24} ${G.top + 22}l-5 92M${G.r - 31} ${G.top + 132}l-.500 9"/>
      <path d="M${G.l} ${G.top - 4}L${G.l + G.in} ${G.bot - 11}Q${G.l + G.in + 1} ${G.bot} ${G.l + G.in + 11} ${G.bot}H${G.r - G.in - 11}Q${G.r - G.in - 1} ${G.bot} ${G.r - G.in} ${G.bot - 11}L${G.r} ${G.top - 4}"/><ellipse cx="${(G.l + G.r) / 2}" cy="${G.top - 4}" rx="${(G.r - G.l) / 2}" ry="5"/>
      <path class="wet stream"/><g class="jug"><path class="paper" d="${JUG}"/><g clip-path="url(#cj)"><g class="lvl"><rect class="wet" x="-90" y="0" width="180" height="180"/><path d="M-90 0H90"/></g></g><path d="${JUG}"/><path d="M28-34Q55-36 54-4 53 24 30 26M29-25Q46-27 45-4 44 15 30 17"/><path class="hair" d="M-22-32l-2 40M-24 16v8"/></g></svg></button>
    <div class="sips w" role="group" aria-label="Water"></div><div class="sips o" role="group" aria-label="Other drinks"></div><p class="also"></p>`,
  mount(el) {
    const take = d => { const from = this.goalFrac(); log(x => drink(x, d, Math.floor(nowMin()))); if (d.water) { this.st.until = performance.now() + Math.min(2600, 600 + (this.goalFrac() - from) * 4600); this.run(el); } };
    on(el, 'click', '[data-k]', b => { const d = store.S.drinks.find(d => d.id === b.dataset.k); take(d); if (!d.water && !calm()) $('.brew', b)?.animate([{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 800, easing: 'cubic-bezier(.3,.7,.3,1)' }); }); $('.scene', el).onclick = () => { const d = store.S.drinks.find(d => d.water); if (d) take(d); };
    $('[data-less]', el).onclick = () => log(undrink); $('[data-edit]', el).onclick = editDrinks;
    const f = this.goalFrac(); this.st = { holds: this.glass().holds, lift: 0, level: f, jug: this.jugTo(f), amp: 0, until: 0, koi: f >= 1 ? 1 : 0, swim: 0, u: 0 }; this.paint(el, 0);
    $('.scene', el).addEventListener('pointerenter', () => { if (this.goalFrac() >= 1) { this.st.swim = Math.max(this.st.swim, 2.4); this.run(el); } });
  },
  glass: () => layers(D(), store.S.settings.goal),
  goalFrac() { const g = this.glass(); return Math.min(1, g.all / g.holds); },
  jugTo(level) { const f = this.goalFrac(); return 1 - (f ? level / f : 0) * Math.min(1, D().water / store.S.settings.goal); },
  update(el) {
    const d = D(), n = d.water, { goal } = store.S.settings, last = d.sips?.at(-1), big = litres(n).split(' '); $('.count b', el).innerHTML = `${big[0]}<small>${big[1]}</small>`; setText($('.count span', el), `of ${litres(goal)}`);
    const less = $('[data-less]', el); less.disabled = !n && !last; less.setAttribute('aria-label', last ? `Take back ${last.name.toLowerCase()}, ${litres(last.ml)}` : 'Take some water back'); el.classList.toggle('full', n >= goal);
    for (const [q, list] of [['.w', store.S.drinks.filter(x => x.water)], ['.o', store.S.drinks.filter(x => !x.water)]]) keyed($(`.sips${q}`, el), list, x => x.id, () => '<button><i></i><span><b></b><small></small></span></button>', (b, x) => { b.classList.toggle('had', !x.water && !!d.sips?.some(s => s.id === x.id)); const w = `${x.name}|${x.ml}`; if (b.dataset.w === w) return; b.dataset.w = w; $('i', b).innerHTML = drawing(x); setText($('b', b), x.water ? litres(x.ml) : x.name); setText($('small', b), x.water ? '' : litres(x.ml)); b.setAttribute('aria-label', `${x.name}, ${litres(x.ml)}`); });
    const also = others(d); $('.also', el).hidden = !also; setText($('.also', el), also ? `Also today: ${also}` : '');
    if (this.st) this.run(el);
  },
  run(el) { const s = this.st; if (s.on) return; s.on = true; let t0 = performance.now(); const go = t => { const dt = Math.min(.05, Math.max(0, (t - t0) / 1000)); t0 = t; if (this.step(dt, t)) requestAnimationFrame(go); else s.on = false; this.paint(el, t); };
    if (calm()) { const f = this.goalFrac(); Object.assign(s, { holds: this.glass().holds, lift: 0, level: f, jug: this.jugTo(f), amp: 0, until: 0, koi: f >= 1 ? 1 : 0, swim: 0, on: false }); return this.paint(el, 0); } requestAnimationFrame(go); },
  step(dt, t) {
    const s = this.st, goal = this.goalFrac(), { holds } = this.glass(), pouring = t < s.until; s.holds += (holds - s.holds) * (1 - Math.exp(-dt * 7)); s.lift += ((pouring ? 1 : 0) - s.lift) * (1 - Math.exp(-dt * (pouring ? 11 : 7)));
    s.flow = s.lift > .86 && pouring; const to = s.flow || !pouring ? goal : s.level, d = to - s.level; s.level += Math.sign(d) * Math.min(Math.abs(d), dt * (s.flow ? .22 : .7)); s.jug += (this.jugTo(s.level) - s.jug) * Math.min(1, dt * 10);
    s.amp += ((s.flow ? 3.4 : 0) - s.amp) * (1 - Math.exp(-dt * (s.flow ? 9 : 1.9)));
    const full = goal >= 1 && s.level > .97; if (full && !s.koi) { s.swim = 5.2; s.u = 0; s.koi = .01; } if (goal < 1 && s.koi) { s.koi = 0; s.swim = 0; }
    if (s.koi && s.koi < 1) s.koi = Math.min(1, s.koi + dt * 1.4); if (s.swim > 0) { s.swim -= dt; s.u += dt * Math.min(1, s.swim / 1.2 + .06) * 1.55; }
    return pouring || s.lift > .004 || Math.abs(goal - s.level) > .001 || Math.abs(holds - s.holds) > 1 || s.amp > .05 || s.swim > 0;
  },
  paint(el, t) {
    const s = this.st, y = surf(s.level), k = t / 1000, w = x => y + Math.sin(x * .085 + k * 9) * s.amp + Math.sin(x * .19 - k * 13) * s.amp * .4; let d = ''; for (let x = G.l; x <= G.r; x += 4) d += `${d ? 'L' : 'M'}${x} ${w(x).toFixed(1)}`;
    const inset = (y - G.top) / (G.bot - G.top) * G.in + 1; let line = ''; for (let x = G.l + inset + 1; x <= G.r - inset; x += 4) line += `${line ? 'L' : 'M'}${x.toFixed(1)} ${w(x).toFixed(1)}`;
    for (const q of ['.gw', '.cw']) $(q, el).setAttribute('d', `${d}V${G.bot}H${G.l}z`);
    const edge = ml => ml <= 0 ? [G.bot, 0] : [surf(ml / s.holds), 1.3], run = ([y, a], back) => { const p = []; for (let x = G.l; x <= G.r; x += 8) p.push(`${x} ${(y + Math.sin(x * .06) * a).toFixed(1)}`); return (back ? p.reverse() : p).join('L'); };
    $('.lays', el).innerHTML = this.glass().others.map(o => `<path class="lay ${tone(o.name)}" d="M${run(edge(o.to))}L${run(edge(o.from), true)}z"/>`).join(''); $('.top', el).setAttribute('d', s.level > .01 ? line : ''); $('.gw', el).style.opacity = s.level > .005 ? 1 : 0;
    $('.dash', el).setAttribute('d', s.level > .12 ? `M${G.l + 30} ${y + 13}h15m6 0h5M${G.r - 58} ${y + 21}h16${s.level > .4 && s.level < .97 ? `M${G.l + 42} ${y + 36}h11` : ''}` : '');
    const L = s.lift, e = L * L * (3 - 2 * L), ang = -66 * e, jx = 236 + (163 - 236) * e, jy = 202 + (26 - 202) * e, rad = ang * Math.PI / 180; $('.jug', el).setAttribute('transform', `translate(${jx.toFixed(1)} ${jy.toFixed(1)}) rotate(${ang.toFixed(1)})`);
    const jl = 46 - s.jug * 82; $('.lvl', el).setAttribute('transform', `rotate(${(-ang).toFixed(1)}) translate(0 ${(jl * Math.cos(rad) - e * 8).toFixed(1)})`); $('.lvl', el).style.opacity = s.jug > .01 ? 1 : 0;
    const sx = jx + Math.cos(rad) * -39 - Math.sin(rad) * -48, sy = jy + Math.sin(rad) * -39 + Math.cos(rad) * -48, wob = Math.sin(k * 17) * .8;
    $('.stream', el).setAttribute('d', s.flow ? `M${sx + 2} ${sy - 2}Q${sx - 9} ${sy + 5} ${sx - 10 + wob} ${y + 2}h6Q${sx - 3} ${sy + 12} ${sx + 5} ${sy + 5}z` : '');
    this.koi(el, y);
  },
  // The koi, seen from above: a spine that follows its path, with a width at every point.
  koi(el, y) {
    const s = this.st, g = $('.koi', el); g.style.opacity = s.koi; if (!s.koi) return; const cx = (G.l + G.r) / 2, cy = (y + G.bot) / 2 + 4, path = u => [cx + Math.sin(u) * 30, cy + Math.sin(u * 2 + .5) * 23 + (1 - s.koi) * 30];
    const u = s.u + 1.95, N = 14, P = [], swing = s.swim > 0 ? Math.min(1, s.swim) : .35; let [x, yy] = path(u), back = u; const seg = 6.1; P.push([x, yy]);
    for (let i = 1; i <= N; i++) { let q, b = back; for (let j = 0; j < 60; j++) { b -= .02; q = path(b); if (Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1]) >= seg) break; } back = b; P.push(q); }
    const nrm = i => { const a = P[Math.max(0, i - 1)], b = P[Math.min(N, i + 1)], l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return [-(a[1] - b[1]) / l, (a[0] - b[0]) / l]; }, Q = P.map((p, i) => { const n = nrm(i), o = Math.sin(i * .55 - s.u * 9) * i * .32 * swing; return [p[0] + n[0] * o, p[1] + n[1] * o]; });
    const wd = [2.5, 6.800, 9, 10, 10.200, 9.700, 8.800, 7.600, 6.300, 5, 3.800, 2.900, 2.200, 1.800, 1.500], side = (i, m) => { const n = nrm(i); return `${(Q[i][0] + n[0] * m).toFixed(1)} ${(Q[i][1] + n[1] * m).toFixed(1)}`; };
    const smooth = a => a.map((p, i) => i ? (i < a.length - 1 ? `Q${p} ${p.split(' ').map((v, j) => ((+v + +a[i + 1].split(' ')[j]) / 2).toFixed(1)).join(' ')}` : `L${p}`) : p).join('');
    const l = wd.map((w, i) => side(i, w)), r = wd.map((w, i) => side(i, -w)).reverse(); $('.body', el).setAttribute('d', `M${smooth([...l, ...r])}z`);
    const n = nrm(N), t = [Q[N][0] - Q[N - 2][0], Q[N][1] - Q[N - 2][1]], tl = Math.hypot(...t) || 1, T = (a, b) => `${(Q[N][0] + t[0] / tl * a + n[0] * b).toFixed(1)} ${(Q[N][1] + t[1] / tl * a + n[1] * b).toFixed(1)}`;
    $('.tail', el).setAttribute('d', `M${T(-2, 1)}Q${T(8, 9)} ${T(20, 10)}Q${T(14, 4)} ${T(11, 0)}Q${T(15, -4)} ${T(18, -11)}Q${T(7, -8)} ${T(-2, -1)}z`);
    const fin = m => { const a = nrm(4), f = [Q[4][0] - Q[3][0], Q[4][1] - Q[3][1]], z = Math.hypot(...f) || 1, F = (p, q) => `${(Q[3][0] + f[0] / z * p + a[0] * m * q).toFixed(1)} ${(Q[3][1] + f[1] / z * p + a[1] * m * q).toFixed(1)}`; return `M${F(0, 9)}Q${F(6, 19)} ${F(15, 21)}Q${F(15, 13)} ${F(9, 9)}`; }; $('.fins', el).setAttribute('d', fin(1) + fin(-1));
    const blot = (i, m, a, b) => `M${side(i, m)}Q${side(i, m + b)} ${side(i + a, m + b * .6)}Q${side(i + a + 1, m - 1)} ${side(i + a - 1, m - b * .7)}Q${side(i + 1, m - b)} ${side(i, m)}z`;
    $('.patch', el).setAttribute('d', blot(1, 1, 2, 5) + blot(5, -2, 3, 6) + blot(9, 1, 2, 2.6)); $('.scale', el).setAttribute('d', `M${side(5, 6)}L${side(8, 4)}M${side(3, -6)}L${side(4, -7)}M${side(0, 1.5)}q3-1 5-5`); $('.eye', el).setAttribute('d', `M${side(1, 4.800)}h.01M${side(1, -4.800)}h.01`);
  },
};

/* Mood and energy: two taps, morning and again at night. */
export const MOOD = ['Rough', 'Low', 'Okay', 'Good', 'Lovely']; const ENERGY = ['Empty', 'Low', 'Steady', 'Bright', 'Buzzing'];
export const mood = {
  id: 'mood', name: 'Mood', part: null,
  html: () => `<header><h2>Mood</h2>${seg('part', [['am', 'Morning'], ['pm', 'Night']], nowMin() >= 1080 ? 'pm' : 'am')}</header><p class="said" data-said="0"></p><div class="pick" data-set="0" role="group" aria-label="Mood">${MOOD.map((n, i) => `<button data-i="${i}" aria-label="${n}">${face(i)}</button>`).join('')}</div><p class="said" data-said="1"></p><div class="pick en" data-set="1" role="group" aria-label="Energy">${ENERGY.map((n, i) => `<button data-i="${i}" aria-label="${n} energy">${energy(i)}</button>`).join('')}</div><ol class="moods"></ol>`,
  mount(el) {
    this.part = nowMin() >= 1080 ? 'pm' : 'am'; el.addEventListener('change', e => { this.part = e.target.value; this.update(el); });
    on(el, 'click', '.pick button', b => { const k = +b.closest('.pick').dataset.set, i = +b.dataset.i; log(d => { const m = [...(d.mood[this.part] || [null, null])]; m[k] = m[k] === i ? null : i; if (m[0] == null && m[1] == null) delete d.mood[this.part]; else d.mood[this.part] = m; }); });
  },
  update(el) {
    const m = D().mood[this.part] || [null, null]; [0, 1].forEach(k => { $$(`[data-set="${k}"] button`, el).forEach((b, i) => b.setAttribute('aria-pressed', m[k] === i)); setText($(`[data-said="${k}"]`, el), m[k] == null ? (k ? 'And your energy?' : 'How are you?') : k ? `${ENERGY[m[k]]} energy` : MOOD[m[k]]); $(`[data-set="${k}"]`, el).classList.toggle('chosen', m[k] != null); });
    const mo = ym(today()), n = dim(mo); $('.moods', el).setAttribute('aria-label', `Moods in ${monthName(mo)}`);
    $('.moods', el).style.setProperty('--first', (N(mo + '-01') + 3) % 7 + 1);
    $('.moods', el).innerHTML = Array.from({ length: n }, (_, i) => { const d = `${mo}-${pad(i + 1)}`, x = dayOf(store.S, d).mood, v = (x.pm?.[0] ?? x.am?.[0]); return `<li class="${d === today() ? 'is' : ''} ${v != null ? 'v' + v : ''}" title="${long(d)}${v != null ? `, ${MOOD[v]}` : ''}">${v != null ? mouth(v) : '<i></i>'}</li>`; }).join('');
  },
};
