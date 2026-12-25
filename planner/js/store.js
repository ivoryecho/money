// Saving. Everything stays on this device, in the browser's own database. Nothing here goes to GitHub.
import { sample, blank } from './sample.js';
import { deviceToday } from './dates.js';
import patches from './patches.js';
const DB = 'planner-2027', KEY = 'state'; let db = null, where = 'device', last = Promise.resolve();
const openDb = () => new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); setTimeout(() => no(new Error('slow')), 2500); });
const read = () => new Promise((ok, no) => { const q = db.transaction('kv').objectStore('kv').get(KEY); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
const write = s => new Promise((ok, no) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(s, KEY); t.oncomplete = ok; t.onerror = () => no(t.error); });
export const store = { S: null, onchange: () => {}, onfail: () => {} };
export const today = deviceToday;
let ch; try { ch = new BroadcastChannel(DB); ch.onmessage = async () => { if (!db) return; const s = await read(); if (s) { store.S = JSON.parse(s); store.onchange(); } }; } catch { /* one window only */ }

export async function load() {
  let raw = null;
  try { db = await openDb(); raw = await read(); } catch { db = null; try { raw = localStorage.getItem(DB); where = 'local'; } catch { where = 'memory'; } }
  try { store.S = raw ? JSON.parse(raw) : null; } catch { store.S = null; }
  if (!store.S?.v) store.S = sample(today());
  // Planners saved before Work existed: made-up days get made-up projects, real ones start empty.
  if (store.S.sample && !store.S.projects) { const x = sample(today()), have = new Map(store.S.tasks.map(t => [t.id, t])); store.S.projects = x.projects; for (const t of x.tasks) if (t.project) have.has(t.id) ? have.get(t.id).project = t.project : +t.id.slice(1) > 10 && store.S.tasks.push(t); }
  const d = blank(today()); for (const k in d) if (store.S[k] === undefined) store.S[k] = d[k];
  d.boxes.forEach((b, i) => { if (!store.S.boxes.some(x => x.id === b.id)) store.S.boxes.splice(store.S.boxes.findIndex(x => x.id === d.boxes[i - 1]?.id) + 1, 0, b); });
  store.S.boxes = store.S.boxes.filter(b => d.boxes.some(x => x.id === b.id)); // Work joined Today's list, and My list moved to the Notebook
  // The order of Today changed once, on 25 December 2026. Older planners take the new one; what was switched off stays off.
  if (store.S.settings?.order !== 2) store.S.boxes = d.boxes.map(b => ({ id: b.id, on: store.S.boxes.find(x => x.id === b.id)?.on ?? true }));
  store.S.period ||= []; store.S.hair.serum ||= []; store.S.hair.iron ||= [];
  // Water was counted in glasses until 25 December 2026. Now it is in ml.
  if (!store.S.settings.ml) { const g = store.S.settings.glass || 250; for (const k in store.S.days) store.S.days[k].water *= g; store.S.settings.goal = (store.S.settings.goal || 8) * g; delete store.S.settings.glass; }
  store.S.settings = { ...d.settings, ...store.S.settings, order: 2 };
  const ran = store.S.patches ||= []; for (const p of patches) if (!ran.includes(p.id)) { p.run(store.S, today()); ran.push(p.id); save(); }
  navigator.storage?.persist?.().catch(() => {});
}
function save() {
  const s = JSON.stringify(store.S);
  last = last.catch(() => {}).then(async () => { if (db) { await write(s); ch?.postMessage(1); } else if (where === 'local') localStorage.setItem(DB, s); else throw new Error('nowhere to save'); });
  last.catch(() => store.onfail());
}
// A quiet change the planner makes by itself, such as laying out a new month.
export const tidy = fn => { if (fn(store.S)) save(); };
// Every change goes through here: change, save, redraw. It hands back a function that puts things as they were.
export function commit(fn) {
  const before = JSON.stringify(store.S);
  fn(store.S); save(); store.onchange();
  return () => { store.S = JSON.parse(before); save(); store.onchange(); };
}
// One day's log, made the first time it is needed.
const EMPTY = Object.freeze({ sleep: null, water: 0, pills: Object.freeze({}), mood: Object.freeze({}), habits: Object.freeze([]) });
export const dayOf = (S, d) => S.days[d] || EMPTY;
// Once something real is written on a made-up day, the day is kept.
export const openDay = (S, d) => { const x = S.days[d] ||= { sleep: null, water: 0, pills: {}, mood: {}, habits: [] }; delete x.fake; return x; };
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
