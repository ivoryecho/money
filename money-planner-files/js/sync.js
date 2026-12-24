// Keeps every device and your own Google Sheet the same. The sheet is the shared copy, each device keeps a full one of its own.
import { store, kv, refresh, persist, today } from './store.js';
import { toTables, fromTables } from './excel.js';
import { merge, equal, same, LISTS, OWN } from './merge.js';
import { script } from './sheetscript.js';
import { compute } from './engine.js';
import { iso } from './dates.js';

export const sync = { state: 'off', at: 0, text: '', notes: [], sheet: '', ask: null, onstate: () => {}, busy: () => false };
let meta = null, running = null, again = false, timer = null, retry = 0;
const POLL = 60e3, sleep = ms => new Promise(r => setTimeout(r, ms)), set = (state, text = '') => { sync.state = state; sync.text = text; sync.onstate(); };
const saveMeta = () => kv.set('sync', JSON.stringify(meta)), readMeta = async () => { try { meta = JSON.parse(await kv.get('sync')) || null; } catch { meta = null; } };
const b64 = s => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), un64 = s => atob(s.replace(/-/g, '+').replace(/_/g, '/'));
export const possible = () => !window.claude && !/claude/.test(location.hostname);
export const on = () => !!meta?.url;

class Stop extends Error { constructor(kind, text, wait) { super(text); this.kind = kind; this.wait = wait; } }
async function call(body, m = meta) {
  let r, t; const c = new AbortController(), k = setTimeout(() => c.abort(), 60e3);
  try { r = await fetch(m.url, { method: 'POST', headers: { 'content-type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...body, key: m.key }), credentials: 'omit', redirect: 'follow', signal: c.signal }); t = await r.text(); }
  catch { throw navigator.onLine === false ? new Stop('offline', '') : new Stop('away', 'I could not reach your sheet. If this keeps happening, check that the script is shared with "Anyone".'); } finally { clearTimeout(k); }
  let o; try { o = JSON.parse(t); } catch { throw new Stop('error', 'Google answered with a page instead of your sheet. In Apps Script, open Deploy, then Manage deployments, and check "Who has access" says Anyone.'); }
  if (o.error === 'key') throw new Stop('error', 'The key does not match. Copy the script from this app again, or paste the code from a device that already syncs.');
  if (o.error === 'busy') throw new Stop('wait', 'Another device is saving. I will try again in a moment.', 5e3);
  if (o.error === 'script' || o.error === 'op') throw new Stop('error', `Your sheet's script stopped: ${o.text || 'unknown request'}`);
  return o;
}

/* ---------- the app's data as sheet rows, and back ---------- */
const DATE = d => Math.round(d.getTime() / 864e5) + 25569, safe = v => typeof v === 'string' && /^[=']/.test(v) ? ' ' + v : v; // a leading space keeps text from turning into a formula
const shared = S => ({ ...S, settings: Object.fromEntries(Object.entries(S.settings).filter(([k]) => !OWN.includes(k))) });
const tables = (S, E) => toTables(shared(S), E).map(t => ({ name: t.name, cols: t.cols.map(c => [c[0], c[2], c[3] || 16]), hidden: t.hidden, rows: t.rows.map(r => r.map(v => v instanceof Date ? DATE(v) : v == null ? '' : safe(v))) }));
const flat = v => typeof v === 'string' ? v.trim() : v, objects = grid => { const head = grid[0].map(h => String(h).trim()); return grid.slice(1).map((r, i) => { const o = { _row: i + 2 }; let any = false; head.forEach((h, j) => { if (!h) return; o[h] = r[j]; if (String(r[j] ?? '').trim() && h !== 'ID' && h !== 'Details') any = true; }); return any ? o : null; }).filter(Boolean); };
const bare = S => { const o = { start: S.start, copy: S.copy || undefined, settings: shared(S).settings }; for (const k of LISTS) o[k] = S[k].map(x => { const { photo, ...r } = x; return r; }); for (const k of ['moves', 'skips', 'amounts', 'fy']) o[k] = S[k] || {}; return o; };
const canon = S => { const T = Object.fromEntries(tables(S).map(t => [t.name, [t.cols.map(c => c[0]), ...t.rows]])); return bare(fromTables(n => T[n] ? objects(T[n]) : null, S).S); };
function fromSheet(tabs, cur) { const f = fromTables(n => tabs[n]?.length ? objects(tabs[n]) : null, cur); return { ...f, R: bare(f.S) }; }
const readme = ['Money 2027: your data', '', 'This sheet and your planner keep each other up to date. Change either one.', 'To add an entry, add a row on Transactions: Date, Description, Amount, Type, Category and Account or card. Leave everything after Notes empty.', 'The planner waits about 40 seconds after you stop typing here before it writes, and then sorts your row into place.', 'You can add your own tabs. Please keep the column headings on the tabs made by the planner.', 'To get a file: File, Download, Microsoft Excel (.xlsx). The planner can read that file too.', 'To go back in time: File, Version history.', 'Goal photos stay on the device you added them on.'];

// The state after a merge, keeping this device's own look and photos.
function dress(M, cur) {
  const now = canon(cur), S = { ...cur, ...M, settings: { ...M.settings, ...Object.fromEntries(OWN.filter(k => cur.settings[k] !== undefined).map(k => [k, cur.settings[k]])) }, ready: true, demo: null }; if (!M.copy) delete S.copy;
  for (const k of LISTS) { const mine = new Map(cur[k].map(x => [x.id, x])), was = new Map(now[k].map(x => [x.id, x])); S[k] = M[k].map(x => { const o = mine.get(x.id); return o && same(was.get(x.id), x) ? o : o?.photo ? { ...x, photo: o.photo } : x; }); }
  return S;
}
const calm = async () => { while (sync.busy()) await sleep(700); };
const gone = (a, b) => { const ids = new Set(b.txns.map(t => t.id)); return a.txns.filter(t => !ids.has(t.id)).length; };

async function round() {
  const S0 = structuredClone(store.S); if (S0.demo || !S0.ready) return set('setup');
  const res = await call({ op: 'pull', hash: meta.hash || '' }); if (res.url) meta.sheet = res.url;
  const f = res.same ? { R: meta.base, left: meta.left || [], blank: [], problems: null } : res.tabs.Transactions ? fromSheet(res.tabs, S0) : meta.base ? null : { R: null, left: [], blank: [], problems: [] };
  if (!f) throw new Stop('error', 'The Transactions tab is missing from your sheet. Bring it back with File, Version history. Nothing on this device has changed.');
  const base = meta.base, R = f.R, L0 = canon(S0);
  if (R && base) for (const x of f.left) if (x.id) for (const k of LISTS) { const old = base[k].find(y => y.id === x.id); if (old && !R[k].some(y => y.id === x.id)) R[k].push(old); } // a row that is half typed is not a deleted row
  if (R && base && !meta.okLoss) { const n = gone(base, R); if (n > 5 && n > base.txns.length * .2) { sync.ask = { kind: 'loss', n }; throw new Stop('ask', `${n} entries are missing from your sheet.`); } }
  const M = R ? merge(meta.okLoss === 'keep' ? { ...base, txns: [] } : base, L0, R) : L0;
  if (f.problems) { meta.notes = f.problems.slice(0, 20); meta.left = f.left; }
  let hash = res.hash;
  if (!R || f.blank.length || !equal(M, R)) {
    const MS = dress(M, S0), mt = tables(MS, compute(MS, today())), rest = {}, grid = t => [t.cols.map(c => c[0]), ...t.rows.map(r => r.map((v, i) => t.cols[i][1] === 'd' && typeof v === 'number' ? iso(v - 25569) : v))], was = res.same ? Object.fromEntries(tables(dress(meta.base, S0)).map(t => [t.name, grid(t)])) : res.tabs;
    for (const x of f.left) (rest[x.name] ||= []).push(x);
    const bad = n => rest[n]?.length, push = mt.map(t => { const L = rest[t.name] || [], ids = new Set(L.map(x => x.id).filter(Boolean)), at = t.cols.findIndex(c => c[0] === 'ID'); return { ...t, rows: [...t.rows.filter(r => !ids.has(r[at])), ...L.map(x => t.cols.map(([h]) => safe(x.row[h] ?? '')))] }; })
      .filter(t => { const g = was[t.name]; if (!g || res.same && bad(t.name)) return true; return JSON.stringify(grid(t).map(r => r.map(flat))) !== JSON.stringify(g.map(r => r.slice(0, t.cols.length).map(flat))); });
    if (!R) push.unshift({ name: 'Read me', cols: [[readme[0], 't', 110]], hidden: [], rows: readme.slice(1).map(x => [x]) });
    const w = await call({ op: 'push', hash, tabs: push }); if (w.error === 'moved') return 'again'; if (w.error === 'typing') throw new Stop('wait', 'Someone is typing in the sheet. I will save once it is quiet.', w.wait + 1500);
    hash = w.hash;
  }
  await calm(); const L1 = canon(store.S), N = merge(L0, L1, M);
  if (!equal(N, L1)) { store.S = dress(N, store.S); store.undo = []; refresh(); await persist(false); store.onchange(); }
  meta = { ...meta, base: M, hash, at: Date.now(), okLoss: undefined }; await saveMeta();
  if (!equal(N, M)) again = true;
  sync.notes = meta.notes || []; sync.sheet = meta.sheet || ''; sync.at = meta.at;
}
const locked = fn => navigator.locks ? navigator.locks.request('money-sync', fn) : fn();
export function run() {
  clearTimeout(timer); if (!on()) return Promise.resolve(); if (running) { again = true; return running; }
  return running = (async () => {
    set('busy');
    try { await locked(async () => { await readMeta(); if (!on()) return set('off'); await calm(); for (let i = 0; i < 5; i++) if (await round() !== 'again') break; }); if (sync.state === 'busy') set('ok'); retry = 0; }
    catch (e) { if (!(e instanceof Stop)) console.warn(e); set(e.kind || 'error', e.kind ? e.message : 'Something went wrong while syncing. Your entries are safe on this device.'); retry = e.wait || Math.min(300e3, Math.max(15e3, retry * 2)); }
    running = null; const next = again ? 800 : retry || POLL; again = false; if (on() && sync.state !== 'ask') plan(next);
  })();
}
const plan = ms => { clearTimeout(timer); timer = setTimeout(() => document.hidden ? null : run(), ms); };
export const nudge = () => { if (!on() || sync.state === 'ask') return; if (running) again = true; else plan(2200); };

/* ---------- connecting ---------- */
export async function start() {
  await readMeta(); store.onsave = nudge;
  addEventListener('online', () => run()); document.addEventListener('visibilitychange', () => { if (on() && sync.state !== 'ask') run(); });
  if (on()) { sync.at = meta.at || 0; sync.sheet = meta.sheet || ''; sync.notes = meta.notes || []; if (possible()) run(); }
}
export async function theScript() { await readMeta(); if (!meta?.key) { meta = { ...meta, key: b64(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24)))) }; await saveMeta(); } return script(meta.key); }
export const code = () => 'money-' + b64(JSON.stringify([meta.url, meta.key]));
// Accepts the web app address from Google, or the code from a device that already syncs. Says what it found, changes nothing.
export async function look(text) {
  await readMeta(); const t = text.trim().replace(/\s+/g, ''); let url = t, key = meta?.key;
  if (t.startsWith('money-')) { try { [url, key] = JSON.parse(un64(t.slice(6))); } catch { throw new Error('Part of that code is missing. Copy it again and paste the whole thing.'); } }
  if (/docs\.google\.com|script\.google\.com\/(?:u\/\d+\/)?home/.test(url)) throw new Error('That is the address of the sheet or the editor. I need the Web app address, the one that ends in /exec.');
  if (!/^https:\/\/script\.google\.com\/.*\/exec$/.test(url) && !/^http:\/\/localhost/.test(url)) throw new Error('That does not look right. The address starts with https://script.google.com and ends in /exec.');
  if (!key) throw new Error('Copy the script from this app first, so the sheet and this device share a key.');
  const m = { url, key }, res = await call({ op: 'pull', hash: '' }, m); if (!res.tabs) throw new Error('The sheet did not answer as expected. Copy the script again and make a new deployment.');
  const has = !!res.tabs.Transactions, real = store.S.ready && !store.S.demo; return { m, has, real, theirs: has ? fromSheet(res.tabs, store.S).S.txns.length : 0, mine: store.S.txns.length };
}
export async function connect(found, use) { // use: 'sheet' takes what is in the sheet, 'device' writes this device over it
  meta = { ...found.m };
  if (use === 'sheet') { const res = await call({ op: 'pull', hash: '' }), f = fromSheet(res.tabs, store.S); store.S = dress(f.R, { ...store.S, ...(found.real ? {} : { settings: { ...store.S.settings, lastBackup: null, changes: 0 } }) }); store.undo = []; refresh(); await persist(false); store.onchange(); Object.assign(meta, { base: f.R, sheet: res.url, notes: f.problems.slice(0, 20), left: f.left }); }
  else if (found.has) { const res = await call({ op: 'pull', hash: '' }); meta.base = fromSheet(res.tabs, store.S).R; }
  await saveMeta(); return run();
}
export async function answer(a) { sync.ask = null; if (a === 'off') return disconnect(); meta.okLoss = a; await saveMeta(); set('busy'); return run(); }
export async function disconnect() { clearTimeout(timer); meta = null; await kv.set('sync', 'null'); sync.sheet = ''; sync.notes = []; sync.ask = null; set('off'); }
