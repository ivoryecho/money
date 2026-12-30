// Saving. Everything is kept on this device, in the browser's own database. sync.js can share it with your own Google Sheet.
import { starter } from './starter.js';
import { sample } from './sample.js';
import { compute } from './engine.js';
import { deviceToday } from './dates.js';
import { two, scope, viewOf, viewer } from './two.js';
const DB = 'money-2027', KEY = 'state'; let db = null;
export const store = { S: null, V: null, E: null, // S is everything saved, V is what this view may see (the same thing until planning for two is on), E is V in numbers
  undo: [], onchange: () => {}, onsave: () => {}, where: 'device' };
const openDb = () => new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); setTimeout(() => no(new Error('slow')), 2500); });
const read = (k = KEY) => new Promise((ok, no) => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
const write = (s, k = KEY) => new Promise((ok, no) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(s, k); t.oncomplete = ok; t.onerror = () => no(t.error); });
// Small notes about this device that never go into the money data, such as the sync address and key.
export const kv = { get: k => db ? read(k) : store.where === 'local' ? localStorage.getItem(`${DB}:${k}`) : null, set: (k, v) => db ? write(v, k) : store.where === 'local' ? localStorage.setItem(`${DB}:${k}`, v) : null };
let ch; try { ch = new BroadcastChannel(DB); ch.onmessage = async () => { if (!db) return; const s = await read(); if (s) { store.S = JSON.parse(s); store.undo = []; refresh(); store.onchange(); } }; } catch { /* one tab only */ }

// Before tracking starts, every number is shown as it will stand on the first morning. New entries still get the real date.
export const entryDay = () => store.S.demo || deviceToday();
export const waiting = () => entryDay() < (store.V || store.S).start;
export const today = () => waiting() ? (store.V || store.S).start : entryDay();
let all = null, sides = {};
export const refresh = () => { all = null; sides = {}; store.V = scope(store.S, viewOf(store.S)); store.E = compute(store.V, today()); };
export const full = () => two(store.S) ? all ||= compute(store.S, entryDay() < store.S.start ? store.S.start : entryDay()) : store.E; // every account of both, for forms and files
export const who = () => { const v = viewOf(store.S); return v === 'both' ? viewer(store.S) : v; }; // the person a new entry belongs to
export const side = v => sides[v] ||= (V => ({ V, E: compute(V, entryDay() < V.start ? V.start : entryDay()) }))(scope(store.S, v));
export const mineV = () => two(store.S) && store.V.view === 'both' ? side(who()).V : store.V;
export const pk = k => two(store.S) && who() === 'them' ? k + '2' : k; // where one person's own settings are kept
export function setView(v, k = 'view') { store.S.settings[k] = v; refresh(); persist(false); }
const keepView = S => { for (const k of ['view', 'who']) if (store.S.settings[k]) S.settings[k] = store.S.settings[k]; else delete S.settings[k]; return S; };
export async function load() {
  let raw = null;
  try { db = await openDb(); raw = await read(); } catch { db = null; try { raw = localStorage.getItem(DB); store.where = 'local'; } catch { store.where = 'memory'; } }
  try { store.S = raw ? JSON.parse(raw) : null; } catch { store.S = null; }
  if (!store.S?.v) store.S = sample();
  const d = starter(); for (const k in d) if (store.S[k] === undefined) store.S[k] = d[k]; store.S.settings = { ...d.settings, ...store.S.settings };
  refresh(); navigator.storage?.persist?.().catch(() => {});
}
let last = Promise.resolve();
export function persist(mine = true) {
  const s = JSON.stringify(store.S);
  last = last.catch(() => {}).then(async () => { if (db) { await write(s); ch?.postMessage(1); } else if (store.where === 'local') localStorage.setItem(DB, s); });
  if (mine) store.onsave(); last.catch(() => { store.where = 'memory'; store.onfail?.(); }); return last;
}
// Every change goes through here: remember the old version, change, recalculate, save, redraw.
export function commit(fn, { undoable = true, quiet = false } = {}) {
  if (undoable) { store.undo.push(JSON.stringify(store.S)); if (store.undo.length > 25) store.undo.shift(); }
  fn(store.S); store.S.settings.changes = (store.S.settings.changes || 0) + 1; refresh(); persist(); if (!quiet) store.onchange();
}
export function undo() { const s = store.undo.pop(); if (!s) return false; store.S = keepView(JSON.parse(s)); refresh(); persist(); store.onchange(); return true; }
export function replaceAll(S, undoable = true) { if (undoable) store.undo.push(JSON.stringify(store.S)); store.S = keepView(S); refresh(); persist(); store.onchange(); }
