// The rules for the Notebook, with no drawing in them. Notes sit in S.notes, their sections in S.secs, stickies in S.stickies. A task on the pinboard is the task itself.
import { add } from './dates.js';
import { off } from './jobs.js';
import { taskNote } from './logic.js';
export const TONES = [['straw', 'Straw'], ['mist', 'Mist'], ['sage', 'Sage'], ['clay', 'Clay'], ['plain', 'Plain']];
export const blankNote = n => !n.title.trim() && !n.text.trim();
export const headOf = n => n.title.trim() || n.text.trim().split('\n')[0].slice(0, 80) || 'No title yet';
export const restOf = n => { const l = n.text.trim().split('\n').map(x => x.trim()).filter(Boolean); return (n.title.trim() ? l : l.slice(1)).join(' ').slice(0, 160); };
// Every word has to be there somewhere, in any order. Searching looks through every section.
export function findNotes(S, sec, q = '') {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean), name = id => S.secs.find(s => s.id === id)?.name || '';
  return S.notes.filter(n => words.length ? words.every(w => `${n.title}\n${n.text}\n${name(n.sec)}`.toLowerCase().includes(w)) : !sec || n.sec === sec).sort((a, b) => !!b.pin - !!a.pin || b.date.localeCompare(a.date) || b.at - a.at);
}
// New names, a new order, and nothing lost: notes of a section that goes move to the first one left.
export function setSecs(S, list) { if (!list.length) return; S.secs = list; const ok = new Set(list.map(s => s.id)); for (const n of S.notes) if (!ok.has(n.sec)) n.sec = list[0].id; }

export const keyOf = x => `${x.kind}:${x.id}`;
export function board(S, tab, who, today, far = false) {
  const see = x => who === 'all' || x.cal === who, on = x => tab === 'done' ? x.done : !x.done && (tab === 'all' || x.pin);
  const notes = S.stickies.map(s => ({ kind: 's', id: s.id, text: s.text, tone: s.tone, cal: s.cal, pin: !!s.pin, done: s.done, made: null, date: null, note: '', at: s.at }));
  const tasks = S.tasks.filter(t => !off(S, t)).map(t => ({ kind: 't', id: t.id, text: t.text, tone: t.cal === 'work' ? 'mist' : 'straw', cal: t.cal === 'work' ? 'work' : 'home', pin: !!t.pinned, done: t.done, made: t.made, date: t.date, note: taskNote(t), at: 0 }));
  let l = [...notes, ...tasks].filter(x => see(x) && on(x)), later = 0;
  if (tab === 'done') return { list: l.sort((a, b) => b.done.localeCompare(a.done) || b.at - a.at).slice(0, 60), later };
  // Months of repeating work would bury the board, so what is far off waits behind one button.
  if (tab === 'all' && !far) { const near = add(today, 14), all = l.length; l = l.filter(x => x.pin || !x.date || x.date <= near); later = all - l.length; }
  const at = new Map(S.board.map((k, i) => [k, i])), where = x => at.get(keyOf(x)) ?? (x.kind === 's' ? -1 : 1e6);
  return { list: l.sort((a, b) => where(a) - where(b) || b.at - a.at || (a.date || '9').localeCompare(b.date || '9')), later };
}
// A new order for what is on show. Everything else keeps its place after it.
export const arrange = (S, keys) => { S.board = [...keys, ...S.board.filter(k => !keys.includes(k))].slice(0, 400); };
