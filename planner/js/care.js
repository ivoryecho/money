// Self-care: a morning shelf, an evening shelf, and hair. Also the small shelf on Today.
import { store, commit, today, dayOf, openDay, uid } from './store.js';
import { care as routine, setCare, partNow, hair, flipDay } from './logic.js';
import { add, addM, diff, dim, long, short, near, monthName, nowMin, pad, weekday, ym, n as dayNo } from './dates.js';
import { icon } from './ink.js';
import { vessel, kindOf, kindName, KINDS, rose } from './vessel.js';
import { $, $$, esc, on, calm, keyed, setText, seg, sheet, closeSheet, toast, field, sortable } from './ui.js';
const PART = { am: 'Morning', pm: 'Evening' }, days = n => `${n} ${n === 1 ? 'day' : 'days'}`;

/* A shelf: press a bottle to use it. */
const shelf = part => `<ul class="shelf" data-part="${part}"></ul><p class="none">This shelf is empty. Add the first step and it will stand here.</p>`;
function paintShelf(ul) {
  const part = ul.dataset.part, steps = store.S.care[part], { ids } = routine(store.S, today(), part, today()); ul.hidden = !steps.length; ul.nextElementSibling.hidden = steps.length > 0;
  keyed(ul, steps, s => s.id, () => `<li><button class="use"><i class="stand"></i><i class="ok">${icon('tick')}</i><span></span><small></small></button></li>`, (li, s) => {
    const b = $('.use', li), k = kindOf(s), did = ids.includes(s.id); if (b.dataset.draw !== k) { b.dataset.draw = k; $('.stand', b).innerHTML = vessel(k); }
    b.setAttribute('aria-pressed', did); setText($('span', b), s.name); setText($('small', b), s.loose ? 'Now and then' : '');
  });
}
function tip(b) {
  if (calm()) return; const v = $('.vessel', b); v.getAnimations().forEach(a => a.cancel());
  v.animate([{ transform: 'none' }, { transform: 'translate(-4px,-16px) rotate(-7deg)', offset: .25 }, { transform: 'translate(-2px,-18px) rotate(-38deg)', offset: .55 }, { transform: 'translate(0,-8px) rotate(-4deg)', offset: .82 }, { transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.3,.7,.3,1)' });
}
const wireShelf = el => on(el, 'click', '.use', b => {
  const part = b.closest('.shelf').dataset.part, id = b.closest('li').dataset.k, { ids } = routine(store.S, today(), part, today()), had = ids.includes(id); if (!had) tip(b);
  commit(S => setCare(openDay(S, today()), S.care[part], part, had ? ids.filter(x => x !== id) : [...ids, id]));
});
const said = part => { const { n, of, all } = routine(store.S, today(), part, today()); return !of ? '' : all ? 'All done.' : n ? `${of - n} left` : `${of} ${of === 1 ? 'step' : 'steps'}`; };

/* Change the steps: name, drawing, order, and whether it is every time. */
function editSteps(part, fresh) {
  const row = s => `<li data-id="${esc(s.id)}" data-draw="${s.draw || ''}"><button type="button" class="grip" tabindex="-1" aria-hidden="true">${icon('grip')}</button><button type="button" class="pic" data-pic></button><input name="n" value="${esc(s.name)}" aria-label="Step" placeholder="Name it" autocomplete="off"><button type="button" class="round" data-rm aria-label="Remove">${icon('close')}</button><select name="w" aria-label="How often"><option value="">Every ${part === 'am' ? 'morning' : 'evening'}</option><option value="1" ${s.loose ? 'selected' : ''}>Now and then</option></select><button type="button" class="round" data-mv="-1" aria-label="Move up">${icon('up')}</button><button type="button" class="round" data-mv="1" aria-label="Move down">${icon('down')}</button></li>`;
  sheet(`${PART[part]} skin`, `<form><p class="note">Tap a drawing to change it. “Now and then” steps stay on the shelf, but the ${PART[part].toLowerCase()} is done without them.</p><ul class="edit care-edit">${store.S.care[part].map(row).join('')}</ul><button type="button" class="btn quiet" data-more>${icon('add')}Add a step</button><footer><span></span><button class="btn main">Save</button></footer></form>`, el => {
    const f = $('form', el), ul = $('ul', f), pic = li => { const k = kindOf({ name: $('[name=n]', li).value, draw: li.dataset.draw }), b = $('.pic', li); if (b.dataset.k !== k) { b.dataset.k = k; b.innerHTML = vessel(k); b.setAttribute('aria-label', `Drawing: ${kindName(k)}. Change it`); } return k; };
    const more = () => { ul.insertAdjacentHTML('beforeend', row({ id: uid(), name: '' })); pic(ul.lastElementChild); $('input', ul.lastElementChild).focus(); };
    $$('li', ul).forEach(pic); sortable(f, '.care-edit', 'li', () => {}); on(ul, 'input', '[name=n]', i => pic(i.closest('li'))); on(ul, 'click', '[data-rm]', b => b.closest('li').remove());
    on(ul, 'click', '[data-pic]', b => { const li = b.closest('li'); li.dataset.draw = KINDS[(KINDS.indexOf(pic(li)) + 1) % KINDS.length]; pic(li); });
    on(ul, 'click', '[data-mv]', b => { const li = b.closest('li'); if (b.dataset.mv < 0) li.previousElementSibling?.before(li); else li.nextElementSibling?.after(li); b.focus(); });
    $('[data-more]', f).onclick = more; if (fresh || !store.S.care[part].length) more();
    f.onsubmit = e => { e.preventDefault(); const list = $$('li', ul).map(li => ({ id: li.dataset.id, name: $('[name=n]', li).value.trim(), ...(li.dataset.draw ? { draw: li.dataset.draw } : {}), ...($('[name=w]', li).value ? { loose: true } : {}) })).filter(s => s.name);
      const back = commit(S => { S.care[part] = list; const d = S.days[today()], had = d?.care?.[part]; if (had) setCare(d, list, part, had.ids.filter(id => list.some(s => s.id === id))); }); closeSheet(); toast('Saved.', back); };
  });
}

/* The small shelf on Today */
export const care = {
  id: 'care', name: 'Self-care', cls: 'flat', part: null,
  html: () => { const p = care.part = partNow(nowMin()); return `<header><h2>Self-care</h2>${seg('cpart', [['am', 'Morning'], ['pm', 'Evening']], p)}<a class="link" href="#care">Hair and steps</a></header><div class="both" data-now="${p}">${['am', 'pm'].map(k => `<div data-p="${k}"><p><b>${PART[k]}</b><span class="left"></span></p>${shelf(k)}</div>`).join('')}</div>`; },
  mount(el) { wireShelf(el); el.addEventListener('change', e => { $('.both', el).dataset.now = care.part = e.target.value; }); },
  update(el) { for (const x of $$('[data-p]', el)) { paintShelf($('.shelf', x)); setText($('.left', x), said(x.dataset.p)); } },
};

/* Hair */
const washed = d => commit(S => { if (!S.hair.log.includes(d)) S.hair.log = flipDay(S.hair.log, d); });
const nextSaid = () => { const h = hair(store.S, today()); return h.late ? `That still leaves it ${days(h.late)} late.` : `Next head shower is ${near(h.due, today())}, ${short(h.due)}.`; };
function otherDay() {
  sheet('Head shower', `<form>${field('The day you did it', `<input type="date" name="date" value="${add(today(), -1)}" max="${today()}" required>`)}<p class="err" role="alert"></p><p class="note">The next one is counted from this day.</p><footer><span></span><button class="btn main">Save</button></footer></form>`, el => {
    const f = $('form', el); f.onsubmit = e => { e.preventDefault(); const d = f.date.value; if (!d || d > today()) return $('.err', f).textContent = 'Pick today or a day before it.'; const back = washed(d); closeSheet(); toast(nextSaid(), back); };
  });
}

/* One day, opened from the month: put right anything that was missed */
function openDaySheet(d) {
  const S = store.S, T = today(), row = (k, name, is) => `<label class="switch"><span>${name}</span><input type="checkbox" data-k="${k}" ${is ? 'checked' : ''}><i></i></label>`, r = p => routine(S, d, p, T), part = p => { const x = r(p); return x.n && !x.all ? `<small>${x.n} of ${x.of}</small>` : ''; };
  sheet(d === T ? 'Today' : long(d), `<div class="switches">${row('am', `Morning skin ${part('am')}`, r('am').all)}${row('pm', `Evening skin ${part('pm')}`, r('pm').all)}${row('hair', 'Head shower and scalp oil', S.hair.log.includes(d))}${row('mask', 'Hair mask', S.hair.mask.includes(d))}</div>`, el => el.addEventListener('change', e => {
    const k = e.target.dataset.k, yes = e.target.checked; $('small', e.target.closest('label'))?.remove();
    const back = commit(S => { if (k === 'hair') S.hair.log = flipDay(S.hair.log, d); else if (k === 'mask') S.hair.mask = flipDay(S.hair.mask, d); else setCare(openDay(S, d), S.care[k], k, yes ? S.care[k].filter(s => !s.loose || r(k).ids.includes(s.id)).map(s => s.id) : []); });
    const undo = () => { back(); if ($('#sheet').open) openDaySheet(d); }; toast(k === 'hair' && store.S.hair.log.length ? nextSaid() : 'Saved.', undo);
  }));
}

let at = null;
export const page = {
  html: bar => `<header class="head"><h1 class="title"><b>Self-care</b></h1><p class="sum big"></p><div class="side">${bar}</div></header>
    <div class="care-grid"><div class="shelves">${['am', 'pm'].map(p => `<section class="routine" id="c-${p}" aria-label="${PART[p]} skin"><header><h2>${PART[p]} skin</h2><span class="left"></span><button class="link" data-steps="${p}">Edit steps</button></header>${shelf(p)}</section>`).join('')}</div>
    <section class="night" id="c-hair" aria-label="Hair"><h2>Hair</h2>${rose()}<div class="tally"><b></b><span></span></div><p class="due"></p><ol class="run"></ol>
      <div class="acts"><button class="btn main" data-washed></button><button class="btn" data-other>Another day</button></div>
      <div class="line every"><p><b>Every <span></span></b><small>Counted from the day you did it</small></p><button class="round" data-by="-1" aria-label="One day less">${icon('minus')}</button><button class="round" data-by="1" aria-label="One day more">${icon('add')}</button></div>
      <div class="line mask"><p><b>Hair mask</b><small></small></p><button class="btn" data-mask></button></div></section></div>
    <section class="cared" aria-label="The month"><header><h2></h2><span><button class="round" data-m="-1" aria-label="Month before">${icon('back')}</button><button class="round" data-m="1" aria-label="Month after">${icon('on')}</button></span></header><ol class="c-names" aria-hidden="true">${[...'MTWTFSS'].map(x => `<li>${x}</li>`).join('')}</ol><ol class="c-month"></ol>
      <p class="c-key"><span>${disc(1, 0)}Morning skin</span><span>${disc(0, 1)}Evening skin</span><span><i class="dr">${icon('drop')}</i>Head shower</span><span><i class="dr mk-m">${JAR}</i>Hair mask</span></p></section>`,
  mount(el) {
    at = ym(today()); wireShelf(el); on(el, 'click', '[data-steps]', b => editSteps(b.dataset.steps)); on(el, 'click', '[data-other]', otherDay);
    on(el, 'click', '[data-washed]', () => { const T = today(); if (hair(store.S, T).doneToday) { const back = commit(S => S.hair.log = S.hair.log.filter(d => d !== T)); return toast('Taken back.', back); } const back = washed(T); this.pour(el); toast(nextSaid(), back); });
    on(el, 'click', '[data-by]', b => commit(S => S.settings.hair = Math.max(1, Math.min(14, S.settings.hair + +b.dataset.by))));
    on(el, 'click', '[data-mask]', () => { const T = today(), had = store.S.hair.mask.includes(T), back = commit(S => S.hair.mask = flipDay(S.hair.mask, T)); toast(had ? 'Taken back.' : 'Hair mask logged for today.', back); });
    on(el, 'click', '[data-m]', b => { at = addM(at, +b.dataset.m); this.month(el); }); on(el, 'click', '[data-day]', b => openDaySheet(b.dataset.day));
  },
  pour(el) { const r = $('.rose', el); r.classList.remove('pour'); if (calm()) return; r.getBoundingClientRect(); r.classList.add('pour'); setTimeout(() => r.classList.remove('pour'), 2200); },
  update(el) {
    const S = store.S, T = today(), h = hair(S, T), now = partNow(nowMin()), r = { am: routine(S, T, 'am', T), pm: routine(S, T, 'pm', T) };
    for (const p of ['am', 'pm']) { const s = $(`#c-${p}`, el); paintShelf($('.shelf', s)); setText($('.left', s), said(p)); } $('.shelves', el).classList.toggle('eve', now === 'pm');
    setText($('.sum.big', el), r.am.all && r.pm.all ? 'Both done. That’s you looked after.' : r.pm.all ? 'Evening is done. Rest well.' : now === 'am' ? (r.am.all ? 'Morning is done.' : r.am.n ? 'Nearly there. One at a time.' : 'Start with the morning.') : r.pm.n ? 'Nearly there. One at a time.' : 'Evening skin, whenever you’re ready.');
    const left = h.due ? diff(T, h.due) : null, box = $('#c-hair', el); box.classList.toggle('late', h.late > 0); box.classList.toggle('wet', h.doneToday);
    const [big, small] = !h.due ? ['When?', ''] : h.late ? [h.late, `${h.late === 1 ? 'day' : 'days'} late`] : !left ? ['Today', ''] : left === 1 ? ['Tomorrow', ''] : [left, 'days to your next head shower']; $('.tally b', el).className = typeof big === 'number' ? 'num' : ''; setText($('.tally b', el), String(big)); setText($('.tally span', el), small);
    setText($('.due', el), !h.due ? 'Log your last head shower and the next one shows up here.' : h.late ? `It was due ${long(h.due)}. It waits for you.` : `${left > 1 ? long(h.due) : left ? `Head shower on ${long(h.due)}` : 'Head shower'}, with scalp oil the same day.`);
    const strip = h.due ? Array.from({ length: Math.max(S.settings.hair, diff(h.last, T)) + 1 }, (_, i) => add(h.last, i)).slice(-8) : [];
    $('.run', el).innerHTML = strip.map(d => `<li class="${[d === h.last && 'did', d === h.due && 'dueon', d === T && 'is', d < T && 'been'].filter(Boolean).join(' ')}"><small>${weekday(d).slice(0, 3)}</small><b>${+d.slice(8)}</b><i>${d === h.last || d === h.due ? icon('drop') : ''}</i><em>${d === h.last ? 'Done' : d === h.due ? 'Due' : ''}</em></li>`).join('');
    setText($('[data-washed]', el), h.doneToday ? 'Undo today' : 'Done today'); $('[data-washed]', el).classList.toggle('main', !h.doneToday); setText($('.every b span', el), S.settings.hair === 1 ? 'day' : `${S.settings.hair} days`); $('[data-by="-1"]', el).disabled = S.settings.hair <= 1; $('[data-by="1"]', el).disabled = S.settings.hair >= 14;
    const m = S.hair.mask.filter(d => d <= T).at(-1), ago = m && diff(m, T); setText($('.mask small', el), !m ? 'Whenever you feel like it' : ago === 0 ? 'Done today' : ago === 1 ? 'Last one yesterday' : `Last one ${ago} days ago, ${short(m)}`); setText($('[data-mask]', el), ago === 0 ? 'Undo today' : 'Log a mask');
    this.month(el);
  },
  month(el) {
    const S = store.S, T = today(), h = hair(S, T), ahead = new Set(); if (h.due) for (let d = h.due < T ? T : h.due, end = `${at}-31`; d <= end; d = add(d, S.settings.hair)) ahead.add(d);
    setText($('.cared h2', el), monthName(at, true)); const ol = $('.c-month', el); ol.style.setProperty('--first', (dayNo(`${at}-01`) + 3) % 7 + 1); ol.style.setProperty('--n', dim(at));
    ol.innerHTML = Array.from({ length: dim(at) }, (_, i) => { const d = `${at}-${pad(i + 1)}`, f = p => { const x = routine(S, d, p, T); return x.of ? Math.min(1, x.n / x.of) : 0; }, am = f('am'), pm = f('pm'), shower = S.hair.log.includes(d), mask = S.hair.mask.includes(d), say = [am && (am < 1 ? 'some of the morning' : 'morning skin'), pm && (pm < 1 ? 'some of the evening' : 'evening skin'), shower && 'head shower', mask && 'hair mask', ahead.has(d) && 'head shower expected'].filter(Boolean).join(', ') || (d > T ? '' : 'nothing logged');
      const in_ = `<small>${weekday(d)[0]}</small><b>${i + 1}</b>${d > T ? '<svg class="disc-d"></svg>' : disc(am, pm)}<span class="marks">${shower ? `<i class="dr">${icon('drop')}</i>` : ahead.has(d) ? `<i class="dr soon">${icon('drop')}</i>` : ''}${mask ? `<i class="dr mk-m">${JAR}</i>` : ''}</span>`;
      return `<li class="${d === T ? 'is' : ''}">${d > T ? `<div role="img" aria-label="${long(d)}${say && ', ' + say}">${in_}</div>` : `<button data-day="${d}" aria-label="${long(d)}, ${say}">${in_}</button>`}</li>`; }).join('');
  },
};
// A day as a small disc: the left half is the morning, the right half the evening. A half that is partly done fills from the bottom.
const JAR = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 11h14v6q0 3-3 3H8q-3 0-3-3zM4 7h16v4H4z"/></svg>';
function disc(am, pm) { const half = (f, s) => { if (!f) return ''; const y = 9 - 18 * f, x = Math.sqrt(81 - y * y) * s; return `<path class="${s < 0 ? 'h-am' : 'h-pm'}" d="M0 9A9 9 0 0 ${s < 0 ? 1 : 0} ${x.toFixed(1)} ${y.toFixed(1)}L0 ${y.toFixed(1)}z"/>`; }; return `<svg class="disc-d" viewBox="-11 -11 22 22" aria-hidden="true">${half(am, -1)}${half(pm, 1)}<circle r="9"/><path d="M0-9V9"/></svg>`; }
