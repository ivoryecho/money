// The Looking back page: the week, the month and my year in days. It arrives filled in; all I do is decide what comes along.
import { store, commit, today, dayOf } from './store.js';
import { add, addM, dim, diff, ym, weekday, monthName, short, long, hours, near, pad, MON, n as dayNo } from './dates.js';
import { rupees, litres } from './logic.js';
import { weekStart } from './cal.js';
import { brushed, brushes } from './aims.js';
import { readHabit } from './shelf.js';
import { weekEnd, monthEnd, daysIn, moodOf, firstDay, firstSpend, measures, measure, isGood, runOf, numbers, doings, leftOver, canWait, close, lookKey, nextStart, weekFor, monthFor, won, ahead } from './look.js';
import { jobOf } from './jobs.js';
import { tiles, openMedal } from './dream.js';
import { wheel, mountWheel } from './wheel.js';
import { MOOD } from './body.js';
import { flipTask } from './plan.js';
import { icon, mouth, moonLit, mark } from './ink.js';
import { $, $$, esc, on, calm, seg, setText, toast } from './ui.js';
const S_ = () => store.S, many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, cap = s => s.replace(/^./, c => c.toUpperCase()), TABS = [['week', 'Week'], ['month', 'Month'], ['year', 'My year in days']];
let at = {}, day = null, all = false, what = 'mood', spot = null, picks = {}, root = null, shown = '';
const tab = () => { const t = location.hash.split('/')[1]; return ['month', 'year'].includes(t) ? t : 'week'; };
const from = () => tab() === 'week' ? at.week : `${at.month}-01`, to = () => tab() === 'week' ? weekEnd(at.week) : monthEnd(at.month);
export const openBack = (t, v) => { if (v) at[t] = v; day = null; all = false; picks = {}; const h = t === 'week' ? 'look' : `look/${t}`; if (location.hash === `#${h}`) page.update(root); else location.hash = h; };
const span = (a, b) => ym(a) === ym(b) ? `${+a.slice(8)} to ${short(b)}` : `${short(a)} to ${short(b)}`;

/* One day in the week, top to bottom: the night, the water, the mood, the brushing, the book */
const moonAt = m => `<svg class="lk-moon" viewBox="-13 -13 26 26" aria-hidden="true"><circle r="11.500"/>${m == null ? '' : `<path d="${moonLit(11.5, Math.min(1, m / 480))}"/>`}</svg>`;
const dropAt = f => { const y = 26 - Math.min(1, f) * 22; return `<svg class="lk-drop" viewBox="0 0 24 28" aria-hidden="true"><path class="lk-fill" d="M12 3q7.500 9 7.500 14.500a7.500 7.500 0 0 1-15 0Q4.500 12 12 3z" style="clip-path:inset(${(y / 28 * 100).toFixed(1)}% 0 0 0)"/><path d="M12 3q7.500 9 7.500 14.500a7.500 7.500 0 0 1-15 0Q4.500 12 12 3z"/></svg>`; };
const rows = S => [['moon', 'Sleep'], ['drop', 'Water'], ['care', 'Mood'], ...(brushes(S) ? [['bristle', 'Brushing']] : []), ...(readHabit(S) ? [['notebook', 'Reading']] : [])];
function dayCol(d) {
  const S = S_(), T = today(), x = dayOf(S, d), yet = d > T, v = moodOf(x), has = p => S.care[p].some(s => /brush|teeth/i.test(s.name) && x.care?.[p]?.ids.includes(s.id)), am = has('am'), pm = has('pm'), rd = readHabit(S), read = rd && x.habits.includes(rd.id);
  const say = [x.sleep != null && `slept ${hours(x.sleep)}`, x.water && `${litres(x.water)} of water`, v != null && `mood ${MOOD[v].toLowerCase()}`, brushes(S) && brushed(S, d) ? 'brushed twice' : (am || pm) && 'brushed once', read && 'read a book'].filter(Boolean).join(', ') || (yet ? 'still to come' : 'nothing written down');
  return `<button class="lk-day ${yet ? 'yet' : ''} ${d === T ? 'is' : ''}" data-day="${d}" data-fk="d${d}" aria-pressed="${day === d}" ${yet ? 'disabled' : ''} aria-label="${long(d)}: ${say}"><span class="lk-date"><small>${weekday(d).slice(0, 3)}</small><b>${+d.slice(8)}</b></span>
    <span>${moonAt(x.sleep)}<small>${x.sleep == null ? '' : `${Math.round(x.sleep / 6) / 10}h`}</small></span><span>${dropAt(x.water / S.settings.goal)}<small>${x.water ? `${+(x.water / 1000).toFixed(1)} L` : ''}</small></span><span class="lk-mood ${v == null ? '' : 'on'}">${v == null ? '<i></i>' : mouth(v)}<small>${v == null ? '' : MOOD[v]}</small></span>
    ${brushes(S) ? `<span class="lk-two"><i class="${am ? 'on' : ''}">${am ? icon('tick') : ''}</i><i class="${pm ? 'on' : ''}">${pm ? icon('tick') : ''}</i></span>` : ''}${rd ? `<span class="lk-read ${read ? 'on' : ''}">${read ? icon('notebook') : '<i></i>'}</span>` : ''}</button>`;
}
const big = (v, t) => `<div><dd>${v}</dd><dt>${t}</dt></div>`;
const split = m => `${Math.floor(m / 60)}<em>h</em>${m % 60 ? ` ${m % 60}<em>m</em>` : ''}`;
function figures(tier) {
  const S = S_(), N = numbers(S, from(), to(), today());
  return `<dl class="lk-nums">${N.sleep == null ? '' : big(split(N.sleep), N.nights === 1 ? 'on the one night logged' : `a night, over ${N.nights} nights`)}${big(`${N.water}<em>/${N.past}</em>`, `${N.past === 1 ? 'day' : 'days'} of finishing my water`)}${big(N.tasks, `${N.tasks === 1 ? 'task' : 'tasks'} ticked off`)}${N.steps != null ? big(N.steps.toLocaleString('en-IN'), 'steps on a usual day') : ''}${N.spent ? big(rupees(N.spent), 'spent, of what I wrote down') : ''}</dl>`;
}
const weekPanel = () => `<section class="night lk-panel lk-wk" aria-label="How the week went"><div class="lk-table"><div class="lk-names" aria-hidden="true"><span></span>${rows(S_()).map(([i, n]) => `<span>${i === 'care' ? mouth(4) : icon(i)}<b>${n}</b></span>`).join('')}</div>${daysIn(from(), to()).map(dayCol).join('')}</div>${figures('week')}</section>`;

/* The month: its own page, the moods, and one line for each thing I keep up */
function monthPanel() {
  const S = S_(), T = today(), m = at.month, c = S.covers[m], l = daysIn(from(), to()), kept = measures(S).filter(x => x.id !== 'mood' && l.some(d => d <= T && x.level(S, d, T) != null));
  return `<section class="night lk-panel lk-mo" aria-label="How the month went"><div class="lk-leaf ${c ? 'art' : ''}" ${c ? `style="--art:url(${c})"` : ''} aria-hidden="true">${c ? '<i></i>' : ''}<b>${+m.slice(5)}</b><span>${monthName(m)}</span></div>
    <div class="lk-moods"><h2>Mood</h2><ol class="lk-cal" style="--first:${(dayNo(`${m}-01`) + 3) % 7 + 1}">${[...'MTWTFSS'].map(x => `<li class="lk-wd" aria-hidden="true">${x}</li>`).join('')}${l.map(d => { const v = moodOf(dayOf(S, d)); return `<li class="${v != null ? `on l${v}` : d > T ? 'yet' : ''} ${d === T ? 'is' : ''}" ${v != null ? `title="${long(d)}, ${MOOD[v]}" role="img" aria-label="${long(d)}, ${MOOD[v]}"` : ''}>${v != null ? mouth(v) : +d.slice(8)}</li>`; }).join('')}</ol></div>${figures('month')}
    ${kept.length ? `<div class="lk-lines">${kept.map(x => { const r = runOf(S, x, from(), to(), T); return `<div><b>${esc(x.name)}</b><ol style="--n:${l.length}" aria-hidden="true">${l.map(d => { const v = d > T ? null : x.level(S, d, T); return `<li class="${d > T ? 'yet' : v == null ? '' : `on l${v}`}"></li>`; }).join('')}</ol><span>${r.n} ${r.n === 1 ? x.unit.replace(/^days/, 'day').replace(/^nights/, 'night') : x.unit}</span></div>`; }).join('')}</div>` : ''}</section>`;
}

/* What got done */
const ART = { task: 'tick', event: 'calendar', holiday: 'star', dream: 'flag', learn: 'learn', book: 'library', show: 'watch', move: 'fitness', bill: 'purse', hair: 'shower', note: 'star' };
const item = x => `<li><i class="lk-art">${icon(ART[x.kind])}</i><span>${esc(x.title)}${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</span></li>`;
function done() {
  const S = S_(), T = today(), D = new Date(), map = doings(S, from(), to(), T, D.getHours() * 60 + D.getMinutes()), week = tab() === 'week', high = week ? [] : S.months[at.month] || [];
  let l = [...map].filter(([d]) => !day || d === day), total = l.reduce((a, [, x]) => a + x.length, 0), hid = 0;
  if (!week && !all) { l = l.map(([d, x]) => [d, x.filter(y => ['holiday', 'dream', 'book', 'learn'].includes(y.kind) || y.kind === 'show' && !/^Episode/.test(y.sub) || y.kind === 'event' && !y.every)]); hid = total - l.reduce((a, [, x]) => a + x.length, 0); }
  else if (week && !all && !day && total > 14) { let left = 12; l = l.reverse().map(([d, x]) => { const y = x.slice(0, left); left -= y.length; return [d, y]; }).reverse(); hid = total - 12; }
  l = l.filter(([, x]) => x.length);
  return `<section class="lk-done" aria-label="What got done"><header><h2>${day ? (day === T ? 'Today' : long(day)) : week ? 'What got done' : 'Worth remembering'}</h2>${day ? '<button class="link" data-whole data-fk="whole">The whole week</button>' : ''}</header>
    ${high.length ? `<ul class="lk-high">${high.map(h => item({ kind: 'note', title: h.text })).join('')}</ul>` : ''}${l.length ? `<ol class="lk-log">${l.map(([d, x]) => `<li>${day ? '' : `<time datetime="${d}"><b>${+d.slice(8)}</b><small>${weekday(d).slice(0, 3)}</small></time>`}<ul>${x.map(item).join('')}</ul></li>`).join('')}</ol>` : high.length ? '' : `<p class="lk-calm">${day ? 'Nothing written down for this day. Quiet days count too.' : week ? 'Nothing ticked off yet. Quiet weeks count too.' : 'Nothing big yet. Highlights you add on the Calendar show up here.'}</p>`}
    ${hid > 0 ? `<button class="btn" data-all data-fk="all">Show ${week ? 'all' : 'the everyday things too'}${week ? ` ${total}` : `, ${hid}`}</button>` : all && !day ? '<button class="link" data-all data-fk="all">Show less</button>' : ''}</section>`;
}

/* What comes along */
const key = () => tab() === 'week' ? at.week : at.month, recent = () => tab() === 'week' ? at.week >= add(weekStart(today()), -7) : at.month >= addM(ym(today()), -1);
const goes = () => nextStart(tab(), key(), today()), whenGoes = () => { const d = goes(); return d === today() ? 'Today' : tab() === 'week' ? weekday(d) : short(d); };
const name = () => tab() === 'week' ? 'the new week' : monthName(addM(at.month, 1));
const label = () => { const l = leftOver(S_(), to(), today()), n = l.filter(t => (picks[t.id] || 'next') === 'next').length; return n ? `Carry over ${n} and start ${name()}` : `Start ${name()}`; };
function tidyUp() {
  if (!recent()) return ''; const S = S_(), T = today(), l = leftOver(S, to(), T), was = S.looks[lookKey(tab(), key())], w = tab();
  return `<section class="box lk-carry" aria-label="Carry over"><header><h2>${l.length ? 'What comes along?' : was ? 'All wrapped up' : 'Nothing left over'}</h2></header>
    ${l.length ? `<p class="note">${many(l.length, 'thing')} from before ${l.length === 1 ? 'is' : 'are'} still open. ${l.length === 1 ? 'Take it' : 'Take each one'} along, leave it for someday, or let it go.</p><ul>${l.map(t => `<li><div class="lk-what"><button class="tick" data-tick="${t.id}" aria-label="Done: ${esc(t.text)}">${icon('tick')}</button><p>${esc(t.text)}<small>${mark(t.cal)}${[cap(near(t.date, T)), t.project && S.projects.find(p => p.id === t.project)?.name || t.cal === 'work' && jobOf(S, t)?.name].filter(Boolean).map(esc).join(', ')}</small></p></div>${seg(`k-${t.id}`, [['next', whenGoes()], ...(canWait(t) ? [['some', 'Someday']] : []), ['drop', 'Let go']], picks[t.id] || 'next')}</li>`).join('')}</ul>` : `<p class="note">${was ? `You closed ${w === 'week' ? 'this week' : monthName(at.month)} ${/^(today|yesterday)$/i.test(near(was, T)) ? near(was, T).toLowerCase() : `on ${near(was, T)}`}.` : w === 'week' ? 'Every task up to here is done or has a new day. A clean start.' : 'Every task up to here is done. A clean start.'}</p>`}
    ${!l.length && (was || key() !== (w === 'week' ? weekFor(S, T) : monthFor(S, T))) ? '' : `<button class="btn main" data-close data-fk="close">${label()}</button>`}</section>`;
}

const medalRow = () => { const l = won(S_(), tab(), key(), today()), w = tab(); return `<section class="lk-medals" aria-label="Medals"><header><h2>Medals</h2><a class="link" href="#dream/medals">See all</a></header>${l.length ? `<ul class="md">${tiles(l.slice(0, 8))}</ul>` : `<p class="lk-calm">${key() === (w === 'week' ? weekStart(today()) : ym(today())) ? 'None yet. There is still time.' : `None this ${w}. The next one starts fresh.`}</p>`}</section>`; };
function next() {
  const S = S_(), T = today(), w = tab() === 'week', a = w ? add(at.week, 7) : `${addM(at.month, 1)}-01`, b = w ? weekEnd(a) : monthEnd(ym(a)); if (b < T) return '';
  const l = ahead(S, a, b, T, !w).filter(x => x.list.length), cut = w ? 3 : 4;
  return `<section class="lk-next" aria-label="What is next"><header><h2>${w ? 'Next week' : monthName(ym(a))}</h2><a class="link" href="#calendar">Calendar</a></header>${l.length ? `<ol class="lk-log">${l.slice(0, 9).map(({ d, list }) => `<li><time datetime="${d}"><b>${+d.slice(8)}</b><small>${weekday(d).slice(0, 3)}</small></time><p>${list.slice(0, cut).map(x => `<span class="${x.holiday ? 'lk-hol' : ''}">${esc(x.title)}</span>`).join('')}${list.length > cut ? `<small>and ${list.length - cut} more</small>` : ''}</p></li>`).join('')}</ol>${l.length > 9 ? `<p class="lk-calm">And ${l.length - 9} more days with something on them.</p>` : ''}` : '<p class="lk-calm">Nothing planned yet. Wide open.</p>'}</section>`;
}

/* My year in days */
const years = () => { const a = +(firstDay(S_()) || today()).slice(0, 4), T = +today().slice(0, 4); return [Math.min(a, T), Math.max(T, 2027)]; };
function yearPanel() {
  const y = at.year, S = S_(), cells = []; for (let m = 1; m <= 12; m++) for (let d = 1; d <= dim(`${y}-${pad(m)}`); d++) cells.push(`<button data-spot="${y}-${pad(m)}-${pad(d)}" style="--m:${m};--d:${d}" tabindex="-1"></button>`);
  return `<section class="night lk-panel lk-yr" aria-label="My year in days"><div class="lk-shows" role="group" aria-label="What the squares show">${measures(S).map(m => `<button data-what="${esc(m.id)}" data-fk="w${esc(m.id)}">${esc(m.name)}</button>`).join('')}</div>
    <div class="lk-count"><b></b><p><span></span><small></small></p></div><div class="lk-grid" role="group" aria-label="The days of ${y}. The arrow keys move from day to day.">${MON.map((x, i) => `<span class="lk-m" style="--m:${i + 1}" aria-hidden="true">${x}</span>`).join('')}${Array.from({ length: 31 }, (_, i) => `<span class="lk-n" style="--d:${i + 1}" aria-hidden="true">${i + 1}</span>`).join('')}${cells.join('')}</div>
    <div class="lk-foot"><div class="lk-say"><b></b><span></span></div><button class="btn" data-week></button><p class="lk-key" aria-hidden="true"></p></div></section>`;
}
const LEVEL = { mood: MOOD, sleep: ['Under 5 hours', '5 hours', '6 hours', '7 hours', '8 or more'], water: ['A start', 'A quarter', 'Half', 'Nearly', 'All of it'], 'h:steps': ['A start', 'A quarter', 'Half', 'Nearly', 'All of it'] };
const said = (m, d, v) => { const S = S_(), x = dayOf(S, d); if (d > today()) return 'Still to come'; if (m.id === 'spend') { const l = S.money.spends.filter(s => s.date === d); return v != null ? 'Nothing spent' : l.length ? `${rupees(l.reduce((a, s) => a + s.amt, 0))} spent` : 'Before you wrote spending down'; } if (m.id === 'h:steps') return v == null ? 'Nothing written down' : `${S.fit[d].steps.toLocaleString('en-IN')} steps`; if (v == null) return m.id.startsWith('h:') && S.days[d] ? 'Not this day' : 'Nothing written down'; return m.id === 'mood' ? MOOD[v] : m.id === 'sleep' ? hours(x.sleep) : m.id === 'water' ? litres(x.water) : 'Done'; };
function paintYear() {
  const S = S_(), T = today(), y = at.year, m = measure(S, what), P = $('.lk-yr', root); what = m.id; if (!spot || +spot.slice(0, 4) !== y) spot = y === +T.slice(0, 4) ? T : `${y}-01-01`;
  $$('[data-what]', P).forEach(b => b.setAttribute('aria-pressed', b.dataset.what === what)); P.classList.toggle('faces', what === 'mood');
  for (const b of $$('[data-spot]', P)) { const d = b.dataset.spot, v = d > T ? null : m.level(S, d, T), c = `${d > T ? 'yet' : ''} ${v != null ? `on l${v}` : ''} ${d === T ? 'is' : ''}`.replace(/\s+/g, ' ').trim(); if (b.className !== c) b.className = c; const f = what === 'mood' && v != null ? v : ''; if (b.dataset.f !== String(f)) { b.dataset.f = f; b.innerHTML = f === '' ? '' : mouth(v); } b.setAttribute('aria-label', `${long(d)}: ${said(m, d, v)}`); b.setAttribute('aria-pressed', d === spot); b.tabIndex = d === spot ? 0 : -1; }
  const r = runOf(S, m, `${y}-01-01`, `${y}-12-31`, T); setText($('.lk-count b', P), String(r.n)); setText($('.lk-count span', P), r.n === 1 ? m.unit.replace(/^(\w+ )?(day|night)s/, '$1$2') : m.unit);
  setText($('.lk-count small', P), m.id === 'spend' && !firstSpend(S) ? 'These start to count with your first spending in Money.' : r.best > 1 ? `Longest run: ${r.best} in a row, ${span(r.from, r.to)}` : !r.seen ? (y > +T.slice(0, 4) ? 'The whole year is still ahead.' : 'It lights up as you log your days.') : `${many(r.seen, 'day')} logged so far`);
  const v = spot > T ? null : m.level(S, spot, T), wk = $('[data-week]', P); setText($('.lk-say b', P), said(m, spot, v)); setText($('.lk-say span', P), spot === T ? `Today, ${short(spot)}` : long(spot)); wk.hidden = spot > T; setText(wk, 'See that week');
  const names = LEVEL[m.id], K = $('.lk-key', P); K.innerHTML = names ? names.map((n, i) => `<span><i class="on l${i}">${m.id === 'mood' ? mouth(i) : ''}</i>${n}</span>`).join('') : `<span><i class="on l4"></i>${m.id === 'spend' ? 'Nothing spent' : 'Done'}</span><span><i></i>${m.id === 'spend' ? 'Spent something' : 'Not this day'}</span>`;
}

const sum = () => {
  const S = S_(), T = today(), t = tab(); if (t === 'year') { const y = String(at.year), left = y === T.slice(0, 4) ? diff(T, `${y}-12-31`) : null; return left == null ? (y > T ? `${dim(`${y}-02`) === 29 ? 366 : 365} days, all still to come.` : 'One square for every day.') : left ? `${many(left, 'day')} left in ${y}.` : `The last day of ${y}.`; }
  const N = numbers(S, from(), to(), T), l = recent() ? leftOver(S, to(), T).length : 0, was = S.looks[lookKey(t, key())];
  return l ? `${many(l, 'thing')} to take along, or let go.` : was ? 'Looked back, and closed. Well done.' : !N.any ? `Nothing written down this ${t}. That’s fine.` : N.tasks > 4 ? 'Look how much got done.' : `Here’s how it ${to() >= T ? 'is going' : 'went'}.`;
};
export const page = {
  html: bar => `<header class="head"><h1 class="title"><b>Looking back</b></h1><p class="sum big"></p><div class="side">${bar}</div></header><div class="lk-nav">${seg('lktab', TABS, 'week')}<div class="lk-step"><button class="round" data-step="-1" aria-label="The one before">${icon('back')}</button><p aria-live="polite"><b></b><small></small></p><button class="round" data-step="1" aria-label="The next one">${icon('on')}</button></div></div><div class="lk-body"></div>`,
  mount(el) {
    root = el; shown = ''; const T = today(); at = { week: at.week || weekFor(S_(), T), month: at.month || monthFor(S_(), T), year: at.year || +T.slice(0, 4) };
    const draw = () => this.update(el); mountWheel(el, () => at.month);
    el.addEventListener('change', e => { const i = e.target; if (i.name === 'lktab') openBack(i.value); else if (i.name?.startsWith('k-')) { picks[i.name.slice(2)] = i.value; setText($('[data-close]', el), label()); } });
    on(el, 'click', '[data-step]', b => { const k = +b.dataset.step, t = tab(); day = null; all = false; picks = {}; if (t === 'week') at.week = add(at.week, 7 * k); else if (t === 'month') at.month = addM(at.month, k); else at.year += k; draw(); });
    on(el, 'click', '[data-day]', b => { day = day === b.dataset.day ? null : b.dataset.day; draw(); }); on(el, 'click', '[data-whole]', () => { day = null; draw(); }); on(el, 'click', '[data-all]', () => { all = !all; draw(); });
    on(el, 'click', '[data-tick]', b => flipTask(b.dataset.tick)); on(el, 'click', '[data-medal]', b => openMedal(b.dataset.medal));
    on(el, 'click', '[data-close]', () => { const t = tab(), k = key(), T = today(), l = leftOver(S_(), to(), T), p = Object.fromEntries(l.map(x => [x.id, picks[x.id] || 'next'])), n = l.filter(x => p[x.id] === 'next').length, back = commit(S => close(S, t, k, p, T)); picks = {}; draw(); toast(t === 'week' ? (n ? `Done. ${many(n, 'thing')} moved along.` : 'Done. A clean start.') : `Hello, ${monthName(addM(k, 1))}.`, back); });
    on(el, 'click', '[data-what]', b => { what = b.dataset.what; paintYear(); }); on(el, 'click', '[data-spot]', b => { spot = b.dataset.spot; paintYear(); }); on(el, 'click', '[data-week]', () => { const d = spot; at.week = weekStart(d); openBack('week'); day = d; draw(); });
    el.addEventListener('keydown', e => { const b = e.target.closest?.('[data-spot]'); if (!b) return; const tall = innerWidth < 700, d = b.dataset.spot, one = { ArrowRight: tall ? 'm' : 1, ArrowLeft: tall ? '-m' : -1, ArrowDown: tall ? 1 : 'm', ArrowUp: tall ? -1 : '-m' }[e.key]; if (!one) return; e.preventDefault(); const mv = s => { const m = addM(ym(d), s); return `${m}-${pad(Math.min(+d.slice(8), dim(m)))}`; }, to = one === 'm' ? mv(1) : one === '-m' ? mv(-1) : add(d, one); if (+to.slice(0, 4) !== at.year) return; spot = to; paintYear(); $(`[data-spot="${to}"]`, el).focus(); });
  },
  update(el) {
    if (!el) return; const m = location.hash.split('/')[2]; if (/^\d{4}-\d\d$/.test(m)) { at.month = m <= ym(today()) ? m : ym(today()); day = null; all = false; picks = {}; history.replaceState(null, '', '#look/month'); }
    const t = tab(), T = today(), step = $$('.lk-step .round', el), r = $(`[name=lktab][value=${t}]`, el); if (!r.checked) r.checked = true; el.dataset.tab = t;
    const w = weekStart(T), first = firstDay(S_()) || T, [b, s] = t === 'week' ? [at.week === w ? 'This week' : at.week === add(w, -7) ? 'Last week' : 'Week', span(at.week, weekEnd(at.week))] : t === 'month' ? [monthName(at.month), at.month.slice(0, 4)] : [String(at.year), 'My year'];
    setText($('.lk-step b', el), b); setText($('.lk-step small', el), s); const [y0, y1] = years(); step[0].disabled = t === 'week' ? at.week <= weekStart(first) : t === 'month' ? at.month <= ym(first) : at.year <= y0; step[1].disabled = t === 'week' ? at.week >= w : t === 'month' ? at.month >= ym(T) : at.year >= y1; setText($('.sum.big', el), sum());
    const body = $('.lk-body', el), html = t === 'year' ? yearPanel() : `${t === 'week' ? weekPanel() : monthPanel() + wheel(at.month)}<div class="lk-pair"><div>${tidyUp()}${medalRow()}</div>${done()}</div>${next()}`;
    if (html !== shown) { shown = html; const fk = document.activeElement?.closest?.('.lk-body') && document.activeElement.dataset.fk; body.innerHTML = html; if (fk) $(`[data-fk="${CSS.escape(fk)}"]`, body)?.focus({ preventScroll: true }); }
    if (t === 'year') { const bare = !$('.lk-yr [aria-pressed]', body); if (bare && !calm()) { const y = $('.lk-yr', body); y.classList.add('dark'); paintYear(); y.getBoundingClientRect(); requestAnimationFrame(() => y.classList.remove('dark')); } else paintYear(); }
  },
};
