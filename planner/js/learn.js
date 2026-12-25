// The Learning page: a path of cards joined by a dotted line, days to learn beside it, and a page for each thing.
import { store, commit, tidy, today, uid } from './store.js';
import { SHELVES, KINDS, kindOf, shelfName, newTopic, newStudy, onPath, totals, partsOf, mainOne, setState, tickPart, running, minutes, pause, play, place, nudge, studyName, comingUp, daysFor, dropTopic, webLink } from './study.js';
import { newBook } from './shelf.js';
import { openBook } from './library.js';
import { add, short, near, weekday, clock, hours, hhmm, fromHhmm } from './dates.js';
import { icon, svg } from './ink.js';
import { shrink } from './month.js';
import { $, $$, esc, on, calm, toast, hideToast, sheet, closeSheet, seg, field, toggle, keyed, setText, sortable } from './ui.js';
const TONE = { course: 'straw', work: 'mist', history: 'clay' }, SICON = { course: 'learn', work: 'skill', history: 'history' };
export const KICON = { lesson: 'notebook', practice: 'edit', test: 'test', talk: 'talk' };
const MODES = [['path', 'path', 'The path'], ['list', 'more', 'A list'], ['certs', 'ribbon', 'Certificates']];
let root = null, shelf = '', mode = 'path', q = '', all = false, drag = null, quiet = false, dirty = null, noteT;
const S_ = () => store.S, get = id => S_().learn.find(x => x.id === id), cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const openId = () => { const [v, id] = location.hash.slice(1).split('/'); return v === 'learn' && id && get(decodeURIComponent(id)) ? decodeURIComponent(id) : null; };
export const openTopic = id => { location.hash = `learn/${encodeURIComponent(id)}`; };
const change = (id, fn) => commit(S => fn(S.learn.find(x => x.id === id), S));
const span = m => m < 60 ? `${m} min` : hours(m);
const nearDay = d => { const w = near(d, today()), s = short(d); return w === s ? s : `${w}, ${s}`; };
const secs = x => Math.max(0, Math.floor((Date.now() - x.run) / 1000)), tickTock = x => { const s = secs(x), h = Math.floor(s / 3600), two = n => String(n).padStart(2, '0'); return `${h ? `${h}:` : ''}${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`; };

// Books, tea and a lantern
const still = () => svg(230, 132, `<path class="hair" d="M4 122q60-3 112-1t110-1"/><g class="ln-lit"><path class="ln-glow" d="M176 58q14 0 15 24t-6 38h-20q-8-14-6-38t17-24z"/><path d="M162 120h28M165 113h22M163 66h26M168 58q8-8 16 0M165 62q-5-32 11-32t11 32M173 30q0-6 3-6t3 6"/><path d="M164 66q-5 24 1 47M188 66q5 24-1 47"/><path class="hair" d="M170 68q-2 22 0 44M182 68q2 22 0 44"/><path class="ln-flame" d="M176 84q6 8 4 13-1 4-4 4t-4-4q-2-5 4-13z"/></g><g><path class="paper" d="M20 106h84q3 7 0 15H20q-7-7 0-15z"/><path class="paper" d="M28 91h74q-5 7 0 15H28q-6-8 0-15z"/><path class="paper" d="M22 77l72-3q6 7 1 15l-71 2q-7-7-2-14z"/><path class="hair" d="M30 113h70M36 98h60M32 84l58-2M84 106v15M40 91v15"/></g><g><path class="paper" d="M46 52h30q0 21-9 21H55q-9 0-9-21z"/><path d="M76 56q10-1 8 7-2 6-11 6M42 75q19 3 38 0"/><path class="hair steam" d="M55 45q-4-5 0-10t0-10M66 45q-4-5 0-10t0-10"/></g>`, 'ln-still');

/* The cards */
const chip = x => { const p = partsOf(x); return x.state === 'done' ? `Done${x.ended ? ` ${short(x.ended)}` : ''}` : x.state === 'now' ? p.all ? `${p.done} of ${p.all} done` : 'Learning now' : x.due ? `By ${short(x.due)}` : 'To come'; };
const tickBtn = (id, act, onIt, say) => `<button class="tick" ${act} data-id="${esc(id)}" aria-pressed="${!!onIt}" aria-label="${esc(say)}">${icon('tick')}</button>`;
function face(x, main) {
  const badge = `<i class="ln-badge">${icon(x.state === 'done' ? 'tick' : SICON[x.shelf])}</i>`, words = `<button class="ln-words" data-open><b>${esc(x.title)}</b>${x.about ? `<span>${esc(x.about)}</span>` : ''}</button>`, p = partsOf(x);
  if (!main) return `${badge}${words}<div class="ln-foot"><span class="ln-chip">${chip(x)}</span><span class="ln-acts">${x.state === 'done' ? '' : `<button class="round" data-plan aria-label="Plan a day for ${esc(x.title)}">${icon('calendar')}</button>`}${tickBtn(x.id, 'data-done', x.state === 'done', `Finished ${x.title}`)}</span></div>`;
  return `${badge}<div class="ln-hero">${words}<button class="ln-play" data-play aria-label="${x.run ? 'Stop the clock' : `Start learning ${esc(x.title)}`}"><svg class="ink" viewBox="0 0 96 96" aria-hidden="true"><path d="M50 5Q92 8 91 49 88 91 47 91 6 88 6 47 9 7 53 7"/></svg>${icon(x.run ? 'pause' : 'play')}</button></div>
    ${x.state === 'now' ? `<div class="ln-step">${p.next ? `${tickBtn(p.next.id, 'data-part', false, `Done: ${p.next.text}`)}<span><small>Next</small>${esc(p.next.text)}</span>` : `${tickBtn(x.id, 'data-done', false, `Finished ${x.title}`)}<span>${p.all ? 'That was the last step. All finished?' : 'Tick this when it’s finished'}</span>`}</div>` : ''}
    <div class="ln-foot"><span class="ln-chip" data-clock></span><span class="ln-chip ln-soft">${x.state === 'now' ? p.all ? `${p.left} of ${p.all} left` : 'Learning now' : 'First up'}</span><span class="ln-acts"><button class="round" data-plan aria-label="Plan a day for ${esc(x.title)}">${icon('calendar')}</button></span></div>`;
}
const clockText = x => x.run ? `Learning ${tickTock(x)}` : minutes(x) ? `${span(minutes(x))} so far` : 'Press play to begin';
const beat = () => { if (!S_()) return; for (const c of $$('[data-clock]')) { if (!c.offsetParent) continue; const x = get(c.closest('[data-k]').dataset.k); if (x) setText(c, clockText(x)); } };
setInterval(beat, 1000);

const wide = () => $('.ln-stage', root).clientWidth >= 540 && mode === 'path';
// Two uneven columns. The next card always goes to the shorter side, a little lower than the one before it, so the order reads down the dotted line.
function lay(ids) {
  const st = $('.ln-stage', root); if (!st || st.hidden) return; const ol = $('.ln-path', st), wire = $('.ln-wire', st), end = $('.ln-end', st), stats = $('.ln-stats', st), two = wide(); st.classList.toggle('ln-two', two);
  const els = (ids || [...ol.children].map(c => c.dataset.k)).map(k => $(`[data-k="${CSS.escape(k)}"]`, ol)).filter(Boolean); wire.toggleAttribute('hidden', !two || !els.length);
  if (!two) { for (const c of els) c.style.cssText = ''; ol.style.height = ''; end.style.cssText = ''; return; }
  const W = st.clientWidth, gut = Math.min(84, W * .11), w = (W - gut) / 2, y = [6, stats.offsetHeight + 30], mids = []; let last = -80;
  for (const c of els) if (c !== drag?.el) c.style.width = `${w}px`;
  els.forEach((c, i) => { const s = y[0] <= y[1] ? 0 : 1, top = Math.max(y[s], last + 46), h = c.offsetHeight; last = top; y[s] = top + h + 26; mids.push([s, top + h / 2, c]); if (c !== drag?.el) { c.style.left = `${s * (w + gut)}px`; c.style.top = `${top}px`; } });
  const low = y[0] <= y[1] ? 0 : 1, gap = Math.abs(y[0] - y[1]), H = Math.max(y[0], y[1], 0) + (gap < 150 && els.length ? 120 : 0); end.style.cssText = `left:${low * (w + gut) + w / 2 - 105}px;top:${Math.max(y[low] + 6, H - 150)}px`; ol.style.height = `${H}px`;
  const mx = W / 2, ys = mids.map(m => m[1]), a = Math.min(...ys), b = Math.max(...ys), at = mids.findLastIndex(([, , c]) => c.classList.contains('ln-done')), far = at < 0 ? a : Math.max(...ys.slice(0, at + 1)), r = 12;
  const arm = ([s, y]) => { const x = s ? w + gut : w, d = s ? 1 : -1; return y === b && els.length > 1 ? `M${x} ${y}H${mx + d * r}Q${mx} ${y} ${mx} ${y - r}` : y === a && els.length > 1 ? `M${x} ${y}H${mx + d * r}Q${mx} ${y} ${mx} ${y + r}` : `M${x} ${y}H${mx}`; };
  wire.setAttribute('viewBox', `0 0 ${W} ${H}`); wire.style.height = `${H}px`;
  wire.innerHTML = els.length < 2 ? '' : `<path class="ln-ahead" d="M${mx} ${Math.max(a + r, Math.min(far, b - r))}V${b - r}${mids.slice(at + 1).map(arm).join('')}"/>${at < 0 ? '' : `<path class="ln-been" d="M${mx} ${a + r}V${Math.min(far, b - r)}${mids.slice(0, at + 1).map(arm).join('')}"/>`}${mids.map(([s, y], i) => `<circle class="${i <= at ? 'ln-been' : 'ln-ahead'}" cx="${s ? w + gut : w}" cy="${y}" r="4.500"/>`).join('')}`;
}

/* Picking a card up: a mouse moves it at once, a finger holds first. Drop it on the path to change the order, or beside it to plan a day. */
function lift(card, e) {
  const x0 = e.clientX, y0 = e.clientY, touch = e.pointerType === 'touch'; let hold, up = false, ids = [...card.parentNode.children].map(c => c.dataset.k), was = ids.join(), over = null; const id = card.dataset.k, slot = $('.ln-slot', root);
  const begin = () => { const r = card.getBoundingClientRect(); up = true; drag = { el: card }; Object.assign(card.style, { position: 'fixed', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px` }); card.classList.add('ln-held'); root.classList.add('ln-dragging'); navigator.vibrate?.(8); };
  const move = ev => {
    if (!up) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return; if (touch) return stop(); begin(); }
    card.style.transform = `translate(${ev.clientX - x0}px, ${ev.clientY - y0}px) rotate(4deg)`; if (ev.clientY > innerHeight - 70) scrollBy(0, 14); else if (ev.clientY < 70) scrollBy(0, -14);
    const under = document.elementsFromPoint(ev.clientX, ev.clientY), s = under.some(u => u.closest?.('.ln-days')); if (s !== over) { over = s; slot.classList.toggle('ln-over', s); } if (s) return;
    const on = under.map(u => u.closest?.('.ln-card')).find(c => c && c !== card && c.parentNode === card.parentNode); if (!on) { drag.on = null; return; } if (drag.on === on) return; drag.on = on;
    const i = ids.indexOf(id), j = ids.indexOf(on.dataset.k); ids.splice(i, 1); ids.splice(j, 0, id); if (wide()) lay(ids); else { const b = ids[ids.indexOf(id) + 1]; card.parentNode.insertBefore(card, b ? $(`[data-k="${CSS.escape(b)}"]`, card.parentNode) : null); }
  };
  const stop = () => { clearTimeout(hold); removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', cancel); };
  const settle = () => { drag = null; card.classList.remove('ln-held'); root.classList.remove('ln-dragging'); slot.classList.remove('ln-over'); card.style.cssText = ''; quiet = true; setTimeout(() => quiet = false, 60); };
  const end = () => { stop(); if (!up) return; settle(); if (over) { page.update(root); return editStudy(null, { topic: id }); } if (ids.join() === was) return page.update(root); const next = ids[ids.indexOf(id) + 1], back = commit(S => place(S, id, next)); toast(`${get(id).title} moved.`, back); };
  const cancel = () => { stop(); if (up) { settle(); page.update(root); } };
  if (touch) hold = setTimeout(begin, 300); addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', cancel);
}

/* Things to press, the same on the path and on a thing's own page */
function finish(id) {
  const x = get(id), was = x.state === 'done', back = change(id, (x, S) => { if (x.run) pause(x, Date.now(), today()); setState(S, x, was ? 'now' : 'done', today()); });
  toast(was ? `${x.title} is open again.` : `${x.title} is finished. Well done.`, back);
}
function run(id) {
  const x = get(id); if (!x.run) { commit(S => play(S, S.learn.find(y => y.id === id), Date.now(), today())); return; }
  let min; const long = (Date.now() - x.run) / 6e4 > 180, back = change(id, x => { min = pause(x, Date.now(), today()); }); toast(!min ? 'Less than a minute, so it isn’t counted.' : long ? 'The clock ran on, so three hours are counted.' : `${span(min)} of learning kept.`, min ? back : null);
}
function part(id, pid) { let p; const back = change(id, (x, S) => { p = tickPart(S, x, pid, today()); }); toast(p.done ? `${p.text}. Done.` : `${p.text} is back.`, back); }
export function tickStudy(id) { let s; const back = commit(S => { s = S.study.find(x => x.id === id); s.done = s.done ? null : today(); }); toast(s.done ? `${studyName(S_(), s)}. Done.` : `${studyName(S_(), s)} is back.`, back); }

/* Sheets */
export function editTopic(id, seed = {}) {
  const x = id ? get(id) : newTopic(null, { shelf: shelf || 'course', ...seed });
  sheet(id ? 'Edit' : 'Something to learn', `<form>${field('What', `<input name="title" value="${esc(x.title)}" autocomplete="off" required>`)}${field('In a line', `<input name="about" value="${esc(x.about)}" placeholder="What it is about" autocomplete="off">`)}${seg('shelf', SHELVES, x.shelf)}${seg('state', [['next', 'To come'], ['now', 'Learning now'], ['done', 'Done']], x.state)}
    ${field('Steps, one on each line', `<textarea name="parts" rows="5" placeholder="Paste the course’s chapters here, or write your own">${esc(x.parts.map(p => p.text).join('\n'))}</textarea>`)}<div class="two">${field('Where', `<input name="where" value="${esc(x.where)}" placeholder="YouTube, a class, a book" autocomplete="off">`)}${field('Finish by', `<input type="date" name="due" value="${x.due || ''}">`)}</div>${field('Link', `<input name="link" value="${esc(x.link)}" inputmode="url" autocapitalize="off" autocomplete="off">`)}<p class="err" role="alert"></p>
    <footer>${id ? '<button type="button" class="btn quiet" data-del>Delete</button>' : '<span></span>'}<button class="btn main">Save</button></footer></form>`, el => {
    const f = $('form', el), F = f.elements; if (!id) F.title.focus();
    f.onsubmit = e => { e.preventDefault(); const title = F.title.value.trim(), link = F.link.value.trim(), url = link && webLink(link); if (!title) return; if (link && !url) return $('.err', f).textContent = 'That link doesn’t look right. Copy it again from the address bar.';
      const lines = F.parts.value.split('\n').map(s => s.replace(/^\s*[-*•]\s*/, '').trim()).filter(Boolean), nid = id || uid(), state = F.state.value;
      const back = commit(S => { let y = S.learn.find(y => y.id === nid); if (!y) S.learn.push(y = newTopic(nid)); const old = [...y.parts]; Object.assign(y, { title, about: F.about.value.trim(), shelf: F.shelf.value, where: F.where.value.trim(), due: F.due.value || null, link: url || '' }); y.parts = lines.map(text => { const i = old.findIndex(p => p.text === text); return i < 0 ? { id: uid(), text, done: null } : old.splice(i, 1)[0]; }); if (y.state !== state) { if (state !== 'now' && y.run) pause(y, Date.now(), today()); setState(S, y, state, today()); } });
      closeSheet(); if (shelf && shelf !== F.shelf.value) shelf = ''; page.update(root); toast(id ? `${title} saved.` : `${title} is on the path.`, back); };
    const d = $('[data-del]', f); if (d) d.onclick = () => { closeSheet(); location.hash = 'learn'; const back = commit(S => dropTopic(S, id)); toast(`${x.title} deleted.`, back); };
  });
}
export function editStudy(id, seed = {}) {
  const S = S_(), s = id ? S.study.find(x => x.id === id) : newStudy(null, { date: add(today(), 1), ...seed }), list = S.learn.filter(x => x.state !== 'done' || x.id === s.topic);
  sheet(id ? 'Edit this day' : 'Plan a day', `<form>${seg('kind', KINDS, s.kind)}${list.length ? field('For', `<select name="topic"><option value="">Nothing on the path</option>${list.map(x => `<option value="${esc(x.id)}" ${x.id === s.topic ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select>`) : ''}${field('What', `<input name="text" value="${esc(s.text)}" placeholder="Chapter 3, or leave it empty" autocomplete="off">`)}<div class="two">${field('Day', `<input type="date" name="date" value="${s.date}" required>`)}${field('Time, if it has one', `<input type="time" name="start" value="${s.start == null ? '' : hhmm(s.start)}">`)}</div><div data-score>${field('How it went', `<input name="score" value="${esc(s.score)}" placeholder="42 out of 50" autocomplete="off">`)}</div>${id ? toggle('done', 'Done', !!s.done) : ''}<p class="err" role="alert"></p>
    <footer>${id ? '<button type="button" class="btn quiet" data-del>Delete</button>' : '<span></span>'}<button class="btn main">Save</button></footer></form>`, el => {
    const f = $('form', el), F = f.elements, show = () => { $('[data-score]', f).hidden = F.kind.value !== 'test'; }; f.addEventListener('change', show); show();
    f.onsubmit = e => { e.preventDefault(); const v = { kind: F.kind.value, topic: F.topic?.value || null, text: F.text.value.trim(), date: F.date.value, start: F.start.value ? fromHhmm(F.start.value) : null, score: F.score.value.trim() }; if (!v.topic && !v.text) { $('.err', f).textContent = 'Write what it is, so you know later.'; return F.text.focus(); }
      const back = commit(S => { const y = S.study.find(y => y.id === id); if (y) Object.assign(y, v, { done: F.done.checked ? y.done || today() : null }); else S.study.push(newStudy(uid(), v)); }); closeSheet(); toast(id ? 'Saved.' : `${kindOf(v.kind)[1]} on ${nearDay(v.date)}. It’s on the Calendar too.`.replace(/ on (today|tomorrow|yesterday)/, ' $1'), back); };
    const d = $('[data-del]', f); if (d) d.onclick = () => { closeSheet(); const back = commit(S => S.study = S.study.filter(x => x.id !== id)); toast('Taken off.', back); };
  });
}

/* One thing's own page */
const dayRow = s => `<li class="task ${s.done ? 'done' : ''} ${!s.done && s.date < today() ? 'late' : ''}">${tickBtn(s.id, 'data-study', s.done, `Done: ${studyName(S_(), s)}`)}<button class="txt" data-day="${esc(s.id)}"><span>${esc(s.text || kindOf(s.kind)[1])}</span><small>${cap([s.text && kindOf(s.kind)[1], nearDay(s.date), s.start != null && clock(s.start)].filter(Boolean).join(', '))}</small></button>${s.score ? `<em>${esc(s.score)}</em>` : ''}</li>`;
function draw(el, id) {
  const S = S_(), x = get(id), T = today(), p = partsOf(x), days = daysFor(S, id), books = x.books.map(b => S.books.find(y => y.id === b)).filter(Boolean), P = $('.ln-page', el);
  if (P.dataset.k !== id) { P.dataset.k = id; P.innerHTML = `<div class="ln-bar"><a class="btn" href="#learn">${icon('back')}Learning</a><span></span><button class="round" data-by="-1" aria-label="Earlier on the path">${icon('up')}</button><button class="round" data-by="1" aria-label="Later on the path">${icon('down')}</button><button class="btn" data-edit>${icon('edit')}Edit</button><button class="btn" data-done></button></div><section class="ln-band"><div><p class="ln-where"></p><h1></h1><p class="ln-about"></p><div class="ln-line"><button class="btn" data-play></button><a class="btn" target="_blank" rel="noopener noreferrer">Open the course</a></div></div><div class="ln-far"><b></b><span></span><ol aria-hidden="true"></ol></div></section>
    <div class="ln-cols"><div><section class="box"><header><h2>Steps</h2></header><p class="none">Nothing here yet. Add the first step, or paste a whole list under Edit.</p><ol class="tasks ln-parts"></ol><form class="new"><button class="tick" aria-label="Add a step">${icon('add')}</button><input name="t" placeholder="Add a step" autocomplete="off" enterkeyhint="done" aria-label="Add a step"></form></section><section class="box ln-notes"><header><h2>Notes</h2></header><textarea rows="7" placeholder="What I want to remember" aria-label="Notes"></textarea></section></div>
    <div><section class="box flat"><header><h2>What’s coming</h2><button class="link" data-plan>Plan a day</button></header><p class="none">No days planned. Pick one and it goes on your Calendar.</p><ul class="tasks ln-coming"></ul></section><section class="box flat"><header><h2>Tests</h2><button class="link" data-test>Add a test</button></header><p class="none">No tests for this one.</p><ul class="tasks ln-tests"></ul></section><section class="box flat ln-books"><header><h2>Books</h2></header><ul></ul><form class="new"><button class="tick" aria-label="Add a book">${icon('add')}</button><input name="b" list="ln-shelf" placeholder="Add a book" autocomplete="off" enterkeyhint="done" aria-label="Add a book"><datalist id="ln-shelf"></datalist></form></section><section class="box flat ln-cert"><header><h2>Certificate</h2></header><figure></figure><label class="btn k-pic">${icon('image')}<span></span><input type="file" accept="image/*"></label><button class="link" data-uncert>Take it out</button></section></div></div>`; }
  const band = $('.ln-band', P); band.className = `ln-band ln-${TONE[x.shelf]}`; setText($('.ln-where', P), [shelfName(x.shelf), x.where].filter(Boolean).join(', ')); setText($('h1', P), x.title); setText($('.ln-about', P), x.about); $('.ln-about', P).hidden = !x.about;
  const go = $('[data-play]', P), gk = x.run ? 'run' : 'still'; go.hidden = x.state === 'done'; if (go.dataset.s !== gk) { go.dataset.s = gk; go.innerHTML = `${icon(x.run ? 'pause' : 'play')}<span></span>`; } go.classList.toggle('main', !x.run); setText($('span', go), x.run ? `Stop, ${tickTock(x)}` : 'Start learning');
  const a = $('.ln-line a', P); a.hidden = !webLink(x.link); if (!a.hidden) a.href = webLink(x.link); setText(a, x.shelf === 'course' ? 'Open the course' : 'Open the link');
  setText($('.ln-far b', P), p.all ? `${p.done}/${p.all}` : minutes(x) ? span(minutes(x)) : x.state === 'done' ? 'Done' : x.state === 'now' ? 'Now' : 'To come');
  setText($('.ln-far span', P), [p.all && (p.left ? `${p.left} ${p.left === 1 ? 'step' : 'steps'} left` : 'Every step done'), p.all && minutes(x) && `${span(minutes(x))} so far`, x.state === 'done' ? x.ended && `finished ${short(x.ended)}` : x.due && `finish by ${short(x.due)}`].filter(Boolean).join(', '));
  $('.ln-far ol', P).innerHTML = x.parts.slice(0, 40).map(p => `<li class="${p.done ? 'ln-got' : ''}"></li>`).join('');
  const done = $('.ln-bar [data-done]', P); done.innerHTML = x.state === 'done' ? 'Not finished yet' : `${icon('tick')}Finished`; const l = onPath(S).map(y => y.id), i = l.indexOf(id); $('[data-by="-1"]', P).disabled = i < 1; $('[data-by="1"]', P).disabled = i === l.length - 1;
  keyed($('.ln-parts', P), x.parts, y => y.id, () => `<li class="task"><button class="tick" data-part>${icon('tick')}</button><input class="ln-text" autocomplete="off" enterkeyhint="done"><button class="grip" tabindex="-1" aria-hidden="true">${icon('grip')}</button></li>`, (li, y) => { li.classList.toggle('done', !!y.done); const t = $('.tick', li), f = $('.ln-text', li); t.dataset.id = y.id; t.setAttribute('aria-pressed', !!y.done); t.setAttribute('aria-label', `Done: ${y.text}`); f.setAttribute('aria-label', `Step: ${y.text}`); if (f !== document.activeElement) f.value = y.text; });
  const nones = $$('.none', P), tests = days.filter(s => s.kind === 'test'), rest = days.filter(s => s.kind !== 'test' && (!s.done || s.date >= T)); nones[0].hidden = p.all > 0; nones[1].hidden = rest.length > 0; nones[2].hidden = tests.length > 0; $('.ln-coming', P).innerHTML = rest.map(dayRow).join(''); $('.ln-tests', P).innerHTML = tests.map(dayRow).join('');
  const n = $('.ln-notes textarea', P); if (n !== document.activeElement || n.dataset.k !== id) { n.dataset.k = id; n.value = x.notes; }
  $('.ln-books ul', P).innerHTML = books.map(b => `<li><button data-book="${esc(b.id)}">${icon('library')}<span><b>${esc(b.title)}</b><small>${esc(cap([b.by && `By ${b.by}`, { now: 'reading', next: 'on the bucket list', done: 'read' }[b.state]].filter(Boolean).join(', ')))}</small></span></button><button class="link" data-unbook="${esc(b.id)}" aria-label="Take ${esc(b.title)} off this page">Take off</button></li>`).join(''); $('#ln-shelf', P).innerHTML = S.books.filter(b => !x.books.includes(b.id)).map(b => `<option value="${esc(b.title)}">`).join('');
  const fig = $('.ln-cert figure', P); fig.hidden = !x.cert; if (x.cert && fig.dataset.p !== x.cert.slice(-40)) { fig.dataset.p = x.cert.slice(-40); fig.innerHTML = `<img src="${esc(x.cert)}" alt="Certificate for ${esc(x.title)}">`; } setText($('.ln-cert label span', P), x.cert ? 'Change the picture' : 'Add a picture of it'); $('[data-uncert]', P).hidden = !x.cert;
}

// Today: what I am learning now, what comes after it, and the next days I set aside.
export const learnBox = {
  id: 'learning', name: 'Learning',
  html: () => `<header><h2>Learning</h2><a class="link" href="#learn">Open</a></header><p class="none"></p><div class="lt"><div class="lt-main"></div><section class="lt-next"><h3>After that</h3><ol></ol></section><section class="lt-days"><h3>Learning days</h3><ul></ul><button class="link" data-plan>Plan a day</button></section></div><button class="btn" data-new>${icon('add')}Add something to learn</button>`,
  mount(el) {
    const card = b => b.closest('[data-k]')?.dataset.k || mainOne(onPath(S_()))?.id;
    on(el, 'click', '[data-open]', b => openTopic(card(b))); on(el, 'click', '[data-play]', b => run(card(b))); on(el, 'click', '[data-part]', b => part(card(b), b.dataset.id)); on(el, 'click', '[data-done]', b => finish(card(b)));
    on(el, 'click', '[data-plan]', b => editStudy(null, { topic: card(b) })); on(el, 'click', '[data-new]', () => editTopic(null)); on(el, 'click', '[data-study]', b => tickStudy(b.dataset.id)); on(el, 'click', '[data-day]', b => editStudy(b.dataset.day));
  },
  update(el) {
    const S = S_(), T = today(), l = onPath(S), x = mainOne(l), open = l.filter(y => y.state !== 'done'), done = l.length - open.length, next = open.filter(y => y !== x), days = comingUp(S, T).slice(0, 2), M = $('.lt-main', el);
    setText($('.none', el), !l.length ? 'Nothing on your path yet.' : !open.length ? 'Everything on your path is finished.' : `${open.length} to learn${done ? `, ${done} finished` : ''}.`); $('.lt', el).hidden = !x; $(':scope > [data-new]', el).hidden = !!x; if (!x) return;
    const k = JSON.stringify([x.id, x.title, x.about, x.shelf, x.state, x.parts, !!x.run]); if (M.dataset.s !== k) { const at = $$('button', M).indexOf(document.activeElement); M.dataset.s = k; M.dataset.k = x.id; M.className = `lt-main ln-card ln-main ln-${TONE[x.shelf]}`; M.innerHTML = face(x, true); if (at >= 0) $$('button', M)[at]?.focus({ preventScroll: true }); }
    $('.lt-next', el).hidden = !next.length; $('.lt-next ol', el).innerHTML = next.slice(0, 3).map(y => `<li data-k="${esc(y.id)}"><button data-open>${icon(SICON[y.shelf])}<span><b>${esc(y.title)}</b><small>${y.state === 'now' ? chip(y) : y.due ? `By ${short(y.due)}` : shelfName(y.shelf)}</small></span></button></li>`).join('') + (next.length > 3 ? `<li class="lt-more">${next.length - 3} more on the path</li>` : '');
    $('.lt-days ul', el).innerHTML = days.map(s => `<li>${tickBtn(s.id, 'data-study', s.done, `Done: ${studyName(S, s)}`)}<button data-day="${esc(s.id)}"><b>${esc(studyName(S, s))}</b><small>${kindOf(s.kind)[1]}, ${nearDay(s.date)}${s.start != null ? `, ${clock(s.start)}` : ''}</small></button></li>`).join('') || '<li class="lt-more">No days set aside yet.</li>'; beat();
  },
};

export const page = {
  html: bar => `<header class="head"><h1 class="title"><b>Learning</b></h1><p class="sum big"></p><div class="side">${bar}</div></header>
    <section class="ln-board" aria-label="My learning"><div class="ln-top" role="group" aria-label="Show">${[['', 'Everything', 'path'], ...SHELVES.map(([k, l]) => [k, l, SICON[k]])].map(([k, l, i]) => `<button data-shelf="${k}">${icon(i)}<span>${l}</span></button>`).join('')}</div>
    <div class="ln-in"><div class="ln-body"><div class="ln-modes" role="group" aria-label="See it as">${MODES.map(([k, i, l]) => `<button data-mode="${k}" aria-label="${l}" title="${l}">${icon(i)}</button>`).join('')}</div><div class="ln-mid"><div class="ln-over-path"><h2></h2><label class="ln-find">${icon('search')}<input type="search" placeholder="Search" aria-label="Search what I’m learning" autocomplete="off"></label></div>
    <div class="ln-stage"><svg class="ln-wire" aria-hidden="true"></svg><dl class="ln-stats"><div class="ln-mist"><dd></dd><dt>In all</dt></div><div class="ln-sage"><dd></dd><dt>Done</dt></div><div class="ln-dash"><dd></dd><dt>To come</dt></div></dl><ol class="ln-path"></ol><div class="ln-end">${still()}</div></div><ul class="ln-certs"></ul><div class="ln-none"><p></p><button class="btn main" data-new>${icon('add')}<span></span></button></div></div></div>
    <aside class="ln-days" aria-labelledby="ln-d"><h2 id="ln-d">Learning days</h2><ul></ul><button class="link" data-all></button><button class="ln-slot" data-slot>${icon('add')}<span></span></button></aside></div>
    <div class="ln-tools" role="group" aria-label="Add">${KINDS.map(([k, l, c]) => `<button data-kind="${k}" class="ln-${c}"><i>${icon(KICON[k])}</i>${l}</button>`).join('')}<button data-new><i>${icon('add')}</i>Topic</button></div></section><section class="ln-page" hidden></section>`,
  mount(el) {
    root = el; const st = $('.ln-stage', el), P = $('.ln-page', el); new ResizeObserver(() => !drag && lay()).observe(st); document.fonts?.ready.then(() => lay());
    el.addEventListener('click', e => { if (quiet) { e.stopPropagation(); e.preventDefault(); } }, true);
    on(el, 'click', '[data-shelf]', b => { shelf = b.dataset.shelf; page.update(el); }); on(el, 'click', '[data-mode]', b => { mode = b.dataset.mode; page.update(el); }); $('.ln-find input', el).oninput = e => { q = e.target.value; page.update(el); };
    const card = b => b.closest('.ln-card')?.dataset.k || openId();
    on(el, 'click', '[data-open]', b => openTopic(card(b))); on(el, 'click', '[data-plan]', b => editStudy(null, { topic: card(b) })); on(el, 'click', '[data-test]', b => editStudy(null, { topic: card(b), kind: 'test' })); on(el, 'click', '[data-done]', b => finish(card(b))); on(el, 'click', '[data-part]', b => part(card(b), b.dataset.id)); on(el, 'click', '[data-play]', b => run(card(b)));
    on(el, 'click', '[data-kind]', b => editStudy(null, { kind: b.dataset.kind, topic: mainOne(onPath(S_(), shelf))?.id })); on(el, 'click', '[data-new]', () => editTopic(null)); on(el, 'click', '[data-slot]', () => editStudy(null, { topic: mainOne(onPath(S_(), shelf))?.id })); on(el, 'click', '[data-all]', () => { all = !all; page.update(el); });
    on(el, 'click', '[data-study]', b => tickStudy(b.dataset.id)); on(el, 'click', '[data-day]', b => editStudy(b.dataset.day));
    st.addEventListener('pointerdown', e => { const c = e.target.closest('.ln-card'), b = e.target.closest('button'); if (!c || e.button || drag || mode !== 'path' || b && !b.classList.contains('ln-words')) return; lift(c, e); });
    st.addEventListener('touchmove', e => { if (drag) e.preventDefault(); }, { passive: false }); st.addEventListener('contextmenu', e => { if (e.target.closest('.ln-card') && matchMedia('(pointer: coarse)').matches) e.preventDefault(); }); st.addEventListener('dragstart', e => e.preventDefault());
    // On a thing's own page
    on(P, 'click', '[data-edit]', () => editTopic(openId())); on(P, 'click', '[data-by]', b => { const id = openId(), l = S_().learn.map(x => x.id), back = commit(S => nudge(S, id, +b.dataset.by, l)); toast(+b.dataset.by < 0 ? 'Moved earlier on the path.' : 'Moved later on the path.', back); });
    P.addEventListener('submit', e => { e.preventDefault(); const id = openId(), i = e.target.t || e.target.b, v = i.value.trim(); if (!v) return i.focus(); i.value = ''; if (i.name === 't') change(id, x => x.parts.push({ id: uid(), text: v, done: null })); else { const b = S_().books.find(b => b.title.toLowerCase() === v.toLowerCase()), bid = b?.id || uid(); if (get(id).books.includes(bid)) return; const back = change(id, (x, S) => { if (!b) S.books.push(newBook(bid, { title: cap(v) }, today())); x.books.push(bid); }); toast(b ? `${b.title} is on this page.` : `${cap(v)} is on your bucket list too.`, back); } i.focus(); });
    P.addEventListener('change', e => { const f = e.target.closest('.ln-text'); if (f) { const id = openId(), pid = f.closest('li').dataset.k, v = f.value.trim(); const back = change(id, x => { if (v) x.parts.find(p => p.id === pid).text = v; else x.parts = x.parts.filter(p => p.id !== pid); }); if (!v) toast('Step taken out.', back); } });
    P.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest('.ln-text')) e.target.blur(); });
    P.addEventListener('input', e => { if (!e.target.closest('.ln-notes')) return; dirty = [openId(), e.target.value]; clearTimeout(noteT); noteT = setTimeout(() => page.flush(), 500); }); addEventListener('pagehide', () => page.flush());
    sortable(P, '.ln-parts', 'li', () => { const ids = $$('.ln-parts li', P).map(li => li.dataset.k); change(openId(), x => x.parts.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id))); });
    on(P, 'click', '[data-book]', b => openBook(b.dataset.book)); on(P, 'click', '[data-unbook]', b => { const back = change(openId(), x => x.books = x.books.filter(k => k !== b.dataset.unbook)); toast('Taken off this page. It’s still in Bibliophile.', back); });
    P.addEventListener('change', async e => { if (e.target.type !== 'file') return; const f = e.target.files[0], id = openId(); e.target.value = ''; if (!f) return; try { const src = await shrink(f, 1400), back = change(id, x => x.cert = src); toast('Certificate kept.', back); } catch { toast('That file would not open. Try a JPG or PNG.'); } }); on(P, 'click', '[data-uncert]', () => { const back = change(openId(), x => x.cert = null); toast('Certificate taken out.', back); });
  },
  flush() { clearTimeout(noteT); if (!dirty) return; const [id, v] = dirty; dirty = null; hideToast(); tidy(S => { const x = S.learn.find(x => x.id === id); if (x) x.notes = v; return !!x; }); },
  update(el) {
    if (drag) return; this.flush(); const S = S_(), T = today(), id = openId(), board = $('.ln-board', el), P = $('.ln-page', el); $('.head', el).hidden = board.hidden = !!id; P.hidden = !id; if (id) return draw(el, id); P.dataset.k = '';
    const list = onPath(S, shelf, q), mine = onPath(S, shelf), c = totals(mine), main = mainOne(mine), now = S.learn.filter(x => x.state === 'now').length, done = S.learn.filter(x => x.state === 'done').length;
    setText($('.sum.big', el), !S.learn.length ? 'What would you like to know?' : `${now ? `Learning ${now} ${now === 1 ? 'thing' : 'things'} now.` : `${S.learn.length - done} ${S.learn.length - done === 1 ? 'thing' : 'things'} to learn.`}${done ? ` ${done} finished.` : ''}`);
    for (const b of $$('[data-shelf]', el)) b.setAttribute('aria-pressed', b.dataset.shelf === shelf); for (const b of $$('[data-mode]', el)) b.setAttribute('aria-pressed', b.dataset.mode === mode);
    setText($('.ln-over-path h2', el), mode === 'certs' ? 'Certificates' : shelf ? shelfName(shelf) : 'My learning path'); $('.ln-find', el).hidden = mode === 'certs' || !mine.length;
    const certs = mode === 'certs' ? mine.filter(x => x.cert) : [], st = $('.ln-stage', el); st.hidden = mode === 'certs' || !list.length; st.classList.toggle('ln-rows', mode === 'list'); $$('.ln-stats dd', el).forEach((d, i) => setText(d, String([c.all, c.done, c.next][i])));
    $('.ln-certs', el).innerHTML = certs.map(x => `<li><button data-cert="${esc(x.id)}"><img src="${esc(x.cert)}" alt=""><b>${esc(x.title)}</b><small>${x.ended ? `Finished ${short(x.ended)}` : ''}</small></button></li>`).join(''); for (const b of $$('[data-cert]', el)) b.onclick = () => openTopic(b.dataset.cert);
    const none = $('.ln-none', el); none.hidden = mode === 'certs' ? certs.length > 0 : list.length > 0; setText($('p', none), mode === 'certs' ? 'No certificates yet. Open something you’ve finished and add a picture of it.' : q && mine.length ? 'Nothing matches that.' : shelf === 'history' ? 'This shelf is for the history you love. Pick a time or a place, then add books and notes to it.' : shelf ? 'Nothing on this shelf yet.' : 'Nothing on the path yet.'); $('button', none).hidden = mode === 'certs' || !!(q && mine.length); setText($('button span', none), shelf === 'history' ? 'Add a history topic' : 'Add something to learn');
    keyed($('.ln-path', el), list, x => x.id, () => '<li class="ln-card"></li>', (li, x) => { const big = x === main && mode === 'path', k = JSON.stringify([big, x.title, x.about, x.shelf, x.state, x.parts, x.due, x.ended, !!x.run]); li.className = `ln-card ln-${x.state} ${big ? `ln-main ln-${TONE[x.shelf]}` : ''} ${li.classList.contains('new') ? 'new' : ''}`; if (li.dataset.s !== k) { const f = li.contains(document.activeElement) && [...li.querySelectorAll('button')].indexOf(document.activeElement); li.dataset.s = k; li.innerHTML = face(x, big); if (f !== false && f >= 0) li.querySelectorAll('button')[Math.min(f, li.querySelectorAll('button').length - 1)]?.focus({ preventScroll: true }); } });
    const D = comingUp(S, T).filter(s => !shelf || !s.topic || get(s.topic)?.shelf === shelf), show = all ? D : D.slice(0, 4);
    keyed($('.ln-days ul', el), show, s => s.id, () => '<li class="ln-day"></li>', (li, s) => { const t = get(s.topic), k = JSON.stringify([s, t?.title, T]), late = !s.done && s.date < T; li.className = `ln-day ln-${kindOf(s.kind)[2]} ${s.done ? 'ln-off' : ''} ${li.classList.contains('new') ? 'new' : ''}`; if (li.dataset.s === k) return; li.dataset.s = k; li.innerHTML = `<button class="ln-ev" data-day="${esc(s.id)}"><span>${icon(KICON[s.kind])}${kindOf(s.kind)[1]}</span><time datetime="${s.date}">${s.date === T ? 'Today' : `${weekday(s.date).slice(0, 3)} ${short(s.date)}`}</time><span class="ln-what"><b>${esc(studyName(S, s))}</b>${s.text && t ? `<small>${esc(t.title)}</small>` : ''}</span></button><div class="ln-at">${icon('clock')}<span>${s.done ? s.score || 'Done' : late ? 'Still waiting' : s.start != null ? `At ${clock(s.start)}` : 'Any time'}</span>${tickBtn(s.id, 'data-study', s.done, `Done: ${studyName(S, s)}`)}</div>`; if (s.score) $('.ln-at span', li).textContent = s.score; });
    const m = $('[data-all]', el); m.hidden = D.length <= 4; setText(m, all ? 'Show fewer' : `Show all ${D.length}`); setText($('.ln-slot span', el), S.learn.length && !matchMedia('(pointer: coarse)').matches ? 'Drag a card here to plan a day for it, or press' : 'Plan a day'); beat(); lay();
  },
};
