// Saving. Everything is kept on this device, in the browser's own database. sync.js can share it with your own Google Sheet.
import { starter } from './starter.js';
import { sample } from './sample.js';
import { compute } from './engine.js';
import { deviceToday } from './dates.js';
const DB = 'money-2027', KEY = 'state'; let db = null;
export const store = { S: null, E: null, undo: [], onchange: () => {}, onsave: () => {}, where: 'device' };
const openDb = () => new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); setTimeout(() => no(new Error('slow')), 2500); });
const read = (k = KEY) => new Promise((ok, no) => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
const write = (s, k = KEY) => new Promise((ok, no) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(s, k); t.oncomplete = ok; t.onerror = () => no(t.error); });
// Small notes about this device that never go into the money data, such as the sync address and key.
export const kv = { get: k => db ? read(k) : store.where === 'local' ? localStorage.getItem(`${DB}:${k}`) : null, set: (k, v) => db ? write(v, k) : store.where === 'local' ? localStorage.setItem(`${DB}:${k}`, v) : null };
let ch; try { ch = new BroadcastChannel(DB); ch.onmessage = () => recheck(); } catch { /* one tab only */ }

// Before tracking starts, every number is shown as it will stand on the first morning. New entries still get the real date.
export const entryDay = () => store.S.demo || deviceToday();
export const waiting = () => entryDay() < store.S.start;
export const today = () => waiting() ? store.S.start : entryDay();
export const refresh = () => { store.E = compute(store.S, today()); };
const fill = () => { const d = starter(); for (const k in d) if (store.S[k] === undefined) store.S[k] = d[k]; store.S.settings = { ...d.settings, ...store.S.settings }; };
export async function load() {
  let raw = null;
  try { db = await openDb(); raw = await read(); } catch { db = null; try { raw = localStorage.getItem(DB); store.where = 'local'; } catch { store.where = 'memory'; } }
  try { store.S = raw ? JSON.parse(raw) : null; saw = raw; } catch { store.S = null; }
  if (!store.S?.v || store.S.demo) store.S = sample(); // nothing can be changed here, so made-up money is always the same
  fill(); refresh(); navigator.storage?.persist?.().catch(() => {});
}
// Another tab, or the Money planner itself, may have saved something newer. Take it, once our own saving is done.
let saw = null; // what the saved copy looked like when we last read or wrote it
export async function recheck() {
  if (!db) return false; const mine = last; await mine.catch(() => {}); const raw = await read(); if (mine !== last || !raw || raw === saw) return false;
  const S = JSON.parse(raw); saw = raw; if (S.demo && store.S.demo) return false; store.S = S.demo ? sample() : S; fill(); store.undo = []; refresh(); store.onchange(); return true;
}
let last = Promise.resolve();
export function persist(mine = true) {
  const s = JSON.stringify(store.S);
  last = last.catch(() => {}).then(async () => { if (db) { await write(s); saw = s; ch?.postMessage(1); } else if (store.where === 'local') localStorage.setItem(DB, s); });
  if (mine) store.onsave(); last.catch(() => { store.where = 'memory'; store.onfail?.(); }); return last;
}
// Every change goes through here: remember the old version, change, recalculate, save, redraw.
export function commit(fn, { undoable = true, quiet = false } = {}) {
  if (undoable) { store.undo.push(JSON.stringify(store.S)); if (store.undo.length > 25) store.undo.shift(); }
  fn(store.S); store.S.settings.changes = (store.S.settings.changes || 0) + 1; refresh(); persist(); if (!quiet) store.onchange();
}
export function undo() { const s = store.undo.pop(); if (!s) return false; store.S = JSON.parse(s); refresh(); persist(); store.onchange(); return true; }
export function replaceAll(S, undoable = true) { if (undoable) store.undo.push(JSON.stringify(store.S)); store.S = S; refresh(); persist(); store.onchange(); }
