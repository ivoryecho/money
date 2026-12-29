// Fitness: the day's walk as a route of footprints, exercise, the readings, and the file from the iPhone. Sleep and Medicine are the same boxes as on Today.
import { store, commit, today, uid } from './store.js';
import { fitOf, setFit, week, movesSince, vital, beats, bringIn, KINDS, nameOf, LIMIT, toF, readTemp } from './fit.js';
import { trail, stairs, hoursUp, gear, sign, PRINTS } from './gear.js';
import { readHealth } from './health.js';
import { add, addM, diff, hours, long, near, short, weekday } from './dates.js';
import { icon } from './ink.js';
import { $, $$, esc, on, keyed, setText, sheet, closeSheet, toast, field } from './ui.js';
const num = v => v.toLocaleString('en-IN'), cap = s => s[0].toUpperCase() + s.slice(1);
const VIT = [['hr', 'Heart', 'beats a minute, resting'], ['breath', 'Lungs', 'breaths a minute'], ['temp', 'Temperature', ''], ['o2', 'Oxygen', 'in the blood']];
const show = (k, v) => k === 'temp' ? (store.S.settings.unit === 'C' ? Math.round(v * 10) / 10 : toF(v)).toFixed(1) : String(v), unit = k => k === 'temp' ? `°${store.S.settings.unit === 'C' ? 'C' : 'F'}` : k === 'o2' ? '%' : '';

/* The last 28 days of one reading: a dot for each day, on a band of what is usual */
function dots(k, x, T) {
  const W = 240, H = 54, vs = [...x.list.map(p => p.v), ...(x.usual || [])], lo = Math.min(...vs), hi = Math.max(...vs), gap = Math.max(hi - lo, { hr: 6, breath: 2, temp: .5, o2: 3 }[k]), mid = (lo + hi) / 2, y = v => H / 2 - (v - mid) / gap * (H - 16), X = d => W - 6 - diff(d, T) * (W - 12) / 27;
  return `<svg class="ink spots" viewBox="0 0 ${W} ${H}" role="img" aria-label="${x.list.length} ${x.list.length === 1 ? 'reading' : 'readings'} in the last four weeks">${x.usual ? `<rect class="band" x="0" y="${(y(x.usual[1]) - 4).toFixed(1)}" width="${W}" height="${(y(x.usual[0]) - y(x.usual[1]) + 8).toFixed(1)}" rx="4"/>` : ''}<path class="hair base" d="M0 ${H - .5}H${W}"/>${x.list.map(p => `<circle class="${p.d === x.d ? 'last' : ''}" cx="${X(p.d).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="${p.d === x.d ? 4.5 : 2.4}"><title>${short(p.d)}: ${show(k, p.v)}${unit(k)}</title></circle>`).join('')}</svg>`;
}

/* Heart, lowest to highest: one bar for each day it is known */
function spans(T) {
  const W = 240, H = 54, from = add(T, -27), l = Object.keys(store.S.fit).filter(d => d >= from && d <= T).sort().map(d => ({ d, ...fitOf(store.S, d) })).filter(x => x.lo != null && x.hi != null); if (!l.length) return '';
  const lo = Math.min(...l.map(x => x.lo)), gap = Math.max(40, Math.max(...l.map(x => x.hi)) - lo), y = v => H - 7 - (v - lo) / gap * (H - 14), X = d => (W - 6 - diff(d, T) * (W - 12) / 27).toFixed(1);
  return `<svg class="ink spots" viewBox="0 0 ${W} ${H}" role="img" aria-label="${l.length} ${l.length === 1 ? 'day' : 'days'} in the last four weeks"><path class="hair base" d="M0 ${H - .5}H${W}"/>${l.map((x, i) => `<path class="span ${i === l.length - 1 ? 'last' : ''}" d="M${X(x.d)} ${y(x.lo).toFixed(1)}V${y(x.hi).toFixed(1)}"><title>${short(x.d)}: ${x.lo} to ${x.hi}</title></path>`).join('')}</svg>`;
}

/* Every number of one day, typed in or put right */
const ASK = [['steps', 'Steps', 1], ['km', 'Distance, km', .01], ['kcal', 'Calories burned, kcal', 1], ['flights', 'Flights of stairs', 1], ['stand', 'Hours with standing', 1], ['hr', 'Resting heart, a minute', 1], ['lo', 'Heart, lowest of the day', 1], ['hi', 'Heart, highest of the day', 1], ['breath', 'Breaths a minute', .1], ['temp', 'Temperature, °F or °C', .1], ['o2', 'Oxygen, %', 1]];
export function typeIn(d = today(), focus) {
  const T = today(), x = fitOf(store.S, d), val = k => x[k] == null ? '' : k === 'temp' ? show(k, x[k]) : x[k];
  sheet(d === T ? 'Today’s numbers' : cap(long(d)), `<form class="numbers" novalidate><div class="hop"><button type="button" class="round" data-hop="-1" aria-label="Day before">${icon('back')}</button><span>${d === T ? `${weekday(d)}, ${short(d)}` : cap(near(d, T))}</span><button type="button" class="round" data-hop="1" aria-label="Day after" ${d === T ? 'disabled' : ''}>${icon('on')}</button></div><div class="two">${ASK.map(([k, l, s]) => field(l, `<input name="${k}" type="number" inputmode="${s < 1 ? 'decimal' : 'numeric'}" step="any" value="${val(k)}" placeholder="Not logged">`)).join('')}</div><p class="err" role="alert"></p><footer><span></span><button class="btn main">Save</button></footer></form>`, el => {
    const f = $('form', el);
    const read = () => { const got = {}; for (const [k, l, s] of ASK) { const raw = f.elements[k].value.trim(); if (raw === '' && !f.elements[k].validity.badInput) { got[k] = null; continue; } if (raw === String(val(k))) { got[k] = x[k]; continue; } let v = Number(raw); if (k === 'temp') v = readTemp(v); else v = Math.round(v / s) * s; v = Math.round(v * 100) / 100; if (raw === '' || !(v >= LIMIT[k][0] && v <= LIMIT[k][1])) { $('.err', f).textContent = `${l.split(',')[0]} doesn’t look right. Check that number.`; f.elements[k].focus(); return null; } got[k] = v; } if (got.lo != null && got.hi != null && got.lo > got.hi) { $('.err', f).textContent = 'The lowest heart rate is above the highest. Check those two.'; f.elements.lo.focus(); return null; } return got; };
    const save = () => { const got = read(); if (!got) return null; if (ASK.every(([k]) => (x[k] ?? null) === got[k])) return () => {}; return commit(S => { for (const [k] of ASK) setFit(S, d, k, got[k]); const t = f.elements.temp.value; if (t && t !== String(val('temp'))) S.settings.unit = +t > 60 ? 'F' : 'C'; }); };
    on(el, 'click', '[data-hop]', b => { if (save()) typeIn(add(d, +b.dataset.hop)); });
    f.onsubmit = e => { e.preventDefault(); const back = save(); if (back) { closeSheet(); toast('Saved.', back); } }; if (focus) f.elements[focus].focus();
  });
}

/* One exercise session */
function session(m, fresh) {
  const T = today();
  sheet(fresh ? 'Add exercise' : 'Change this session', `<form novalidate><fieldset><legend>What you did</legend><div class="wd">${KINDS.map(([k, n]) => `<label><input type="radio" name="kind" value="${k}" ${k === m.kind ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div></fieldset>${field('Name, if you like', `<input name="name" value="${esc(m.name || '')}" maxlength="40" autocomplete="off">`)}<div class="two">${field('Minutes', `<input name="min" type="number" inputmode="numeric" value="${m.min || ''}">`)}${field('Distance in km, if any', `<input name="km" type="number" inputmode="decimal" step="any" value="${m.km ?? ''}">`)}</div>${field('Day', `<input name="date" type="date" value="${m.date}" max="${T}">`)}<p class="err" role="alert"></p><footer>${fresh ? '<span></span>' : '<button type="button" class="btn quiet" data-rm>Delete</button>'}<button class="btn main">Save</button></footer></form>`, el => {
    const f = $('form', el), e1 = t => $('.err', f).textContent = t; if (fresh) f.min.focus();
    if (!fresh) $('[data-rm]', f).onclick = () => { const back = commit(S => S.moves = S.moves.filter(x => x.id !== m.id)); closeSheet(); toast('Deleted.', back); };
    f.onsubmit = e => { e.preventDefault(); const min = Math.round(+f.min.value), km = Math.round(+f.km.value * 100) / 100, date = f.date.value; if (!(min >= 1 && min <= 1440)) return e1('How many minutes was it?'); if (!(km >= 0 && km <= 500)) return e1('That distance doesn’t look right.'); if (!date || date > T) return e1('Pick today or a day before it.');
      const { name: _n, km: _k, ...rest } = m, name = f.elements.name.value.trim(), it = { ...rest, id: m.id || uid(), kind: f.kind.value, min, date, ...(name ? { name } : {}), ...(km ? { km } : {}) };
      const back = commit(S => { S.moves = [...S.moves.filter(x => x.id !== it.id), it]; }); closeSheet(); toast(fresh ? `${nameOf(it)}, ${it.min} min. Added.` : 'Saved.', back); };
  });
}
function allMoves() {
  const draw = el => { const l = movesSince(store.S, '0000', '9999').slice(0, 200); $('.moves', el).innerHTML = l.map(moveRow).join('') || '<li class="note">Nothing yet.</li>'; };
  sheet('Every session', '<ul class="moves"></ul>', el => { draw(el); on(el, 'click', '[data-move]', b => session(store.S.moves.find(m => m.id === b.dataset.move))); });
}
const moveRow = m => `<li><button data-move="${esc(m.id)}">${gear(m.kind)}<span><b>${esc(nameOf(m))}</b><small>${cap(near(m.date, today()))}${/^\d/.test(near(m.date, today())) ? '' : `, ${short(m.date)}`}${m.km ? `. ${m.km} km` : ''}</small></span><em>${m.min}<small> min</small></em></button></li>`;

/* The file from the iPhone */
const SAY = { zip: 'That zip didn’t open. Export it again on the iPhone, and wait until it finishes saving.', empty: 'That zip isn’t from the Health app. Look for one called export.zip.', 'not health': 'That isn’t a Health file. Look for one called export.zip.', nothing: 'The file opened, but there was nothing in it from the last year.' };
function fromPhone() {
  let busy = false;
  sheet('From my iPhone', `<ol class="how"><li>On the iPhone, open <b>Health</b> and tap your picture at the top.</li><li>Scroll to the end. Tap <b>Export All Health Data</b>, then <b>Export</b>. It can take a few minutes.</li><li>Choose <b>Save to Files</b>, or AirDrop it to the Mac if the planner is open there.</li><li>Choose that file here.</li></ol><label class="btn main pickfile"><span>Choose the file</span><input type="file" accept=".zip,.xml,application/zip,text/xml"></label><p class="reading" role="status"></p><p class="note">It reads the last year. The file is opened in this browser and isn’t sent anywhere. What you typed yourself stays, unless the iPhone counted more steps, distance, stairs or standing.</p>`, el => {
    const inp = $('input', el), out = $('.reading', el), T = today(), since = `${addM(T.slice(0, 7), -12)}-01`;
    inp.onchange = async () => {
      const file = inp.files[0]; if (!file || busy) return; busy = true; $('.pickfile', el).classList.add('off'); inp.disabled = true; out.className = 'reading'; out.textContent = 'Reading. Keep this open.';
      try {
        const found = await readHealth(file, since, b => out.textContent = `Reading. ${Math.round(b / 1e6)} MB so far.`); let got; const back = commit(S => got = bringIn(S, found, T)), has = k => Object.values(found.days).some(d => d[k] != null), none = [['steps', 'steps'], ['flights', 'stairs'], ['kcal', 'calories'], ['stand', 'standing'], ['hr', 'resting heart'], ['breath', 'breathing'], ['temp', 'temperature'], ['o2', 'oxygen'], ['sleep', 'sleep']].filter(([k]) => !has(k)).map(x => x[1]);
        if (!el.isConnected) return toast('Your iPhone’s records are in.', back);
        el.innerHTML = `<header><h2>It’s in</h2><button class="round" data-close aria-label="Close">${icon('close')}</button></header><ul class="came"><li><b>${num(got.days)}</b>${got.days === 1 ? 'day' : 'days'} of numbers</li><li><b>${num(got.nights)}</b>${got.nights === 1 ? 'night' : 'nights'} of sleep</li><li><b>${num(got.moves)}</b>${got.moves === 1 ? 'session' : 'sessions'} of exercise</li></ul>${none.length ? `<p class="note">The file had no ${none.length > 1 ? `${none.slice(0, -1).join(', ')} or ${none.at(-1)}` : none[0]}. Some of these need a watch. You can type them in.</p>` : ''}<footer><button class="btn quiet" data-back>Take it all back</button><button class="btn main" data-close>Done</button></footer>`;
        $('[data-back]', el).onclick = () => { back(); closeSheet(); toast('Taken back.'); };
      } catch (e) { console.warn(e); if (!el.isConnected) return toast('That file didn’t open.'); out.className = 'reading err'; out.textContent = SAY[e.message] || 'That file didn’t open. Try exporting it again.'; }
      busy = false; inp.disabled = false; inp.value = ''; $('.pickfile', el)?.classList.remove('off');
    };
  });
}

let end = null, drawn = -1;
const step = (k, by, name) => `<button class="round" data-${k}="${by}" aria-label="${by < 0 ? 'One less' : 'One more'} ${name}">${icon(by < 0 ? 'minus' : 'add')}</button>`;
export const page = {
  html: bar => `<header class="head"><h1 class="title"><b>Fitness</b></h1><p class="sum big"></p><div class="side">${bar}</div></header>
    <div class="fit-top"><section class="night" id="f-steps" aria-label="Steps"><header><h2>Steps</h2><button class="btn" data-phone>From my iPhone</button><button class="link" data-type>Type them in</button></header>
      <div class="walked"><p class="big-n"><b></b><span></span></p><p class="far" data-far><b></b><span>walked</span></p><p class="far" data-burn><b></b><span>burned</span></p></div>${trail(900, 170, 1.5, 1.45)}${trail(340, 180, 1, .95)}
      <div class="goal-line"><p><b></b><small></small></p>${step('goal', -500, '').replace('One less ', '500 steps less')}${step('goal', 500, '').replace('One more ', '500 steps more')}</div>
      <div class="wk7"><button class="round" data-wk="-7" aria-label="Week before">${icon('back')}</button><ol></ol><button class="round" data-wk="7" aria-label="Week after">${icon('on')}</button></div></section>
    <div class="fit-side"><section id="f-stairs" aria-label="Stairs"><h2>Stairs</h2><div class="fig"></div><p><b></b><span></span></p><div class="pm">${step('flight', -1, 'flight')}${step('flight', 1, 'flight')}</div></section>
      <section id="f-stand" aria-label="Standing"><h2>Standing</h2><div class="fig"></div><p><b></b><span></span></p><div class="pm">${step('stood', -1, 'hour')}${step('stood', 1, 'hour')}</div></section></div></div>
    <section class="fit-part" id="f-moves" aria-label="Exercise"><header><h2>Exercise</h2><span></span><button class="link" data-allmoves>All sessions</button></header><p class="tapone">Tap what you did.</p><ul class="kinds">${KINDS.map(([k, n]) => `<li><button data-kind="${k}">${gear(k)}<span>${n}</span></button></li>`).join('')}</ul><ul class="moves"></ul></section>
    <section class="fit-part" id="f-vitals" aria-label="Heart, lungs, temperature and oxygen"><header><h2>Readings</h2><span></span><button class="link" data-type="hr">Type them in</button></header><ul class="vits">${VIT.map(([k, n]) => `<li data-v="${k}"><div>${sign(k)}<h3>${n}</h3></div><p class="v"><b></b><i></i></p><p class="how-v"></p><div class="plot"></div><p class="usual"></p></li>`).join('')}</ul></section>
    <div class="f-body"></div>`,
  mount(el) {
    end = today(); drawn = -1;
    on(el, 'click', '[data-phone]', fromPhone); on(el, 'click', '[data-type]', b => typeIn(today(), b.dataset.type || 'steps')); on(el, 'click', '[data-allmoves]', allMoves);
    on(el, 'click', '[data-goal]', b => commit(S => S.settings.steps = Math.max(1000, Math.min(40000, S.settings.steps + +b.dataset.goal))));
    on(el, 'click', '[data-wk]', b => { const to = add(end, +b.dataset.wk); end = to > today() ? today() : to; this.week(el); }); on(el, 'click', '[data-day]', b => typeIn(b.dataset.day, 'steps'));
    for (const [a, k] of [['flight', 'flights'], ['stood', 'stand']]) on(el, 'click', `[data-${a}]`, b => commit(S => { const v = Math.max(0, Math.min(LIMIT[k][1], (fitOf(S, today())[k] || 0) + +b.dataset[a])); setFit(S, today(), k, v || null); }));
    on(el, 'click', '[data-kind]', b => session({ kind: b.dataset.kind, date: today() }, true)); on(el, 'click', '[data-move]', b => session(store.S.moves.find(m => m.id === b.dataset.move)));
  },
  borrow(el, get) { const row = $('.f-body', el); for (const id of ['sleep', 'pills']) { const b = get(id); if (b.parentNode !== row) row.append(b); } },
  update(el) {
    const S = store.S, T = today(), x = fitOf(S, T), goal = S.settings.steps, s = x.steps, left = goal - (s || 0), say = (q, t) => setText($(q, el), t);
    say('.sum.big', s == null ? 'Nothing counted yet today.' : left <= 0 ? 'That’s today’s walk done.' : left < goal * .3 ? 'Nearly there. One short walk.' : 'Every walk counts, even a small one.');
    say('.big-n b', s == null ? '0' : num(s)); say('.big-n span', s == null ? 'not logged yet' : left > 0 ? `${num(left)} to go` : left < 0 ? `${num(-left)} past your goal` : 'right on your goal');
    for (const [q, v, u] of [['far', x.km, 'km'], ['burn', x.kcal, 'kcal']]) { const p = $(`[data-${q}]`, el); p.hidden = v == null; if (v != null) $('b', p).innerHTML = `${num(Math.floor(v))}${v % 1 ? String(v).replace(/^\d+/, '') : ''}<small>${u}</small>`; } say('.goal-line b', `${num(goal)} steps a day`); say('.goal-line small', `Each footprint is ${num(Math.round(goal / PRINTS))} steps`); $('[data-goal="-500"]', el).disabled = goal <= 1000; $('[data-goal="500"]', el).disabled = goal >= 40000;
    const on_ = Math.min(PRINTS, Math.floor((s || 0) / goal * PRINTS + 1e-9)), was = drawn; for (const t of $$('.trail', el)) { t.classList.toggle('there', on_ === PRINTS); $$('.step', t).forEach((g, i) => { g.classList.toggle('on', i < on_); g.style.setProperty('--w', Math.max(0, i - Math.max(0, was))); }); } drawn = on_;
    const f = x.flights || 0, h = x.stand || 0, G = Math.max(12, h), put = (q, html) => { const e = $(q, el); if (e.dataset.h !== html) { e.dataset.h = html; e.innerHTML = html; } };
    put('#f-stairs .fig', stairs(f)); say('#f-stairs p b', String(f)); say('#f-stairs p span', f === 1 ? 'flight climbed' : 'flights climbed'); $('[data-flight="-1"]', el).disabled = !f;
    put('#f-stand .fig', hoursUp(h, G)); say('#f-stand p b', String(h)); say('#f-stand p span', `of 12 hours with some standing`); $('[data-stood="-1"]', el).disabled = !h;
    this.week(el);
    const mine = movesSince(S, add(T, -6), T), min = mine.reduce((a, m) => a + m.min, 0), recent = movesSince(S, '0000', T).slice(0, 6); say('#f-moves header span', min ? `${min < 60 ? `${min} min` : hours(min)} in the last 7 days` : ''); $('[data-allmoves]', el).hidden = S.moves.length <= 6;
    keyed($('#f-moves .moves', el), recent, m => m.id, moveRow, (li, m) => { const h = moveRow(m).slice(4, -5); if (li.dataset.h !== h) { li.dataset.h = h; li.innerHTML = h; } });
    let any = false; for (const [k, , how] of VIT) {
      const li = $(`[data-v=${k}]`, el), v = vital(S, k, T); any ||= !!v; li.classList.toggle('blank', !v); setText($('.v b', li), v ? show(k, v.v) : ''); setText($('.v i', li), v ? unit(k) : ''); const day = v && (v.d === T ? 'Today' : cap(near(v.d, T))), span = k === 'hr' && v && fitOf(S, v.d).lo ? ` ${fitOf(S, v.d).lo} to ${fitOf(S, v.d).hi} through the day.` : '';
      setText($('.how-v', li), v ? `${how ? cap(how) : 'Body temperature'}. ${day}.${span}` : 'No reading yet'); $('.plot', li).innerHTML = v ? dots(k, v, T) : ''; setText($('.usual', li), !v ? '' : v.usual ? (v.usual[0] === v.usual[1] ? `Usually ${show(k, v.usual[0])}${unit(k)} for you` : `Usually ${show(k, v.usual[0])} to ${show(k, v.usual[1])}${unit(k)} for you`) : 'Your usual shows after a few more');
    }
    // Without a resting reading that is as new, the heart shows its lowest and highest of the day instead.
    const r = beats(S, T), h_ = $('[data-v=hr]', el), rest = vital(S, 'hr', T), wide = !!r && (!rest || rest.d < r.d); h_.classList.toggle('wide', wide);
    if (wide) { any = true; h_.classList.remove('blank'); setText($('.v b', h_), `${r.lo} to ${r.hi}`); setText($('.v i', h_), ''); setText($('.how-v', h_), `Beats a minute, lowest to highest. ${r.d === T ? 'Today' : cap(near(r.d, T))}.`); $('.plot', h_).innerHTML = spans(T); setText($('.usual', h_), rest ? `Resting ${rest.v}, ${near(rest.d, T)}` : ''); }
    say('#f-vitals header span', any ? 'The last four weeks' : '');
  },
  week(el) {
    const S = store.S, T = today(), w = week(S, end), goal = S.settings.steps, max = Math.max(goal, ...w.map(x => x.steps || 0)); $('[data-wk="7"]', el).disabled = end >= T;
    $('.wk7 ol', el).style.setProperty('--goal', goal / max); $('.wk7 ol', el).innerHTML = w.map(({ d, steps }) => `<li class="${d === T ? 'is' : ''} ${steps >= goal ? 'met' : ''}"><button data-day="${d}" aria-label="${long(d)}, ${steps == null ? 'not logged' : `${num(steps)} steps`}"><b>${steps == null ? '' : steps < 1000 ? steps : `${(Math.floor(steps / 100) / 10).toFixed(1).replace('.0', '')}k`}</b><i><u style="--h:${steps ? Math.max(.03, steps / max) : 0}"></u></i><span>${end === T ? weekday(d).slice(0, 3) : short(d)}</span></button></li>`).join('');
  },
};
