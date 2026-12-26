// The small script that lives inside your own Google Sheet. The app hands it over with a private key already in it.
export const script = key => `/**
 * Money 2027: keeps this Google Sheet and your planner the same.
 * It can only open this one sheet, and only answers a device that has the key below. Keep the key private.
 * @OnlyCurrentDoc
 */
const KEY = '${key}';
const TABS = ['Transactions', 'Accounts', 'Cards', 'Budgets', 'Categories', 'People', 'Bills', 'Expected income', 'SIPs', 'Goals', 'Locked money', 'Trips', 'Settings'];
const QUIET = 40000; // wait this long after you type in the sheet before writing to it

function doGet() { return ContentService.createTextOutput('Your planner can reach this sheet. Paste this page\\'s address into the app.'); }
function onEdit() { PropertiesService.getScriptProperties().setProperty('typed', String(Date.now())); }
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const q = JSON.parse(e.postData.contents);
    if (q.key !== KEY) return say({ error: 'key' });
    if (!lock.tryLock(25000)) return say({ error: 'busy' });
    const ss = SpreadsheetApp.getActiveSpreadsheet(), now = readAll(ss), hash = hashOf(now);
    if (q.op === 'pull') return say(q.hash === hash ? { same: true, hash: hash } : { hash: hash, tabs: now, url: ss.getUrl(), name: ss.getName() });
    if (q.op !== 'push') return say({ error: 'op' });
    if (q.hash !== hash) return say({ error: 'moved' });
    const wait = QUIET - (Date.now() - Number(PropertiesService.getScriptProperties().getProperty('typed') || 0));
    if (wait > 0) return say({ error: 'typing', wait: wait });
    q.tabs.forEach(function (t) { write(ss, t); });
    SpreadsheetApp.flush();
    return say({ ok: true, hash: hashOf(readAll(ss)) });
  } catch (err) { return say({ error: 'script', text: String(err && err.message || err) }); } finally { lock.releaseLock(); }
}
function say(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function hashOf(o) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, JSON.stringify(o), Utilities.Charset.UTF_8)); }
function readAll(ss) {
  const zone = ss.getSpreadsheetTimeZone(), seen = {}, out = {};
  TABS.forEach(function (name) {
    const sh = ss.getSheetByName(name); if (!sh) return;
    out[name] = sh.getDataRange().getValues().map(function (row) { return row.map(function (v) {
      if (!(v instanceof Date)) return v; const k = v.getTime(); return seen[k] || (seen[k] = Utilities.formatDate(v, zone, 'yyyy-MM-dd'));
    }); });
  });
  return out;
}
function write(ss, t) {
  let sh = ss.getSheetByName(t.name); const fresh = !sh, w = t.cols.length, n = t.rows.length; if (fresh) sh = ss.insertSheet(t.name, ss.getNumSheets());
  if (sh.getMaxColumns() < w) sh.insertColumnsAfter(sh.getMaxColumns(), w - sh.getMaxColumns());
  if (sh.getMaxRows() < n + 2) sh.insertRowsAfter(sh.getMaxRows(), n + 200 - sh.getMaxRows());
  const rows = sh.getMaxRows() - 1, old = sh.getLastRow() - 1;
  t.cols.forEach(function (c, i) { sh.getRange(2, i + 1, rows, 1).setNumberFormat(c[1] === 'n' ? '[>=10000000]##\\\\,##\\\\,##\\\\,##0.00;[>=100000]##\\\\,##\\\\,##0.00;##,##0.00' : c[1] === 'd' ? 'd mmm yyyy' : '@'); });
  sh.getRange(1, 1, 1, w).setNumberFormat('@').setValues([t.cols.map(function (c) { return c[0]; })]);
  if (n) sh.getRange(2, 1, n, w).setValues(t.rows);
  if (old > n) sh.getRange(n + 2, 1, old - n, w).clearContent();
  if (!fresh) return;
  sh.setFrozenRows(1); sh.getRange(1, 1, 1, w).setFontWeight('bold').setFontColor('#ffffff').setBackground('#15122e').setVerticalAlignment('middle'); sh.setRowHeight(1, 32);
  t.cols.forEach(function (c, i) { sh.setColumnWidth(i + 1, Math.min(420, c[2] * 7.5)); });
  t.hidden.forEach(function (c) { sh.hideColumns(c); });
}
`;
