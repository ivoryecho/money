// The Calendar page: a day, a pinned week, a month and a year. All four draw from the same list in cal.js.
import { openBook } from './library.js';
import { openShow, poster, tickTo } from './watch.js';
import { tintOf, cinema, serial, findTitle } from './screen.js';
import { stars, viewing, arrival, print, parcel, STAGES } from './cards.js';
import { store, commit, tidy, today, uid, openDay } from './store.js';
import { spread, week, weekStart, monthGrid, lanes, shift, step, when, over, tally } from './cal.js';
import { rupees, hair, single, bleeds, cycle, slips, tracked, litres } from './logic.js';
import { stream, bead } from './stream.js';
import { live, jobOf } from './jobs.js';
import { add, ym, dim, diff, clock, near, short, long, weekday, monthName, nowMin, MON, MONTH } from './dates.js';
import { icon, mark, sun, boat, svg, flame, candle, rings } from './ink.js';
import { feast, wedding, garland, isBig } from './feast.js';
import { $, $$, esc, on, calm, toast, hideToast, seg, sheet, closeSheet } from './ui.js';
import { editEvent, editTask, editCard, editRepeat, reviewEvent } from './forms.js';
import { flipTask, addTask } from './plan.js';
import { openProject } from './work.js';
import { shrink } from './month.js';
import { picture } from './frame.js';
import { outArt } from './pantry.js';
import { OUTS } from './food.js';
const VIEWS = [['day', 'Day'], ['week', 'Week'], ['month', 'Month'], ['year', 'Year']], HOUR = 56;
let root = null, at = null, seen = '', dirty = null, noteT, drag = null, quietClick = false;
const phone = () => matchMedia('(max-width: 699px)').matches;
const view = () => store.S.settings.calView || 'week', shown = () => store.S.settings.cals;
const count = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const handle = x => x.kind === 'hair' || x.kind === 'plan' || x.kind === 'book' && x.done || x.kind === 'show' && (x.done || x.how === 'now') || x.gone ? '' : `data-mv="${x.kind}|${esc(x.id)}|${x.day}"`;
const key = x => `data-item="${x.kind}|${esc(x.id)}|${x.day}"`;
const timeText = x => x.start == null ? '' : clock(x.start, false);
const jobName = x => { const S = store.S; return x.cal !== 'work' ? 'Personal' : live(S).length > 1 ? jobOf(S, x.kind === 'project' ? S.projects.find(p => p.id === x.id) : x.e || x).name : 'Work'; };
const daysTo = x => { const k = diff(today(), x.day) - (x.part || 0); return k > 0 ? count(k, 'day') + ' to go' : k === 0 ? 'Today' : ''; };
const isWed = x => x.kind === 'event' && x.look === 'wedding', isDay = x => x.kind === 'event' && x.look === 'holiday' || isWed(x), holiday = list => list.find(isBig) || list.find(isDay), art = x => isWed(x) ? wedding(x) : feast(x.title);
const dayName = x => x.len ? `Day ${x.part + 1} of ${x.len + 1}` : '', daySub = x => { const s = [dayName(x), x.note, !x.len && daysTo(x), x.off].filter(Boolean).join(', '); return s.charAt(0).toUpperCase() + s.slice(1); };
// On a day with a function the leave steps back to a few words, and how a day is dressed.
const trim = list => { const leave = list.find(x => isWed(x) && x.len), first = list.find(x => isWed(x) && !x.len); return leave && first ? list.filter(x => x !== leave).map(x => x === first ? { ...x, off: 'on leave' } : x) : list; }, dress = list => { const x = holiday(list); return !x ? '' : !isWed(x) ? 'is-feast' : `is-feast is-wed ${isBig(x) ? 'is-theday' : ''}`; }, hang = (list, ...size) => list.some(isWed) ? garland(...size) : '';
const tickBtn = x => `<button class="tick" aria-pressed="${x.done ? true : x.made ? 'mixed' : false}" aria-label="Done: ${esc(x.title)}">${icon('tick')}</button>`;

/* The heading */
function title(v) {
  const T = today(), h = (b, s, e) => `<b>${b}</b><span><strong>${s}</strong><em>${e}</em></span>`;
  if (v === 'day') return h(+at.slice(8), weekday(at), monthName(at, true));
  if (v === 'month') return h(+at.slice(5, 7), monthName(at), at.slice(0, 4));
  if (v === 'year') { const y = at.slice(0, 4), k = diff(T, `${y}-12-31`); return h(y, k < 0 ? 'Behind you' : y === T.slice(0, 4) ? (k ? `${count(k, 'day')} left` : 'The last day') : `Starts in ${count(diff(T, `${y}-01-01`), 'day')}`, 'Tap a month'); }
  const w = week(at), a = w[0], b = w[6]; return h(`${+a.slice(8)}<i>–</i>${+b.slice(8)}`, ym(a) === ym(b) ? monthName(a) : `${MON[+a.slice(5, 7) - 1]} to ${MON[+b.slice(5, 7) - 1]}`, b.slice(0, 4));
}

/* The pinned week: things look like what they are */
const tilt = id => { let k = 0; for (const c of String(id)) k = (k * 31 + c.charCodeAt(0)) % 997; return ((k % 5) - 2) * .45; };
// A meeting that is over is crossed out like a finished task. A cancelled one keeps its own faded look.
const went = x => x.kind === 'event' && x.start != null && !x.gone && (!LOOK[x.look] || x.look === 'slip') && over(x, today(), nowMin());
const card = (x, cls, body) => `<li class="pinned ${cls} ${x.done ? 'done' : ''} ${x.gone ? 'gone' : ''}" style="--tilt:${tilt(x.id)}deg"><div class="k-card" role="button" tabindex="0" ${key(x)} ${handle(x)}>${body}</div></li>`;
// Once a concert or a play is over, the ticket is torn and there is room to say how it was.
const seenIt = x => card(x, 'seen', `<div class="k-film">${x.pic ? `<span class="k-still">${picture(store.S.shows.find(s => s.ev === x.id && s.pic) || x)}</span>` : `<em><b>${+x.day.slice(8)}</b><small>${MON[+x.day.slice(5, 7) - 1]}</small></em>`}<div><span>Seen</span><strong>${esc(x.title)}</strong>${x.note || x.place ? `<span>${esc(x.note || x.place)}</span>` : ''}${stars(x.stars || 0)}</div></div>${x.review ? `<p>${esc(x.review)}</p>` : ''}`);
const carry = x => `<li class="pinned todo carry" style="--tilt:${tilt(x.id)}deg"><button class="k-head" ${key(x)} ${handle(x)}><strong>${esc(x.title)}</strong></button><ul>${x.items.map((i, k) => `<li class="${i.done ? 'done' : ''}"><button class="tick" data-li="${esc(x.id)}|${k}" aria-pressed="${!!i.done}" aria-label="Got it: ${esc(i.t)}">${icon('tick')}</button><span>${esc(i.t)}</span></li>`).join('')}</ul></li>`;
const cardSub = x => x.type === 'parcel' ? [x.from && `From ${x.from}`, x.courier && `by ${x.courier}`, STAGES[x.state]].filter(Boolean).join(', ') : `${x.items.filter(i => i.done).length} of ${x.items.length} ticked`;
// A film in the cinema is a print on the wall. Series, and films at home, are the card with a poster on it.
const showOf = x => store.S.shows.find(s => s.ev === x.id) || findTitle(store.S, x.title);
function filmed(x) {
  const s = showOf(x), past = over(x, today(), nowMin()), said = { note: x.note || '', rate: x.stars || 0, review: x.review || '' }; if (!s) return past ? seenIt(x) : null;
  if (serial(s)) { const old = (s.seen || []).find(e => e.ended === x.day); return card(x, 'k-viewing', viewing('end', s, { ...said, season: old ? 0 : s.season, eps: old ? old.eps : s.eps })); }
  return cinema(s) ? card(x, 'k-cinema', print(s, { ...said, day: x.day, seen: past, top: past ? `Seen on ${long(x.day).replace(/^\S+ /, '')}` : [weekday(x.day), x.start != null && clock(x.start), x.place].filter(Boolean).join(', ') })) : card(x, 'k-viewing', viewing(past ? 'saw' : 'film', s, said));
}
const screening = x => x.how ? card(x, 'k-viewing', viewing(x.how, x.show, x)) : x.fresh && cinema(x.show) ? card(x, 'k-cinema', print(x.show, { day: x.day, top: 'Coming to cinemas' })) : x.fresh || /:\d+$/.test(x.id) ? card(x, 'k-arrival', arrival(x, today())) : card(x, 'k-viewing', viewing('from', x.show, { b: 1, season: x.show.season, eps: x.show.eps }));
const LOOK = {
  slip: x => card(x, `p-slip ${x.cal} ${went(x) ? 'k-went' : ''}`, `<b class="k-time">${x.start == null ? 'All day' : `${clock(x.start, false)}<small>${clock(x.start).slice(-2)} to ${clock(x.end)}</small>`}</b><strong>${esc(x.title)}</strong><span>${mark(x.cal)}${x.gone ? 'Cancelled' : esc([jobName(x), x.place, x.note].filter(Boolean).join(', '))}</span>`),
  cake: x => { const wed = /\b(wedding|anniversary)\b/i.test(x.title); return card(x, 'cake', `<i class="k-age">${x.years ? `${wed ? '' : `<svg class="ink" viewBox="-8 -11 16 18" aria-hidden="true">${flame}</svg>`}<b>${x.years}</b>` : wed ? rings() : candle()}</i><div><strong>${esc(x.title)}</strong>${[x.turns, x.note, x.count && !x.years && daysTo(x)].filter(Boolean).map(s => `<span>${esc(s)}</span>`).join('')}</div>`); },
  away: x => card(x, 'away', `<strong>${esc(x.title)}</strong><span>${mark(x.cal)}${esc([x.len ? `Day ${x.part + 1} of ${x.len + 1}` : jobName(x), x.note].filter(Boolean).join(', '))}</span>`),
  wedding: x => LOOK.holiday(x),
  holiday: x => card(x, `k-feast ${isBig(x) ? 'k-big' : ''}`, `${art(x)}<div><strong>${esc(x.title)}</strong>${daySub(x) ? `<span>${esc(daySub(x))}</span>` : ''}</div>`),
  visit: x => card(x, 'visit', `<em>Appointment</em><dl><div><dt>When</dt><dd>${x.start == null ? 'All day' : `${clock(x.start)}`}</dd></div><div><dt>For</dt><dd>${esc(x.title)}</dd></div>${x.place ? `<div><dt>Where</dt><dd>${esc(x.place)}</dd></div>` : ''}${x.note ? `<div><dt>Note</dt><dd>${esc(x.note)}</dd></div>` : ''}</dl>`),
  table: x => card(x, 'table', `${outArt(OUTS.find(o => x.title.startsWith(o[2]))?.[0] || 'dine')}<strong>${esc(x.title.replace(/^(?:Dinner out|Lunch out|Order in|Café), /, ''))}</strong><b>${x.start == null ? 'All day' : clock(x.start)}</b><span>${esc([x.title.match(/^(?:Dinner out|Lunch out|Order in|Café)(?=, )/)?.[0], x.note].filter(Boolean).join(', '))}</span>`),
  ticket: x => filmed(x) || card(x, 'ticket', `<div><strong>${esc(x.title)}</strong><span>${esc(x.note || x.place || (x.end ? `Ends ${clock(x.end)}` : 'All day'))}</span></div><em><b>${x.start == null ? +x.day.slice(8) : timeText(x)}</b><small>${x.start == null ? weekday(x.day).slice(0, 3) : clock(x.start).slice(-2)}</small></em>`),
  pass: x => {
    if (x.part) return card(x, 'stay', `<strong>${esc(x.title)}</strong><span>${x.part === x.len ? 'Last day' : `Day ${x.part + 1} of ${x.len + 1}`}</span>`);
    const to = x.title.match(/\bto ([^,]+)$/i)?.[1], back = x.len ? add(x.day, x.len) : null, left = daysTo(x);
    return card(x, 'pass', `<strong>${esc(x.title)}</strong><div class="k-way"><span>Home</span>${svg(120, 26, `<path class="dots" d="M4 19Q60 5 116 19"/><g transform="translate(60 9) scale(.62)">${boat}</g>`)}<span>${esc(to || 'There')}</span></div><dl><div><dt>${x.start == null ? 'Leave' : 'At'}</dt><dd>${x.start == null ? short(x.day) : clock(x.start)}</dd></div>${back ? `<div><dt>Back</dt><dd>${short(back)}</dd></div>` : ''}${left ? `<div><dt>${left === 'Today' ? 'It is' : 'In'}</dt><dd>${left.replace(' to go', '')}</dd></div>` : ''}</dl>`);
  },
  note: x => card(x, 'p-note', `<strong>${esc(x.title)}</strong><span>${x.start != null ? when(x) : x.len ? `Day ${x.part + 1} of ${x.len + 1}` : x.count && daysTo(x) ? daysTo(x) : 'All day'}${x.note ? `<br>${esc(x.note)}` : ''}</span>`),
};
const todo = list => `<li class="pinned todo"><ul>${list.map(x => `<li class="${x.done ? 'done' : ''}">${tickBtn(x)}<button class="k-do" ${key(x)} ${handle(x)}><span>${esc(x.title)}</span>${x.note ? `<small>${esc(x.note)}</small>` : ''}</button>${mark(x.cal)}</li>`).join('')}</ul></li>`;
const bill = x => card(x, 'receipt', `<span>${x.done ? 'Paid' : 'Bill due'}</span><strong>${esc(x.title)}</strong><b>${rupees(x.amt)}</b>`);
const shower = x => card(x, `tagged ${x.ahead ? 'ahead-of' : ''}`, `${icon({ iron: 'iron', parlour: 'mirror' }[x.id] || 'drop')}<div><strong>${esc(x.title)}</strong><span>${x.done ? x.sub || 'Done' : x.late ? `${count(x.late, 'day')} late` : 'and scalp oil'}</span></div>`);
const ends = x => card(x, 'p-slip work', `<strong>${esc(x.title)}</strong><span>${mark('work')}${x.done ? 'Finished' : 'Project due'}</span>`);
const photo = x => card(x, 'photo', `<img src="${esc(x.src)}" alt="${esc(x.title)}" draggable="false">${x.title === 'Picture' ? '' : `<span>${esc(x.title)}</span>`}`);
const planText = x => x.run ? `Planned, day ${x.part + 1} of ${x.run + 1}` : 'Planned';
function pins(list) {
  const ev = list.filter(x => x.kind === 'event'), tasks = list.filter(x => x.kind === 'task'), of = k => list.filter(x => x.kind === k);
  return ev.map(x => (LOOK[x.look] || LOOK.slip)(x)).join('') + of('card').map(x => x.type === 'parcel' ? parcel(x, key(x), handle(x), tilt(x.id), today()) : carry(x)).join('') + of('project').map(ends).join('') + (tasks.length ? todo(tasks) : '') + of('plan').map(x => card(x, 'tagged ahead-of', `<div><strong>${esc(x.title)}</strong><span>${mark(x.cal)}${planText(x)}</span></div>`)).join('') + of('bill').map(bill).join('') + of('hair').map(shower).join('') + of('book').map(x => card(x, 'tagged', `${icon('library')}<div><strong>${esc(x.title)}</strong>${x.sub ? `<span>${esc(x.sub)}</span>` : ''}</div>`)).join('') + of('show').map(screening).join('') + of('pin').map(photo).join('');
}
const small = (m, sel) => `<div class="k-small"><h3>${monthName(m)}</h3><ol aria-label="${monthName(m, true)}">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => `<li aria-hidden="true">${d}</li>`).join('')}${monthGrid(m).map(d => `<li><button data-at="${d}" class="${ym(d) !== m ? 'out' : ''} ${sel(d) ? 'in' : ''} ${d === today() ? 'now-is' : ''}" aria-label="${long(d)}">${+d.slice(8)}</button></li>`).join('')}</ol></div>`;
function weekView() {
  const w = week(at), T = today(), days = spread(store.S, w[0], w[6], T, shown());
  return `<div class="k-board">${w.map(d => { const list = days.get(d); return `<section class="k-day ${d === T ? 'is-today' : ''} ${d < T ? 'gone-by' : ''} ${list.length ? '' : 'bare'} ${dress(list)}" data-day="${d}" aria-label="${long(d)}">${hang(list)}<header><button data-open="${d}" aria-label="Open ${long(d)}"><b>${+d.slice(8)}</b><span>${d === T ? 'Today, ' : ''}${weekday(d)}</span></button><button class="round" data-add="${d}" aria-label="Add to ${long(d)}">${icon('add')}</button></header><ul>${pins(trim(list))}</ul></section>`; }).join('')}
    <aside class="k-side">${small(ym(w[3]), d => w.includes(d))}<label class="k-notes"><span>Notes for this week</span><textarea data-note="${w[0]}" placeholder="Anything to remember">${esc(store.S.weeks[w[0]] || '')}</textarea></label></aside></div>`;
}

/* The day: a schedule board, with the rest of the day beside it */
function dayView() {
  const S = store.S, T = today(), w = week(at), all = spread(S, w[0], w[6], T, shown()), list = all.get(at), timed = list.filter(x => x.kind === 'event' && x.start != null), bigs = trim(list).filter(isDay), rest = trim(list).filter(x => !timed.includes(x) && !isDay(x)), tasks = rest.filter(x => x.kind === 'task'), other = rest.filter(x => x.kind !== 'task' && x.kind !== 'pin'), pics = rest.filter(x => x.kind === 'pin');
  const a = Math.min(S.settings.start, ...timed.map(x => Math.floor(x.start / 60))), b = Math.max(S.settings.end, ...timed.map(x => Math.ceil(x.end / 60))), y = m => (m - a * 60) / 60 * HOUR, now = nowMin(), left = tasks.filter(x => !x.done).length;
  const say = [timed.length && count(timed.length, 'event'), left && `${left} to do`].filter(Boolean).join(', ');
  const line = x => `<li class="${x.done ? 'done' : ''}"><button class="k-row" ${key(x)} ${handle(x)}><strong>${esc(x.title)}</strong><span>${x.kind === 'card' ? esc(cardSub(x)) : x.kind === 'bill' ? `${rupees(x.amt)}, ${x.done ? 'paid' : 'due'}` : x.kind === 'hair' ? (x.done ? x.sub || 'Done' : x.late ? `${count(x.late, 'day')} late` : 'and scalp oil') : x.kind === 'project' ? 'Project due' : x.kind === 'book' ? esc(x.sub || 'Bibliophile') : x.kind === 'show' ? esc(x.sub || 'TV and Movies') : x.kind === 'plan' ? planText(x) : isDay(x) ? esc(daySub(x)) : x.len ? `Day ${x.part + 1} of ${x.len + 1}` : x.turns ? x.turns : x.count && daysTo(x) ? daysTo(x) : 'All day'}</span></button></li>`;
  return `<div class="k-dayview"><div class="k-main"><ol class="k-strip">${w.map(d => `<li><button data-at="${d}" data-day="${d}" aria-label="${long(d)}" ${d === at ? 'aria-current="date"' : ''} class="${d === T ? 'now-is' : ''}"><span>${weekday(d).slice(0, 3)}</span><b>${+d.slice(8)}</b>${holiday(all.get(d)) ? art(holiday(all.get(d))) : `<i>${[...new Set(all.get(d).filter(x => x.kind === 'event').map(x => x.cal))].map(mark).join('')}</i>`}</button></li>`).join('')}</ol>${bigs.map((big, i) => `<button class="k-bigday ${dress(list).replace('is-feast', '')} ${i ? 'k-next' : ''}" ${key(big)}>${i ? '' : hang(list, 15, phone() ? 1 : 3)}${art(big)}<span><strong>${esc(big.title)}</strong>${daySub(big) ? `<span>${esc(daySub(big))}</span>` : ''}</span></button>`).join('')}
    <div class="k-grid box" data-grid="${at}" data-from="${a}" data-to="${b}" style="height:${(b - a) * HOUR + 44}px"><div class="k-hours">${Array.from({ length: b - a + 1 }, (_, i) => `<i style="top:${i * HOUR}px"><span>${(a + i) % 12 || 12} ${(a + i) % 24 < 12 ? 'am' : 'pm'}</span></i>`).join('')}
      <div class="k-slots">${lanes(timed).map(({ x, lane, cols }) => `<div class="k-ev ${x.cal} ${at < T || at === T && x.end <= now ? 'past' : ''} ${x.gone ? 'gone' : ''} ${went(x) ? 'k-went' : ''} ${x.end - x.start < 50 ? 'tiny' : ''}" role="button" tabindex="0" ${key(x)} ${handle(x)} style="top:${y(x.start)}px;height:${Math.max(26, y(x.end) - y(x.start) - 3)}px;left:calc(${lane / cols * 100}% + ${lane ? 4 : 0}px);width:calc(${100 / cols}% - ${lane ? 4 : 0}px)"><strong>${esc(x.title)}</strong><span>${mark(x.cal)}${clock(x.start, false)} to ${clock(x.end)}${x.gone ? ', cancelled' : x.place ? `, ${esc(x.place)}` : ''}</span><i class="k-pull" data-pull="${esc(x.id)}" aria-hidden="true"></i></div>`).join('')}<div class="k-ghost" hidden></div></div>
      ${at === T && now >= a * 60 && now <= b * 60 ? `<div class="k-now" style="top:${y(now)}px">${`<svg class="ink" viewBox="-26 -26 52 52" aria-hidden="true">${sun(9)}</svg>`}</div>` : ''}</div></div></div>
    <aside class="k-rest night"><h2>${say || (bigs.some(isWed) ? 'Nothing else today' : 'A clear day')}</h2>${other.length ? `<ul class="k-rows">${other.map(line).join('')}</ul>` : ''}<h3>To do</h3><ul class="tasks">${tasks.map(x => `<li class="task ${x.done ? 'done' : ''}">${tickBtn(x)}<button class="txt" ${key(x)} ${handle(x)}><span>${esc(x.title)}</span><small>${esc(x.note || '')}</small></button>${mark(x.cal)}</li>`).join('')}</ul><form class="new"><button class="tick" aria-label="Add task">${icon('add')}</button><input name="t" placeholder="Add a task" autocomplete="off" enterkeyhint="done" aria-label="Add a task for ${long(at)}"></form>${pics.length ? `<ul class="k-pics">${pics.map(photo).join('')}</ul>` : ''}<label class="btn k-pic">${icon('image')}Pin a picture<input type="file" accept="image/*" data-pic="${at}"></label></aside></div>`;
}

/* Kept for the month and the year only: period days, and past days when the water or a brushing was missed */
function marks() {
  const S = store.S, T = today(), on = shown().home, from = tracked(S), due = on ? cycle(S, T).due : null, is = d => on && bleeds(S, d, T), flow = d => S.days[d]?.flow || 0;
  const day = d => ({ flow: flow(d), first: !is(add(d, -1)), last: !is(add(d, 1)) });
  return { is, due: due > T ? due : null, slip: d => on ? slips(S, d, T, from) : { water: false, brush: [] },
    line: (a, k) => stream(Array.from({ length: k }, (_, i) => day(add(a, i))), flow(add(a, -1)), flow(add(a, k))) };
}
const slipText = s => [s.water && 'Water not finished', s.brush.length && (s.brush.length > 1 ? 'Didn’t brush' : `Didn’t brush in the ${s.brush[0] === 'am' ? 'morning' : 'evening'}`)].filter(Boolean).join(', ');
const slipMarks = s => s.water || s.brush.length ? `<span class="k-slip" role="img" aria-label="${slipText(s)}" title="${slipText(s)}">${s.water ? icon('short') : ''}${s.brush.length ? icon('bristle') : ''}</span>` : '';
const periodKey = `<span class="k-bled">${bead()}${stream([{ last: true }], 0)}</span>Period`;

/* The month: big dates, and room for its highlights */
const lineOf = (x, own, fresh, reach = 1) => isWed(x) ? `<li class="k-line is-feast"><button ${key(x)} ${handle(x)}><span>${esc(x.title)}${dayName(x) || x.note ? `<small>${esc(dayName(x) || x.note)}</small>` : ''}</span></button></li>` : `<li class="k-line ${isDay(x) ? 'is-feast' : ''} is-${x.kind} ${x.cal} ${x.done || x.gone || went(x) ? 'done' : ''} ${x.look === 'away' ? 'is-away' : ''} ${x.ahead ? 'ahead-of' : ''} ${x.next ? 'k-wash' : ''} ${x.len || x.run ? `span ${x.run ? 'is-run' : ''} ${x.part && !own ? 'from' : ''} ${x.part < (x.len || x.run) && !own ? 'to' : ''}` : ''}" ${reach > 1 ? `style="--reach:${reach}"` : ''}><button ${key(x)} ${handle(x)}>${x.len || x.run && x.part ? '' : x.next ? icon('drop') : mark(x.cal)}<span>${(x.len || x.run) && x.part && !own && !fresh && (diff(weekStart(x.day), x.day)) ? '&nbsp;' : esc(x.title)}${x.start != null ? `<small>${clock(x.start)}</small>` : ''}</span>${x.start != null ? '' : x.years ? `<b>${x.years}</b>` : ''}</button></li>`;
function agenda(d, list) {
  const row = x => `<li class="${x.done || went(x) ? 'done' : ''}">${x.kind === 'task' ? tickBtn(x) : `<b class="k-t">${x.start == null ? '' : clock(x.start)}</b>`}<button class="k-row ${isDay(x) ? 'is-feast' : ''}" ${key(x)} ${handle(x)}>${isDay(x) ? `${art(x)}<span><strong>${esc(x.title)}</strong>${esc(daySub(x))}</span></button></li>` : `<strong>${esc(x.title)}</strong><span>${mark(x.cal)}${x.kind === 'card' ? esc(cardSub(x)) : x.kind === 'bill' ? rupees(x.amt) : x.kind === 'hair' ? 'and scalp oil' : x.kind === 'project' ? 'Project due' : x.kind === 'book' ? esc(x.sub || 'Bibliophile') : x.kind === 'show' ? esc(x.sub || 'TV and Movies') : x.kind === 'plan' ? planText(x) : x.kind === 'task' ? esc([jobName(x), x.note].filter(Boolean).join(', ')) : x.len ? `Day ${x.part + 1} of ${x.len + 1}` : x.gone ? 'Cancelled' : esc([jobName(x), x.turns, x.place, x.note].filter(Boolean).join(', '))}</span></button></li>`}`;
  return `<section class="k-agenda" aria-label="${long(d)}"><header><h2>${d === today() ? 'Today' : long(d)}</h2><button class="link" data-open="${d}">Open day</button><button class="round" data-add="${d}" aria-label="Add to ${long(d)}">${icon('add')}</button></header><ul>${trim(list).filter(x => x.kind !== 'pin').map(row).join('')}</ul>${list.length ? '' : '<p class="none">Nothing here yet.</p>'}</section>`;
}
// The month keeps to what is planned. What I happened to watch stays on the week and the day.
const noted = days => { for (const [d, l] of days) days.set(d, l.filter(x => !x.how)); return days; };
function monthView() {
  const m = ym(at), T = today(), g = monthGrid(m), days = noted(spread(store.S, g[0], g.at(-1), T, shown())), small = phone(), high = store.S.months[m] || [], K = marks();
  const sum = tally(store.S, m, T, nowMin(), shown()), split = o => ['work', 'home'].filter(c => shown()[c]).map(c => `<span>${mark(c)}${o[c]} ${c === 'work' ? 'work' : 'personal'}</span>`).join(''), num = (o, one, many) => `<div><dd>${o.work + o.home}</dd><dt>${o.work + o.home === 1 ? one : many}</dt>${split(o)}</div>`, ahead = sum.next.filter(x => !isWed(x)), soon = ahead.filter((x, i, l) => l.findIndex(y => y.id === x.id) === i).slice(0, 4); // a weekly meeting shows once
  const special = g.filter(d => ym(d) === m).flatMap(d => days.get(d).filter(isDay)), feasts = special.filter(x => !isWed(x)), wed = special.filter(x => isWed(x) && !x.part);
  const cell = d => { const l = trim(days.get(d)).filter(x => x.kind !== 'pin'), s = K.slip(d), bled = K.is(d), run = bled ? `<i class="k-run" role="img" aria-label="Period">${K.line(d, 1)}${K.is(add(d, -1)) ? '' : bead()}</i>` : d === K.due ? `<i class="k-run" role="img" aria-label="Period expected" title="Period expected, a guess">${bead('guess')}</i>` : '', pic = days.get(d).find(x => x.kind === 'pin'), big = holiday(l), cls = `k-cell ${dress(l)} ${ym(d) !== m ? 'out' : ''} ${d === T ? 'is-today' : ''} ${d < T ? 'gone-by' : ''} ${small && d === at ? 'picked' : ''}`;
    return small ? `<button class="${cls}" data-at="${d}" data-day="${d}" aria-label="${long(d)}, ${big ? esc(big.title) + ', ' : ''}${count(l.length, 'thing')}${bled ? ', period' : d === K.due ? ', period expected' : ''}${slipText(s) ? `, ${slipText(s).toLowerCase()}` : ''}" ${d === at ? 'aria-pressed="true"' : ''}>${run}<b>${+d.slice(8)}</b>${big ? art(big) : `<i>${l.filter(x => !x.ahead).slice(0, 3).map(x => x.next ? icon('drop') : mark(x.cal)).join('')}</i>`}${slipMarks(s)}</button>`
      : `<section class="${cls}" data-day="${d}" aria-label="${long(d)}">${run}${hang(l, 10)}<header><button data-open="${d}" aria-label="Open ${long(d)}"><b>${+d.slice(8)}</b></button>${pic ? `<img src="${esc(pic.src)}" alt="">` : ''}${big ? art(big) : ''}${slipMarks(s)}<button class="k-plus" data-add="${d}" aria-label="Add to ${long(d)}">${icon('add')}</button></header><ul>${l.map(x => { if (!x.len && !x.run || big) return lineOf(x, !!big); const wd = diff(weekStart(d), d), feast = k => !!holiday(days.get(add(d, k)) || []); let r = 1; while (wd + r < 7 && x.part + r <= (x.len || x.run) && !feast(r)) r++; const fresh = wd > 0 && feast(-1); return lineOf(x, false, fresh, !x.part || !wd || fresh ? r : 1); }).join('')}</ul></section>`; };
  const out = [...days.values()].flat().filter(x => x.kind === 'show' && x.fresh && ym(x.day) === m);
  return `<div class="k-monthview"><div class="k-month box"><ol class="k-names" aria-hidden="true">${week(T).map(d => `<li>${small ? weekday(d)[0] : weekday(d).slice(0, 3)}</li>`).join('')}</ol><div class="k-cells">${g.map(cell).join('')}</div>${shown().home ? `<p class="k-key k-body"><span>${periodKey}</span><span>${icon('short')}Under ${litres(store.S.settings.goal)} of water</span><span>${icon('bristle')}Didn’t brush both times</span></p>` : ''}</div>${small ? agenda(at, days.get(at)) : ''}
    <aside class="k-high night"><h2>Highlights of ${monthName(m)}</h2><dl class="k-nums">${num(sum.events, 'event done', 'events done')}${num(sum.tasks, 'task done', 'tasks done')}<div class="wide"><dd>${rupees(sum.spent)}</dd><dt>spent</dt>${sum.bills ? `<span>${rupees(sum.bills)} of it on bills</span>` : sum.spent ? '' : '<span>Type “coffee 250” and it counts here</span>'}</div></dl>
      ${wed.length ? `<h3>The wedding</h3><ul>${wed.sort((a, b) => !!a.len - !!b.len || a.day.localeCompare(b.day)).map(x => `<li><button class="k-row is-feast" ${key(x)}>${art(x)}<span><strong>${esc(x.title)}</strong>${x.len ? `${short(x.day)} to ${short(add(x.day, x.len))}` : `${weekday(x.day)} ${+x.day.slice(8)}${x.note ? `, ${esc(x.note.toLowerCase())}` : ''}`}</span></button></li>`).join('')}</ul>` : ''}
      ${feasts.length ? `<h3>${count(feasts.length, 'holiday')}</h3><ul>${feasts.map(x => `<li><button class="k-row is-feast" ${key(x)}>${art(x)}<span><strong>${esc(x.title)}</strong>${weekday(x.day)} ${+x.day.slice(8)}</span></button></li>`).join('')}</ul>` : ''}
      ${m < ym(T) ? '' : `<h3>${ahead.length ? count(ahead.length, wed.length ? 'other event' : 'upcoming event') : 'Nothing else this month'}</h3><ul>${soon.map(x => `<li><button class="k-row" ${key(x)}><strong>${esc(x.title)}</strong><span>${mark(x.cal)}${[short(x.day), x.start != null ? clock(x.start) : '', x.turns, x.count && !x.turns ? daysTo(x) : ''].filter(Boolean).join(', ')}</span></button></li>`).join('')}</ul>${ahead.length > soon.length ? `<p>And ${ahead.length - soon.length} more</p>` : ''}`}
      ${out.length ? `<h3>Coming to watch</h3><ul>${out.map(x => `<li><button class="k-row k-show" ${key(x)}><i class="c-${tintOf(x.show)}">${poster(x.show)}</i><span><strong>${esc(x.title)}</strong>${short(x.day)}. ${esc(x.sub)}</span></button></li>`).join('')}</ul>` : ''}
      <h3>Worth remembering</h3><ul>${high.map(h => `<li class="mine"><span>${esc(h.text)}</span><button class="k-x" data-unhigh="${esc(h.id)}" aria-label="Remove ${esc(h.text)}">${icon('close')}</button></li>`).join('')}</ul><form class="new"><button class="tick" aria-label="Add highlight">${icon('add')}</button><input name="h" placeholder="Add a highlight" autocomplete="off" enterkeyhint="done" aria-label="Add a highlight"></form></aside></div>`;
}

/* The year */
function yearView() {
  const y = at.slice(0, 4), T = today(), days = spread(store.S, `${y}-01-01`, `${y}-12-31`, T, shown()), K = marks();
  return `<ol class="k-year">${MONTH.map((name, i) => { const m = `${y}-${String(i + 1).padStart(2, '0')}`, l = Array.from({ length: dim(m) }, (_, k) => days.get(`${m}-${String(k + 1).padStart(2, '0')}`)), ev = l.flat().filter(x => x.kind === 'event' && !x.part && x.look !== 'holiday' && !(isWed(x) && x.len)), todo = l.flat().filter(x => x.kind === 'task' && !x.done && !x.again).length, lead = diff(weekStart(`${m}-01`), `${m}-01`), id = k => `${m}-${String(k + 1).padStart(2, '0')}`, S = l.map((_, k) => K.slip(id(k))), dry = S.filter(s => s.water).length, teeth = S.filter(s => s.brush.length).length;
    // One line for each week it runs through, laid over the row.
    const at = (k, n, body) => `<u style="grid-area:${Math.floor((k + lead) / 7) + 1}/${(k + lead) % 7 + 1}/auto/span ${n}">${body}</u>`, runs = []; for (let k = 0; k < l.length; k++) if (K.is(id(k))) { let n = 1; while (k + n < l.length && (k + n + lead) % 7 && K.is(id(k + n))) n++; runs.push(at(k, n, K.line(id(k), n))); k += n - 1; } else if (id(k) === K.due) runs.push(at(k, 1, bead('guess')));
    return `<li><button class="k-tile ${m === ym(T) ? 'night' : ''} ${m < ym(T) ? 'gone-by' : ''}" data-month="${m}" aria-label="Open ${name} ${y}"><span class="k-top"><b>${name}</b><small>${[ev.length && count(ev.length, 'event'), todo && `${todo} to do`].filter(Boolean).join(', ') || 'Clear'}</small>${dry || teeth ? `<em>${dry ? `<span role="img" aria-label="Water not finished on ${count(dry, 'day')}">${icon('short')}${dry}</span>` : ''}${teeth ? `<span role="img" aria-label="Didn’t brush both times on ${count(teeth, 'day')}">${icon('bristle')}${teeth}</span>` : ''}</em>` : ''}</span><span class="k-mini">${'<i></i>'.repeat(lead)}${l.map((x, k) => { const e = x.filter(x => x.kind === 'event'); return `<i class="${`${m}-${String(k + 1).padStart(2, '0')}` === T ? 'now-is' : ''} ${e.some(isWed) ? `wedday ${e.some(isBig) ? 'theday' : ''}` : e.some(isDay) ? 'feastday' : e.some(x => x.count) ? 'count' : e.length ? 'has' : ''}">${k + 1}${S[k].water || S[k].brush.length ? `<s>${S[k].water ? '<q class="dry"></q>' : ''}${S[k].brush.length ? '<q class="teeth"></q>' : ''}</s>` : ''}</i>`; }).join('')}${runs.join('')}</span>${l.flat().filter(x => x.kind === 'show' && x.fresh).map(x => `<span class="k-out">${icon('watch')}<span>${esc(x.title)}, ${short(x.day)}</span></span>`).join('')}</button></li>`; }).join('')}</ol><p class="k-key"><i class="k-mini"><i class="has">8</i></i>Something planned<i class="k-mini"><i class="count">8</i></i>Counting down to it<i class="k-mini"><i class="feastday">8</i></i>Holiday${[...days.values()].some(l => l.some(isWed)) ? '<i class="k-mini"><i class="wedday theday">8</i></i>The wedding' : ''}</p>${shown().home ? `<p class="k-key k-body"><span>${periodKey}</span><span><q class="dry"></q>${icon('short')}Under ${litres(store.S.settings.goal)} of water</span><span><q class="teeth"></q>${icon('bristle')}Didn’t brush both times</span></p>` : ''}`;
}
const DRAW = { day: dayView, week: weekView, month: monthView, year: yearView };

/* The small card that opens on a tap: what it is, and everything a drag can do */
const find = k => { const [kind, id, day] = k.split('|'); return spread(store.S, day, day, today()).get(day)?.find(x => x.kind === kind && x.id === id); };
const itemKey = el => el.dataset.item;
function place(p, el) { hideToast(); p.hidden = false; popY = scrollY; const r = el.getBoundingClientRect(), b = p.getBoundingClientRect(), floor = innerHeight - (phone() ? 96 : 12); let y = r.bottom + 8; if (y + b.height > floor) y = r.top - b.height - 8; y = Math.max(8, Math.min(y, floor - b.height)); p.style.left = Math.max(12, Math.min(innerWidth - b.width - 12, r.left)) + 'px'; p.style.top = y + 'px'; }
let popFrom = null, popY = 0;
function open(el) {
  const x = find(itemKey(el)), p = $('#pop'); if (!x) return; popFrom = el; const T = today(), k = `${x.kind}|${x.id}|${x.day}`, move = '<button class="btn" data-by="-1">Day earlier</button><button class="btn" data-by="1">Day later</button>';
  const said = { show: () => `<p>${long(x.day)}${x.sub ? `<br>${esc(x.sub)}` : ''}</p>${x.done || !/:\d+$/.test(x.id) ? '' : '<p>If I move it, the ones after it move too.</p>'}`, book: () => `<p>${long(x.day)}${x.sub ? `<br>${esc(x.sub)}` : ''}</p>`, plan: () => `<p>${long(x.day)}. It comes back by itself, and joins your list when the month is near.</p>`, event: () => `<p>${long(x.day)}${x.len ? `, day ${x.part + 1} of ${x.len + 1}` : ''}<br>${x.gone ? 'Cancelled this time' : x.turns || when(x)}${x.every ? `, every ${x.every}` : ''}${x.place ? `<br>${esc(x.place)}` : ''}${x.note ? `<br>${esc(x.note)}` : ''}</p>${x.stars ? stars(x.stars) : ''}`, card: () => `<p>${x.type === 'parcel' ? `${esc(cardSub(x))}<br>Expected ${near(x.day, T)}` : `${long(x.day)}, ${cardSub(x)}`}</p>`, bill: () => `<p>${rupees(x.amt)}, ${x.done ? 'paid' : `due ${near(x.day, T)}`}</p>`, project: () => `<p>Project due ${near(x.day, T)}</p>`, pin: () => `<p>Pinned to ${long(x.day)}</p>`,
    hair: () => `<p>${x.done ? `${x.id === 'parlour' ? `${x.sub}, on ` : 'Done on '}${long(x.day)}.` : x.late ? `${count(x.late, 'day')} late. It waits for you.` : x.ahead ? `Expected ${long(x.day)}. It moves with the day you really do it.` : `Due ${near(x.day, T)}, with scalp oil.`}</p>` }[x.kind]();
  const rate = x.kind === 'event' && x.look === 'ticket' && over(x, T, nowMin());
  const ep = x.kind !== 'show' || x.done ? 0 : x.how === 'now' ? x.b : /:\d+$/.test(x.id) && x.day <= T ? +x.id.split(':').at(-1) : 0;
  const acts = { show: `${ep ? `<button class="btn main" data-ep="${ep}">Watched episode ${ep}</button>` : ''}<button class="btn ${ep ? '' : 'main'}" data-show>Open</button>${x.done || x.how === 'now' ? '' : move}`, book: `<button class="btn main" data-book>Open book</button>${x.done ? '' : move}`, plan: '<button class="btn main" data-rep>Change how it repeats</button>', event: `${rate ? '<button class="btn main" data-rate>Rate and review</button><button class="btn" data-edit>Edit</button>' : '<button class="btn main" data-edit>Edit</button>'}${x.every ? `<button class="btn" data-off>${x.gone ? 'It’s on again' : 'Cancel this one'}</button>` : ''}${x.gone ? '' : move}`, card: `${x.type === 'parcel' && x.state < 2 ? `<button class="btn main" data-stage>${x.state ? 'It’s here' : 'It’s on the way'}</button>` : ''}<button class="btn" data-editc>Edit</button>${move}`, bill: `<button class="btn main" data-paid>${x.done ? 'Not paid yet' : 'Paid'}</button>${x.done ? '' : move}`, project: `<button class="btn main" data-go>Open project</button>${move}`, pin: `${move}<button class="btn" data-unpin>Remove</button>`, hair: x.next && x.day <= T ? '<button class="btn main" data-washed>Done today</button>' : '' }[x.kind];
  p.dataset.k = k; p.innerHTML = `<header><h2>${esc(x.title)}</h2><button class="k-x" data-shut aria-label="Close">${icon('close')}</button></header>${said}<p class="who">${mark(x.cal)}${esc(jobName(x))}${x.count && daysTo(x) ? `, ${daysTo(x).toLowerCase()}` : ''}</p>${acts ? `<div class="acts">${acts}</div>` : ''}`; place(p, el); $('.btn', p)?.focus({ preventScroll: true });
}
function addTo(d, el) {
  const p = $('#pop'); popFrom = el; p.dataset.k = `add||${d}`; p.innerHTML = `<header><h2>${d === today() ? 'Today' : long(d)}</h2><button class="k-x" data-shut aria-label="Close">${icon('close')}</button></header><div class="acts"><button class="btn main" data-new="event">Event</button><button class="btn" data-new="task">Task</button><button class="btn" data-new="parcel">Parcel</button><button class="btn" data-new="list">List to carry</button><label class="btn k-pic">Picture<input type="file" accept="image/*" data-pic="${d}"></label></div>`; place(p, el); $('.btn', p).focus({ preventScroll: true });
}
const hide = back => { const p = $('#pop'); if (!p || p.hidden) return; p.hidden = true; p.innerHTML = ''; if (back && popFrom?.isConnected) popFrom.focus({ preventScroll: true }); popFrom = null; };
function moveTo(k, to, start = null) {
  const [kind, id, from] = k.split('|'), x = find(k); if (!x || from === to && (start == null || start === x.start)) return;
  const back = commit(S => shift(S, kind, id, from, to, start)); toast(from === to ? `${x.title} is now at ${clock(start)}.` : `${x.title} moved to ${near(to, today())}${start != null && start !== x.start ? `, ${clock(start)}` : ''}.`, back);
}
async function pic(input) {
  const d = input.dataset.pic, f = input.files[0]; if (!f) return; hide(); try { const src = await shrink(f, 640), back = commit(S => S.pins.push({ id: uid(), date: d, src, text: '' })); toast(`Pinned to ${near(d, today())}.`, back); } catch { toast('That file would not open. Try a JPG or PNG.'); }
}

/* Picking things up. A mouse drags at once, a finger holds first so the page can still scroll. */
function lift(src, e) {
  const k = src.dataset.mv, box = src.closest('.pinned, .k-ev, li') || src, r = box.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY, touch = e.pointerType !== 'mouse', x = find(k); let px = x0, py = y0, ghost, over = null, start = null, raf, hold;
  const begin = () => {
    drag = { k }; hide(); hideToast(); ghost = box.cloneNode(true); ghost.classList.add('k-held'); ghost.removeAttribute('id'); Object.assign(ghost.style, { width: r.width + 'px', height: r.height + 'px', left: r.left + 'px', top: r.top + 'px' }); (root.querySelector('.k-view') || root).append(ghost); box.classList.add('k-lifted'); document.body.classList.add('k-dragging'); navigator.vibrate?.(8); loop();
  };
  const target = () => { ghost.style.translate = `${px - x0}px ${py - y0}px`; const el = document.elementFromPoint(px, py), grid = el?.closest('[data-grid]'), day = el?.closest('[data-day]'); const g = $('.k-ghost', root); start = null;
    if (grid && x.start != null) { const s = $('.k-slots', grid).getBoundingClientRect(), a = +grid.dataset.from * 60, b = +grid.dataset.to * 60, len = x.end - x.start; start = Math.max(a, Math.min(Math.max(a, Math.min(b, 1439) - len), Math.round((a + (py - (y0 - r.top) - s.top) / HOUR * 60) / 15) * 15)); g.hidden = false; g.style.top = (start - a) / 60 * HOUR + 'px'; g.style.height = Math.max(26, len / 60 * HOUR - 3) + 'px'; g.textContent = `${clock(start, false)} to ${clock(start + len)}`; } else if (g) g.hidden = true;
    const to = grid && x.start != null ? grid : day; if (to !== over) { over?.classList.remove('k-over'); over = to; if (to && to !== grid) to.classList.add('k-over'); } };
  const loop = () => { const edge = 70, low = innerHeight - (phone() ? 140 : edge), by = py < edge ? py - edge : py > low ? py - low : 0; if (by) scrollBy(0, by * .25); target(); raf = requestAnimationFrame(loop); };
  const mv = m => { px = m.clientX; py = m.clientY; if (drag) return; const far = Math.hypot(px - x0, py - y0); if (touch) { if (far > 9) stop(); } else if (far > 5) begin(); };
  const stop = m => {
    clearTimeout(hold); cancelAnimationFrame(raf); removeEventListener('pointermove', mv); removeEventListener('pointerup', stop); removeEventListener('pointercancel', stop); removeEventListener('keydown', esc1); if (!drag) return;
    drag = null; quietClick = true; setTimeout(() => quietClick = false, 60); document.body.classList.remove('k-dragging'); box.classList.remove('k-lifted'); over?.classList.remove('k-over'); ghost.remove(); const g = $('.k-ghost', root); if (g) g.hidden = true;
    if (m?.type === 'pointerup' && over) moveTo(k, over.dataset.grid || over.dataset.day, start);
  };
  const esc1 = ev => { if (ev.key === 'Escape') stop(); };
  if (touch) hold = setTimeout(begin, 260); addEventListener('pointermove', mv); addEventListener('pointerup', stop); addEventListener('pointercancel', stop); addEventListener('keydown', esc1);
}
// Pull the bottom edge of an event to make it longer or shorter.
function pull(h, e) {
  const el = h.closest('.k-ev'), ev = store.S.events.find(x => x.id === h.dataset.pull), y0 = e.clientY; let end = ev.end; drag = { pull: true }; h.setPointerCapture(e.pointerId); el.classList.add('pulling');
  const mv = m => { end = Math.max(ev.start + 15, Math.min(1439, Math.round((ev.end + (m.clientY - y0) / HOUR * 60) / 15) * 15)); el.style.height = Math.max(26, (end - ev.start) / 60 * HOUR - 3) + 'px'; $('span', el).textContent = `${clock(ev.start, false)} to ${clock(end)}`; };
  const up = m => { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up); drag = null; quietClick = true; setTimeout(() => quietClick = false, 60); if (m.type === 'pointerup' && end !== ev.end) { const back = commit(S => single(S, ev.id, at).end = end); toast(`${ev.title} ends at ${clock(end)}.`, back); } else page.update(root); };
  h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
}

const go = (v, d, back = true) => { page.flush(); at = d; if (v !== view()) tidy(S => { S.settings.calView = v; return true; }); hide(); page.update(root); if (back && scrollY > 200) scrollTo({ top: 0, behavior: calm() ? 'instant' : 'smooth' }); };
export const page = {
  html: bar => `<header class="head"><h1 class="k-title" aria-live="polite"></h1><div class="side">${bar}</div></header>
    <div class="k-bar"><div class="k-views">${seg('k-view', VIEWS, 'week')}</div><div class="k-nav"><button class="round" data-step="-1" aria-label="Back">${icon('back')}</button><button class="btn" data-now>Today</button><button class="round" data-step="1" aria-label="Forward">${icon('on')}</button></div><div class="k-show" role="group" aria-label="Show"><button data-cal="work">${mark('work')}<span>Work</span></button><button data-cal="home">${mark('home')}<span>Personal</span></button></div><button class="btn main" data-new-event>${icon('add')}Event</button></div><button class="k-shower" data-shower hidden></button><div class="k-view"></div>`,
  home() { go(view(), today()); }, hide: () => hide(),
  mount(el) {
    root = el; at ||= today(); seen = '';
    $('.k-views', el).addEventListener('change', e => { const v = e.target.value; go(v, at, false); });
    on(el, 'click', '[data-step]', b => go(view(), step(view(), at, +b.dataset.step), false)); $('[data-now]', el).onclick = () => go(view(), today(), false);
    on(el, 'click', '[data-cal]', b => { const c = b.dataset.cal, was = { ...shown() }, next = { ...was, [c]: !was[c] }; if (!next.work && !next.home) next[c === 'work' ? 'home' : 'work'] = true; tidy(S => { S.settings.cals = next; return true; }); hide(); this.update(el); });
    $('[data-new-event]', el).onclick = () => { const T = today(), v = view(), d = v === 'day' || v === 'month' && phone() ? at : v === 'week' ? (weekStart(T) === weekStart(at) ? T : weekStart(at)) : v === 'month' ? (ym(T) === ym(at) ? T : `${ym(at)}-01`) : T; editEvent(null, { date: d, cal: shown().home ? 'home' : 'work' }); };
    const V = $('.k-view', el);
    V.addEventListener('click', e => { if (quietClick) { e.stopPropagation(); e.preventDefault(); } }, true);
    $('[data-shower]', el).onclick = () => { const h = hair(store.S, today()), d = h.due < today() ? today() : h.due; go(view() === 'year' ? 'month' : view(), d); }; on(V, 'click', '[data-open]', b => go('day', b.dataset.open)); on(V, 'click', '[data-month]', b => go('month', `${b.dataset.month}-01` === `${ym(today())}-01` ? today() : `${b.dataset.month}-01`)); on(V, 'click', '[data-at]', b => go(view(), b.dataset.at, false)); on(V, 'click', '[data-add]', b => addTo(b.dataset.add, b));
    on(V, 'click', '.tick[aria-pressed]', b => { if (b.dataset.li) { const [id, k] = b.dataset.li.split('|'); return void commit(S => { const i = S.pins.find(x => x.id === id).items[k]; i.done = !i.done; }); } const t = $('[data-item]', b.parentNode); if (t) flipTask(t.dataset.item.split('|')[1]); });
    on(V, 'click', '[data-step-to]', b => { const [id, i] = b.dataset.stepTo.split('|'); if (store.S.pins.find(x => x.id === id).state === +i) return; const back = commit(S => S.pins.find(x => x.id === id).state = +i); toast(`${store.S.pins.find(x => x.id === id).text}: ${STAGES[+i].toLowerCase()}.`, back); });
    on(V, 'click', '[data-item]', b => { const [kind, id] = b.dataset.item.split('|'); if (kind === 'task') { hide(); editTask(id); } else open(b); });
    V.addEventListener('keydown', e => { const b = e.target.closest('div[data-item]'); if (b && e.target === b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(b); } });
    on(V, 'click', '.k-slots', (s, e) => { if (e.target !== s) return; if (!$('#pop').hidden) return; const g = s.closest('[data-grid]'), m = Math.min(1380, Math.floor((+g.dataset.from * 60 + (e.clientY - s.getBoundingClientRect().top) / HOUR * 60) / 30) * 30); editEvent(null, { date: at, start: m, end: m + 60 > 1439 ? 1439 : m + 60, cal: shown().home ? 'home' : 'work' }); });
    V.addEventListener('pointerdown', e => { if (e.button || drag) return; const h = e.target.closest('[data-pull]'); if (h) { e.preventDefault(); return pull(h, e); } if (e.target.closest('.tick')) return; const s = e.target.closest('[data-mv]'); if (s) lift(s, e); });
    V.addEventListener('touchmove', e => { if (drag) e.preventDefault(); }, { passive: false }); V.addEventListener('contextmenu', e => { if (e.target.closest('[data-mv]') && matchMedia('(pointer: coarse)').matches) e.preventDefault(); }); V.addEventListener('dragstart', e => e.preventDefault());
    V.addEventListener('submit', e => { e.preventDefault(); const i = e.target.t || e.target.h, v = i.value.trim(); if (!v) return i.focus(); if (i.name === 't') addTask({ text: v, date: at, cal: shown().home ? 'home' : 'work' }); else commit(S => (S.months[ym(at)] ||= []).push({ id: uid(), text: v })); $(`[name=${i.name}]`, V).focus({ preventScroll: true }); });
    on(V, 'click', '[data-unhigh]', b => { const m = ym(at), back = commit(S => S.months[m] = S.months[m].filter(h => h.id !== b.dataset.unhigh)); toast('Taken out.', back); });
    V.addEventListener('input', e => { const t = e.target.closest('[data-note]'); if (!t) return; dirty = [t.dataset.note, t.value]; clearTimeout(noteT); noteT = setTimeout(() => this.flush(), 500); }); addEventListener('pagehide', () => this.flush());
    for (const x of [V, $('#pop')]) x.addEventListener('change', e => { if (e.target.dataset.pic) pic(e.target); });
    if (!page.wired) { page.wired = true; this.wirePop(); let was = phone(); addEventListener('resize', () => { hide(); if (was !== phone()) { was = phone(); if (!root.hidden) this.update(root); } }); addEventListener('scroll', () => { if (!drag && Math.abs(scrollY - popY) > 24) hide(); }, { passive: true }); }
  },
  wirePop() {
    const p = $('#pop'); addEventListener('keydown', e => { if (e.key === 'Escape') hide(true); }); addEventListener('pointerdown', e => { if (!p.hidden && !p.contains(e.target)) { hide(); if (e.target.closest('.k-slots') && !e.target.closest('[data-item]')) { quietClick = true; setTimeout(() => quietClick = false, 350); } } });
    p.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const k = p.dataset.k, [kind, id, d] = k.split('|'), S = store.S; if ('shut' in b.dataset) return hide(true); hide();
      if (b.dataset.new === 'parcel' || b.dataset.new === 'list') return editCard(b.dataset.new, null, d);
      if (b.dataset.new) return b.dataset.new === 'event' ? editEvent(null, { date: d, cal: shown().home ? 'home' : 'work' }) : editTask(null, { date: d, cal: shown().home ? 'home' : 'work' });
      if (b.dataset.by) return moveTo(k, add(d, +b.dataset.by)); if ('off' in b.dataset) { const was = S.events.find(x => x.id === id).offs?.includes(d), back = commit(S => { const e = S.events.find(x => x.id === id); e.offs = was ? e.offs.filter(x => x !== d) : [...(e.offs || []), d]; }); return toast(was ? 'It’s on again.' : 'Cancelled for this day only.', back); } if ('rate' in b.dataset) return reviewEvent(id); if ('editc' in b.dataset) return editCard(S.pins.find(x => x.id === id).type, id); if ('stage' in b.dataset) { const back = commit(S => S.pins.find(x => x.id === id).state++), c = store.S.pins.find(x => x.id === id); return toast(`${c.text}: ${STAGES[c.state].toLowerCase()}.`, back); } if ('edit' in b.dataset) return editEvent(id); if ('go' in b.dataset) { openProject(id); location.hash = 'work'; return; }
      if (b.dataset.ep) return tickTo(id.split(':')[0], +b.dataset.ep); if ('show' in b.dataset) return openShow(id.split(':')[0]); if ('book' in b.dataset) return openBook(id.split(':')[0]); if ('rep' in b.dataset) return editRepeat(id); if ('paid' in b.dataset) { const x = S.money.bills.find(x => x.id === id), was = x.paid, back = commit(S => S.money.bills.find(x => x.id === id).paid = was ? null : today()); return toast(was ? `${x.title} is waiting again.` : `${x.title} is paid.`, back); }
      if ('unpin' in b.dataset) { const back = commit(S => S.pins = S.pins.filter(x => x.id !== id)); return toast('Picture taken down.', back); }
      if ('washed' in b.dataset) { const back = commit(S => S.hair.log.push(today())); toast(`Next head shower is ${near(hair(store.S, today()).due, today())}.`, back); }
    });
  },
  flush() { clearTimeout(noteT); if (!dirty) return; const [w, v] = dirty; dirty = null; hideToast(); tidy(S => { if (v) S.weeks[w] = v; else delete S.weeks[w]; return true; }); },
  glide() { if (view() === 'day' && at === today() && !drag) { const n = $('.k-now', root), g = $('.k-grid', root); if (n) n.style.top = (nowMin() - g.dataset.from * 60) / 60 * HOUR + 'px'; } },
  update(el) {
    if (drag) return; this.flush(); { const h = hair(store.S, today()), b = $('[data-shower]', el); b.hidden = !h.due || !shown().home; if (h.due) { const T = today(); b.innerHTML = `${icon('drop')}<span>${h.doneToday ? 'Next head' : 'Head'} shower <b>${h.late ? `${count(h.late, 'day')} late` : h.due === T ? 'today' : diff(T, h.due) === 1 ? 'tomorrow' : `in ${count(diff(T, h.due), 'day')}`}</b>${h.due > T ? `, ${weekday(h.due).slice(0, 3)} ${short(h.due)}` : ''}</span>`; } } const v = view(), V = $('.k-view', el), T = today(), same = `${v}|${v === 'day' ? at : v === 'week' ? weekStart(at) : v === 'month' ? ym(at) : at.slice(0, 4)}`, f = document.activeElement, focus = V.contains(f) && (f.dataset.item ? `[data-item="${CSS.escape(f.dataset.item)}"]` : f.dataset.at ? `[data-at="${f.dataset.at}"]` : f.name ? `[name=${f.name}]` : null);
    $('.k-title', el).innerHTML = title(v); $(`[name=k-view][value=${v}]`, el).checked = true; el.dataset.view = v;
    for (const b of $$('[data-cal]', el)) { b.setAttribute('aria-pressed', shown()[b.dataset.cal]); }
    const word = { day: 'day', week: 'week', month: 'month', year: 'year' }[v]; $('[data-step="-1"]', el).setAttribute('aria-label', `Previous ${word}`); $('[data-step="1"]', el).setAttribute('aria-label', `Next ${word}`);
    V.innerHTML = DRAW[v](); if (same !== seen) { const [pv, pd] = seen.split('|'), [, d] = same.split('|'); V.classList.remove('k-in', 'k-fwd', 'k-back'); void V.offsetWidth; if (seen) V.classList.add('k-in', pv === v ? (d > pd ? 'k-fwd' : 'k-back') : 'k-swap'); seen = same; }
    if (focus) $(focus, V)?.focus({ preventScroll: true });
  },
};
