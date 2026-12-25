// The period log: when it started, when it ended, how it was. Logged on Today and Self-care; the calendar shows it on the month and the year only.
import { store, commit, today, dayOf, openDay, uid } from './store.js';
import { cycle, bleeds } from './logic.js';
import { add, diff, long, short, near, weekday } from './dates.js';
import { icon } from './ink.js';
import { $, $$, on, setText, sheet, closeSheet, toast, field } from './ui.js';
const FLOW = ['Light', 'Medium', 'Heavy'], days = n => `${n} ${n === 1 ? 'day' : 'days'}`;

// One period on a sheet: the two dates, and every one so far underneath.
export function editPeriod(id = null) {
  const T = today(), now = store.S.period.find(p => p.id === id), list = [...store.S.period].sort((a, b) => b.start.localeCompare(a.start));
  sheet(now ? 'This period' : 'Add a period', `<form><div class="two">${field('First day', `<input type="date" name="start" max="${T}" value="${now?.start || T}" required>`)}${field('Last day', `<input type="date" name="end" max="${T}" value="${now?.end || ''}">`)}</div><p class="note">Leave the last day empty if it’s still going.</p><p class="err" role="alert"></p><footer>${now ? '<button type="button" class="link" data-del>Remove</button>' : '<span></span>'}<button class="btn main">Save</button></footer></form>
    ${list.length ? `<h3>So far</h3><ul class="went-on">${list.map((p, i) => `<li><b>${short(p.start)}</b><span>${p.end ? `to ${short(p.end)}, ${days(diff(p.start, p.end) + 1)}` : i ? 'No last day yet' : 'Still going'}${list[i + 1] ? `<br>${diff(list[i + 1].start, p.start)} days after the one before` : ''}</span><button type="button" class="btn" data-open="${p.id}">Edit</button></li>`).join('')}</ul>` : ''}`, el => {
    const f = $('form', el), err = t => $('.err', f).textContent = t; on(el, 'click', '[data-open]', b => editPeriod(b.dataset.open));
    on(el, 'click', '[data-del]', () => { const back = commit(S => S.period = S.period.filter(p => p.id !== id)); closeSheet(); toast('Taken out.', back); });
    f.onsubmit = e => { e.preventDefault(); const start = f.start.value, end = f.end.value || null; if (!start || start > T || end > T) return err('Pick today or a day before it.'); if (end && end < start) return err('The last day is before the first.');
      const last = end || T; if (store.S.period.some(p => p.id !== id && p.start <= last && (p.end || p.start) >= start)) return err('That runs into another one below. Edit that one instead.');
      if (!end && store.S.period.some(p => p.id !== id && p.start > start)) return err('There’s a later one, so this needs a last day.');
      const back = commit(S => { const p = S.period.find(p => p.id === id); if (p) Object.assign(p, { start, end }); else S.period.push({ id: uid(), start, end }); }); closeSheet(); toast('Saved.', back); };
  });
}

export const period = {
  id: 'cycle', name: 'Period', cls: 'flat',
  html: () => `<header><h2>Period</h2><button class="link" data-log>Past dates</button></header><div class="cyc"><div class="cyc-now"><b></b><p></p></div><ol class="cyc-run"></ol><div class="cyc-do"><div class="flow" role="group" aria-label="How heavy today">${FLOW.map((n, i) => `<button data-flow="${i + 1}"><i>${icon('drop').repeat(i + 1)}</i>${n}</button>`).join('')}<button data-cramps>Cramps</button></div><button class="btn main" data-go></button></div></div>`,
  mount(el) {
    on(el, 'click', '[data-log]', () => editPeriod());
    on(el, 'click', '[data-go]', b => { const T = today(), c = cycle(store.S, T), k = b.dataset.go;
      if (k === 'start') return toast('Marked. Go easy today.', commit(S => S.period.push({ id: uid(), start: T, end: null })));
      if (k === 'end') return toast(`Marked. That was ${days(c.day)}.`, commit(S => S.period.find(p => p.id === c.last.id).end = T));
      if (k === 'reopen') return toast('Still going, then.', commit(S => S.period.find(p => p.id === c.last.id).end = null)); editPeriod(c.last.id); });
    on(el, 'click', '[data-flow]', b => commit(S => { const d = openDay(S, today()), n = +b.dataset.flow; if (d.flow === n) delete d.flow; else d.flow = n; }));
    on(el, 'click', '[data-cramps]', () => commit(S => { const d = openDay(S, today()); if (d.cramps) delete d.cramps; else d.cramps = true; }));
  },
  update(el) {
    const S = store.S, T = today(), c = cycle(S, T), d = dayOf(S, T), go = $('[data-go]', el), left = c.due ? diff(T, c.due) : null, endedNow = c.last?.end === T;
    setText($('.cyc-now b', el), !c.last ? 'Not logged yet' : c.on ? `Day ${c.day}` : c.forgot ? 'Has it ended?' : endedNow ? 'Ended today' : left > 0 ? `${days(left)} to go` : `Day ${c.day}`);
    setText($('.cyc-now p', el), !c.last ? 'Tap when it starts, or add your last one.' : c.on ? `Started ${near(c.last.start, T)}${diff(c.last.start, T) > 1 ? `, ${short(c.last.start)}` : ''}.` : c.forgot ? `It started on ${long(c.last.start)}.` : c.due ? `${left < 0 ? 'Was expected' : 'Expected'} around ${long(c.due)}. A guess, from ${c.gaps === 1 ? 'your last two' : `your last ${c.gaps + 1}`}.` : `Of your cycle. The last one started ${short(c.last.start)}. After two I can guess the next.`);
    go.dataset.go = c.on ? 'end' : c.forgot ? 'fix' : endedNow ? 'reopen' : 'start'; setText(go, c.on ? 'It ended today' : c.forgot ? 'Add the last day' : endedNow ? 'Not yet, actually' : 'It started today'); go.classList.toggle('main', !c.on && !endedNow);
    $('.flow', el).hidden = !bleeds(S, T, T); $$('[data-flow]', el).forEach(b => b.setAttribute('aria-pressed', d.flow === +b.dataset.flow)); $('[data-cramps]', el).setAttribute('aria-pressed', !!d.cramps);
    const n = c.last ? Math.min(60, Math.max(c.day, c.due ? diff(c.last.start, c.due) + 1 : 28)) : 0, run = $('.cyc-run', el); run.hidden = !n; run.style.setProperty('--n', n);
    run.innerHTML = Array.from({ length: n }, (_, i) => { const x = add(c.last.start, i), edge = i === 0 || x === T || x === c.due; return `<li class="${[bleeds(S, x, T) && 'bled', x === T && 'is', x === c.due && 'due', x > T && 'yet'].filter(Boolean).join(' ')}"><i></i>${edge ? `<small>${x === T ? 'Today' : short(x)}</small>` : ''}</li>`; }).join('');
    run.setAttribute('aria-label', n ? `Since ${short(c.last.start)}, day by day` : '');
  },
};
