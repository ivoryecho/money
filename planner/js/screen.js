// The rules for Cinephile, with no drawing in them. Titles sit in S.shows.
// A film with a day is also a ticket on the Calendar. The ticket is the one that holds the day, the stars and the review, so nothing is typed twice.
import { add, diff, near, clock } from './dates.js';
import { seedOf } from './shelf.js';
export const KINDS = [['film', 'Film'], ['show', 'Series'], ['anime', 'Anime']];
export const ROWS = [['now', 'Watching'], ['next', 'Up next'], ['done', 'Finished']];
export const TINTS = ['teal', 'rust', 'olive', 'ochre', 'slate', 'tan'], SCENES = ['hills', 'sea', 'city', 'space', 'light', 'door', 'train', 'road', 'forest', 'house', 'court', 'mask', 'blade', 'palace', 'photo', 'herbs', 'flask', 'shop', 'lantern', 'rooms', 'ghats', 'web', 'shield'];
export const tintOf = x => x.tone || TINTS[seedOf(x.title) % TINTS.length], sceneOf = x => x.scene || SCENES[seedOf(x.title + 'tv') % 10];
export const serial = x => x.kind !== 'film';
export const newTitle = (id, v) => ({ id, kind: 'film', title: '', state: 'next', where: '', about: '', note: '', review: '', rate: 0, season: null, ep: 0, eps: null, air: null, crop: null, from: null, began: null, ended: null, ev: null, tone: '', scene: '', pic: null, named: false, seen: [], ahead: [], back: null, out: null, like: false, fav: false, at: Date.now(), ...v });
const bare = s => s.toLowerCase().replace(/^(the|a|an) /, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
export const findTitle = (S, t) => S.shows.find(x => bare(x.title) === bare(t)) || null;
export function rowOf(S, state, { kind = 'all', q = '' } = {}, today) {
  const w = q.toLowerCase().split(/\s+/).filter(Boolean), l = S.shows.filter(x => x.state === state && (kind === 'all' || x.kind === kind) && w.every(k => `${x.title} ${x.where} ${x.note}`.toLowerCase().includes(k)));
  const rank = { now: (a, b) => (waiting(b, today) > 0) - (waiting(a, today) > 0) || (b.began || '').localeCompare(a.began || ''), next: (a, b) => (a.from || a.out || '9').localeCompare(b.from || b.out || '9'), done: (a, b) => (b.ended || '0').localeCompare(a.ended || '0') }[state];
  return l.sort((a, b) => rank(a, b) || a.at - b.at);
}

/* New episodes: the day one comes out, which one it is, and how often. gap 0 is just the one. */
export function airs(x) {
  if (!x.air || x.state === 'done') return []; const { date, ep, gap } = x.air, out = [];
  for (let k = 0; k < (gap ? 30 : 1) && (!x.eps || ep + k <= x.eps); k++) out.push({ date: add(date, gap * k), ep: ep + k }); return out;
}
export const waiting = (x, today) => { const out = airs(x).filter(a => a.date <= today).at(-1); return out ? Math.max(0, out.ep - (x.ep || 0)) : 0; };
export const nextAir = (x, today) => airs(x).find(a => a.date > today && a.ep > (x.ep || 0)) || null;
const low = s => s.replace(/^\p{Lu}(?=\p{Ll})/u, c => c.toLowerCase());
// A film's release day sits in `out`. It is not a ticket: that comes when I pick a day to go.
export const showDates = x => [...(x.out && x.state === 'next' && x.from !== x.out ? [{ which: 'out', date: x.out, title: x.title, fresh: true, sub: 'Out in cinemas' }] : []), ...(serial(x) && x.state === 'next' && x.from ? [{ which: 'from', date: x.from, title: x.season > 1 ? `${x.title}, season ${x.season}` : `Start ${x.title}`, fresh: x.season > 1, sub: x.season > 1 ? 'New season' : '' }] : []), ...(x.back ? [{ which: 'back', date: x.back.date, title: `${x.title}, ${low(x.back.what)}`, fresh: true, sub: /season/i.test(x.back.what) ? 'New season' : 'New episodes' }] : []), ...airs(x).map(a => ({ which: a.ep, date: a.date, title: `${x.title}, episode ${a.ep}`, done: a.ep <= (x.ep || 0) }))];
// An episode that comes out today, and is still to be watched, leads Coming up on Today.
export const outToday = (S, today) => S.shows.flatMap(x => x.state === 'next' && x.out === today ? [{ kind: 'show', id: x.id, date: today, title: x.title, sub: 'Out in cinemas' }] : x.back?.date === today || x.season > 1 && x.state === 'next' && x.from === today ? [{ kind: 'show', id: x.id, date: today, title: x.title, sub: `${x.back?.date === today ? x.back.what : `Season ${x.season}`} is out` }] : airs(x).filter(a => a.date === today && a.ep > (x.ep || 0)).map(a => ({ kind: 'show', id: x.id, date: today, title: x.title, sub: `Episode ${a.ep} is out` })));
// Moving one episode moves the ones after it too, as when a channel skips a week.
export function moveShow(x, which, to) { if (which === 'from') x.from = to; else if (which === 'out') x.out = to; else if (which === 'back') x.back = { ...x.back, date: to }; else if (which === 'began') x.began = to; else if (/^log-/.test(which)) moveLog(x, which.slice(4), to); else { const k = +which - x.air.ep; x.air = x.air.gap ? { ...x.air, date: add(to, -x.air.gap * k) } : { ...x.air, date: to }; } }

/* The ticket on the Calendar */
const ticket = (S, x) => x.ev ? S.events.find(e => e.id === x.ev) : null;
const tear = (S, x) => { if (x.ev) S.events = S.events.filter(e => e.id !== x.ev); x.ev = null; };
function issue(S, x, date, seen, uid) {
  let e = ticket(S, x); if (!e) { e = { id: uid(), start: null, end: null, cal: 'home', place: '', travel: 0, count: false, yearly: false, made: date }; S.events.push(e); x.ev = e.id; }
  if (e.date !== date) { e.date = date; if (e.until) delete e.until; } Object.assign(e, { title: x.title, look: 'ticket', seen, note: x.note, stars: x.rate, review: x.review }); if (x.pic) e.pic = x.pic; else delete e.pic;
}
// After something about it changed on this page.
export const push = (S, x) => { const e = ticket(S, x); if (e) issue(S, x, e.date, !!e.seen, () => ''); };
export function planFor(S, x, date, uid) { x.from = date || null; if (serial(x)) return; if (date) issue(S, x, date, false, uid); else tear(S, x); }
export function finish(S, x, date, uid) { x.state = 'done'; x.ended = date || null; x.from = null; x.air = null; if (serial(x) && x.eps) x.ep = x.eps; if (date) issue(S, x, date, true, uid); else tear(S, x); }
export function start(S, x, today) { tear(S, x); x.state = 'now'; x.began = today; x.from = x.ended = null; delete x.auto; }
export function shelve(S, x) { tear(S, x); x.state = 'next'; x.began = x.ended = x.from = null; delete x.auto; }
export const drop = (S, x) => { tear(S, x); S.shows = S.shows.filter(y => y.id !== x.id); };
// What I watched on which day, so the Calendar can show it. Ticks taken back the same day come off again.
function note(x, was, k, day) {
  x.log ||= []; const s = x.season || 1, l = x.log.find(e => e.date === day && e.s === s);
  if (k > was) l ? l.b = k : x.log.push({ date: day, a: was + 1, b: k, s }); else if (l) { l.b = k; if (l.b < l.a) x.log = x.log.filter(e => e !== l); }
}
function moveLog(x, from, to) { for (const l of x.log.filter(e => e.date === from)) { const o = x.log.find(e => e !== l && e.date === to && e.s === l.s); if (o) { o.a = Math.min(o.a, l.a); o.b = Math.max(o.b, l.b); x.log = x.log.filter(e => e !== l); } else l.date = to; } }
export const watchDays = x => { const log = serial(x) ? x.log || [] : []; return [...(serial(x) && x.began && x.began !== x.ended && !log.some(l => l.date === x.began) ? [{ which: 'began', date: x.began, how: 'began', season: x.season }] : []), ...log.filter(l => !(x.state === 'done' && l.date === x.ended && l.s === (x.season || 1))).map(l => ({ which: `log-${l.date}`, date: l.date, how: 'log', a: l.a, b: l.b, season: l.s, eps: l.s === (x.season || 1) ? x.eps : null }))]; };
// The series I am in the middle of, which stands on today until I watch something. One that waits for its next episode steps aside.
export const inHand = (S, today) => { const at = x => x.log?.at(-1)?.date || x.touched || x.began || ''; return S.shows.filter(x => x.state === 'now' && serial(x) && !(x.log || []).some(l => l.date === today) && !(airs(x).length && !waiting(x, today)) && !(x.back && x.eps && x.ep >= x.eps)).sort((a, b) => at(b).localeCompare(at(a)) || b.at - a.at)[0] || null; };
// Films I go out for. Anything with a place such as Netflix or home is watched at home.
export const cinema = x => x.kind === 'film' && !/netflix|prime|crunchyroll|hotstar|apple|youtube|zee|sony|jio|mubi|\b(tv|home|laptop|ipad|sofa)\b/i.test(x.where || '');
// The things to watch that belong to today: an episode out today, a season back today, a series to start, a film with a ticket.
export function toWatch(S, today) {
  return S.shows.flatMap(x => { const row = (how, sub, done = false, ep = 0) => ({ id: `${x.id}|${how}|${ep}`, show: x.id, how, ep, text: x.title, sub: [sub, how !== 'film' && x.where].filter(Boolean).join(', '), done });
    if (x.kind === 'film') { const e = ticket(S, x); return e?.date === today ? [row('film', e.start != null ? `Film, ${clock(e.start)}` : 'Film', x.state === 'done')] : x.out === today && x.state === 'next' && !x.ev ? [row('film', 'Out in cinemas')] : []; }
    if (x.back?.date === today) return [row('back', `${x.back.what} is out`)]; if (x.state === 'next' && x.from === today) return [row('from', x.season > 1 ? `Season ${x.season} is out` : 'Start it today')];
    return (x.air ? airs(x) : []).filter(a => a.date === today).map(a => row('ep', `Episode ${a.ep}`, a.ep <= (x.ep || 0), a.ep)); });
}
// Up to and including episode k. The last one of the season finishes it.
export function watched(S, x, k, today, uid) { const was = x.ep || 0; x.ep = Math.max(0, k); note(x, was, x.ep, today); if (x.eps && x.ep >= x.eps) { finish(S, x, today, uid); return true; } if (x.state !== 'now') start(S, x, today); return false; }
export function nextSeason(S, x, today) { const e = ticket(S, x); if (e) e.old = true; x.ev = null; const part = /\bpart\s*(\d+)/i.exec(x.back?.what || '');
  x.seen = [...(x.seen || []), { name: `Season ${x.season || 1}${part ? `, part ${part[1] - 1}` : ''}`, eps: x.eps || x.ep || null, began: x.began, ended: x.ended, ...(x.rate ? { rate: x.rate } : {}), ...(x.review ? { say: x.review } : {}) }]; if (!part) x.season = (x.season || 1) + 1; x.back = null; x.ep = 0; x.eps = part ? null : x.ahead?.[0]?.eps || null; if (!part) x.ahead = (x.ahead || []).slice(1); x.air = null; x.rate = 0; x.review = ''; x.ended = null; x.state = 'now'; x.began = today; delete x.auto; }

// Tickets made on the Calendar or by quick add join the page by themselves, and changes to them come across. Says whether anything changed.
const OTHER = /\b(concert|gig|theatre|exhibition|museum|match|play)\b/i;
export function sync(S, today) {
  const was = JSON.stringify(S.shows), linked = new Map(S.shows.filter(x => x.ev).map(x => [x.ev, x])), have = new Set();
  for (const e of S.events) {
    if (e.look !== 'ticket' || e.old || e.every || e.yearly || e.cal === 'work' || OTHER.test(`${e.title} ${e.note || ''}`)) continue; have.add(e.id); let x = linked.get(e.id); const past = !!e.seen || e.date < today;
    if (!x) { x = S.shows.find(y => !y.ev && y.state !== 'done' && bare(y.title) === bare(e.title)); if (x) x.prev = x.state; else S.shows.push(x = newTitle(`t-${e.id}`, { kind: /\banime\b/i.test(`${e.title} ${e.note || ''}`) ? 'anime' : 'film', auto: true, at: 0 })); x.ev = e.id; if (x.rate && !e.stars) e.stars = x.rate; }
    if (e.pic && x.pic && e.pic !== x.pic) { x.picTall = x.crop = x.focus = null; x.named = false; } x.title = e.title; x.note = e.note || ''; x.rate = e.stars || 0; x.review = e.review || ''; x.pic = e.pic || (x.auto ? null : x.pic); if (past) { x.state = 'done'; x.ended = e.date; x.from = null; } else if (x.state !== 'now') { x.state = 'next'; x.from = e.date; x.ended = null; }
  }
  S.shows = S.shows.filter(x => { if (!x.ev || have.has(x.ev)) return true; if (x.auto) return false; x.ev = null; if (x.prev) { x.state = x.prev; x.ended = null; } if (x.state === 'next') x.from = null; delete x.prev; return true; });
  return JSON.stringify(S.shows) !== was;
}
// What stands on the big screen when the page opens.
export const featured = (S, today) => S.shows.find(x => x.state === 'now' && waiting(x, today)) || rowOf(S, 'now', {}, today)[0] || rowOf(S, 'next', {}, today)[0] || rowOf(S, 'done', {}, today)[0] || null;
export const placeText = x => serial(x) ? [x.season && `season ${x.season}`, x.state === 'now' && x.ep ? `${x.ep}${x.eps ? ` of ${x.eps}` : ''} watched` : x.eps ? `${x.eps} episodes` : ''].filter(Boolean).join(', ') : '';
export const airText = (x, today) => { const w = waiting(x, today), a = nextAir(x, today); return w ? (w === 1 ? `Episode ${x.ep + 1} is out` : `${w} new episodes are out`) : a ? `Episode ${a.ep} ${/^\d/.test(near(a.date, today)) ? 'on ' : ''}${near(a.date, today)}` : ''; };

// Everything with a day still to come, soonest first: the next episode of a series, or a film with a ticket.
export const soon = (S, today, kind = 'all') => S.shows.filter(x => kind === 'all' || x.kind === kind).map(x => [nextAir(x, today)?.date || (x.state === 'next' && x.from >= today ? x.from : null) || (x.state === 'next' && x.out >= today ? x.out : null) || (x.back?.date >= today ? x.back.date : null), x]).filter(a => a[0]).sort((a, b) => a[0].localeCompare(b[0])).map(a => a[1]);
// The stars a title shows on its card: the ones for the season I am on, or else for the last one I rated.
export const score = x => x.rate || (x.seen || []).findLast(s => s.rate)?.rate || 0;
// A series can be rated while I watch it, and one I am waiting for by the season I saw last. Null means there is nothing to rate yet.
export const ratable = x => x.state === 'done' || x.state === 'now' && serial(x) ? 'now' : serial(x) && x.seen?.length ? x.seen.length - 1 : null;
export function rateIt(S, x, which, k) { const t = which === 'now' ? x : x.seen[which]; t.rate = t.rate === k ? 0 : k; if (which === 'now') push(S, x); }
export const topTen = (S, kind = 'all') => S.shows.filter(x => score(x) && (x.state === 'done' || serial(x)) && (kind === 'all' || x.kind === kind)).sort((a, b) => score(b) - score(a) || (b.ended || '').localeCompare(a.ended || '')).slice(0, 10);
// The two collections: the ones I love most, and all the anime. Whatever I am watching comes first.
const order = { now: 0, next: 1, done: 2 };
export const loved = (S, kind = 'all') => S.shows.filter(x => x.fav && (kind === 'all' || x.kind === kind)).sort((a, b) => (a.favAt || 0) - (b.favAt || 0));
export const anime = S => S.shows.filter(x => x.kind === 'anime').sort((a, b) => order[a.state] - order[b.state] || (a.from || '9').localeCompare(b.from || '9') || (b.ended || '').localeCompare(a.ended || '') || a.at - b.at);
// A thumb up is a favourite. The heart is for the few I love most, and has a place of its own.
export const liked = (S, kind = 'all') => S.shows.filter(x => x.like && (kind === 'all' || x.kind === kind)).sort((a, b) => (b.likeAt || 0) - (a.likeAt || 0));
export function like(x) { x.like = !x.like; if (x.like) { x.likeAt = Date.now(); delete x.auto; } }
export function love(x, yes = !x.fav) { x.fav = yes; if (yes) { x.favAt = Date.now(); delete x.auto; } }
// The label along the bottom of a card, in two halves: what it is, and whether it is here yet.
export function flag(x, today) {
  const w = waiting(x, today), said = d => d > today ? 'Coming Soon' : 'Watch Now'; if (w && x.state === 'now') return [w === 1 ? 'New Episode' : `${w} New Episodes`, 'Watch Now'];
  if (serial(x) && x.state === 'next' && x.season > 1 && x.from) return ['New Season', said(x.from)]; if (x.out && x.state === 'next') return diff(x.out, today) > 60 ? null : ['New Movie', said(x.out)]; return x.back ? [/season/i.test(x.back.what) ? 'New Season' : x.back.what, said(x.back.date)] : null;
}
// Every season I can look at, the one I am on included, in order. What is still to come sits at the end.
export const seasons = x => serial(x) ? [...(x.seen || []).map(s => ({ ...s, past: true })), { name: x.back && /part/i.test(x.back.what) ? `Season ${x.season || 1}, part ${(+/\d+/.exec(x.back.what)?.[0] || 2) - 1}` : `Season ${x.season || 1}`, eps: x.eps, now: true }, ...(x.back ? [{ name: x.back.what, date: x.back.date, soon: true }] : []), ...(x.ahead || []).map(s => ({ ...s, later: true }))] : [];
// Where I watch it, if that place has a page I can open at this title.
const PLACES = [[/netflix/i, 'https://www.netflix.com/search?q='], [/prime/i, 'https://www.primevideo.com/search/?phrase='], [/crunchyroll/i, 'https://www.crunchyroll.com/search?q='], [/hotstar/i, 'https://www.hotstar.com/in/explore?search_query='], [/apple ?tv/i, 'https://tv.apple.com/search?term='], [/youtube/i, 'https://www.youtube.com/results?search_query=']];
export const playAt = x => { const p = PLACES.find(([r]) => r.test(x.where || '')); return p ? p[1] + encodeURIComponent(x.title.replace(/[…?!]+/g, ' ').trim()) : ''; };

// Earlier seasons are written one to a line: "Season 1, 24 episodes". Dates already kept for a season stay with it.
export const seenText = (x, key = 'seen') => (x[key] || []).map(s => `${s.name}${s.eps ? `, ${s.eps} ${s.eps === 1 ? 'episode' : 'episodes'}` : ''}`).join('\n');
export const seenFrom = (text, old = []) => text.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const m = l.match(/^(.*?)[,:]?\s*(\d+)\s*ep(?:s|isodes?)?\.?$/i), name = (m && m[1] || l).trim(), had = old.find(s => s.name === name); return { ...had, name, eps: m ? +m[2] : had?.eps || null }; });
