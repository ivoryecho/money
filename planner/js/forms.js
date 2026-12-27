// The sheets for changing one thing: an event, a task, a list of medicines or habits, a bill.
import { STAGES } from './cards.js';
import { store, commit, today, uid } from './store.js';
import { add, hhmm, fromHhmm, near } from './dates.js';
import { $, $$, esc, sheet, closeSheet, seg, field, toggle, toast, on } from './ui.js';
import { icon } from './ink.js';
import { RIDES, KEYS, asks, changes, codeName, extraDays, daysOn, fresh, rideTitle } from './ride.js';
import { nth, replan, fill, PLACES } from './repeat.js';
import { LOOKS } from './cal.js';
import { shrink } from './month.js';
import { live, mainJob, jobOf, holds, finishJob, reopenJob, makeMain, off } from './jobs.js';
const CAL = [['home', 'Personal'], ['work', 'Work']];
const foot = (del, save = 'Save') => `<footer>${del ? `<button type="button" class="btn quiet" data-del>${del}</button>` : '<span></span>'}<button class="btn main">${save}</button></footer>`;

// Which job something is for. Only asked once there is more than one.
const jobPick = (x, seed) => { const S = store.S, at = x ? jobOf(S, x) : S.jobs.find(j => j.id === seed) || mainJob(S), all = S.jobs.filter(j => !j.done || j === at); return all.length < 2 ? '' : field('For', `<select name="job">${all.map(j => `<option value="${esc(j.id)}" ${j === at ? 'selected' : ''}>${esc(j.name)}</option>`).join('')}</select>`); };

export function editEvent(id, seed = {}) {
  const e = store.S.events.find(x => x.id === id) || { title: '', date: today(), start: 960, end: 1020, cal: 'home', place: '', travel: 0, count: false, ...seed }, all = e.start == null;
  sheet(id ? 'Edit event' : 'New event', `<form>${field('What', `<input name="title" value="${esc(e.title)}" autocomplete="off" required>`)}${field('Day', `<input type="date" name="date" value="${e.date}" required>`)}
    ${toggle('all', 'All day', all)}<div class="two" ${all ? 'hidden' : ''}>${field('From', `<input type="time" name="start" value="${hhmm(e.start ?? 960)}">`)}${field('To', `<input type="time" name="end" value="${hhmm(e.end ?? 1020)}">`)}</div><div data-until ${all ? '' : 'hidden'}>${field('Last day, if it runs longer', `<input type="date" name="until" value="${e.until || ''}">`)}</div>
    ${seg('cal', CAL, e.cal)}<div data-job ${e.cal === 'work' ? '' : 'hidden'}>${jobPick(id && e, e.job)}</div><div class="two">${field('Where', `<input name="place" value="${esc(e.place)}" autocomplete="off">`)}${field('Minutes to get there', `<input name="travel" inputmode="numeric" value="${e.travel || ''}" placeholder="0">`)}</div>${field('Note', `<input name="note" value="${esc(e.note || '')}" placeholder="Who with, what to bring" autocomplete="off">`)}${field('On the pinned week it is', `<select name="look">${LOOKS.map(([v, l]) => `<option value="${v}" ${v === (e.look || '') ? 'selected' : ''}>${l}</option>`).join('')}</select>`)}${field('Comes back', `<select name="back">${[['', 'Just once'], ['week', 'Every week'], ['month', 'Every month'], ['year', 'Every year']].map(([v, l]) => `<option value="${v}" ${v === (e.yearly ? 'year' : e.every || '') ? 'selected' : ''}>${l}</option>`).join('')}</select>`)}<div data-stop hidden>${field('Until, if it ends', `<input type="date" name="stop" value="${e.stop || ''}">`)}${id && e.every ? '<p class="note">Changes here are for every one of them. To move or cancel just one, tap it on the calendar.</p>' : ''}</div><div data-born hidden>${field('Year they were born, or it began', `<input name="born" inputmode="numeric" maxlength="4" placeholder="To show the age" value="${e.born || ''}">`)}</div>${toggle('count', 'Count the days to it', e.count)}${toggle('first', 'Show this countdown first on Today', e.first)}<p class="err" role="alert"></p>${foot(id && 'Delete')}</form>`, el => {
    const f = $('form', el); if (!id) f.title.focus(); f.all.onchange = () => { $('.two', f).hidden = f.all.checked; $('[data-until]', f).hidden = !f.all.checked; }; const show = () => { $('[data-job]', f).hidden = f.cal.value !== 'work'; $('[data-stop]', f).hidden = !/week|month/.test(f.back.value); $('[data-born]', f).hidden = f.back.value !== 'year'; f.first.closest('label').hidden = !f.count.checked; }; f.addEventListener('change', show); show();
    f.onsubmit = ev => { ev.preventDefault(); const allDay = f.all.checked, s = fromHhmm(f.start.value || '16:00'), t = fromHhmm(f.end.value || '17:00'), title = f.elements.title.value.trim();
      if (!title) return; if (!allDay && t <= s) return $('.err', f).textContent = 'It ends before it starts. Change one of the times.';
      if (allDay && f.until.value && f.until.value < f.date.value) return $('.err', f).textContent = 'The last day is before the first. Change one of them.';
      const v = { title, date: f.date.value, until: allDay && f.until.value > f.date.value ? f.until.value : null, look: f.look.value, start: allDay ? null : s, end: allDay ? null : t, cal: f.cal.value, job: f.job?.value || e.job, place: f.place.value.trim(), note: f.elements.note.value.trim(), travel: Math.max(0, parseInt(f.travel.value) || 0), count: f.count.checked, first: f.count.checked && f.first.checked, yearly: f.back.value === 'year', every: /week|month/.test(f.back.value) ? f.back.value : null, stop: /week|month/.test(f.back.value) && f.stop.value || null, born: f.back.value === 'year' && +f.born.value > 1800 ? +f.born.value : null };
      const back = commit(S => { if (v.first) S.events.forEach(x => x.first = false); const x = S.events.find(x => x.id === id); x ? Object.assign(x, v) : S.events.push({ id: uid(), made: today(), ...v }); }); closeSheet(); toast(id ? `${title} saved.` : `${title} added, ${near(v.date, today())}.`, back); };
    const d = $('[data-del]', f); if (d) d.onclick = () => { const back = commit(S => S.events = S.events.filter(x => x.id !== id)); closeSheet(); toast(`${e.title} deleted.`, back); };
  });
}
// After a film or a show: stars, a few words, and its poster.
export function reviewEvent(id) {
  const e = store.S.events.find(x => x.id === id); if (!e) return; let pic = e.pic || null;
  sheet(esc(e.title), `<form><fieldset><legend>How was it?</legend><div class="stars-in">${[1, 2, 3, 4, 5].map(k => `<label><input type="radio" name="stars" value="${k}" ${e.stars === k ? 'checked' : ''} aria-label="${k} ${k === 1 ? 'star' : 'stars'}">${icon('star')}</label>`).join('')}</div></fieldset>${field('What did you think?', `<textarea name="review" rows="4" placeholder="A line or two is plenty">${esc(e.review || '')}</textarea>`)}<div class="poster"><img alt="" ${pic ? `src="${esc(pic)}"` : 'hidden'}><label class="btn k-pic">${icon('image')}<span>${pic ? 'Change the poster' : 'Add a poster'}</span><input type="file" accept="image/*"></label></div>${foot(false)}</form>`, el => {
    const f = $('form', el); $('[type=file]', f).onchange = async ev => { const file = ev.target.files[0]; if (!file) return; try { pic = await shrink(file, 480); const i = $('.poster img', f); i.src = pic; i.hidden = false; $('.k-pic span', f).textContent = 'Change the poster'; } catch { toast('That file would not open. Try a JPG or PNG.'); } };
    f.onsubmit = ev => { ev.preventDefault(); const v = { stars: +f.stars.value || 0, review: f.review.value.trim(), pic }, back = commit(S => Object.assign(S.events.find(x => x.id === id), v)); closeSheet(); toast(`${e.title} saved.`, back); };
  });
}
// A parcel to wait for, or a short list of things to carry.
export function editCard(type, id, date) {
  const c = store.S.pins.find(x => x.id === id) || { type, date, text: type === 'list' ? 'Don’t forget to bring' : '', from: '', state: 0, items: [] }, list = type === 'list';
  sheet(list ? (id ? 'Edit list' : 'New list') : id ? 'Edit parcel' : 'New parcel', `<form>${field(list ? 'Heading' : 'What is coming', `<input name="text" value="${esc(c.text)}" autocomplete="off" required>`)}${list ? field('One thing per line', `<textarea name="items" rows="5" required>${esc(c.items.map(i => i.t).join('\n'))}</textarea>`) : `<div class="two">${field('From', `<input name="from" value="${esc(c.from || '')}" autocomplete="off" placeholder="The shop">`)}${field('Courier', `<input name="courier" value="${esc(c.courier || '')}" autocomplete="off" placeholder="Who brings it">`)}</div>`}${list ? '' : '<div class="two">' + field('Ordered on', `<input type="date" name="ordered" value="${c.ordered || ''}">`)}${field(list ? 'Day' : 'Estimated delivery', `<input type="date" name="date" value="${c.date}" required>`)}${list ? '' : '</div>'}${list ? '' : seg('state', STAGES.map((s, i) => [i, s]), c.state || 0)}${foot(id && 'Delete')}</form>`, el => {
    const f = $('form', el), E = f.elements; if (!id) (list ? E.items : E.text).focus();
    f.onsubmit = ev => { ev.preventDefault(); const text = E.text.value.trim(); if (!text) return; const was = new Map(c.items?.map(i => [i.t, i.done])), v = { type, text, date: E.date.value, ...(list ? { items: E.items.value.split('\n').map(t => t.trim()).filter(Boolean).map(t => ({ t, done: !!was.get(t) })) } : { from: E.from.value.trim(), courier: E.courier.value.trim(), ordered: E.ordered.value || null, state: +E.state.value }) }; if (list && !v.items.length) return;
      const back = commit(S => { const x = S.pins.find(x => x.id === id); x ? Object.assign(x, v) : S.pins.push({ id: uid(), ...v }); }); closeSheet(); toast(id ? `${text} saved.` : `Pinned to ${near(v.date, today())}.`, back); };
    const d = $('[data-del]', f); if (d) d.onclick = () => { const back = commit(S => S.pins = S.pins.filter(x => x.id !== id)); closeSheet(); toast(`${c.text} deleted.`, back); };
  });
}
// What else is on a ticket. The questions change with the way of travelling, and what I already typed stays.
const TIMES = ['board'], HINT = { hall: { flight: 'T3' }, gate: { flight: '42B' }, seat: { flight: '15C', train: '32, lower' }, coach: { train: 'B2' }, no: { flight: 'AI 2745', train: '12015', cab: 'DL 1C 1234' }, stops: { flight: 'Direct', train: 'Direct' } };
export function rideMore(box, way, r, skip = []) {
  const now = { ...r }; for (const i of $$('[name]', box)) now[i.name] = TIMES.includes(i.name) ? i.value && String(fromHhmm(i.value)) : i.value;
  const ask = [...asks(way), ...(changes(way) ? [['stops', 'Stops']] : []), ['code', codeName(way)], ['long', 'How long it takes']].filter(([k]) => !skip.includes(k));
  box.innerHTML = `<div class="two">${ask.map(([k, n]) => field(n, TIMES.includes(k) ? `<input type="time" name="${k}" value="${now[k] ? hhmm(+now[k]) : ''}">` : `<input name="${k}" value="${esc(now[k] || '')}" maxlength="60" autocomplete="off" placeholder="${k === 'long' ? 'From the times' : HINT[k]?.[way] || ''}">`)).join('')}</div>`; return now;
}
export const readRide = (E, was = {}) => Object.fromEntries(KEYS.map(k => [k, !E[k] ? was[k] || '' : TIMES.includes(k) ? E[k].value ? String(fromHhmm(E[k].value)) : '' : E[k].value.trim()]));
// A ride: how, from where to where, when, and whatever else the ticket says.
export function editRide(id, date) {
  const r = store.S.pins.find(x => x.id === id) || fresh(null, { way: 'flight', date: date || today(), who: store.S.settings.name });
  sheet(id ? esc(rideTitle(r)) : 'Transport', `<form><fieldset><legend>How are you going?</legend><div class="ways">${RIDES.map(([k, n]) => `<label><input type="radio" name="way" value="${k}" ${k === r.way ? 'checked' : ''}><span>${icon(k)}${n}</span></label>`).join('')}</div></fieldset>
    <div class="two">${field('From', `<input name="from" value="${esc(r.from)}" maxlength="60" autocomplete="off">`)}${field('To', `<input name="to" value="${esc(r.to)}" maxlength="60" autocomplete="off">`)}${field('Leaves on', `<input type="date" name="date" value="${r.date}" required>`)}${field('At', `<input type="time" name="start" value="${r.start == null ? '' : hhmm(r.start)}">`)}${field('Arrives at', `<input type="time" name="end" value="${r.end == null ? '' : hhmm(r.end)}">`)}${field('On, if it’s another day', `<input type="date" name="on" value="${daysOn(r) ? add(r.date, daysOn(r)) : ''}">`)}</div>
    <h3>What the ticket says</h3><p class="note">Fill in what you know. The rest stays off the ticket.</p><div data-more></div><p class="err" role="alert"></p>${foot(id && 'Delete', id ? 'Save' : 'Make the ticket')}</form>`, el => {
    const f = $('form', el), E = f.elements, box = $('[data-more]', f); let kept = rideMore(box, r.way, r); if (!id) E.from.focus(); $('.ways', f).onchange = () => { kept = rideMore(box, E.way.value, kept); };
    f.onsubmit = ev => { ev.preventDefault(); const t = k => E[k].value ? fromHhmm(E[k].value) : null, err = $('.err', f); if (!E.to.value.trim() && !E.from.value.trim()) { err.textContent = 'Where are you going?'; return E.to.focus(); } if (E.on.value && E.on.value < E.date.value) return err.textContent = 'You arrive before you leave. Change one of the days.'; if (E.on.value === E.date.value && t('start') != null && t('end') != null && t('end') <= t('start')) return err.textContent = 'You arrive before you leave. Change one of the times.';
      const v = fresh(id || uid(), { way: E.way.value, from: E.from.value.trim(), to: E.to.value.trim(), date: E.date.value, start: t('start'), end: t('end'), days: extraDays(E.date.value, E.on.value), ...readRide(E, kept) }), back = commit(S => { const x = S.pins.find(x => x.id === id); x ? Object.assign(x, v) : S.pins.push(v); }); closeSheet(); toast(id ? 'Ticket saved.' : `Your ticket is on ${near(v.date, today())}.`, back); };
    const d = $('[data-del]', f); if (d) d.onclick = () => { const back = commit(S => S.pins = S.pins.filter(x => x.id !== id)); closeSheet(); toast(`${rideTitle(r)} deleted.`, back); };
  });
}
export function editTask(id, seed) {
  const t = store.S.tasks.find(x => x.id === id) || seed && { text: '', cal: 'home', date: today(), done: null, top: false, pri: 0, ...seed }; if (!t) return;
  sheet(id ? 'Edit task' : 'New task', `<form>${field('What', `<input name="text" value="${esc(t.text)}" autocomplete="off" required>`)}<div class="two">${field('Day', `<input type="date" name="date" value="${t.date || ''}">`)}${field('Starts, if it takes days', `<input type="date" name="from" value="${t.from || ''}">`)}</div>${field('Note', `<input name="memo" value="${esc(t.memo || '')}" autocomplete="off">`)}${seg('cal', CAL, t.cal)}${store.S.projects.length ? `<div data-proj ${t.cal === 'work' ? '' : 'hidden'}>${field('Project', `<select name="project"><option value="">None</option>${store.S.projects.filter(p => p.id === t.project || !off(store.S, p)).map(p => `<option value="${p.id}" ${p.id === t.project ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>`)}</div>` : ''}<div data-job ${t.cal === 'work' && !t.project ? '' : 'hidden'}>${jobPick(t)}</div>
    <fieldset><legend>Priority</legend>${seg('pri', [[0, 'None'], [1, 'Low'], [2, 'Medium'], [3, 'High']], t.pri)}</fieldset><div data-mine ${t.cal === 'work' ? 'hidden' : ''}>${toggle('mine', 'Keep on My list', t.mine || !t.date)}</div>${toggle('top', 'In my top 3', t.top)}${toggle('pinned', 'On my pinboard', t.pinned)}${foot(id && 'Delete')}</form>`, el => {
    const f = $('form', el); if (!id) f.elements.text.focus(); const pj = $('[data-proj]', f); f.addEventListener('change', () => { const w = f.cal.value === 'work'; if (pj) pj.hidden = !w; $('[data-mine]', f).hidden = w; $('[data-job]', f).hidden = !w || !!f.project?.value; });
    f.onsubmit = ev => { ev.preventDefault(); const text = f.elements.text.value.trim(); if (!text) return; const top = f.top.checked; if (top && !t.top && topFull()) return toast('Your top 3 is full. Move one out first.');
      const work = f.cal.value === 'work'; if (!f.date.value && (top || work && !f.project?.value)) return toast(top ? 'Pick a day. The top 3 is for today.' : 'Pick a day, or a project it belongs to.');
      if (f.elements.from.value && (!f.date.value || f.elements.from.value > f.date.value)) return toast('It starts after its last day. Change one of them.');
      const v = { text, memo: f.memo.value.trim(), date: f.date.value || null, from: f.elements.from.value && f.elements.from.value < f.date.value ? f.elements.from.value : null, mine: !work && (f.mine.checked || !f.date.value), project: f.cal.value === 'work' && f.project?.value || null, cal: f.cal.value, job: f.job?.value || t.job, pri: +f.pri.value, top, pinned: f.pinned.checked }; const back = commit(S => id ? Object.assign(S.tasks.find(x => x.id === id), v) : S.tasks.push({ id: uid(), done: null, ord: Math.max(0, ...S.tasks.map(t => t.ord)) + 1, ...v })); closeSheet(); if (!id) toast(`${text} added.`, back); else if (v.date && v.date > today()) toast(`Moved to ${near(v.date, today())}.`, back); };
    if (id) $('[data-del]', f).onclick = () => { const back = commit(S => S.tasks = S.tasks.filter(x => x.id !== id)); closeSheet(); toast('Task deleted.', back); };
  });
}
export function editProject(id, then, job) {
  const p = store.S.projects.find(x => x.id === id) || { name: '', due: '', done: false };
  sheet(id ? 'Edit project' : 'New project', `<form>${field('Name', `<input name="pname" value="${esc(p.name)}" autocomplete="off" required>`)}${p.rep ? '' : jobPick(id && p, job)}${field('Due, if it has an end', `<input type="date" name="due" value="${p.due || ''}">`)}${id ? toggle('fin', 'Finished', p.done) : ''}${foot(id && 'Delete', id ? 'Save' : 'Start project')}</form>`, el => {
    const f = $('form', el); if (!id) f.pname.focus();
    f.onsubmit = ev => { ev.preventDefault(); const name = f.pname.value.trim(), nid = id || uid(); if (!name) return; const v = { name, job: f.job?.value || p.job || job || mainJob(store.S).id, due: f.due.value || null, done: !!f.fin?.checked }; then?.(nid); const back = commit(S => { const x = S.projects.find(x => x.id === id); x ? Object.assign(x, v) : S.projects.push({ id: nid, note: '', ...v }); }); closeSheet(); toast(id ? 'Saved.' : `${name} started.`, back); };
    const d = $('[data-del]', f); if (d) d.onclick = () => { const back = commit(S => { S.projects = S.projects.filter(x => x.id !== id); S.tasks = S.tasks.filter(t => t.project !== id || t.date); S.tasks.forEach(t => { if (t.project === id) { t.project = null; t.job = p.job; } }); }); closeSheet(); toast(`${p.name} deleted. Its dated tasks stay in your list.`, back); };
  });
}
// Something that comes back: the same days each month, or certain weekdays.
export function editRepeat(id, job) {
  const r = store.S.repeats.find(x => x.id === id) || { name: '', kind: 'month', steps: [{ id: uid(), text: '', day: 1 }], days: [], every: 1, from: today() };
  const row = s => `<li data-id="${s.id}" data-from="${s.from || ''}"><input aria-label="Step" name="n" value="${esc(s.text)}" placeholder="What to do" autocomplete="off"><select aria-label="Day of the month" name="d">${Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}" ${i + 1 === s.day ? 'selected' : ''}>${i < 30 ? nth(i + 1) : 'Last day'}</option>`).join('')}${PLACES.map(([k, l]) => `<option value="${k}" ${k === s.day ? 'selected' : ''}>${l}</option>`).join('')}</select><button type="button" class="round" data-rm aria-label="Remove">${icon('close')}</button></li>`;
  sheet(id ? 'Edit what repeats' : 'Something that repeats', `<form>${field('Name', `<input name="rname" value="${esc(r.name)}" autocomplete="off" required>`)}${jobPick(id && r, job)}${seg('kind', [['month', 'Days of the month'], ['week', 'Weekdays']], r.kind)}
    <div data-k="month"><ul class="edit steps">${(r.steps || [{ id: uid(), text: '', day: 1 }]).map(row).join('')}</ul><button type="button" class="btn quiet" data-more>${icon('add')}Add a step</button><p class="note">A day that falls on a weekend moves to the nearest weekday. Working days skip your holidays and leave too.</p></div>
    <div data-k="week"><div class="wd" role="group" aria-label="Days">${[1, 2, 3, 4, 5, 6, 0].map((d, i) => `<label><input type="checkbox" name="wd" value="${d}" ${r.days?.includes(d) ? 'checked' : ''}><span>${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]}</span></label>`).join('')}</div><div class="two">${field('How often', `<select name="every">${['Every week', 'Every other week', 'Every 3 weeks', 'Every 4 weeks'].map((l, i) => `<option value="${i + 1}" ${i + 1 === r.every ? 'selected' : ''}>${l}</option>`).join('')}</select>`)}${field('Counting from', `<input type="date" name="from" value="${r.from || today()}">`)}</div></div>
    ${field('Note on each one', `<input name="memo" value="${esc(r.memo || '')}" placeholder="By 5 pm" autocomplete="off">`)}${toggle('own', 'Keep each month as a project', !r.loose)}<div data-k="week">${toggle('anew', 'Start fresh each month, and add the last one', r.anew)}${toggle('make', 'I make these at the start of the month', r.make)}</div><p class="err" role="alert"></p>${foot(id && 'Stop repeating')}</form>`, el => {
    const f = $('form', el), ul = $('.steps', f), show = () => $$('[data-k]', f).forEach(x => x.hidden = x.dataset.k !== f.kind.value); show(); f.addEventListener('change', show); if (!id) f.rname.focus();
    on(ul, 'click', '[data-rm]', b => b.closest('li').remove()); $('[data-more]', f).onclick = () => { ul.insertAdjacentHTML('beforeend', row({ id: uid(), text: '', day: 1 })); $('input', ul.lastElementChild).focus(); };
    f.onsubmit = ev => { ev.preventDefault(); const name = f.rname.value.trim(), kind = f.kind.value, err = s => $('.err', f).textContent = s; if (!name) return;
      const steps = $$('li', ul).map(li => ({ id: li.dataset.id, text: $('[name=n]', li).value.trim(), day: +$('[name=d]', li).value || $('[name=d]', li).value, ...(li.dataset.from ? { from: +li.dataset.from || li.dataset.from } : {}) })).filter(s => s.text), days = $$('[name=wd]:checked', f).map(x => +x.value);
      if (kind === 'month' && !steps.length) return err('Add at least one step.'); if (kind === 'week' && !days.length) return err('Pick at least one day.');
      const nid = id || uid(), v = { name, kind, job: f.job?.value || r.job || job || mainJob(store.S).id, memo: f.memo.value.trim(), make: kind === 'week' && f.make.checked, loose: !f.own.checked && !(kind === 'week' && f.make.checked), ...(kind === 'month' ? { steps } : { days, every: +f.every.value, anew: f.anew.checked, from: f.from.value || today() }) };
      const back = commit(S => { const x = S.repeats.find(x => x.id === nid); x ? Object.assign(x, v) : S.repeats.push({ id: nid, ...v }); replan(S, nid, today()); }); closeSheet(); toast(id ? 'Saved. The days ahead have moved to match.' : `${name} will come back by itself.`, back); };
    const d = $('[data-del]', f); if (d) d.onclick = () => { const back = commit(S => S.repeats = S.repeats.filter(x => x.id !== id)); closeSheet(); toast(`${r.name} won’t come back. What is already planned stays.`, back); };
  });
}
export const topFull = () => store.S.tasks.filter(t => t.top && !off(store.S, t) && (t.done ? t.done === today() : t.date <= today())).length >= 3;

// A job under Work: the main one, or something freelance. Finishing keeps all of it, out of the way.
export function editJob(id, then) {
  const S = store.S, j = S.jobs.find(x => x.id === id), last = live(S).length < 2, full = id && holds(S, id);
  sheet(id ? 'Edit job' : 'New job', `<form>${field('Who it is for', `<input name="jname" value="${esc(j?.name || '')}" placeholder="A client or company" autocomplete="off" maxlength="40" required>`)}${j?.main ? '<p class="note">This is your main job. Work with no job picked goes here.</p>' : toggle('main', 'This is my main job', false)}${full && !last ? '<p class="note">Finishing a job takes its open work off your lists. Everything is kept under Past jobs, and you can bring it back.</p>' : ''}${foot(id && !last && (full ? 'Finish job' : 'Delete'), id ? 'Save' : 'Add job')}</form>`, el => {
    const f = $('form', el); if (!id) f.jname.focus();
    f.onsubmit = ev => { ev.preventDefault(); const name = f.jname.value.trim(), nid = id || uid(); if (!name) return; const back = commit(S => { const x = S.jobs.find(x => x.id === id); x ? x.name = name : S.jobs.push({ id: nid, name, main: false, done: null }); if (f.main?.checked) makeMain(S, nid); }); closeSheet(); if (!id) then?.(nid); toast(id ? 'Saved.' : `${name} added.`, back); };
    const d = $('[data-del]', f); if (d) d.onclick = () => { const back = commit(S => { if (full) return finishJob(S, id, today()); S.jobs = S.jobs.filter(x => x.id !== id); if (j.main) S.jobs.find(x => !x.done).main = true; }); closeSheet(); toast(full ? `${j.name} is finished. Find it under Past jobs.` : `${j.name} deleted.`, back); };
  });
}
export function pastJobs(then) {
  const S = store.S, n = id => S.tasks.filter(t => t.done && t.cal === 'work' && jobOf(S, t).id === id).length;
  sheet('Past jobs', `<ul class="past">${S.jobs.filter(j => j.done).map(j => `<li><span><b>${esc(j.name)}</b><small>Finished ${near(j.done, today()).replace(/^on /, '')}. ${n(j.id)} ${n(j.id) === 1 ? 'task' : 'tasks'} done.</small></span><button class="btn" data-id="${esc(j.id)}">Bring back</button></li>`).join('')}</ul>`, el => on(el, 'click', '[data-id]', b => {
    const id = b.dataset.id, back = commit(S => { reopenJob(S, id, today()); fill(S, today()); }); closeSheet(); then?.(id); toast(`${S.jobs.find(j => j.id === id)?.name || 'It'} is back.`, back); }));
}

// Add, rename, remove. Used for medicines and habits.
export function editList(key, title, ask, note) {
  const row = x => `<li data-id="${x.id}"><input aria-label="Name" name="n" value="${esc(x.name)}" autocomplete="off">${note ? `<input aria-label="When" name="w" value="${esc(x.when || '')}" placeholder="When" autocomplete="off">` : ''}<button type="button" class="round" data-rm aria-label="Remove">${icon('close')}</button></li>`;
  sheet(title, `<form><ul class="edit ${note ? 'pair' : ''}">${store.S[key].map(row).join('')}</ul><button type="button" class="btn quiet" data-more>${icon('add')}${ask}</button><footer><span></span><button class="btn main">Save</button></footer></form>`, el => {
    const f = $('form', el), ul = $('ul', f); on(ul, 'click', '[data-rm]', b => b.closest('li').remove());
    $('[data-more]', f).onclick = () => { ul.insertAdjacentHTML('beforeend', row({ id: uid(), name: '' })); $('input', ul.lastElementChild).focus(); }; if (!store.S[key].length) $('[data-more]', f).click();
    f.onsubmit = ev => { ev.preventDefault(); const list = $$('li', ul).map(li => ({ id: li.dataset.id, name: $('[name=n]', li).value.trim(), ...(note ? { when: $('[name=w]', li).value.trim() } : {}) })).filter(x => x.name); const back = commit(S => S[key] = list); closeSheet(); toast('Saved.', back); };
  });
}
