// Self-care: a morning shelf, an evening shelf, and hair. Also the small shelf on Today.
import { store, commit, today, dayOf, openDay, uid } from './store.js';
import { care as routine, setCare, partNow, needed, onShelf, skip, howOf, timesOf, again, setMakeup, bleeds, hair, wash, flipDay, isBrush, isBath, PARLOUR, lastOf, wentFor } from './logic.js';
import { add, addM, diff, dim, long, short, near, monthName, nowMin, pad, weekday, ym, n as dayNo } from './dates.js';
import { icon, mouth } from './ink.js';
import { MOOD } from './body.js';
import { vessel, place, kindOf, kindName, KINDS, rose } from './vessel.js';
import { $, $$, esc, on, calm, keyed, setText, sheet, closeSheet, toast, field, sortable } from './ui.js';
const WEEK = ['Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays', 'Sundays'], PART = { am: 'Morning', pm: 'Evening' }, days = n => `${n} ${n === 1 ? 'day' : 'days'}`;

/* The day being ticked. Today, unless an earlier one was picked to fill in what was missed. It goes back to today at midnight and when the page changes. */
let past = null;
const theDay = () => { const T = today(); if (past && (past.on !== T || past.d >= T)) past = null; return past?.d || T; };
const goTo = d => { past = d < today() ? { d, on: today() } : null; };
const did = part => { const d = theDay(); return routine(store.S, d, part, store.S.days[d]?.care?.[part] ? today() : d); }; // an earlier day keeps the count it was saved with
addEventListener('hashchange', () => { past = null; });
const dayBar = `<div class="day-pick" role="group" aria-label="The day you are ticking"><button class="round" data-dayby="-1" aria-label="Day before">${icon('back')}</button><p aria-live="polite"><b></b><span></span></p><button class="round" data-dayby="1" aria-label="Day after">${icon('on')}</button><button class="btn main" data-daynow>Back to today</button></div>`;
function paintDay(el) { const bar = $('.day-pick', el), d = theDay(), T = today(), gone = diff(d, T); bar.classList.toggle('past', gone > 0); setText($('b', bar), !gone ? 'Today' : gone === 1 ? 'Yesterday' : `${gone} days ago`); setText($('span', bar), `${weekday(d).slice(0, 3)} ${short(d)}`); $('[data-dayby="1"]', bar).disabled = !gone; $('[data-daynow]', bar).hidden = !gone; }
const wireDay = (el, me) => { on(el, 'click', '[data-dayby]', b => { goTo(add(theDay(), +b.dataset.dayby)); me.update(el); }); on(el, 'click', '[data-daynow]', () => { goTo(today()); me.update(el); $('[data-dayby="-1"]', el).focus({ preventScroll: true }); }); };

/* A shelf: press a bottle to use it. */
const shelf = part => `<ul class="shelf" data-part="${part}"></ul><p class="none">This shelf is empty. Add the first step and it will stand here.</p><p class="weekly"></p>`;
function paintShelf(ul) {
  const part = ul.dataset.part, T = theDay(), day = dayOf(store.S, T), steps = onShelf(store.S.care[part], day, T), { ids } = did(part); ul.hidden = !steps.length; ul.nextElementSibling.hidden = steps.length > 0; const wk = store.S.care[part].filter(s => typeof howOf(s) === 'number' && !steps.includes(s)), by = [...new Set(wk.map(howOf))].map(w => `${WEEK[w]}: ${wk.filter(s => howOf(s) === w).map(s => s.name.toLowerCase()).join(', ')}`).join('. '), lt = ul.nextElementSibling.nextElementSibling; lt.hidden = !by; setText(lt, by);
  keyed(ul, steps, s => s.id, stepHtml, (li, s) => paintStep(li, s, day, T, ids));
}
const stepHtml = () => `<li><button class="use"><i class="stand"></i><i class="ok">${icon('tick')}</i><span></span><small></small></button><button class="round less" aria-label="Take one back">${icon('minus')}</button><button class="link skip"></button></li>`;
function paintStep(li, s, day, T, ids, note = '') {
  const now = T === today(), b = $('.use', li), k = kindOf(s), used = ids.includes(s.id); if (b.dataset.draw !== k) { b.dataset.draw = k; $('.stand', b).innerHTML = vessel(k); }
  b.setAttribute('aria-pressed', used); setText($('span', b), s.name); const h = howOf(s), n = timesOf(day, s); setText($('small', b), h === 'many' ? (n ? `${n} ${n === 1 ? 'time' : 'times'}${now ? ' today' : ''}` : 'Through the day') : h === 'loose' ? 'Now and then' : typeof h === 'number' ? WEEK[h] : note); b.dataset.how = h; $('.less', li).hidden = h !== 'many' || !n; const off = !!day.skip?.includes(s.id), k2 = $('.skip', li); li.classList.toggle('off', off); k2.hidden = h !== 'skip' || used; setText(k2, off ? 'Skipped. Undo' : now ? 'Skip today' : 'Skip it'); k2.setAttribute('aria-label', off ? `Undo skipping ${s.name.toLowerCase()}` : `Skip ${s.name.toLowerCase()} ${now ? 'today' : `on ${long(T)}`}`);
}
function tip(b) {
  if (calm()) return; const v = $('.vessel', b); v.getAnimations().forEach(a => a.cancel());
  v.animate([{ transform: 'none' }, { transform: 'translate(-4px,-16px) rotate(-7deg)', offset: .25 }, { transform: 'translate(-2px,-18px) rotate(-38deg)', offset: .55 }, { transform: 'translate(0,-8px) rotate(-4deg)', offset: .82 }, { transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.3,.7,.3,1)' });
}
const stepOf = b => { const li = b.closest('li'), part = li.dataset.part || b.closest('.shelf').dataset.part, id = li.dataset.id || li.dataset.k; return { part, id, s: store.S.care[part].find(x => x.id === id) }; };
const wireShelf = el => { on(el, 'click', '.skip', b => { const { part, id } = stepOf(b); commit(S => { const d = openDay(S, theDay()); skip(S, theDay(), d, part, id, !d.skip?.includes(id)); }); }); on(el, 'click', '.less', b => { const { part, s } = stepOf(b); commit(S => again(S, openDay(S, theDay()), s, -1, part, theDay())); });
  on(el, 'click', '[data-makeup]', () => commit(S => { const d = openDay(S, theDay()); setMakeup(S, d, !d.makeup, theDay()); })); on(el, 'click', '.use:not([data-trip], [data-head])', b => {
  const { part, id, s } = stepOf(b); if (howOf(s) === 'many') { tip(b); return commit(S => again(S, openDay(S, theDay()), s, 1, part, theDay())); } const { ids } = did(part), had = ids.includes(id); if (!had) tip(b);
  commit(S => { const d = openDay(S, theDay()); if (!had && d.skip?.includes(id)) skip(S, theDay(), d, part, id, false); setCare(d, S.care[part], part, had ? ids.filter(x => x !== id) : [...ids, id], theDay()); });
}); };
const madeUp = part => part === 'pm' && store.S.care[part].some(s => howOf(s) === 'makeup') ? `<button class="btn mk-up" data-makeup></button>` : '';
function paintUp(box, part) { const h = $('.up-here', box); const T = theDay(), is = !!dayOf(store.S, T).makeup, want = madeUp(part); if (!!h.firstChild !== !!want) h.innerHTML = want; const b = $('[data-makeup]', h); if (b) { b.setAttribute('aria-pressed', is); setText(b, is ? (T === today() ? 'Make-up today' : 'Wore make-up') : 'I wore make-up'); } }
const said = part => { const { n, of, all } = did(part); return !of ? '' : all ? 'All done.' : n ? `${of - n} left` : `${of} ${of === 1 ? 'step' : 'steps'}`; };

/* Change the steps: name, drawing, order, and whether it is every time. */
function editSteps(part, fresh) {
  const row = s => `<li data-id="${esc(s.id)}" data-draw="${s.draw || ''}"><button type="button" class="grip" tabindex="-1" aria-hidden="true">${icon('grip')}</button><button type="button" class="pic" data-pic></button><input name="n" value="${esc(s.name)}" aria-label="Step" placeholder="Name it" autocomplete="off"><button type="button" class="round" data-rm aria-label="Remove">${icon('close')}</button><select name="w" aria-label="How often"><option value="">Every ${part === 'am' ? 'morning' : 'evening'}</option>${[['many', 'Through the day'], ['makeup', 'On make-up days'], ['skip', 'Every day, can skip'], ['loose', 'Now and then'], ...WEEK.map((w, i) => [i, w])].map(([v, l]) => `<option value="${v}" ${String(howOf(s)) === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select><button type="button" class="round" data-mv="-1" aria-label="Move up">${icon('up')}</button><button type="button" class="round" data-mv="1" aria-label="Move down">${icon('down')}</button></li>`;
  sheet(`${PART[part]} skin`, `<form><p class="note">Tap a drawing to change it. The ${PART[part].toLowerCase()} is done without the “Now and then” steps.</p><ul class="edit care-edit">${store.S.care[part].map(row).join('')}</ul><button type="button" class="btn quiet" data-more>${icon('add')}Add a step</button><footer><span></span><button class="btn main">Save</button></footer></form>`, el => {
    const f = $('form', el), ul = $('ul', f), pic = li => { const k = kindOf({ name: $('[name=n]', li).value, draw: li.dataset.draw }), b = $('.pic', li); if (b.dataset.k !== k) { b.dataset.k = k; b.innerHTML = vessel(k); b.setAttribute('aria-label', `Drawing: ${kindName(k)}. Change it`); } return k; };
    const more = () => { ul.insertAdjacentHTML('beforeend', row({ id: uid(), name: '' })); pic(ul.lastElementChild); $('input', ul.lastElementChild).focus(); };
    $$('li', ul).forEach(pic); sortable(f, '.care-edit', 'li', () => {}); on(ul, 'input', '[name=n]', i => pic(i.closest('li'))); on(ul, 'click', '[data-rm]', b => b.closest('li').remove());
    on(ul, 'click', '[data-pic]', b => { const li = b.closest('li'); li.dataset.draw = KINDS[(KINDS.indexOf(pic(li)) + 1) % KINDS.length]; pic(li); });
    on(ul, 'click', '[data-mv]', b => { const li = b.closest('li'); if (b.dataset.mv < 0) li.previousElementSibling?.before(li); else li.nextElementSibling?.after(li); b.focus(); });
    $('[data-more]', f).onclick = more; if (fresh || !store.S.care[part].length) more();
    f.onsubmit = e => { e.preventDefault(); const list = $$('li', ul).map(li => ({ id: li.dataset.id, name: $('[name=n]', li).value.trim(), ...(li.dataset.draw ? { draw: li.dataset.draw } : {}), ...($('[name=w]', li).value ? { how: /^\d$/.test($('[name=w]', li).value) ? +$('[name=w]', li).value : $('[name=w]', li).value } : {}) })).filter(s => s.name);
      const back = commit(S => { S.care[part] = list; const d = S.days[today()], had = d?.care?.[part]; if (had) setCare(d, list, part, had.ids.filter(id => list.some(s => s.id === id)), today()); }); closeSheet(); toast('Saved.', back); };
  });
}

/* The short shelf on Today: brushing, the bath and the head shower. Every other step lives on the page. */
const brief = () => { const S = store.S, T = theDay(), day = dayOf(S, T), of = is => ['am', 'pm'].flatMap(part => onShelf(S.care[part], day, T).filter(is).map(s => ({ k: `${part}:${s.id}`, part, s, note: PART[part] }))); return [...of(isBrush), ...of(isBath), { k: 'head' }]; };
function paintHead(li) {
  const S = store.S, d = theDay(), T = today(), h = hair(S, T), b = $('.use', li), left = h.due ? diff(T, h.due) : null, is = S.hair.log.includes(d); b.setAttribute('aria-pressed', is);
  setText($('small', b), is ? (h.due && d === T ? `Next ${short(h.due)}` : '') : d !== T ? '' : !h.due ? 'Not logged yet' : h.late ? `${days(h.late)} late` : !left ? 'Due today' : left === 1 ? 'Tomorrow' : `In ${days(left)}`); b.classList.toggle('due', d === T && !is && !!h.due && left <= 0);
}
export const care = {
  id: 'care', name: 'Self-care', cls: 'flat',
  html: () => `<header><h2>Self-care</h2>${dayBar}<a class="link" href="#care">All steps</a></header><ul class="shelf brief"></ul>`,
  mount(el) { wireShelf(el); wireDay(el, this); on(el, 'click', '[data-head]', b => { const d = theDay(), had = store.S.hair.log.includes(d); if (!had) tip(b); const back = commit(S => wash(S, d, !had)); toast(had ? 'Taken back.' : nextSaid(), back); }); },
  update(el) {
    paintDay(el); const T = theDay(), day = dayOf(store.S, T), ids = { am: did('am').ids, pm: did('pm').ids };
    keyed($('.brief', el), brief(), x => x.k, x => x.s ? stepHtml() : `<li><button class="use" data-head><i class="stand">${vessel('shampoo')}</i><i class="ok">${icon('tick')}</i><span>Head shower</span><small></small></button></li>`, (li, x) => { if (!x.s) return paintHead(li); li.dataset.part = x.part; li.dataset.id = x.s.id; paintStep(li, x.s, day, T, ids[x.part], isBrush(x.s) ? x.note : ''); });
  },
};

/* Hair */
const washed = d => commit(S => wash(S, d, true));
const nextSaid = () => { const h = hair(store.S, today()); return h.late ? `That still leaves it ${days(h.late)} late.` : `Next head shower is ${near(h.due, today())}, ${short(h.due)}.`; };
function otherDay() {
  sheet('Head shower', `<form>${field('The day you did it', `<input type="date" name="date" value="${add(today(), -1)}" max="${today()}" required>`)}<p class="err" role="alert"></p><p class="note">The next one is counted from this day.</p><footer><span></span><button class="btn main">Save</button></footer></form>`, el => {
    const f = $('form', el); f.onsubmit = e => { e.preventDefault(); const d = f.date.value; if (!d || d > today()) return $('.err', f).textContent = 'Pick today or a day before it.'; const back = washed(d); closeSheet(); toast(nextSaid(), back); };
  });
}

/* The parlour. One trip can be for more than one thing, so all four are on the same sheet. */
const LONG = { facial: 'Facial', mani: 'Manicure', pedi: 'Pedicure', hair: 'Hair at the parlour' };
const ago = d => { const k = diff(d, today()); return k === 0 ? 'today' : k === 1 ? 'yesterday' : k < 14 ? `${k} days ago` : k < 63 ? `${Math.round(k / 7)} weeks ago` : `${Math.round(k / 30.4)} months ago`; };
function trip(k) {
  const T = today(), draw = el => { const l = [...store.S.parlour[k]].reverse(); $('.went-on', el).innerHTML = l.length ? l.map(d => `<li><b>${short(d)}${d.slice(0, 4) === T.slice(0, 4) ? '' : ` ${d.slice(0, 4)}`}</b><span>${weekday(d)}, ${ago(d)}</span><button type="button" class="round" data-off="${d}" aria-label="Remove ${long(d)}">${icon('close')}</button></li>`).join('') : '<li class="note">No trips marked yet.</li>'; };
  sheet(LONG[k], `<form>${field('The day you went', `<input type="date" name="date" value="${T}" max="${T}" required>`)}<fieldset><legend>What you had done</legend><div class="wd">${PARLOUR.map(([id, n]) => `<label><input type="checkbox" name="k" value="${id}" ${id === k ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div></fieldset><p class="err" role="alert"></p><footer><span></span><button class="btn main">Save</button></footer></form><h3>Every time so far</h3><ul class="went-on"></ul>`, el => {
    const f = $('form', el); draw(el); on(el, 'click', '[data-off]', b => { const d = b.dataset.off, back = commit(S => S.parlour[k] = S.parlour[k].filter(x => x !== d)); draw(el); toast('Taken out.', () => { back(); if (el.isConnected) draw(el); }); });
    f.onsubmit = e => { e.preventDefault(); const d = f.date.value, ks = $$('[name=k]:checked', f).map(i => i.value); if (!d || d > T) return $('.err', f).textContent = 'Pick today or a day before it.'; if (!ks.length) return $('.err', f).textContent = 'Pick at least one.';
      const back = commit(S => ks.forEach(x => { if (!S.parlour[x].includes(d)) S.parlour[x] = flipDay(S.parlour[x], d); })); closeSheet(); toast(`Marked for ${near(d, T)}.`, back); };
  });
}

/* One day, opened from the month: put right anything that was missed */
function openDaySheet(d) {
  const S = store.S, T = today(), row = (k, name, is) => `<label class="switch"><span>${name}</span><input type="checkbox" data-k="${k}" ${is ? 'checked' : ''}><i></i></label>`, r = p => routine(S, d, p, T), part = p => { const x = r(p); return x.n && !x.all ? `<small>${x.n} of ${x.of}</small>` : ''; };
  sheet(d === T ? 'Today' : long(d), `<div class="switches"><h3>Skin</h3>${row('am', `Morning skin ${part('am')}`, r('am').all)}${row('pm', `Evening skin ${part('pm')}`, r('pm').all)}${['am', 'pm'].some(madeUp) ? row('makeup', 'Wore make-up', !!dayOf(S, d).makeup) : ''}${PARLOUR.slice(0, 3).map(([k, n]) => row(k, n, S.parlour[k].includes(d))).join('')}<h3>Hair</h3>${row('wash', 'Head shower and scalp oil', S.hair.log.includes(d))}${row('serum', 'Hair serum', S.hair.serum.includes(d))}${row('iron', 'Straightened hair', S.hair.iron.includes(d))}${row('hair', LONG.hair, S.parlour.hair.includes(d))}</div>`, el => el.addEventListener('change', e => {
    const k = e.target.dataset.k, yes = e.target.checked; $('small', e.target.closest('label'))?.remove();
    const back = commit(S => { if (k === 'wash') wash(S, d, yes); else if (k === 'makeup') setMakeup(S, openDay(S, d), yes, d); else if (k === 'serum' || k === 'iron') S.hair[k] = flipDay(S.hair[k], d); else if (S.parlour[k]) S.parlour[k] = flipDay(S.parlour[k], d); else setCare(openDay(S, d), S.care[k], k, yes ? [...new Set([...r(k).ids, ...needed(S.care[k], S.days[d], d).map(s => s.id)])] : [], d); });
    if (k === 'wash' && !yes) $('[data-k=serum]', el).checked = false;
    const undo = () => { back(); if ($('#sheet').open) openDaySheet(d); }; toast(k === 'wash' && store.S.hair.log.length ? nextSaid() : 'Saved.', undo);
  }));
}

let at = null, moodAt = null;
export const page = {
  html: bar => `<header class="head"><h1 class="title"><b>Self-care</b></h1><p class="sum big"></p><div class="side">${bar}</div></header>
    <div class="care-grid"><div class="shelves">${dayBar}${['am', 'pm'].map(p => `<section class="routine" id="c-${p}" aria-label="${PART[p]} skin"><header><h2>${PART[p]} skin</h2><span class="left"></span><span class="up-here"></span><button class="link" data-steps="${p}">Edit steps</button></header>${shelf(p)}</section>`).join('')}
      <section class="routine" id="c-parlour" aria-label="Parlour, for skin"><header><h2>Parlour</h2><span class="left">Usually once a month</span></header><ul class="shelf">${PARLOUR.slice(0, 3).map(([k, n]) => `<li><button class="use" data-trip="${k}"><i class="stand">${place(k)}</i><span>${n}</span><small></small></button></li>`).join('')}</ul></section></div>
    <section class="night" id="c-hair" aria-label="Hair"><h2>Hair</h2>${rose()}<div class="tally"><b></b><span></span></div><p class="due"></p><ol class="run"></ol>
      <div class="acts"><button class="btn main" data-washed></button><button class="btn" data-other>Another day</button></div>
      <div class="line every"><p><b>Every <span></span></b><small>Counted from the day you did it</small></p><button class="round" data-by="-1" aria-label="One day less">${icon('minus')}</button><button class="round" data-by="1" aria-label="One day more">${icon('add')}</button></div>
      <div class="line serum"><p><b>Hair serum</b><small></small></p><button class="btn" data-serum></button></div>
      <div class="line iron"><p><b>Straighten hair</b><small></small></p><button class="btn" data-iron></button></div>
      <div class="line salon"><p><b>Parlour, for hair</b><small></small></p><button class="btn" data-trip="hair">I went</button></div></section></div>
    <div class="c-body"><section class="box" id="c-moods" aria-label="Mood calendar"><header><h2></h2><span><button class="round" data-mm="-1" aria-label="Month before">${icon('back')}</button><button class="round" data-mm="1" aria-label="Month after">${icon('on')}</button></span></header><ol class="c-names" aria-hidden="true">${[...'MTWTFSS'].map(x => `<li>${x}</li>`).join('')}</ol><ol class="m-cal"></ol><p class="m-key">${MOOD.map((n, i) => `<span class="v${i}">${mouth(i)}${n}</span>`).join('')}</p></section></div><div class="c-cycle"></div>
    <section class="cared" aria-label="The month"><header><h2></h2><span><button class="round" data-m="-1" aria-label="Month before">${icon('back')}</button><button class="round" data-m="1" aria-label="Month after">${icon('on')}</button></span></header><ol class="c-names" aria-hidden="true">${[...'MTWTFSS'].map(x => `<li>${x}</li>`).join('')}</ol><ol class="c-month"></ol>
      <p class="c-key"><span>${disc(1, 0)}Morning skin</span><span>${disc(0, 1)}Evening skin</span><span><i class="dr">${icon('drop')}</i>Head shower</span><span><i class="dr">${icon('iron')}</i>Straightened hair</span><span><i class="dr">${icon('mirror')}</i>Parlour</span><span><i class="bled-key"></i>Period</span></p></section>`,
  mount(el) {
    at = moodAt = ym(today()); on(el, 'click', '[data-mm]', b => { moodAt = addM(moodAt, +b.dataset.mm); this.moods(el); }); wireShelf(el); wireDay(el, this); on(el, 'click', '[data-steps]', b => editSteps(b.dataset.steps)); on(el, 'click', '[data-other]', otherDay);
    on(el, 'click', '[data-washed]', () => { const T = today(); if (hair(store.S, T).doneToday) { const back = commit(S => wash(S, T, false)); return toast('Taken back.', back); } const back = washed(T); this.pour(el); toast(nextSaid(), back); });
    on(el, 'click', '[data-by]', b => commit(S => S.settings.hair = Math.max(1, Math.min(14, S.settings.hair + +b.dataset.by))));
    for (const [k, name] of [['serum', 'Hair serum'], ['iron', 'Straightened hair']]) on(el, 'click', `[data-${k}]`, () => { const T = today(), had = store.S.hair[k].includes(T), back = commit(S => S.hair[k] = flipDay(S.hair[k], T)); toast(had ? 'Taken back.' : `${name}, marked for today.`, back); });
    on(el, 'click', '[data-trip]', b => trip(b.dataset.trip));
    on(el, 'click', '[data-m]', b => { at = addM(at, +b.dataset.m); this.month(el); }); on(el, 'click', '[data-day]', b => openDaySheet(b.dataset.day));
  },
  pour(el) { const r = $('.rose', el); r.classList.remove('pour'); if (calm()) return; r.getBoundingClientRect(); r.classList.add('pour'); setTimeout(() => r.classList.remove('pour'), 2200); },
  update(el) {
    paintDay(el); const S = store.S, T = today(), h = hair(S, T), now = partNow(nowMin()), r = { am: routine(S, T, 'am', T), pm: routine(S, T, 'pm', T) };
    for (const p of ['am', 'pm']) { const s = $(`#c-${p}`, el); paintShelf($('.shelf', s)); setText($('.left', s), said(p)); paintUp(s, p); } $('.shelves', el).classList.toggle('eve', now === 'pm');
    setText($('.sum.big', el), theDay() !== T ? `Filling in ${near(theDay(), T)}.` : r.am.all && r.pm.all ? 'Both done. That’s you looked after.' : r.pm.all ? 'Evening is done. Rest well.' : now === 'am' ? (r.am.all ? 'Morning is done.' : r.am.n ? 'Nearly there. One at a time.' : 'Start with the morning.') : r.pm.n ? 'Nearly there. One at a time.' : 'Evening skin, whenever you’re ready.');
    const left = h.due ? diff(T, h.due) : null, box = $('#c-hair', el); box.classList.toggle('late', h.late > 0); box.classList.toggle('wet', h.doneToday);
    const [big, small] = !h.due ? ['When?', ''] : h.late ? [h.late, `${h.late === 1 ? 'day' : 'days'} late`] : !left ? ['Today', ''] : left === 1 ? ['Tomorrow', ''] : [left, 'days to your next head shower']; $('.tally b', el).className = typeof big === 'number' ? 'num' : ''; setText($('.tally b', el), String(big)); setText($('.tally span', el), small);
    setText($('.due', el), !h.due ? 'Log your last head shower and the next one shows up here.' : h.late ? `It was due ${long(h.due)}. It waits for you.` : `${left > 1 ? long(h.due) : left ? `Head shower on ${long(h.due)}` : 'Head shower day'}. Scalp oil first, serum after.`);
    const strip = h.due ? Array.from({ length: Math.max(S.settings.hair, diff(h.last, T)) + 1 }, (_, i) => add(h.last, i)).slice(-8) : [];
    $('.run', el).innerHTML = strip.map(d => `<li class="${[d === h.last && 'did', d === h.due && 'dueon', d === T && 'is', d < T && 'been'].filter(Boolean).join(' ')}"><small>${weekday(d).slice(0, 3)}</small><b>${+d.slice(8)}</b><i>${d === h.last || d === h.due ? icon('drop') : ''}</i><em>${d === h.last ? 'Done' : d === h.due ? 'Due' : ''}</em></li>`).join('');
    setText($('[data-washed]', el), h.doneToday ? 'Undo today' : 'Done today'); $('[data-washed]', el).classList.toggle('main', !h.doneToday); setText($('.every b span', el), S.settings.hair === 1 ? 'day' : `${S.settings.hair} days`); $('[data-by="-1"]', el).disabled = S.settings.hair <= 1; $('[data-by="1"]', el).disabled = S.settings.hair >= 14;
    const say = (q, t) => setText($(q, el), t), last = l => { const d = lastOf(l, T); return d && `${diff(d, T) < 2 ? `Last time ${ago(d)}` : `${short(d)}, ${ago(d)}`}`; }, serum = S.hair.serum.includes(T), iron = S.hair.iron.includes(T);
    say('.serum small', serum ? 'Done today' : h.doneToday ? 'Now, right after the wash' : `Right after the ${h.due && !h.late && left > 0 ? `next wash, ${near(h.due, T)}` : 'wash'}`); $('[data-serum]', el).hidden = !h.doneToday && !serum; say('[data-serum]', serum ? 'Undo' : 'It’s on'); $('[data-serum]', el).classList.toggle('main', h.doneToday && !serum);
    say('.iron small', iron ? 'Done today' : last(S.hair.iron) || 'Whenever you do it'); say('[data-iron]', iron ? 'Undo' : 'Did it today'); say('.salon small', last(S.parlour.hair)?.replace('Last time ', 'You went ') || 'Usually once a month');
    for (const [k] of PARLOUR.slice(0, 3)) { const d = lastOf(S.parlour[k], T); say(`#c-parlour [data-trip=${k}] small`, d ? `${short(d)}, ${ago(d)}` : 'Not marked yet'); }
    this.moods(el); this.month(el);
  },
  // Water, mood and the period log are the very same boxes as on Today. They move here while this page is open.
  borrow(el, get) { const row = $('.c-body', el), end = $('#c-moods', el); for (const id of ['water', 'mood']) { const b = get(id); if (b.parentNode !== row) row.insertBefore(b, end); } const c = get('cycle'), at = $('.c-cycle', el); if (c.parentNode !== at) at.append(c); },
  moods(el) {
    const S = store.S, T = today(), ol = $('.m-cal', el); setText($('#c-moods h2', el), `Mood in ${monthName(moodAt, moodAt.slice(0, 4) !== T.slice(0, 4))}`); ol.style.setProperty('--first', (dayNo(`${moodAt}-01`) + 3) % 7 + 1); $('[data-mm="1"]', el).disabled = moodAt >= ym(T);
    ol.innerHTML = Array.from({ length: dim(moodAt) }, (_, i) => { const d = `${moodAt}-${pad(i + 1)}`, m = dayOf(S, d).mood, v = m.pm?.[0] ?? m.am?.[0]; return `<li class="${d === T ? 'is' : ''} ${v != null ? `v${v}` : ''}" ${v != null ? `role="img" aria-label="${long(d)}, ${MOOD[v]}" title="${long(d)}, ${MOOD[v]}"` : ''}>${v != null ? mouth(v) : `<span>${i + 1}</span>`}</li>`; }).join('');
  },
  month(el) {
    const S = store.S, T = today(), h = hair(S, T), ahead = new Set(); if (h.due) for (let d = h.due < T ? T : h.due, end = `${at}-31`; d <= end; d = add(d, S.settings.hair)) ahead.add(d);
    setText($('.cared h2', el), monthName(at, true)); const ol = $('.c-month', el); ol.style.setProperty('--first', (dayNo(`${at}-01`) + 3) % 7 + 1); ol.style.setProperty('--n', dim(at));
    ol.innerHTML = Array.from({ length: dim(at) }, (_, i) => { const d = `${at}-${pad(i + 1)}`, f = p => { const x = routine(S, d, p, T); return x.of ? Math.min(1, x.n / x.of) : 0; }, am = f('am'), pm = f('pm'), shower = S.hair.log.includes(d), iron = S.hair.iron.includes(d), went = wentFor(S, d), say = [am && (am < 1 ? 'some of the morning' : 'morning skin'), pm && (pm < 1 ? 'some of the evening' : 'evening skin'), shower && 'head shower', S.hair.serum.includes(d) && 'hair serum', iron && 'straightened hair', went.length && `parlour for ${went.toLowerCase()}`, bleeds(S, d, T) && 'period', ahead.has(d) && 'head shower expected'].filter(Boolean).join(', ') || (d > T ? '' : 'nothing logged');
      const in_ = `<small>${weekday(d)[0]}</small><b>${i + 1}</b>${d > T ? '<svg class="disc-d"></svg>' : disc(am, pm)}<span class="marks">${shower ? `<i class="dr">${icon('drop')}</i>` : ahead.has(d) ? `<i class="dr soon">${icon('drop')}</i>` : ''}${iron ? `<i class="dr">${icon('iron')}</i>` : ''}${went.length ? `<i class="dr">${icon('mirror')}</i>` : ''}</span>`;
      return `<li class="${d === T ? 'is' : ''} ${bleeds(S, d, T) ? 'bled' : ''}">${d > T ? `<div role="img" aria-label="${long(d)}${say && ', ' + say}">${in_}</div>` : `<button data-day="${d}" aria-label="${long(d)}, ${say}">${in_}</button>`}</li>`; }).join('');
  },
};
// A day as a small disc: the left half is the morning, the right half the evening. A half that is partly done fills from the bottom.
function disc(am, pm) { const half = (f, s) => { if (!f) return ''; const y = 9 - 18 * f, x = Math.sqrt(81 - y * y) * s; return `<path class="${s < 0 ? 'h-am' : 'h-pm'}" d="M0 9A9 9 0 0 ${s < 0 ? 1 : 0} ${x.toFixed(1)} ${y.toFixed(1)}L0 ${y.toFixed(1)}z"/>`; }; return `<svg class="disc-d" viewBox="-11 -11 22 22" aria-hidden="true">${half(am, -1)}${half(pm, 1)}<circle r="9"/><path d="M0-9V9"/></svg>`; }
