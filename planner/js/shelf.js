// The rules for the Bibliophile page, with no drawing in them. Books sit in S.books. "I read today" is the habit, so there is only one tick.
import { near, long } from './dates.js';
export const STATES = [['now', 'Reading'], ['next', 'Bucket list'], ['done', 'Read']];
// Two shelves: what is still to come, and what has been read.
export const SHELVES = [['Reading and bucket list', ['now', 'next']], ['Books I’ve read', ['done']]];
export const TONES = [['teal', 'Teal'], ['rust', 'Rust'], ['olive', 'Olive'], ['ochre', 'Ochre'], ['slate', 'Slate'], ['oat', 'Oat'], ['tan', 'Tan']], ART = ['moon', 'sea', 'leaf', 'hills', 'compass', 'house'];
export const seedOf = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; };
export const toneOf = b => b.tone || TONES[seedOf(b.title) % TONES.length][0], artOf = b => ART[seedOf(b.title + 'art') % ART.length];
// A long title takes two lines on the spine, split where they come out most even. t is the room it needs, so the author's name keeps the rest.
const named = b => Math.min(20, b.by.length) * 7 + 74;
export const twoLines = b => b.title.length > 20 || b.title.length * 10.4 + named(b) > 356;
const half = t => { const w = t.replace(/ (?=\d)/g, '\u00a0').split(' '); return Math.min(...w.map((_, i) => Math.max(w.slice(0, i).join(' ').length, w.slice(i).join(' ').length))); };
export const sizeOf = b => { const h = seedOf(b.title + b.by), two = twoLines(b), t = Math.round(two ? half(b.title) * 9.1 + 8 : b.title.length * 10.4); return { h: Math.round(Math.min(356, Math.max(262 + h % 5 * 17, t + named(b)))), w: two ? 68 : 48 + h % 4 * 5, t }; };
const key = { now: b => b.began || '9', next: b => b.from || '9', done: b => b.ended || '0' };
export function shelfOf(S, state, q = '') {
  const w = q.toLowerCase().split(/\s+/).filter(Boolean), k = key[state];
  return S.books.filter(b => b.state === state && w.every(x => `${b.title} ${b.by} ${b.about}`.toLowerCase().includes(x))).sort((a, b) => (state === 'done' ? k(b).localeCompare(k(a)) : k(a).localeCompare(k(b))) || a.at - b.at);
}
export const newBook = (id, v, today) => ({ id, title: '', by: '', about: '', notes: '', rate: 0, quotes: [], state: 'next', from: null, due: null, began: null, ended: null, cover: null, tone: '', page: null, pages: null, at: Date.now(), ...v, ...(v.state === 'now' ? { began: today } : v.state === 'done' ? { ended: today } : {}) });
// Moving a book along fills in the day by itself. The day can be changed afterwards.
export function setState(b, state, today) { b.state = state; if (state === 'next') b.began = b.ended = null; if (state === 'now') { b.began ||= today; b.ended = null; } if (state === 'done') b.ended ||= today; }
// Where I am in a book. Only for the bar: it is typed when I feel like it, never asked for.
export function setPage(b, k, v) { const n = Math.min(99999, Math.max(0, Math.round(+v || 0))); b[k] = n || null; if (b.pages && b.page > b.pages) { if (k === 'pages') b.pages = b.page; else b.page = b.pages; } }
export const through = b => b.pages && b.page ? b.page / b.pages : 0;
export const findBook = (S, t) => { const x = t.toLowerCase().trim(), bare = s => s.toLowerCase().replace(/^(the|a|an) /, ''); return S.books.find(b => bare(b.title) === bare(x)) || (x.length > 3 ? S.books.find(b => b.title.toLowerCase().includes(x)) : null) || null; };
export const reading = S => shelfOf(S, 'now').at(-1) || null; // the one begun last
export const lines = S => S.books.flatMap(b => b.quotes.map(q => ({ ...q, book: b }))).sort((a, b) => b.at - a.at);
export const readHabit = S => S.habits.find(h => h.id === 'read') || S.habits.find(h => /\bread\b/i.test(h.name)) || null;
// What the Calendar shows: the day to start, the day to finish by, and the day it was finished.
export const datesOf = b => [b.state === 'next' && b.from && { which: 'from', date: b.from, title: `Start ${b.title}` }, b.state !== 'done' && b.due && { which: 'due', date: b.due, title: `Finish ${b.title}` }, b.state === 'done' && b.ended && { which: 'ended', date: b.ended, title: `Finished ${b.title}`, done: true }].filter(Boolean);
export const planText = (b, today) => b.state === 'next' ? (!b.from ? '' : b.from < today ? `You planned to start on ${long(b.from)}. No hurry.` : `Starts ${near(b.from, today)}.`) : b.state === 'now' && b.due && b.due < today ? `You hoped to finish by ${long(b.due)}. Take your time.` : '';
