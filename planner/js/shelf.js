// The rules for the Library, with no drawing in them. Books sit in S.books. "I read today" is the habit, so there is only one tick.
import { near, long } from './dates.js';
export const STATES = [['now', 'Reading'], ['next', 'To read'], ['done', 'Finished']];
export const TONES = [['teal', 'Teal'], ['rust', 'Rust'], ['olive', 'Olive'], ['ochre', 'Ochre'], ['slate', 'Slate'], ['oat', 'Oat'], ['tan', 'Tan']], ART = ['moon', 'sea', 'leaf', 'hills', 'compass', 'house'];
export const seedOf = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; };
export const toneOf = b => b.tone || TONES[seedOf(b.title) % TONES.length][0], artOf = b => ART[seedOf(b.title + 'art') % ART.length];
export const sizeOf = b => { const h = seedOf(b.title + b.by); const two = b.title.length > 24, need = b.title.length * (two ? 7.4 : 10.4) + Math.min(20, b.by.length) * 6.8 + 82; return { h: Math.round(Math.min(356, Math.max(262 + h % 5 * 17, need))), w: two ? 68 : 48 + h % 4 * 5 }; };
const key = { now: b => b.began || '9', next: b => b.from || '9', done: b => b.ended || '0' };
export function shelfOf(S, state, q = '') {
  const w = q.toLowerCase().split(/\s+/).filter(Boolean), k = key[state];
  return S.books.filter(b => b.state === state && w.every(x => `${b.title} ${b.by}`.toLowerCase().includes(x))).sort((a, b) => (state === 'done' ? k(b).localeCompare(k(a)) : k(a).localeCompare(k(b))) || a.at - b.at);
}
export const newBook = (id, v, today) => ({ id, title: '', by: '', about: '', notes: '', rate: 0, quotes: [], state: 'next', from: null, due: null, began: null, ended: null, cover: null, tone: '', at: Date.now(), ...v, ...(v.state === 'now' ? { began: today } : v.state === 'done' ? { ended: today } : {}) });
// Moving a book along fills in the day by itself. The day can be changed afterwards.
export function setState(b, state, today) { b.state = state; if (state === 'next') b.began = b.ended = null; if (state === 'now') { b.began ||= today; b.ended = null; } if (state === 'done') b.ended ||= today; }
export const findBook = (S, t) => { const x = t.toLowerCase().trim(), bare = s => s.toLowerCase().replace(/^(the|a|an) /, ''); return S.books.find(b => bare(b.title) === bare(x)) || (x.length > 3 ? S.books.find(b => b.title.toLowerCase().includes(x)) : null) || null; };
export const reading = S => shelfOf(S, 'now').at(-1) || null; // the one begun last
export const lines = S => S.books.flatMap(b => b.quotes.map(q => ({ ...q, book: b }))).sort((a, b) => b.at - a.at);
export const readHabit = S => S.habits.find(h => h.id === 'read') || S.habits.find(h => /\bread\b/i.test(h.name)) || null;
// What the Calendar shows: the day to start, the day to finish by, and the day it was finished.
export const datesOf = b => [b.state === 'next' && b.from && { which: 'from', date: b.from, title: `Start ${b.title}` }, b.state !== 'done' && b.due && { which: 'due', date: b.due, title: `Finish ${b.title}` }, b.state === 'done' && b.ended && { which: 'ended', date: b.ended, title: `Finished ${b.title}`, done: true }].filter(Boolean);
export const planText = (b, today) => b.state === 'next' ? (!b.from ? '' : b.from < today ? `You planned to start on ${long(b.from)}. No hurry.` : `Starts ${near(b.from, today)}.`) : b.state === 'now' && b.due && b.due < today ? `You hoped to finish by ${long(b.due)}. Take your time.` : '';
