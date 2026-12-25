// The sheets for changing one thing: an event, a task, a list of medicines or habits, a bill.
import { store, commit, today, uid } from './store.js';
import { hhmm, fromHhmm, near } from './dates.js';
import { $, $$, esc, sheet, closeSheet, seg, field, toggle, toast, on } from './ui.js';
import { icon } from './ink.js';
const CAL = [['home', 'Personal'], ['work', 'Work']];
const foot = (del, save = 'Save') => `<footer>${del ? `<button type="button" class="btn quiet" data-del>${del}</button>` : '<span></span>'}<button class="btn main">${save}</button></footer>`;

export function editEvent(id, seed = {}) {
  const e = store.S.events.find(x => x.id === id) || { title: '', date: today(), start: 960, end: 1020, cal: 'home', place: '', travel: 0, count: false, ...seed }, all = e.start == null;
  sheet(id ? 'Edit event' : 'New event', `<form>${field('What', `<input name="title" value="${esc(e.title)}" autocomplete="off" required>`)}${field('Day', `<input type="date" name="date" value="${e.date}" required>`)}
    ${toggle('all', 'All day', all)}<div class="two" ${all ? 'hidden' : ''}>${field('From', `<input type="time" name="start" value="${hhmm(e.start ?? 960)}">`)}${field('To', `<input type="time" name="end" value="${hhmm(e.end ?? 1020)}">`)}</div>
    ${seg('cal', CAL, e.cal)}<div class="two">${field('Where', `<input name="place" value="${esc(e.place)}" autocomplete="off">`)}${field('Minutes to get there', `<input name="travel" inputmode="numeric" value="${e.travel || ''}" placeholder="0">`)}</div>${toggle('count', 'Count the days to it', e.count)}${toggle('yearly', 'Comes back every year', e.yearly)}<p class="err" role="alert"></p>${foot(id && 'Delete')}</form>`, el => {
    const f = $('form', el); if (!id) f.title.focus(); f.all.onchange = () => $('.two', f).hidden = f.all.checked;
    f.onsubmit = ev => { ev.preventDefault(); const allDay = f.all.checked, s = fromHhmm(f.start.value || '16:00'), t = fromHhmm(f.end.value || '17:00'), title = f.elements.title.value.trim();
      if (!title) return; if (!allDay && t <= s) return $('.err', f).textContent = 'It ends before it starts. Change one of the times.';
      const v = { title, date: f.date.value, start: allDay ? null : s, end: allDay ? null : t, cal: f.cal.value, place: f.place.value.trim(), travel: Math.max(0, parseInt(f.travel.value) || 0), count: f.count.checked, yearly: f.yearly.checked };
      const back = commit(S => { const x = S.events.find(x => x.id === id); x ? Object.assign(x, v) : S.events.push({ id: uid(), made: today(), ...v }); }); closeSheet(); toast(id ? `${title} saved.` : `${title} added, ${near(v.date, today())}.`, back); };
    const d = $('[data-del]', f); if (d) d.onclick = () => { const back = commit(S => S.events = S.events.filter(x => x.id !== id)); closeSheet(); toast(`${e.title} deleted.`, back); };
  });
}
export function editTask(id) {
  const t = store.S.tasks.find(x => x.id === id); if (!t) return;
  sheet('Edit task', `<form>${field('What', `<input name="text" value="${esc(t.text)}" autocomplete="off" required>`)}${field('Day', `<input type="date" name="date" value="${t.date || ''}">`)}${seg('cal', CAL, t.cal)}${store.S.projects.length ? `<div data-proj ${t.cal === 'work' ? '' : 'hidden'}>${field('Project', `<select name="project"><option value="">None</option>${store.S.projects.map(p => `<option value="${p.id}" ${p.id === t.project ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>`)}</div>` : ''}
    <fieldset><legend>Priority</legend>${seg('pri', [[0, 'None'], [1, 'Low'], [2, 'Medium'], [3, 'High']], t.pri)}</fieldset>${toggle('top', 'In my top 3', t.top)}${foot('Delete')}</form>`, el => {
    const f = $('form', el), pj = $('[data-proj]', f); if (pj) f.addEventListener('change', () => pj.hidden = f.cal.value !== 'work');
    f.onsubmit = ev => { ev.preventDefault(); const text = f.elements.text.value.trim(); if (!text) return; const top = f.top.checked; if (top && !t.top && topFull()) return toast('Your top 3 is full. Move one out first.');
      if (!f.date.value && (top || !(f.cal.value === 'work' && f.project?.value))) return toast('Pick a day. Only project steps can wait without one.');
      const v = { text, date: f.date.value || null, project: f.cal.value === 'work' && f.project?.value || null, cal: f.cal.value, pri: +f.pri.value, top }; const back = commit(S => Object.assign(S.tasks.find(x => x.id === id), v)); closeSheet(); if (v.date && v.date > today()) toast(`Moved to ${near(v.date, today())}.`, back); };
    $('[data-del]', f).onclick = () => { const back = commit(S => S.tasks = S.tasks.filter(x => x.id !== id)); closeSheet(); toast('Task deleted.', back); };
  });
}
export function editProject(id, then) {
  const p = store.S.projects.find(x => x.id === id) || { name: '', due: '', done: false };
  sheet(id ? 'Edit project' : 'New project', `<form>${field('Name', `<input name="pname" value="${esc(p.name)}" autocomplete="off" required>`)}${field('Due, if it has an end', `<input type="date" name="due" value="${p.due || ''}">`)}${id ? toggle('fin', 'Finished', p.done) : ''}${foot(id && 'Delete', id ? 'Save' : 'Start project')}</form>`, el => {
    const f = $('form', el); if (!id) f.pname.focus();
    f.onsubmit = ev => { ev.preventDefault(); const name = f.pname.value.trim(), nid = id || uid(); if (!name) return; const v = { name, due: f.due.value || null, done: !!f.fin?.checked }; then?.(nid); const back = commit(S => { const x = S.projects.find(x => x.id === id); x ? Object.assign(x, v) : S.projects.push({ id: nid, note: '', ...v }); }); closeSheet(); toast(id ? 'Saved.' : `${name} started.`, back); };
    const d = $('[data-del]', f); if (d) d.onclick = () => { const back = commit(S => { S.projects = S.projects.filter(x => x.id !== id); S.tasks = S.tasks.filter(t => t.project !== id || t.date); S.tasks.forEach(t => { if (t.project === id) t.project = null; }); }); closeSheet(); toast(`${p.name} deleted. Its dated tasks stay in your list.`, back); };
  });
}
export const topFull = () => store.S.tasks.filter(t => t.top && (t.done ? t.done === today() : t.date <= today())).length >= 3;

// Add, rename, remove. Used for medicines and habits.
export function editList(key, title, ask, note) {
  const row = x => `<li data-id="${x.id}"><input aria-label="Name" name="n" value="${esc(x.name)}" autocomplete="off">${note ? `<input aria-label="When" name="w" value="${esc(x.when || '')}" placeholder="When" autocomplete="off">` : ''}<button type="button" class="round" data-rm aria-label="Remove">${icon('close')}</button></li>`;
  sheet(title, `<form><ul class="edit ${note ? 'pair' : ''}">${store.S[key].map(row).join('')}</ul><button type="button" class="btn quiet" data-more>${icon('add')}${ask}</button><footer><span></span><button class="btn main">Save</button></footer></form>`, el => {
    const f = $('form', el), ul = $('ul', f); on(ul, 'click', '[data-rm]', b => b.closest('li').remove());
    $('[data-more]', f).onclick = () => { ul.insertAdjacentHTML('beforeend', row({ id: uid(), name: '' })); $('input', ul.lastElementChild).focus(); }; if (!store.S[key].length) $('[data-more]', f).click();
    f.onsubmit = ev => { ev.preventDefault(); const list = $$('li', ul).map(li => ({ id: li.dataset.id, name: $('[name=n]', li).value.trim(), ...(note ? { when: $('[name=w]', li).value.trim() } : {}) })).filter(x => x.name); const back = commit(S => S[key] = list); closeSheet(); toast('Saved.', back); };
  });
}
export function editBill() {
  sheet('Add a bill', `<form>${field('What', '<input name="what" autocomplete="off" required>')}<div class="two">${field('Amount', '<input name="amt" inputmode="numeric" placeholder="₹" required>')}${field('Due', `<input type="date" name="date" value="${today()}" required>`)}</div><p class="err" role="alert"></p>${foot('', 'Add bill')}</form>`, el => {
    const f = $('form', el); f.what.focus(); f.onsubmit = ev => { ev.preventDefault(); const amt = +f.amt.value.replace(/[^\d.]/g, ''); if (!amt) return $('.err', f).textContent = 'Type the amount in rupees.'; const back = commit(S => S.money.bills.push({ id: uid(), title: f.what.value.trim(), amt, date: f.date.value })); closeSheet(); toast('Bill added.', back); };
  });
}
export function editSafe() {
  const v = store.S.money.safe;
  sheet('Safe to spend', `<form>${field('Amount left this month', `<input name="amt" inputmode="numeric" value="${v == null ? '' : v.toLocaleString('en-IN')}" placeholder="₹">`)}<p class="note">Type it by hand for now. Your Money planner will fill this in once the two are joined in January.</p>${foot('')}</form>`, el => {
    const f = $('form', el); f.amt.select(); f.onsubmit = ev => { ev.preventDefault(); const s = f.amt.value.replace(/[^\d.]/g, ''); const back = commit(S => S.money.safe = s === '' ? null : +s); closeSheet(); toast('Saved.', back); };
  });
}
