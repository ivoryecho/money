// Excel out and back in. One readable workbook. You can edit it, add rows, and bring it back.
import { starter, INCOME_TYPES } from './starter.js';
import { uid } from './ui.js';
import { n, iso } from './dates.js';
import { cycleOf, prevCycle, cycleRef } from './engine.js';
export const load = () => window.ExcelJS ? Promise.resolve(window.ExcelJS) : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/exceljs.min.js'; s.onload = () => ok(window.ExcelJS); s.onerror = () => no(new Error('The Excel helper could not load. Open the app once while online and try again.')); document.head.append(s); });
const KIND = { spend: 'Spent', income: 'Income', move: 'Moved', cardpay: 'Card bill paid', sip: 'SIP', back: 'Paid back', save: 'Saved', cover: 'Let go', open: 'Carried in', dip: 'Locked money', fix: 'Balance fix' }, KIND_IN = Object.fromEntries(Object.entries(KIND).map(([a, b]) => [b.toLowerCase(), a]));
const TAG = { back: 'pays me back', gift: 'from the gift', mom: 'mom pays', extra: 'extra gift', cover: 'my treat', own: 'their own' }, TAG_IN = Object.fromEntries(Object.entries(TAG).map(([a, b]) => [b, a]));
const COLS = { // sheet: [heading, field, kind, width]
  Accounts: ['accounts', [['Name', 'name', 't', 20], ['Balance on day one', 'open', 'n', 18], ['Main account', 'main', 'b', 14]]],
  Cards: ['cards', [['Name', 'name', 't', 20], ['Cycle starts on', 'start', 'n', 15], ['I pay by', 'pay', 'n', 10], ['Real due date', 'due', 'n', 14], ['Allowance per cycle', 'limit', 'n', 18], ['Paid from', 'from', 'acct', 16]]],
  Budgets: ['budgets', [['Name', 'name', 't', 18], ['Monthly limit', 'limit', 'n', 14], ['Everyday budget', 'everyday', 'b', 15]]],
  Categories: ['cats', [['Name', 'name', 't', 28], ['Budget', 'budget', 'budget', 16], ['Words quick add knows', 'words', 't', 60]]],
  People: ['people', [['Name', 'name', 't', 18], ['Owed me on day one', 'open', 'n', 20]]],
  Bills: ['bills', [['Name', 'name', 't', 26], ['Amount', 'amt', 'n', 12], ['Repeats', 'every', 't', 10], ['Day', 'day', 'n', 8], ['Date', 'date', 'd', 14], ['Category', 'cat', 'cat', 22], ['Paid with', '_src', 'src', 20]]],
  'Expected income': ['incomes', [['Name', 'name', 't', 28], ['Amount', 'amt', 'n', 12], ['Type', 'type', 'itype', 16], ['Repeats', 'every', 't', 10], ['Day', 'day', 'n', 8], ['Date', 'date', 'd', 14], ['Goes into', 'acct', 'acct', 16]]],
  SIPs: ['sips', [['Fund', 'name', 't', 26], ['Amount', 'amt', 'n', 12], ['Day', 'day', 'n', 8], ['From account', 'acct', 'acct', 16], ['Starts', 'from', 'd', 14]]],
  Goals: ['goals', [['Goal', 'name', 't', 28], ['Target', 'target', 'n', 12], ['By', 'date', 'd', 14], ['Saving each month', 'monthly', 'n', 18], ['Saved before day one', 'open', 'n', 20]]],
  'Locked money': ['pots', [['Name', 'name', 't', 26], ['Amount', 'amt', 'n', 12], ['Sits in account', 'acct', 'acct?', 18]]],
  Trips: ['trips', [['Trip', 'name', 't', 24], ['Budget', 'total', 'n', 12], ['From', 'from', 'd', 14], ['To', 'to', 'd', 14]]],
};
const day = d => d ? new Date(n(d) * 864e5) : null;

// Every sheet as plain columns and rows. The Excel file and the Google Sheet are both written from this.
export function toTables(S, E) {
  const out = [];
  const nm = (l, id) => l.find(x => x.id === id)?.name ?? '', srcName = t => t.card ? nm(S.cards, t.card) + ' card' : t.acct ? nm(S.accounts, t.acct) : t.payer ? nm(S.people, t.payer) + ' paid' : '';
  const sheet = (name, cols, rows, hidden = [], note) => out.push({ name, cols, rows, hidden, note });
  const known = ['id', 'date', 'desc', 'amt', 'kind', 'cat', 'acct', 'card', 'payer', 'to', 'who', 'dir', 'splits', 'trip', 'notes', 'type'];
  sheet('Transactions', [['Date', '', 'd', 14], ['Description', '', 't', 34], ['Amount', '', 'n', 13], ['In or out', '', 't', 10], ['Type', '', 't', 15], ['Category', '', 't', 24], ['Account or card', '', 't', 20], ['Moved to', '', 't', 14], ['Person', '', 't', 12], ['Split', '', 't', 48], ['Trip', '', 't', 16], ['Notes', '', 't', 30], ['ID', '', 't', 14], ['Details', '', 't', 10]],
    [...S.txns].sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0).map(t => [day(t.date), t.desc || '', t.amt, t.kind === 'income' || t.kind === 'back' && t.dir !== 'out' || t.kind === 'spend' && t.amt < 0 ? 'In' : t.kind === 'move' || t.kind === 'open' || t.kind === 'dip' || t.kind === 'cover' || t.kind === 'save' && !t.out || t.covered ? '' : 'Out', KIND[t.kind], t.kind === 'income' ? INCOME_TYPES[t.type] || '' : nm(S.cats, t.cat), t.kind === 'cardpay' ? nm(S.accounts, t.acct) : srcName(t), t.kind === 'cardpay' ? nm(S.cards, t.card) + ' card' : t.to ? nm(S.accounts, t.to) : '', t.who ? nm(S.people, t.who) : '', (t.splits || []).map(s => `${s.who === 'me' ? 'Me' : nm(S.people, s.who)} ${s.amt}${s.tag ? ` (${TAG[s.tag]})` : ''}`).join('; '), t.trip ? nm(S.trips, t.trip) : '', t.notes || '', t.id, JSON.stringify(Object.fromEntries(Object.entries(t).filter(([k]) => !known.includes(k)).concat(t.kind === 'back' ? [['dir', t.dir]] : [])))]), [14]);
  if (E) { sheet('Month by month', [['Month', '', 't', 14], ['Came in', '', 'n', 13], ['My spending', '', 'n', 13], ['Saved', '', 'n', 13], ['Left', '', 'n', 13], ['Spent for others', '', 'n', 16]], [...new Set(S.txns.filter(t => (t.old || t.date >= S.start) && t.date <= E.today).map(t => t.date.slice(0, 7)))].sort().map(m => { const x = E.totals(m); return [m, x.cameIn, x.wentOut, x.saved, x.left, x.others]; }), [], 'For reading only. The app works these out itself.'); }
  for (const [name, [key, cols]] of Object.entries(COLS)) sheet(name, [...cols, ['ID', '', 't', 14], ['Details', '', 't', 10]], S[key].map(o => [...cols.map(([, k, f]) => f === 'acct' || f === 'acct?' ? nm(S.accounts, o[k]) : f === 'cat' ? nm(S.cats, o[k]) : f === 'budget' ? nm(S.budgets, o[k]) : f === 'src' ? srcName(o) : f === 'itype' ? INCOME_TYPES[o[k]] : f === 'd' ? day(o[k]) : f === 'b' ? (o[k] ? 'Yes' : '') : o[k] ?? null), o.id, JSON.stringify(Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'id' && k !== 'photo' && !['acct', 'card'].includes(k) && !cols.some(c => c[1] === k))))]), [cols.length + 2]);
  sheet('Settings', [['Setting', '', 't', 16], ['Value', '', 't', 60]], [['start', S.start], ['settings', JSON.stringify(S.settings)], ['moves', JSON.stringify(S.moves)], ['skips', JSON.stringify(S.skips)], ['amounts', JSON.stringify(S.amounts || {})], ['fy', JSON.stringify(S.fy || {})], ['demo', S.demo || ''], ['copy', S.copy || '']]);
  return out;
}
export async function exportBook(S, E) {
  const X = await load(), wb = new X.Workbook(); wb.creator = 'Money 2027'; wb.created = new Date();
  const rd = wb.addWorksheet('Read me'); rd.getColumn(1).width = 100;
  ['Money 2027: your data', `Saved from the app with ${S.txns.length} entries.`, '', 'You can edit any sheet and import the file back into the app.', 'To add an entry, add a row on Transactions and leave ID empty. Date, Description, Amount and Type are needed.', `Types: ${Object.values(KIND).join(', ')}.`, 'Split looks like this: Me 240; Mom 240 (pays me back). Leave it empty if it was all for you.', `Words for the brackets: ${Object.values(TAG).join(', ')}.`, 'Write a card as its name then the word card, like "My card card", and an account as just its name. If someone else paid, write "Dad paid".', 'Please leave the ID columns alone. Goal photos stay in the app and are not in this file.'].forEach((t, i) => { rd.addRow([t]).font = { bold: !i, size: i ? 12 : 16 }; });
  for (const { name, cols, rows, hidden, note } of toTables(S, E)) {
    const ws = wb.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] }); ws.columns = cols.map(c => ({ header: c[0], key: c[0], width: c[3] || 16, style: c[2] === 'n' ? { numFmt: '[>=10000000]##\\,##\\,##\\,##0.00;[>=100000]##\\,##\\,##0.00;##,##0.00' } : c[2] === 'd' ? { numFmt: 'd mmm yyyy' } : {} }));
    rows.forEach(r => ws.addRow(r)); const h = ws.getRow(1); h.height = 24; h.eachCell(c => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF15122E' } }; c.alignment = { vertical: 'middle' }; });
    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: cols.length - hidden.length } }; hidden.forEach(k => { ws.getColumn(k).hidden = true; }); if (note) ws.getCell(1, cols.length + 2).value = note;
  }
  return new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

const val = c => { let v = c?.value; if (v && typeof v === 'object' && !(v instanceof Date)) v = 'result' in v ? v.result : v.richText ? v.richText.map(r => r.text).join('') : v.text ?? null; return v; };
const str = v => v == null ? '' : String(v).trim();
const numv = v => typeof v === 'number' ? v : v == null || v === '' ? null : (x => Number.isFinite(x) ? x : NaN)(parseFloat(String(v).replace(/[₹,\s]/g, '').replace('−', '-')));
export function dateIn(v) {
  if (v instanceof Date && !isNaN(v)) return v.toISOString().slice(0, 10); if (typeof v === 'number') return iso(Math.floor(v) - 25569);
  const s = str(v); let m = s.match(/^(\d{4})-(\d\d?)-(\d\d?)/); const ok = (y, a, d) => { const r = `${y}-${String(a).padStart(2, '0')}-${String(d).padStart(2, '0')}`; return a >= 1 && a <= 12 && d >= 1 && iso(n(r)) === r ? r : null; };
  if (m) return ok(m[1], +m[2], +m[3]); m = s.match(/^(\d\d?)[/.-](\d\d?)[/.-](\d{2,4})$/); if (m) return ok(m[3].length === 2 ? '20' + m[3] : m[3], +m[2], +m[1]); // day first, the Indian way
  m = s.match(/^(\d\d?)[ -]([a-z]{3})[a-z]*[ -,]+(\d{4})$/i); if (m) { const a = 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(m[2].toLowerCase()) / 3 + 1; return ok(m[3], a, +m[1]); } return null;
}
export async function importBook(buf, cur) {
  const X = await load(), wb = new X.Workbook(); try { await wb.xlsx.load(buf); } catch { throw new Error('This does not open as an Excel file. Save it as .xlsx and try again.'); }
  if (!wb.getWorksheet('Transactions')) throw new Error('There is no sheet called Transactions in this file. Use a file exported from this app.');
  const rows = name => { const ws = wb.getWorksheet(name); if (!ws) return null; const head = []; ws.getRow(1).eachCell({ includeEmpty: true }, (c, i) => head[i] = str(val(c))); const out = []; ws.eachRow((r, i) => { if (i === 1) return; const o = { _row: i }; let any = false; head.forEach((h, j) => { if (h) { o[h] = val(r.getCell(j)); if (str(o[h]) && h !== 'ID' && h !== 'Details') any = true; } }); if (any) out.push(o); }); return out; };
  return wb.getWorksheet('Earlier months') ? earlier(rows, cur) : fromTables(rows, cur);
}
// A file of older months only adds. It puts entries from before the start date beside what is here, and changes nothing else.
function earlier(rows, cur) {
  const S = structuredClone(cur), only = ['Transactions', 'Trips'], j = v => { try { return JSON.parse(v || '{}'); } catch { return {}; } };
  for (const [name, key] of [['New people', 'people'], ['New categories', 'cats']]) for (const r of rows(name) || []) if (!S[key].some(x => x.id === str(r.ID))) S[key].push({ ...j(r.Details), id: str(r.ID), name: str(r.Name) });
  const f = fromTables(n => only.includes(n) ? rows(n) : null, S), T = f.S.txns.filter(t => t.date < S.start).map(t => ({ ...t, old: true })), ids = new Set(T.map(t => t.id)), had = S.txns.filter(t => ids.has(t.id));
  if (had.some(t => !t.old)) throw new Error('Some entries in this file have the same ID as newer ones in the app, so I stopped. Nothing has changed.'); if (!T.length) throw new Error('Every entry in this file is from after your planner started, so there is nothing older to add.');
  S.txns = [...S.txns.filter(t => !ids.has(t.id)), ...T]; const past = { ...S.settings.past };
  for (const r of rows('Earlier months')) { const m = (dateIn(r.Month) || '').slice(0, 7); if (m && m < S.start.slice(0, 7)) past[m] = { start: numv(r['In accounts on the 1st']) || 0, cards: numv(r['Card bills paid']) || 0, limits: Object.fromEntries(S.budgets.map(b => [b.id, numv(r[b.name + ' budget'])]).filter(([, v]) => v != null)) }; }
  S.settings = { ...S.settings, past }; const months = [...new Set(T.map(t => t.date.slice(0, 7)))].sort();
  return { S, older: true, months, problems: f.problems, total: T.length, added: T.length - had.length, again: had.length };
}
const SALARY = /salary$/i, incomeType = v => Object.keys(INCOME_TYPES).find(k => INCOME_TYPES[k].toLowerCase() === str(v).toLowerCase()) || (SALARY.test(str(v)) ? 'salary' : 'other');
// rows(name) gives the rows of one sheet as { heading: value }, or null when the sheet is not there. "left" lists rows that could not be used.
export function fromTables(rows, cur) {
  const left = [], blank = [];
  const problems = [], S = { ...starter(), ready: true, demo: null }, j = v => { try { return JSON.parse(v || '{}'); } catch { return {}; } }, find = (l, name) => l.find(x => x.name.toLowerCase() === str(name).toLowerCase());
  for (const r of rows('Settings') || []) { if (r.Setting === 'start') S.start = dateIn(r.Value) || S.start; else if (r.Setting === 'demo') S.demo = dateIn(r.Value); else if (r.Setting === 'copy') { if (str(r.Value)) S.copy = str(r.Value); } else if (['settings', 'moves', 'skips', 'amounts', 'fy'].includes(r.Setting)) S[r.Setting] = { ...S[r.Setting], ...j(r.Value) }; }
  const src = (v, o) => { const s = str(v); if (!s) return true; const p = s.match(/^(.*) paid$/i), pp = p && find(S.people, p[1]); if (pp) { o.payer = pp.id; return true; } const c = s.match(/^(.*?)(?: credit)? card$/i), cc = c && find(S.cards, c[1]); if (cc) { o.card = cc.id; return true; } const a = find(S.accounts, s); if (a) { o.acct = a.id; return true; } const only = find(S.cards, s); if (only) { o.card = only.id; return true; } return false; };
  for (const name of ['Budgets', 'Accounts', 'Categories', 'People', 'Cards', 'Bills', 'Expected income', 'SIPs', 'Goals', 'Locked money', 'Trips']) {
    const [key, cols] = COLS[name], list = rows(name); if (!list) { S[key] = structuredClone(cur[key]); continue; }
    const say = (r, t) => problems.push(`${name}, row ${r._row}: ${t}`), out = (r, t) => { say(r, t); left.push({ name, id: str(r.ID), row: r }); }, seen = new Set(); S[key] = [];
    for (const r of list) {
      const o = { ...j(r.Details), id: str(r.ID) || uid() }; if (!str(r.ID)) blank.push(name); if (seen.has(o.id)) o.id = uid(); seen.add(o.id);
      for (const [h, k, f] of cols) { const v = r[h]; if (f === 'n') { const x = numv(v); if (Number.isNaN(x)) say(r, `"${v}" in ${h} is not a number.`); o[k] = x || (['due', 'day'].includes(k) ? null : 0); } else if (f === 'd') { if (str(v)) { const d = dateIn(v); if (d) o[k] = d; else say(r, `I could not read the date "${v}".`); } } else if (f === 'b') o[k] = /^(y|true|1)/i.test(str(v)); else if (f === 'acct') { const a = find(S.accounts, v); if (a) o[k] = a.id; else { o[k] = S.accounts[0]?.id; if (str(v)) say(r, `No account called "${v}".`); } } else if (f === 'acct?') { const a = find(S.accounts, v); if (a) o[k] = a.id; else if (str(v)) say(r, `No account called "${v}".`); } else if (f === 'cat') { const c = find(S.cats, v); o[k] = c?.id || 'other-bill'; } else if (f === 'budget') o[k] = find(S.budgets, v)?.id || null; else if (f === 'itype') o[k] = incomeType(v); else if (f === 'src') { if (!src(v, o)) { say(r, `No account or card called "${v}".`); o.acct = S.accounts[0]?.id; } } else o[k] = str(v); }
      if (!o.name) { out(r, 'It has no name, so I left it out.'); continue; }
      if (name === 'Bills' || name === 'Expected income') { o.every = /year/i.test(o.every) ? 'year' : /once/i.test(o.every) ? 'once' : 'month'; if (o.every !== 'month' && !o.date) { out(r, 'It needs a date, so I left it out.'); continue; } if (o.every === 'month') o.day ||= 1; }
      if (name === 'SIPs') { o.every = 'month'; o.day ||= 1; } if (name === 'Cards') { o.start ||= 1; o.skin ||= 'dusk'; }
      if (name === 'Goals') { const old = cur.goals.find(g => g.id === o.id); if (old?.photo) o.photo = old.photo; }
      if (key === 'people' || key === 'budgets') o.colour ||= '--c6'; S[key].push(o);
    }
  }
  const ids = new Set(), T = []; let fresh = 0;
  for (const r of rows('Transactions')) {
    const say = t => problems.push(`Transactions, row ${r._row}: ${t}`), out = t => { say(t); left.push({ name: 'Transactions', id: str(r.ID), row: r }); }, kind = KIND_IN[str(r.Type).toLowerCase()] || (str(r.Type) ? null : 'spend'), date = dateIn(r.Date), amt = numv(r.Amount);
    if (!kind) { out(`I don't know the type "${r.Type}", so I left it out.`); continue; } if (!date) { out(`I could not read the date "${str(r.Date)}", so I left it out.`); continue; } if (amt == null || Number.isNaN(amt)) { out(`"${str(r.Amount)}" is not an amount, so I left it out.`); continue; }
    const t = { ...j(r.Details), id: str(r.ID), kind, date, desc: str(r.Description), amt }; if (!t.id || ids.has(t.id)) { t.id = uid(); fresh++; blank.push('Transactions'); } ids.add(t.id);
    if (!src(r['Account or card'], t)) { say(`No account or card called "${r['Account or card']}", so I used ${S.accounts[0].name}.`); t.acct = S.accounts[0].id; }
    if (str(r.Notes)) t.notes = str(r.Notes); if (r.Trip) { const x = find(S.trips, r.Trip); if (x) t.trip = x.id; } if (kind === 'cardpay') { const c = find(S.cards, str(r['Moved to']).replace(/ card$/i, '')); if (!c || !t.acct) { out('A card bill needs an account in "Account or card" and the card in "Moved to", so I left it out.'); continue; } t.card = c.id; t.cyc ||= cycleRef(prevCycle(c, cycleOf(c, date))); } else if (r['Moved to']) { const a = find(S.accounts, r['Moved to']); if (a) t.to = a.id; }
    if (r.Person) { const p = find(S.people, r.Person); if (p) t.who = p.id; }
    if (['back', 'cover'].includes(kind) && !t.who) { out(`I need a name in Person, so I left it out.`); continue; }
    if (kind === 'move' && (!t.to || !t.acct)) { out('A move needs two accounts, so I left it out.'); continue; }
    if (kind === 'back') t.dir ||= /out/i.test(str(r['In or out'])) ? 'out' : 'in';
    if (kind === 'income') { t.type = incomeType(r.Category); }
    if (kind === 'spend') {
      const c = find(S.cats, r.Category); t.cat = c?.id || 'other-shop'; if (!c) say(str(r.Category) ? `No category called "${r.Category}", so I used Other apps.` : 'No category, so I used Other apps.');
      const parts = str(r.Split).split(';').map(x => x.trim()).filter(Boolean).map(x => { const m = x.match(/^(.+?)\s+(-?[\d,.]+)\s*(?:\((.+)\))?$/); if (!m) return null; const who = /^me$/i.test(m[1]) ? 'me' : find(S.people, m[1])?.id; return who ? { who, amt: numv(m[2]), ...(who !== 'me' ? { tag: TAG_IN[(m[3] || '').toLowerCase()] || 'back' } : {}) } : null; });
      const tot = Math.round(parts.reduce((s, p) => s + (p?.amt || 0), 0) * 100) / 100; if (parts.length && !parts.includes(null) && Math.abs(tot - amt) < .02) t.splits = parts; else { if (parts.length) say(`The split does not add up to ${amt}, so I counted it all as yours.`); t.splits = [{ who: 'me', amt }]; }
    }
    if (!t.old && !t.acct && !t.card && !t.payer && !t.outside && ['spend', 'income', 'cardpay', 'back'].includes(kind)) t.acct = S.accounts[0].id;
    T.push(t);
  }
  S.txns = T; const old = new Map(cur.txns.map(t => [t.id, t])), strip = t => JSON.stringify(Object.entries(t).filter(([, v]) => v !== '' && v != null).sort(([a], [b]) => a < b ? -1 : 1));
  return { S, problems, left, blank, added: T.filter(t => !old.has(t.id)).length, changed: T.filter(t => old.has(t.id) && strip(old.get(t.id)) !== strip(t)).length, removed: cur.txns.filter(t => !ids.has(t.id)).length, total: T.length };
}
