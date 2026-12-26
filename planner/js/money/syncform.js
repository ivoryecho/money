// Joining this page to the Google Sheet your Money planner already keeps itself in. From here the sheet always wins:
// this page takes what is there, and never writes its own copy over it.
import { $, esc, toast, plural } from './ui.js';
import { openSheet, closeSheet } from './forms.js';
import * as Y from './sync.js';

const ago = t => { const m = Math.round((Date.now() - t) / 60e3); return m < 1 ? 'just now' : m < 60 ? `${plural(m, 'minute')} ago` : m < 1440 ? `${plural(Math.round(m / 60), 'hour')} ago` : `${plural(Math.round(m / 1440), 'day')} ago`; };
export const status = () => { const s = Y.sync, last = s.at ? `Last matched ${ago(s.at)}.` : ''; return { busy: 'Matching with your Money planner now.', ok: `The same as your Money planner. ${last}`, offline: `No internet. What you add is saved here and goes across when you are back. ${last}`, away: `${esc(s.text)} ${last}`, wait: esc(s.text), ask: esc(s.text), error: esc(s.text), setup: 'Finish the setup in your Money planner, and the numbers come here.' }[s.state] || last; };
const li = (t, s) => `<li><b>${t}</b>${s ? `<small>${s}</small>` : ''}</li>`;
const enter = () => openSheet({ title: 'Connect my Money planner', sub: 'You do this once on each device. After that it keeps itself up to date.', save: 'Connect', body: `<ol class="todo">${li('Open your Money planner', 'On a device where it already matches with your sheet.')}${li('Open Preferences, then press Show the code')}${li('Copy the code and paste it here')}</ol><div class="fld"><label for="f-addr">Code</label><input id="f-addr" name="addr" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"><small>It starts with money- and works like a password, so keep it to yourself.</small></div><p class="bad" data-bad role="alert" hidden></p>`, onSave: v => { tryIt(v.addr); return false; } });
async function tryIt(text) {
  const d = $('#sheet'), bad = $('[data-bad]', d), b = $('[data-save]', d), say = t => { bad.textContent = t; bad.hidden = !t; }; say(''); if (b) b.disabled = true;
  try {
    if (!text.trim().startsWith('money-')) throw new Error('That is not the code. It starts with money- and comes from Show the code in your Money planner.');
    const f = await Y.look(text); if (!f.has) throw new Error('That sheet has no money in it yet. Open your Money planner first and let it match once.');
    if (f.real) return swap(f); closeSheet(); await take(f);
  } catch (e) { say(e.message || 'I could not reach it. Try again.'); } finally { if (b) b.disabled = false; }
}
const take = f => Y.connect(f, 'sheet').then(() => toast(Y.sync.state === 'ok' ? 'Connected. These are your real numbers now.' : 'Connected. The first match is still to come.')).catch(e => toast(e.message));
const swap = f => openSheet({ title: 'Use the numbers from your sheet?', save: `Use the sheet, ${plural(f.theirs, 'entry', 'entries')}`, body: `<p>They take the place of the ${plural(f.mine, 'entry', 'entries')} saved on this device. Your sheet stays as it is.</p>`, onSave: () => { take(f); } });

export const acts = {
  synccode: enter, syncnow: () => Y.run(),
  syncask: () => { const n = Y.sync.ask?.n || 0, was = `${plural(n, 'entry', 'entries')}`; openSheet({ title: `${was} left your sheet`, save: 'Put them back', body: '<p>They are still on this device. If you did not mean to delete them, put them back. If another device cleared the planner on purpose, remove them here too.</p>', extra: '<button type="button" class="btn ghost" data-drop>Remove them here too</button>', onSave: () => { Y.answer('keep'); }, after: d => { $('[data-drop]', d).onclick = () => { closeSheet(); Y.answer('drop'); }; } }); },
};
