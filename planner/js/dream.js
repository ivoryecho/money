// The Dream page: goals, the bucket list and medals as cards to collect. The one I pick stands on the right, and turns over.
import { store, commit, today, uid } from './store.js';
import { AREAS, areaOf, newGoal, newWish, stepsOf, dueOf, tickStep, finishGoal, goals, wishes, allSteps, toGoal, toTrip, doneWish, dropAim, medals, lows, reach, TIERS, quoteFor } from './aims.js';
import { picture, frames, wireFrames, viewOf } from './frame.js';
import { vista, medal } from './vistas.js';
import { shrink } from './month.js';
import { rupees } from './logic.js';
import { add, diff, near, short } from './dates.js';
import { icon, compass } from './ink.js';
import { $, $$, esc, on, calm, toast, sheet, closeSheet, field, setText } from './ui.js';
const TABS = [['goals', 'Goals', ''], ['wishes', 'Bucket list', 'bucket'], ['medals', 'Medals', 'medals']];
const NUM = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'];
const LOG = { goals: ['Steps', [['todo', 'To do'], ['done', 'Done'], ['all', 'All']]], wishes: ['The whole list', [['todo', 'Still to do'], ['done', 'Done'], ['all', 'All']]], medals: ['History', [['all', 'All'], ['week', 'Week'], ['month', 'Month'], ['year', 'Year'], ['goal', 'Goals'], ['bad', 'Negative']]] };
let root = null, q = '', turned = false, all = false, fresh = null, was = '', keep = false; const pick = {}, sift = { goals: 'todo', wishes: 'todo', medals: 'all' };
const S_ = () => store.S, get = (k, id) => S_()[k].find(x => x.id === id), many = (n, w) => `${n} ${w}${n === 1 ? '' : /sh$/.test(w) ? 'es' : 's'}`, cap = s => s.replace(/^./, c => c.toUpperCase());
const tab = () => (TABS.find(t => t[2] && t[2] === location.hash.split('/')[1]) || TABS[0])[0], hashOf = t => { const h = TABS.find(x => x[0] === t)[2]; return `dream${h ? `/${h}` : ''}`; };
export function openAim(id, t = 'goals') { pick[t] = id; turned = keep = true; const h = hashOf(t); if (location.hash === `#${h}`) page.update(root); else location.hash = h; }
export function tickAim(key) { const [g, s] = key.split(':'); let x; const back = commit(S => { x = tickStep(S, g, s, today()); }), done = stepsOf(S_(), get('goals', g), today()).list.find(y => y.id === s).was; toast(done ? `${x.text}. Done.` : `${x.text} is back.`, back); }

/* What is on a card, for all three kinds */
const list = t => t === 'medals' ? [...medals(S_(), today()), ...reach(S_(), today()), ...lows(S_(), today())].filter(m => q.toLowerCase().split(/\s+/).filter(Boolean).every(w => `${m.name} ${m.say} ${TIERS[m.tier][0]} ${m.bad ? 'negative' : ''}`.toLowerCase().includes(w))) : t === 'wishes' ? wishes(S_(), q) : goals(S_(), q);
const toneOf = (t, x) => t === 'medals' ? x.soon ? 'plain' : x.bad ? 'dull' : TIERS[x.tier][2] : areaOf(x.area)[2];
const scene = (t, x) => t === 'medals' ? medal(x.art, x.soon ? x.count / x.need : 1, x.bad) : x.pic ? picture(x) : vista(x.area);
const left = d => { const k = diff(today(), d); return k > 1 ? `${k} days left` : k === 1 ? 'Tomorrow' : k === 0 ? 'Today' : `${many(-k, 'day')} past`; };
const wait = x => { const k = Math.max(0, Math.floor((Date.now() - x.at) / 864e5)); return k < 1 ? 'New today' : k < 60 ? `Waiting ${many(k, 'day')}` : `Waiting ${Math.floor(k / 30)} months`; };
const stretch = m => !m.from ? short(m.at) : m.tier === 'week' ? `${short(m.from)} to ${short(m.to)}` : m.tier === 'month' ? new Date(`${m.from}T00:00Z`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }) : m.from.slice(0, 4);
const figure = (t, x) => { if (t === 'medals') return x.soon ? `${x.count} of ${x.need}` : x.count ? many(x.count, x.unit) : short(x.at); if (x.done) return `Done ${short(x.done)}`; if (t === 'wishes') return x.goal ? 'A goal now' : x.cost ? rupees(x.cost) : wait(x); const p = stepsOf(S_(), x, today()); return p.all ? `${p.done} of ${p.all}` : 'No steps yet'; };
const under = (t, x) => t === 'medals' ? x.soon ? x.tier === 'month' ? x.wait ? 'Soon' : 'This month' : 'This week' : x.tier === 'wish' ? 'Wish' : TIERS[x.tier][0] : areaOf(x.area)[1];
const badge = (t, x) => icon(t === 'medals' ? 'ribbon' : x.done ? 'tick' : { self: 'flag', travel: 'dream', love: 'heart', home: 'today', craft: 'edit', body: 'care', money: 'purse', learn: 'learn' }[x.area] || 'flag');

/* The fan: every card overlaps the next, and the picked one lies on top */
function fan(t, l) {
  const ul = $('.dr-fan', root), key = l.map(x => `${x.id}${x.title || x.name}${figure(t, x)}${toneOf(t, x)}${x.area}${(x.pic || '').slice(-30)}${JSON.stringify(x.crop || '')}`).join('|') + t;
  if (ul.dataset.key !== key) { ul.dataset.key = key; ul.innerHTML = l.map(x => `<li><button class="dr-card dr-${toneOf(t, x)} ${x.done ? 'dr-over' : ''}" data-pick="${esc(x.id)}" aria-label="${esc(x.title || x.name)}, ${esc(figure(t, x))}"><i class="dr-scene">${scene(t, x)}</i><i class="dr-badge">${badge(t, x)}</i><span class="dr-ledge"><b>${esc(x.title || x.name)}</b><small>${esc(figure(t, x))}</small></span></button></li>`).join(''); }
  lay();
}
function lay() {
  if (!root || root.hidden) return; const ul = $('.dr-fan', root), li = [...ul.children], n = li.length; if (!n) return; const t = tab(), at = Math.max(0, li.findIndex(x => x.firstChild.dataset.pick === pick[t])), w = li[0].offsetWidth, W = ul.clientWidth - 28, step = Math.max(innerWidth < 900 ? 40 : 60, Math.min(w * .8, (W - w - 14) / Math.max(1, n - 1))), full = step * (n - 1) + w, over = full > W + 2, shift = over ? Math.min(full - W + 10, Math.max(0, at * step - W * .35)) : 0;
  ul.classList.toggle('dr-many', over); li.forEach((x, i) => { const on = i === at, tilt = on ? 0 : [-2, 3, 7, -3, 4][i % 5], y = on ? 0 : [12, 8, -4, 16, 6][i % 5]; x.style.cssText = `--x:${Math.round(i * step - shift)}px;--y:${y}px;--r:${tilt}deg;z-index:${50 - Math.abs(i - at)}`; x.firstChild.setAttribute('aria-pressed', on); });
}

/* The big card */
const slide = say => `<div class="dr-slide"><span>${say}</span><button class="dr-knob" aria-label="${say}">${icon('on')}</button></div>`;
function big(t, x) {
  const el = $('.dr-big', root), T = today(), S = S_(); let front, back, lineA, lineB = '';
  if (!x) { const say = { goals: ['Where to next?', 'Name one thing you want this year. Small steps come after.', 'Add a goal'], wishes: ['What have you always wanted to do?', 'Write it down. It can wait here as long as it likes.', 'Add to the list'], medals: ['Nothing here yet', 'A good week turns into a medal by itself.', ''] }[t]; el.dataset.key = ''; el.className = 'dr-big dr-plain dr-empty'; el.innerHTML = `${compass()}<h3>${q ? 'Nothing by that name' : say[0]}</h3><p>${q ? 'Try fewer letters.' : say[1]}</p>${say[2] && !q ? `<button class="btn main" data-new>${icon('add')}${say[2]}</button>` : ''}`; return; }
  const name = esc(x.title || x.name), edit = t === 'medals' ? '' : `<button class="round" data-edit aria-label="Edit ${name}">${icon('edit')}</button>`, turn = `<button class="round" data-turn aria-label="Turn the card over">${icon('turn')}</button>`;
  if (t === 'goals') {
    const p = stepsOf(S, x, T), due = dueOf(S, x); lineA = x.done ? 'Reached' : p.all ? `${p.done}<em>/${p.all}</em>` : 'Begin'; lineB = x.done ? `on ${short(x.done)}` : p.next ? `Next: ${esc(p.next.text)}` : p.all ? 'Every step is done' : 'Turn it over and write the first step';
    front = `${due && !x.done ? `<span class="dr-chip">${left(due)}</span>` : ''}<button class="dr-chip dr-press" data-turn>${p.all ? many(p.all, 'step') : 'Add a step'}</button>`;
    back = `${x.why ? `<p class="dr-why">${esc(x.why)}</p>` : ''}<ol class="dr-steps">${p.list.map(s => `<li class="${s.was ? 'done' : ''}"><button class="tick" data-step="${esc(s.id)}" aria-pressed="${!!s.was}" ${s.ev ? 'disabled' : ''} aria-label="Done: ${esc(s.text)}">${icon('tick')}</button><button class="dr-text" data-words="${esc(s.id)}"><span>${esc(s.text)}</span>${s.on ? `<small>${cap(near(s.on, T))}</small>` : ''}</button></li>`).join('')}</ol>
      <form class="new"><button class="tick" aria-label="Add a step">${icon('add')}</button><input name="t" placeholder="Add a step" autocomplete="off" enterkeyhint="done" aria-label="Add a step"></form>${x.done ? '<button class="btn" data-again>Open it again</button>' : slide('Slide when I get there')}`;
  } else if (t === 'wishes') {
    const e = x.ev && S.events.find(e => e.id === x.ev), g = x.goal && get('goals', x.goal); lineA = x.done ? 'Done' : x.cost ? rupees(x.cost) : 'Someday'; lineB = x.done ? `on ${short(x.done)}` : e ? `Going ${short(e.date)}, ${left(e.date).toLowerCase()}` : wait(x);
    front = x.done ? '' : `${g ? '<button class="dr-chip dr-press" data-goal>See the goal</button>' : '<button class="dr-chip dr-press" data-make>Make it a goal</button>'}${e ? '<a class="dr-chip dr-press" href="#travel/' + esc(e.id) + '">See the trip</a>' : '<button class="dr-chip dr-press" data-trip>Make it a trip</button>'}`;
    back = `<p class="dr-why">${esc(x.why) || 'No note yet. Press the pencil to say why you want it.'}</p><dl><div><dt>For</dt><dd>${areaOf(x.area)[1]}</dd></div>${x.cost ? `<div><dt>About</dt><dd>${rupees(x.cost)}</dd></div>` : ''}${e ? `<div><dt>Going</dt><dd>${short(e.date)}${e.until ? ` to ${short(e.until)}` : ''}</dd></div>` : ''}</dl>${x.done ? '<button class="btn" data-again>Put it back on the list</button>' : slide('Slide when I’ve done it')}`;
  } else {
    const quote = quoteFor(S, x.id), short_ = x.soon ? x.need - x.count : 0; lineA = x.soon ? `${x.count}<em>/${x.need}</em>` : x.count || short(x.at); lineB = x.soon ? x.wait ? `Starts on ${short(x.from)}` : x.can ? x.tier === 'month' ? `${many(short_, 'day')} to go` : `${short_} more by Sunday` : `Not this ${x.tier}. The next one is a fresh start.` : x.say.replace(/^\d+ /, '');
    front = x.soon ? `<span class="dr-chip">${cap(x.say)}</span>` : !x.from ? '' : `<span class="dr-chip">${stretch(x)}</span>${x.from ? `<span class="dr-chip">${x.bad ? 'Negative' : `Earned ${short(x.at)}`}</span>` : ''}`;
    back = x.kind === 'clear' && x.soon ? '<p class="dr-why">A whole month without the medicines you keep for when you need them, and this medal is yours. Vitamins and daily ones don’t count.</p><p class="dr-from">If you need one, take it. There is no negative medal for that.</p>' : x.bad ? `<p class="dr-why">This one comes after ${x.tier === 'week' ? 'three' : 'twelve'} or more ${x.say.replace(/^\d+ /, '')} in one ${x.tier}.</p><p class="dr-from">The next ${x.tier} starts clean. Days you wrote nothing down don’t count.</p>` : x.soon ? `<p class="dr-why">${NUM[x.need] || x.need} ${x.say} in one week, and this medal is yours.</p><p class="dr-from">Only complete days count. It adds up by itself from what you log.</p>` : quote ? `<blockquote>${esc(quote.text)}</blockquote><p class="dr-from">${esc(quote.book.title)}${quote.book.by ? `, ${esc(quote.book.by)}` : ''}</p>` : '<p class="dr-why">Save a line from a book in Bibliophile, and it will be written here.</p>';
  }
  const html = `<div class="dr-in"><div class="dr-face dr-front"><i class="dr-scene">${scene(t, x)}</i><i class="dr-light"></i><header><i class="dr-badge">${badge(t, x)}</i><span><b>${under(t, x)}</b>${t === 'goals' && dueOf(S, x) ? `<small>By ${short(dueOf(S, x))}</small>` : ''}</span></header><div class="dr-side">${turn}${edit}</div><div class="dr-ledge"><h3>${name}</h3><p class="dr-num"><b>${lineA}</b><span>${lineB}</span></p>${front ? `<div class="dr-chips">${front}</div>` : ''}</div></div><div class="dr-face dr-back"><header><span><b>${name}</b></span><div>${edit}${turn}</div></header><div class="dr-body">${back}</div></div></div>`, key = `${t}:${x.id}`;
  const focus = document.activeElement?.closest?.('.dr-big .new') && 1, same = el.dataset.key === key, top = $('.dr-body', el)?.scrollTop || 0; if (!same) { el.dataset.key = key; if (!turned) el.dataset.html = ''; }
  if (el.dataset.html !== html.length + html.slice(-9000)) { el.dataset.html = html.length + html.slice(-9000); el.innerHTML = html; $('.dr-body', el).scrollTop = focus ? 1e5 : top; if (focus) $('.new input', el).focus({ preventScroll: true }); if (!same && !calm() && fresh !== x.id) el.animate([{ opacity: .3, transform: 'translateX(26px) rotate(2deg)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.8,.25,1)' }); }
  el.className = `dr-big dr-${toneOf(t, x)} ${turned ? 'dr-turned' : ''} ${t === 'medals' && !x.soon ? 'dr-shiny' : ''}`; $('.dr-front', el).inert = turned; $('.dr-back', el).inert = !turned;
  if (fresh === x.id) { fresh = null; if (!calm()) $('.dr-in', el).animate([{ transform: 'translateY(-60px) rotateY(-540deg) scale(.8)' }, { transform: 'none' }], { duration: 1100, easing: 'cubic-bezier(.16,.9,.3,1)' }); }
}

/* The list under the fan */
function log(t) {
  const S = S_(), T = today(), f = sift[t], M = LOG[t]; setText($('.dr-log h2', root), M[0]); const nav = $('.dr-sift', root), nk = t + f; if (nav.dataset.k !== nk) { nav.dataset.k = nk; nav.innerHTML = M[1].map(([k, n]) => `<button data-sift="${k}" aria-pressed="${k === f}">${n}</button>`).join(''); }
  const w = x => f === 'all' || (f === 'done') === !!x; let rows, none;
  if (t === 'goals') { rows = allSteps(S, T, q).filter(s => w(s.was) && (f !== 'todo' || !s.goal.done)).map(s => [`<button class="tick" data-tick="${esc(`${s.goal.id}:${s.id}`)}" aria-pressed="${!!s.was}" ${s.ev ? 'disabled' : ''} aria-label="Done: ${esc(s.text)}">${icon('tick')}</button>`, s.goal.id, s.text, s.goal.title, s.was ? `Done ${short(s.was)}` : s.on ? cap(near(s.on, T)) : 'Any day', !!s.was, !s.was && s.on && s.on < T]); none = f === 'done' ? 'Steps you finish are kept here.' : 'No steps waiting.'; }
  if (t === 'wishes') { rows = wishes(S, q).filter(x => w(x.done)).map(x => [`<i class="dr-dot dr-${areaOf(x.area)[2]}">${badge(t, x)}</i>`, x.id, x.title, areaOf(x.area)[1], x.done ? `Done ${short(x.done)}` : x.goal ? 'A goal now' : x.cost ? rupees(x.cost) : wait(x), !!x.done]); none = f === 'done' ? 'What you’ve done moves here, with the day.' : 'Nothing on the list yet.'; }
  if (t === 'medals') { rows = list(t).filter(m => !m.soon && (f === 'all' || (f === 'bad' ? m.bad : !m.bad && (m.tier === f || f === 'goal' && m.tier === 'wish')))).sort((a, b) => b.at.localeCompare(a.at)).map(m => [`<i class="dr-dot dr-${toneOf(t, m)}">${icon(m.art)}</i>`, m.id, m.name, cap(m.say), stretch(m)]); none = f === 'all' ? 'No medals yet. This week’s are above.' : 'None of these yet.'; }
  const show = all ? rows : rows.slice(0, 6), html = show.map(([a, id, n, s, d, done, late]) => `<li class="${done ? 'done' : ''} ${late ? 'late' : ''}">${a}<button class="dr-row" data-row="${esc(id)}"><b>${esc(n)}</b><span>${esc(s)}</span><em>${esc(d)}</em></button></li>`).join('') || `<li class="dr-none">${q ? 'Nothing by that name.' : none}</li>`;
  const ol = $('.dr-rows', root); if (ol.dataset.h !== html) { ol.dataset.h = html; ol.innerHTML = html; } const m = $('[data-all]', root); m.hidden = rows.length <= 6; setText(m, all ? 'Show fewer' : `Show all ${rows.length}`);
}

/* Slide to finish. Dragging does it; so do two presses, for a tap or a keyboard. */
function wireSlide(el) {
  let armed = 0;
  const finish = () => { const t = tab(), x = get(t, pick[t]); if (!x) return; const solo = t === 'goals' || !x.goal, mid = t === 'goals' ? `goal:${x.id}` : x.goal ? `goal:${x.goal}` : `wish:${x.id}`; navigator.vibrate?.([10, 40, 20]); const back = commit(S => t === 'goals' ? finishGoal(S, x.id, today()) : doneWish(S, x.id, today())); turned = false; fresh = pick.medals = mid; sift.medals = 'all'; q = ''; $('.dr-find input', root).value = ''; location.hash = hashOf('medals'); toast(solo && t === 'goals' ? `${x.title}. You got there.` : `${x.title}. You did it.`, back); };
  on(el, 'pointerdown', '.dr-knob', (b, e) => {
    if (e.button) return; if (armed < 0) armed = 0; const box = b.parentNode, x0 = e.clientX, max = box.clientWidth - b.offsetWidth - 10; let x = 0; b.setPointerCapture(e.pointerId); box.classList.add('held');
    const move = ev => { x = Math.max(0, Math.min(max, ev.clientX - x0)); box.style.setProperty('--go', `${x}px`); }, end = () => { b.removeEventListener('pointermove', move); b.removeEventListener('pointerup', end); b.removeEventListener('pointercancel', end); box.classList.remove('held'); if (x > max * .86) { armed = -1; setTimeout(finish, calm() ? 0 : 120); } else { box.style.setProperty('--go', '0px'); if (x > 5) armed = -1; } };
    b.addEventListener('pointermove', move); b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
  });
  on(el, 'click', '.dr-knob', b => { if (armed < 0) { armed = 0; return; } if (Date.now() - armed < 5000 && b.dataset.on) return finish(); armed = Date.now(); b.dataset.on = 1; setText(b.previousElementSibling, 'Press once more'); b.setAttribute('aria-label', 'Press once more to finish'); });
}

/* Sheets */
function edit(k, id) {
  const goal = k === 'goals', x = id ? get(k, id) : (goal ? newGoal : newWish)(null), ev = x.ev && S_().events.find(e => e.id === x.ev); let pic = x.pic; const crop = { tall: viewOf(x, 'tall'), wide: viewOf(x, 'wide') };
  sheet(id ? 'Edit' : goal ? 'A new goal' : 'For the bucket list', `<form class="dr-form">${field(goal ? 'What I want' : 'What I want to do', `<input name="title" value="${esc(x.title)}" maxlength="90" autocomplete="off" required>`)}<fieldset class="dr-areas"><legend>Part of life</legend>${AREAS.map(([a, n, c]) => `<label><input type="radio" name="area" value="${a}" ${a === x.area ? 'checked' : ''}><span class="dr-${c}"><i>${badge(k, { area: a })}</i>${n}</span></label>`).join('')}</fieldset>
    ${goal ? `${id ? '' : field('First steps, one on each line', '<textarea name="steps" rows="4" placeholder="Small ones are best"></textarea>')}${ev ? `<p class="note">It counts down to ${esc(ev.title)}, ${short(ev.date)}, from your Calendar.</p>` : field('By when, if it has a day', `<input type="date" name="due" value="${x.due || ''}">`)}` : field('About how much, if I know', `<input name="cost" value="${x.cost ?? ''}" inputmode="numeric" maxlength="12" autocomplete="off" placeholder="₹">`)}<div class="dump">${field('Why', `<textarea name="why" rows="3" placeholder="A line for the days I forget">${esc(x.why)}</textarea>`)}</div>
    <fieldset><legend>Picture</legend><div class="tv-pick"><label class="btn">Use a picture<input type="file" accept="image/*"></label><button type="button" class="link" data-nopic>Go back to the drawing</button></div>${frames()}</fieldset><p class="err" role="alert"></p><footer>${id ? '<button type="button" class="btn quiet" data-del>Delete</button>' : '<span></span>'}<button class="btn main">${id ? 'Save' : 'Add it'}</button></footer></form>`, el => {
    const f = $('form', el), E = f.elements, err = $('.err', f), show = wireFrames($('.tv-frames', f), crop, () => pic, () => E.title.value.trim()), draw = () => { $('.tv-frames', f).hidden = $('[data-nopic]', f).hidden = !pic; if (pic) show(); }; draw(); if (!id) E.title.focus(); E.title.addEventListener('input', draw);
    $('.tv-pick [type=file]', f).onchange = async e => { try { pic = await shrink(e.target.files[0], 900); crop.tall = viewOf({}, 'tall'); err.textContent = ''; draw(); $('.tv-frames', f).scrollIntoView({ block: 'center' }); } catch { err.textContent = 'That file would not open. Try a JPG or PNG.'; } }; $('[data-nopic]', f).onclick = () => { pic = null; draw(); };
    f.onsubmit = e => { e.preventDefault(); const title = E.title.value.trim(), raw = goal ? '' : E.cost.value.replace(/[₹,\s]|rs\.?/gi, ''); if (!title) return; if (raw && !(+raw >= 0)) { err.textContent = 'Write the price as a number, like 25000.'; return E.cost.focus(); }
      const v = { title, area: E.area.value, why: E.why.value.trim(), pic, crop: pic ? crop : null, ...(goal ? ev ? {} : { due: E.due.value || null } : { cost: raw ? Math.round(+raw) : null }) }, nid = id || uid(), steps = goal && !id ? E.steps.value.split('\n').map(s => s.replace(/^\s*[-*•]\s*/, '').trim()).filter(Boolean).map(text => ({ id: uid(), text, by: null, done: null })) : null;
      pick[k] = nid; if (!id) { q = ''; $('.dr-find input', root).value = ''; turned = false; } const back = commit(S => { const y = S[k].find(y => y.id === nid); if (y) Object.assign(y, v); else S[k].push((goal ? newGoal : newWish)(nid, { ...v, ...(steps ? { steps } : {}) })); }); closeSheet(); toast(id ? 'Saved.' : goal ? `${title}. One step at a time.` : `${title} is on the list.`, back); };
    const d = $('[data-del]', f); if (d) d.onclick = () => { const back = commit(S => dropAim(S, k, id)); closeSheet(); toast(`${x.title} deleted.`, back); };
  });
}
function editStep(gid, sid) {
  const s = get('goals', gid).steps.find(s => s.id === sid), tied = s.task || s.ev;
  sheet('This step', `<form>${field('What', `<input name="text" value="${esc(s.text)}" maxlength="140" autocomplete="off" required>`)}${tied ? `<p class="note">${s.task ? 'It’s the same as the one on my list, so ticking either does both.' : 'It’s on my Calendar, and ticks itself once the day is over.'}</p>` : field('On, if it has a day', `<input type="date" name="by" value="${s.by || ''}">`) + '<p class="note">On that day it joins Today’s list. It shows on the Calendar too.</p>'}<div class="dr-moves"><button type="button" class="btn" data-by="-1">${icon('up')}Earlier</button><button type="button" class="btn" data-by="1">${icon('down')}Later</button></div><footer><button type="button" class="btn quiet" data-del>Delete</button><button class="btn main">Save</button></footer></form>`, el => {
    const f = $('form', el), of = S => S.goals.find(g => g.id === gid), ends = () => { const l = get('goals', gid).steps, i = l.findIndex(x => x.id === sid); $('[data-by="-1"]', f).disabled = i < 1; $('[data-by="1"]', f).disabled = i === l.length - 1; }; ends();
    f.onsubmit = e => { e.preventDefault(); const text = f.elements.text.value.trim(); if (!text) return; const back = commit(S => { const y = of(S).steps.find(x => x.id === sid); y.text = text; if (!tied) y.by = f.elements.by.value || null; }); closeSheet(); toast('Saved.', back); };
    on(f, 'click', '[data-by]', b => { commit(S => { const l = of(S).steps, i = l.findIndex(x => x.id === sid), j = i + +b.dataset.by; [l[i], l[j]] = [l[j], l[i]]; }); ends(); });
    $('[data-del]', f).onclick = () => { const back = commit(S => { const g = of(S); g.steps = g.steps.filter(x => x.id !== sid); }); closeSheet(); toast(`${s.text} is off the goal.`, back); };
  });
}
export function planTrip(id, then) {
  const x = get('wishes', id);
  sheet('When are we going?', `<form><div class="two">${field('Leave', `<input type="date" name="from" min="${today()}" value="${add(today(), 30)}" required>`)}${field('Come back', '<input type="date" name="until">')}</div><p class="note">It goes on the Calendar as a boarding pass, and counts the days on Today.</p><p class="err" role="alert"></p><footer><span></span><button class="btn main">Plan it</button></footer></form>`, el => {
    const f = $('form', el), E = f.elements; f.onsubmit = e => { e.preventDefault(); const a = E.from.value, b = E.until.value; if (b && b < a) return $('.err', f).textContent = 'You come back before you leave. Change one of them.'; const nid = uid(), back = commit(S => toTrip(S, id, nid, a, b, today())); closeSheet(); toast(`${x.title}, ${short(a)}. It’s on the Calendar.`, back); then?.(nid); };
  });
}

// Today: the medals I have won, small, newest first. Before the first one, the nearest ones on their way.
// Small medals, for Today and for Looking back
export const tiles = l => l.map(m => `<li><button data-medal="${esc(m.id)}" class="dr-${toneOf('medals', m)}" aria-label="${esc(m.name)}, ${m.soon ? figure('medals', m) : `${esc(m.say)}, ${stretch(m)}`}"><i>${scene('medals', m)}</i><b>${esc(m.name)}</b><small>${m.wait ? `From ${short(m.from)}` : m.soon ? figure('medals', m) : m.tier === 'week' ? short(m.at) : TIERS[m.tier][0]}</small></button></li>`).join('');
export function openMedal(id) { pick.medals = id; turned = false; q = ''; if (root) $('.dr-find input', root).value = ''; location.hash = hashOf('medals'); }
export const medalBox = {
  id: 'medals', name: 'Medals',
  html: () => `<header><h2>Medals</h2><a class="link" href="#dream/medals">See all</a></header><p class="none"></p><ul class="md"></ul>`,
  mount(el) { on(el, 'click', '[data-medal]', b => openMedal(b.dataset.medal)); },
  update(el) {
    const S = S_(), won = medals(S, today()), l = (won.length ? won : reach(S, today()).filter(m => m.can && (m.count || m.wait))).slice(0, 5), p = $('.none', el), ul = $('.md', el), key = l.map(m => m.id + m.count).join('|');
    setText(p, won.length ? `${many(won.length, 'medal')} won.` : l.length ? `None won yet. ${l.length > 1 ? 'These are on their way' : 'This one is on its way'}.` : 'None won yet. Five complete days in a week earn the first.');
    if (ul.dataset.key === key) return; ul.dataset.key = key; ul.innerHTML = tiles(l);
  },
};

export const page = {
  html: bar => `<header class="head"><h1 class="title"><b>Dream</b></h1><p class="sum big"></p><div class="side">${bar}</div></header>
    <div class="dr-shell night"><div class="dr-top"><nav class="dr-tabs" aria-label="Dream">${TABS.map(([k, n]) => `<a href="#${hashOf(k)}" data-tab="${k}">${n}</a>`).join('')}</nav><label class="dr-find">${icon('search')}<input type="search" placeholder="Find one" aria-label="Find a goal, a wish or a medal" autocomplete="off"></label><button class="btn" data-new>${icon('add')}<span></span></button></div>
    <div class="dr-grid"><section class="dr-hand"><header><h2></h2><div class="dr-flip"><button class="round" data-next="-1" aria-label="The card before">${icon('back')}</button><button class="round" data-next="1" aria-label="The next card">${icon('on')}</button></div></header><ul class="dr-fan"></ul></section><section class="dr-log"><header><h2></h2><div class="dr-sift" role="group" aria-label="Show"></div></header><ol class="dr-rows"></ol><button class="link" data-all></button></section><article class="dr-big"></article></div></div>`,
  mount(el) {
    root = el; const bigEl = $('.dr-big', el); new ResizeObserver(lay).observe($('.dr-fan', el)); wireSlide(bigEl);
    const choose = id => { const t = tab(); if (pick[t] !== id) turned = false; pick[t] = id; page.update(el); };
    on(el, 'click', '[data-next]', b => { const l = list(tab()), i = l.findIndex(x => x.id === pick[tab()]) + +b.dataset.next; if (l[i]) choose(l[i].id); }); on(el, 'click', '[data-pick]', b => choose(b.dataset.pick)); on(el, 'click', '[data-sift]', b => { sift[tab()] = b.dataset.sift; all = false; log(tab()); $('[aria-pressed=true]', $('.dr-sift', el)).focus(); }); on(el, 'click', '[data-all]', () => { all = !all; log(tab()); });
    on(el, 'click', '[data-row]', b => { choose(b.dataset.row); if (innerWidth < 900) bigEl.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }); });
    on(el, 'click', '[data-tick]', b => tickAim(b.dataset.tick)); on(el, 'click', '[data-step]', b => tickAim(`${pick.goals}:${b.dataset.step}`)); on(el, 'click', '[data-words]', b => editStep(pick.goals, b.dataset.words)); on(el, 'click', '[data-edit]', () => edit(tab(), pick[tab()])); on(el, 'click', '[data-new]', () => edit(tab() === 'wishes' ? 'wishes' : 'goals'));
    on(el, 'click', '[data-turn]', () => { turned = !turned; page.update(el); $(`${turned ? '.dr-back' : '.dr-front'} [data-turn]`, bigEl).focus({ preventScroll: true }); });
    on(el, 'click', '[data-make]', () => { const id = pick.wishes, w = get('wishes', id), nid = uid(), back = commit(S => toGoal(S, id, nid)); openAim(nid); toast(`${w.title} is a goal now. Write the first step.`, back); });
    on(el, 'click', '[data-goal]', () => openAim(get('wishes', pick.wishes).goal)); on(el, 'click', '[data-trip]', () => planTrip(pick.wishes));
    on(el, 'click', '[data-again]', () => { const t = tab(), x = get(t, pick[t]), back = commit(S => t === 'goals' ? finishGoal(S, x.id, today()) : doneWish(S, x.id, today())); toast(`${x.title} is open again.`, back); });
    bigEl.addEventListener('submit', e => { e.preventDefault(); const i = e.target.t, text = i.value.trim(); if (!text) return i.focus(); i.value = ''; commit(S => S.goals.find(g => g.id === pick.goals).steps.push({ id: uid(), text, by: null, done: null })); });
    $('.dr-find input', el).addEventListener('input', e => { q = e.target.value.trim(); page.update(el); });
    // Tilt the card and it catches the light. A finger can do it on a medal.
    const lean = e => { if (calm() || e.pointerType === 'touch' && !bigEl.classList.contains('dr-shiny') || e.target.closest('.dr-slide')) return; const r = bigEl.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, k = bigEl.classList.contains('dr-shiny') ? 16 : 5; bigEl.style.cssText = `--ry:${((x - .5) * k).toFixed(1)}deg;--rx:${((.5 - y) * k).toFixed(1)}deg;--gx:${Math.round(x * 100)}%;--gy:${Math.round(y * 100)}%`; };
    bigEl.addEventListener('pointermove', lean); for (const n of ['pointerleave', 'pointercancel', 'pointerup']) bigEl.addEventListener(n, e => { if (n !== 'pointerup' || e.pointerType === 'touch') bigEl.style.cssText = ''; });
  },
  update(el) {
    root = el; const S = S_(), t = tab(), l = list(t); if (was !== t) { was = t; all = false; if (!keep) turned = false; } keep = false; if (!l.some(x => x.id === pick[t])) { pick[t] = l[0]?.id || null; }
    const x = l.find(x => x.id === pick[t]) || null, live = S.goals.filter(g => !g.done).length, m = t === 'medals' ? l.filter(m => !m.soon && !m.bad).length : 0, bad = t === 'medals' ? l.filter(m => m.bad).length : 0;
    setText($('.sum.big', el), t === 'goals' ? live ? `${many(live, 'goal')} under way.` : 'A clear map.' : t === 'wishes' ? (n => n ? `${many(n, 'thing')} to do someday.` : 'Nothing on the list yet.')(S.wishes.filter(w => !w.done).length) : `${m ? `${many(m, 'medal')} so far` : 'None earned yet'}${bad ? `, and ${bad} negative` : ''}.`);
    for (const a of $$('.dr-tabs a', el)) a.dataset.tab === t ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); $('.dr-top [data-new]', el).hidden = t === 'medals'; setText($('.dr-top [data-new] span', el), t === 'wishes' ? 'Add a wish' : 'Add a goal'); $('.dr-shell', el).dataset.t = t;
    setText($('.dr-hand h2', el), { goals: 'My goals', wishes: 'Bucket list', medals: 'My collection' }[t]); $('.dr-hand', el).hidden = !l.length; $('.dr-log', el).hidden = !(t === 'goals' ? S.goals.length : t === 'wishes' ? S.wishes.length : 1); $('.dr-grid', el).classList.toggle('dr-bare', !l.length && $('.dr-log', el).hidden);
    const at = l.indexOf(x); $('.dr-flip', el).hidden = l.length < 2; $('[data-next="-1"]', el).disabled = at < 1; $('[data-next="1"]', el).disabled = at === l.length - 1;
    fan(t, l); big(t, x); log(t);
  },
};
