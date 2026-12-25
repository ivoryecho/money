// The rules for the Learning page, with no drawing in them. What I learn sits in S.learn, in the order of the path. Days for it sit in S.study.
import { add } from './dates.js';
export const SHELVES = [['course', 'Courses'], ['work', 'Work skills'], ['history', 'History']];
export const KINDS = [['lesson', 'Lesson', 'clay'], ['practice', 'Practice', 'sage'], ['test', 'Test', 'straw'], ['talk', 'Talk', 'mist']];
export const kindOf = k => KINDS.find(x => x[0] === k) || KINDS[0], shelfName = k => (SHELVES.find(x => x[0] === k) || SHELVES[0])[1];
export const newTopic = (id, v = {}) => ({ id, title: '', about: '', shelf: 'course', state: 'next', parts: [], began: null, ended: null, due: null, where: '', link: '', notes: '', books: [], cert: null, log: [], run: null, task: null, at: Date.now(), ...v });
export const newStudy = (id, v = {}) => ({ id, kind: 'lesson', topic: null, text: '', date: null, start: null, done: null, score: '', ...v });
const topicOf = (S, id) => S.learn.find(x => x.id === id);

export function onPath(S, shelf = '', q = '') {
  const w = q.toLowerCase().split(/\s+/).filter(Boolean);
  return S.learn.filter(x => (!shelf || x.shelf === shelf) && w.every(k => `${x.title} ${x.about} ${x.where} ${x.parts.map(p => p.text).join(' ')}`.toLowerCase().includes(k)));
}
export const totals = l => ({ all: l.length, done: l.filter(x => x.state === 'done').length, next: l.filter(x => x.state === 'next').length });
export const partsOf = x => { const done = x.parts.filter(p => p.done).length; return { done, all: x.parts.length, left: x.parts.length - done, next: x.parts.find(p => !p.done) || null }; };
// The big card: what the clock is running on, else what I touched last, else the first one still to come.
export function mainOne(l) { const now = l.filter(x => x.state === 'now'); return now.find(x => x.run) || [...now].sort((a, b) => (b.touched || 0) - (a.touched || 0))[0] || l.find(x => x.state === 'next') || null; }

// Moving along fills in the day by itself. A task it stands for in Work is ticked with it.
export function setState(S, x, state, today) {
  x.state = state; if (state === 'next') { x.began = x.ended = null; } if (state === 'now') { x.began ||= today; x.ended = null; } if (state === 'done') { x.began ||= today; x.ended ||= today; }
  const t = x.task && S.tasks.find(t => t.id === x.task); if (t) t.done = state === 'done' ? t.done || today : null;
}
// If that task was ticked or unticked somewhere else, the card follows.
export function syncLearn(S, today) {
  let any = false; for (const x of S.learn) { const t = x.task && S.tasks.find(t => t.id === x.task); if (t && !!t.done !== (x.state === 'done')) { x.state = t.done ? 'done' : 'now'; x.began ||= today; x.ended = t.done || null; any = true; } } return any;
}
export function tickPart(S, x, id, today) { const p = x.parts.find(p => p.id === id); p.done = p.done ? null : today; if (p.done && x.state === 'next') setState(S, x, 'now', today); return p; }

// The clock. It keeps the moment it was started, so closing the page doesn't stop it. A forgotten one counts three hours at most.
export const MOST = 180;
export const running = S => S.learn.find(x => x.run) || null;
export const minutes = x => x.log.reduce((a, l) => a + l.min, 0);
export function pause(x, now, today) {
  if (!x.run) return 0; const min = Math.min(MOST, Math.round((now - x.run) / 6e4)); x.run = null; x.touched = now; if (!min) return 0;
  const l = x.log.find(l => l.date === today); l ? l.min += min : x.log.push({ date: today, min }); return min;
}
export function play(S, x, now, today) { const other = running(S); if (other && other !== x) pause(other, now, today); if (x.state !== 'now') setState(S, x, 'now', today); x.run = now; x.touched = now; }

// Put one card in front of another on the path. Without another, it goes to the end.
export function place(S, id, before) { const x = topicOf(S, id); S.learn = S.learn.filter(y => y !== x); const i = before ? S.learn.findIndex(y => y.id === before) : -1; i < 0 ? S.learn.push(x) : S.learn.splice(i, 0, x); }
// One step earlier or later among the cards that are showing.
export function nudge(S, id, by, shown) { const i = shown.indexOf(id), j = i + by; if (j < 0 || j >= shown.length) return false; place(S, id, by < 0 ? shown[j] : shown[j + 1] || null); return true; }

// Learning days
const order = (a, b) => a.date.localeCompare(b.date) || (a.start ?? 1441) - (b.start ?? 1441);
export const studyName = (S, s) => s.text || (s.topic && topicOf(S, s.topic)?.title) || kindOf(s.kind)[1];
export const studySub = (S, s) => [kindOf(s.kind)[1], s.text && s.topic && topicOf(S, s.topic)?.title].filter(Boolean).join(', ');
// Beside the path: what slipped in the last two weeks, today, and everything ahead.
export const comingUp = (S, today) => S.study.filter(s => s.date >= today || !s.done && s.date >= add(today, -14)).filter(s => !s.done || s.date >= today).sort(order);
export const studyToday = (S, d) => S.study.filter(s => s.date === d).sort(order);
export const daysFor = (S, id) => S.study.filter(s => s.topic === id).sort(order);
// For the Calendar: each learning day, and the day I want to finish something by.
export const studyDates = S => [...S.study.map(s => ({ id: s.id, s, date: s.date, title: studyName(S, s), done: !!s.done })), ...S.learn.filter(x => x.due && x.state !== 'done').map(x => ({ id: `${x.id}:due`, topic: x, date: x.due, title: `Finish ${x.title}`, done: false }))];
export const moveStudy = (S, id, to) => { const [x, due] = id.split(':'); if (due) topicOf(S, x).due = to; else S.study.find(s => s.id === x).date = to; };
export function dropTopic(S, id) { S.learn = S.learn.filter(x => x.id !== id); for (const s of S.study) if (s.topic === id) s.topic = null; S.study = S.study.filter(s => s.topic || s.text); }

export const bare = s => s.toLowerCase().replace(/^(the|a|an) /, '').trim();
export const findTopic = (S, t) => { const x = bare(t); return !x ? null : S.learn.find(y => bare(y.title) === x) || S.learn.find(y => y.state !== 'done' && y.title.length > 3 && x.includes(bare(y.title))) || (x.length > 3 ? S.learn.find(y => y.state !== 'done' && bare(y.title).includes(x)) : null) || null; };
export const webLink = s => /^https?:\/\/[^\s"'<>]+$/i.test(s) ? s : /^[\w-]+(\.[\w-]+)+(\/[^\s"'<>]*)?$/.test(s) ? `https://${s}` : '';
