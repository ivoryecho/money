// Work: a box on Today, and a page of its own with what's due, what slipped, the week ahead and projects.
import { store, commit, today } from './store.js';
import { workDay, workAhead, progress, nextStep, finished, taskNote, stageText } from './logic.js';
import { rule, nextDate, daysOff } from './repeat.js';
import { live, inJob, off, tag, mainJob } from './jobs.js';
import { clock, nowMin, near, diff, weekday, short, long, ym } from './dates.js';
import { icon, track } from './ink.js';
import { $, esc, on, toast, keyed, setText } from './ui.js';
import { editEvent, editTask, editProject, editRepeat, editJob, pastJobs } from './forms.js';
import { row, paint, addTask, flipTask } from './plan.js';
let openId = null, noteT, allOf = null, job = null; // job: the one being looked at on the Work page, or all of them
const FEW = 8; // a long project shows this many steps until asked for the rest
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
// By what needs doing first. A repeating month leaves the list once it is over and done.
const projects = (only = job) => { const S = store.S, k = p => p.due || nextStep(S, p.id) || '9'; return S.projects.filter(p => inJob(S, p, only) && !off(S, p) && !(p.rep && p.month < ym(today()) && finished(S, p))).sort((a, b) => finished(S, a) - finished(S, b) || k(a).localeCompare(k(b))); };
const current = () => store.S.projects.find(p => p.id === openId && inJob(store.S, p, job) && !off(store.S, p)) || projects()[0];
// The names along the top of the open project. Months of one repeating job share a name, and the order never shifts as steps get ticked.
const family = p => store.S.repeats.some(r => r.id === p.rep) ? p.rep : p.id;
const families = () => { const on = new Set([...projects(), current()].filter(Boolean).map(family)), keys = [...new Set(store.S.projects.map(family))]; return keys.filter(k => on.has(k)).map(k => ({ k, name: (store.S.repeats.find(r => r.id === k) || store.S.projects.find(p => p.id === k)).name })); };
const months = p => { const on = projects(); return store.S.projects.filter(x => family(x) === family(p) && (on.includes(x) || x.id === p.id)).sort((a, b) => (a.month || '').localeCompare(b.month || '')); };
export const openProject = id => { openId = id; job = null; };

const summary = only => { const { events, tasks, carried } = workDay(store.S, today(), only), m = events.filter(e => e.end > nowMin()).length, n = tasks.filter(t => !t.done).length + carried.length;
  return !m && !n ? 'Nothing waiting at work.' : `${[m && `${count(m, 'meeting', 'meetings')} left`, n && `${count(n, 'thing', 'things')} to do`].filter(Boolean).join(', ')}.`; };
const stepText = d => !d ? 'No end date' : d < today() ? `Waiting since ${short(d)}` : `Next step ${near(d, today())}`;
const dueText = p => finished(store.S, p) ? 'Finished' : !p.due ? stepText(nextStep(store.S, p.id)) : diff(today(), p.due) < 0 ? `${count(-diff(today(), p.due), 'day', 'days')} late` : `Due ${near(p.due, today())}`;
const projRow = () => `<li><button class="proj"><span class="nm"><b></b><small></small></span>${track()}<em></em></button></li>`;
const paintProj = (li, p, only) => { const { done, all } = progress(store.S, p.id), f = all ? done / all : 0; setText($('b', li), p.name); const nm = only ? '' : tag(store.S, p); setText($('small', li), `${nm ? `${nm}. ` : ''}${dueText(p)}`); $('small', li).classList.toggle('late', !finished(store.S, p) && (p.due || nextStep(store.S, p.id) || '9') < today()); setText($('em', li), all ? `${done} of ${all}` : 'Empty');
  $('.track', li).style.setProperty('--f', f); li.classList.toggle('done', finished(store.S, p)); };
const aheadRow = x => `<li><button class="up" data-kind="${x.kind}" data-id="${x.id}"><time datetime="${x.date}"><b>${+x.date.slice(8)}</b><span>${diff(today(), x.date) === 1 ? 'Tomorrow' : weekday(x.date).slice(0, 3)}</span></time><span class="what"><b>${esc(x.title)}</b><span>${esc(x.sub)}</span></span></button></li>`;
const openAhead = b => ({ event: editEvent, task: editTask, project: id => { openProject(id); location.hash = 'work'; } })[b.dataset.kind](b.dataset.id);

// Today's work and what slipped, drawn the same way in the box and on the page.
const named = t => [!t.done && t.from && t.date > today() && `Until ${short(t.date)}`, store.S.projects.find(p => p.id === t.project)?.name, taskNote(t)].filter(Boolean).join(', ');
function paintToday(el, tasks, carried, most = Infinity, only) {
  const who = t => only ? '' : tag(store.S, t);
  setText($('.when span', el), long(today())); keyed($('.due', el), tasks, t => t.id, row, (li, t) => paint(li, { ...t, cal: '', note: [who(t), named(t)].filter(Boolean).join(', ') }));
  $('.slip', el).hidden = !carried.length; $('[data-all]', el).hidden = carried.length < 2; keyed($('.carried', el), carried.slice(0, most), t => t.id, () => row().replace('</li>', '<button class="btn" data-now>Do today</button></li>'), (li, t) => paint(li, { ...t, cal: '', note: [who(t), `${who(t) ? 'from' : 'From'} ${weekday(t.date)} ${short(t.date)}`, stageText(t)].filter(Boolean).join(', ') }));
}
function wireTasks(el) {
  on(el, 'click', '.tasks .tick', b => flipTask(b.closest('li').dataset.k)); on(el, 'click', '.tasks .txt', b => editTask(b.closest('li').dataset.k)); on(el, 'click', '.up', openAhead);
  on(el, 'click', '[data-now]', b => { const id = b.closest('li').dataset.k, back = commit(S => S.tasks.find(t => t.id === id).date = today()); toast('Moved to today.', back); });
  on(el, 'click', '[data-all]', () => { const ids = workDay(store.S, today(), job).carried.map(t => t.id), back = commit(S => S.tasks.forEach(t => { if (ids.includes(t.id)) t.date = today(); })); toast('All on today now.', back); });
}

/* The right half of the wide box on Today: only today and the next seven days */
const SOON = 10;
// A day is written once, with everything it holds beside it.
const dayRow = l => `<li class="t-day"><time datetime="${l[0].date}"><b>${+l[0].date.slice(8)}</b><span>${diff(today(), l[0].date) === 1 ? 'Tomorrow' : weekday(l[0].date).slice(0, 3)}</span></time><ul>${l.map(x => `<li><button class="up" data-kind="${x.kind}" data-id="${x.id}"><b>${esc(x.title)}</b>${x.sub ? `<span>${esc(x.sub)}</span>` : ''}</button></li>`).join('')}</ul></li>`;
export const work = {
  html: () => `<header><h2>Work</h2><a class="link" href="#work">Open</a></header><p class="sum"></p><h3 class="when">Today, <span></span></h3><ol class="tasks due"></ol><p class="none free">Nothing due today.</p><div class="soon7"><h3>Next 7 days</h3><ol class="ahead"></ol><p class="none clear">A clear week ahead.</p><a class="link more7" href="#work"></a></div>`,
  mount: wireTasks,
  update(el) {
    const S = store.S, T = today(), { events, tasks, carried } = workDay(S, T), left = events.filter(e => e.end > nowMin()).length, n = tasks.filter(t => !t.done).length; setText($('.when span', el), long(T));
    keyed($('.due', el), tasks, t => t.id, row, (li, t) => paint(li, { ...t, cal: '', note: [tag(S, t), !t.done && t.from && t.date > T && `until ${short(t.date)}`, taskNote(t)].filter(Boolean).join(', ') })); $('.free', el).hidden = tasks.length > 0;
    setText($('.sum', el), `${[left && `${count(left, 'meeting', 'meetings')} left`, n && `${count(n, 'thing', 'things')} to do`].filter(Boolean).join(', ') || 'Nothing waiting for today'}.${carried.length ? ` ${carried.length === 1 ? 'One from an earlier day is' : `${carried.length} from earlier days are`} in Today’s list.` : ''}`);
    const a = workAhead(S, T, null, true), extra = a.length - SOON; $('.ahead', el).innerHTML = Object.values(Object.groupBy(a.slice(0, SOON), x => x.date)).map(dayRow).join(''); $('.clear', el).hidden = a.length > 0; $('.more7', el).hidden = extra < 1; setText($('.more7', el), `${extra} more on the Work page`);
  },
};

/* The page */
export const page = {
  html: bar => `<header class="head"><h1 class="title"><b>Work</b></h1><p class="sum big"></p><div class="side">${bar}</div></header>
    <nav class="jobs" aria-label="Choose a job"><ul></ul><button class="btn quiet" data-newj>${icon('add')}New job</button><span><button class="link" data-editj>Edit</button><button class="link" data-past>Past jobs</button></span></nav>
    <div class="work-grid"><div class="col"><section class="box" id="w-today" aria-label="Today at work"><h2 class="when">Today, <span></span></h2><ol class="meets"></ol><ol class="tasks due"></ol><p class="none free">Nothing due today.</p><form class="new"><button class="tick" aria-label="Add work task">${icon('add')}</button><input name="t" placeholder="Add a work task" autocomplete="off" enterkeyhint="done" aria-label="Add a work task"></form>
      <div class="slip"><header><h3>Carried over</h3><button class="link" data-all>Move all to today</button></header><ol class="tasks carried"></ol></div></section>
      <section class="box flat" id="w-ahead" aria-label="Next 7 days"><header><h2>Next 7 days</h2><button class="link" data-meet>Add meeting</button></header><ol class="ahead"></ol><p class="none">A clear week ahead.</p></section>
      <section class="box flat" id="w-rep" aria-label="What repeats"><header><h2>What repeats</h2><button class="link" data-newr>Add</button></header><ul class="reps"></ul><p class="none">Nothing yet. Add something that comes back, and its days fill in by themselves.</p></section></div>
    <div class="col"><section class="box flat" id="w-list" aria-label="Projects"><header><h2>Projects</h2><button class="link" data-newp>New project</button></header><ul class="projs"></ul><p class="none">No projects yet. Start one and its tasks and notes will live here.</p></section>
      <section class="box night" id="w-proj" aria-label="Project"><ul class="tabs" aria-label="Choose a project"></ul><header><h2></h2><button class="link" data-editp>Edit</button></header><p class="say"></p><ul class="mons" aria-label="Choose a month"></ul>${track()}<ol class="tasks ptasks"></ol><button class="link more" data-more></button><form class="new"><button class="tick" aria-label="Add to project">${icon('add')}</button><input name="t" placeholder="Add a step" autocomplete="off" enterkeyhint="done" aria-label="Add a step to this project"></form><label class="notes"><span>Notes</span><textarea rows="4" placeholder="Anything worth keeping"></textarea></label></section></div></div>`,
  mount(el) {
    const add = (sel, more) => $(sel, el).addEventListener('submit', e => { e.preventDefault(); const i = e.target.t, v = i.value.trim(); if (!v) return i.focus(); addTask({ text: v, cal: 'work', ...more() }); i.value = ''; });
    add('#w-today .new', () => ({ job: job || mainJob(store.S).id })); add('#w-proj .new', () => ({ date: null, project: current().id }));
    wireTasks(el); on(el, 'click', '.meet', b => editEvent(b.dataset.id));
    on(el, 'click', '.rep', b => editRepeat(b.dataset.id)); $('[data-newr]', el).onclick = () => editRepeat(null, job);
    const look = id => { this.flush(el); job = id; openId = null; el.style.minHeight = ''; this.update(el); };
    on(el, 'click', '.jobs li button', b => look(b.closest('li').dataset.k || null)); $('[data-newj]', el).onclick = () => editJob(null, look); $('[data-editj]', el).onclick = () => editJob(job); $('[data-past]', el).onclick = () => pastJobs(look); $('[data-more]', el).onclick = () => { allOf = allOf === current().id ? null : current().id; this.update(el); };
    on(el, 'click', '.proj', b => { this.flush(el); openId = b.closest('li').dataset.k; this.update(el); if (matchMedia('(max-width: 899px)').matches) $('#w-proj', el).scrollIntoView({ block: 'start', behavior: 'smooth' }); });
    on(el, 'click', '.tabs button', b => { const k = b.closest('li').dataset.k; if (k !== family(current())) this.turn(el, projects().find(p => family(p) === k).id); });
    on(el, 'click', '.mons button', b => this.turn(el, b.closest('li').dataset.k));
    $('[data-meet]', el).onclick = () => editEvent(null, { cal: 'work', job, start: 600, end: 660 }); $('[data-newp]', el).onclick = () => editProject(null, id => { openId = id; }, job); $('[data-editp]', el).onclick = () => editProject(current().id);
    const n = $('.notes textarea', el); n.addEventListener('input', () => { n.dataset.dirty = 1; clearTimeout(noteT); noteT = setTimeout(() => this.flush(el), 600); }); n.addEventListener('blur', () => this.flush(el)); addEventListener('pagehide', () => this.flush(el));
  },
  // Swaps the open project and keeps the names under the pointer, even when the new one is much shorter.
  turn(el, id) { const box = $('#w-proj', el), was = box.getBoundingClientRect().top; this.flush(el); openId = id; el.style.minHeight = ''; this.update(el); const off = box.getBoundingClientRect().top - was; if (off > 0) { el.style.minHeight = `${el.offsetHeight + off}px`; scrollBy({ top: off, behavior: 'instant' }); } },
  // A note saves a moment after the typing stops, on the project it was typed for.
  flush(el) { clearTimeout(noteT); const n = $('.notes textarea', el); if (!n.dataset.dirty) return; delete n.dataset.dirty; const id = n.dataset.p, v = n.value; if (store.S.projects.some(p => p.id === id)) commit(S => S.projects.find(p => p.id === id).note = v); },
  update(el) {
    const S = store.S, T = today(), J = live(S); if (job && !J.some(j => j.id === job)) job = null; const { events, tasks, carried } = workDay(S, T, job), now = nowMin();
    keyed($('.jobs ul', el), J.length > 1 ? [{ id: '', name: 'All work' }, ...J] : J, j => j.id, () => '<li><button><b></b><small></small></button></li>', (li, j) => { setText($('b', li), j.name); setText($('small', li), !j.id ? '' : j.main ? 'Main job' : 'Freelance'); $('button', li).setAttribute('aria-pressed', (job || (J.length > 1 ? '' : J[0].id)) === j.id); });
    $('[data-editj]', el).hidden = !job; $('[data-past]', el).hidden = !S.jobs.some(j => j.done);
    setText($('.sum', el), summary(job));
    $('.meets', el).innerHTML = events.map(e => `<li><button class="meet ${e.end <= now ? 'past' : ''}" data-id="${e.id}"><b>${clock(e.start)}</b><span>${esc(e.title)}</span><small>${e.end <= now ? 'Over' : e.start <= now ? 'On now' : esc(e.place)}</small></button></li>`).join('');
    paintToday(el, tasks, carried, Infinity, job); $('.free', el).hidden = events.length + tasks.length > 0;
    const a = workAhead(S, T, job); $('#w-ahead .ahead', el).innerHTML = a.map(aheadRow).join(''); $('#w-ahead .none', el).hidden = a.length > 0;
    const offs = daysOff(S), R = S.repeats.filter(r => inJob(S, r, job) && !off(S, r)).map(r => [r, nextDate(r, T, offs)]).sort((a, b) => (a[1] || '9').localeCompare(b[1] || '9')); $('#w-rep .none', el).hidden = R.length > 0; $('.reps', el).innerHTML = R.map(([r, d]) => `<li><button class="rep" data-id="${esc(r.id)}"><span><b>${esc(r.name)}</b><small>${!job && tag(S, r) ? `${esc(tag(S, r))}. ` : ''}${rule(r)}</small></span><em>${d ? `Next ${near(d, T)}` : ''}</em></button></li>`).join('');
    const P = projects(), p = current(); $('#w-list .none', el).hidden = P.length > 0; keyed($('#w-list .projs', el), P, x => x.id, projRow, (li, x) => { paintProj(li, x, job); $('.proj', li).setAttribute('aria-pressed', x.id === p?.id); });
    const box = $('#w-proj', el); box.hidden = !p; if (!p) return;
    const pill = () => '<li><button></button></li>', press = (li, name, is) => { const b = $('button', li); setText(b, name); b.setAttribute('aria-pressed', is); };
    const F = families(), M = months(p); $('.tabs', box).hidden = F.length < 2; keyed($('.tabs', box), F, f => f.k, pill, (li, f) => press(li, f.name, f.k === family(p)));
    $('.mons', box).hidden = M.length < 2; keyed($('.mons', box), M.length < 2 ? [] : M, m => m.id, pill, (li, m) => press(li, new Date(`${m.month}-01T12:00`).toLocaleDateString('en-IN', { month: 'long' }), m.id === p.id));
    const { done, all } = progress(S, p.id); setText($('h2', box), p.name); setText($('.say', box), `${dueText(p)}. ${!all ? 'Add the first step.' : done === all ? 'Every step is done.' : `${count(all - done, 'step', 'steps')} to go.`}`); $('.track', box).style.setProperty('--f', all ? done / all : 0);
    const mk = S.tasks.filter(t => t.project === p.id && t.make); if (mk.length) setText($('.say', box), `${mk.filter(t => t.made || t.done).length} of ${mk.length} scheduled, ${mk.filter(t => t.done).length} ${mk[0].by ? 'published' : 'sent'}. ${dueText(p)}.`);
    const steps = S.tasks.filter(t => t.project === p.id).sort((x, y) => !!x.done - !!y.done || (x.date || '9').localeCompare(y.date || '9') || x.ord - y.ord), long = steps.length > FEW + 2, more = $('.more', box); more.hidden = !long; setText(more, allOf === p.id ? 'Show fewer' : `Show all ${steps.length} steps`);
    keyed($('.ptasks', box), long && allOf !== p.id ? steps.slice(0, FEW) : steps, t => t.id, row, (li, t) => paint(li, { ...t, cal: '', note: [t.done || !t.date ? '' : t.date < T ? `From ${near(t.date, T)}` : near(t.date, T).replace(/^t/, 'T'), taskNote(t)].filter(Boolean).join(', ') }));
    const n = $('.notes textarea', box); if (n.dataset.p !== p.id || !n.dataset.dirty && document.activeElement !== n) { n.dataset.p = p.id; if (n.value !== (p.note || '')) n.value = p.note || ''; }
  },
};
