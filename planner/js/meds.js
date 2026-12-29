// Medicine: asleep until it is taken. Some are daily, some weekly, some on hold, and some only for when they are needed.
import { store, commit, today, dayOf, openDay, uid } from './store.js';
import { dose, mixed, needs, taken } from './logic.js';
import { clock, nowMin, near, short, monthName, ym } from './dates.js';
import { icon, pill } from './ink.js';
import { $, $$, esc, on, keyed, setText, sheet, closeSheet, toast, field } from './ui.js';
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], log = fn => commit(S => fn(openDay(S, today())));

export const pills = {
  id: 'pills', name: 'Medicine',
  html: () => `<header><h2>Medicine</h2><button class="link" data-edit>Edit</button></header><ul class="pills"></ul><p class="none">No medicines yet. Add one and it will sleep here until you take it.</p>
    <div class="need"><header><h3>Only when needed</h3><button class="link" data-all>All dates</button></header><ul></ul><p class="mix" role="status"></p></div>`,
  mount(el) {
    on(el, 'click', '[data-edit]', edit); on(el, 'click', '[data-all]', all);
    on(el, 'click', '[data-pill]', b => { const id = b.closest('li').dataset.k; if (dayOf(store.S, today()).pills[id] == null) log(d => d.pills[id] = Math.floor(nowMin())); });
    on(el, 'click', '[data-undo]', b => log(d => delete d.pills[b.closest('li').dataset.k]));
    on(el, 'click', '[data-took]', b => { const p = store.S.pills.find(x => x.id === b.closest('li').dataset.k), at = Math.floor(nowMin()), back = log(d => d.took = [...(d.took || []), { id: p.id, name: p.name, at }]); toast(`${p.name}, ${clock(at)}.`, back); });
  },
  update(el) {
    const S = store.S, T = today(), plan = S.pills.filter(p => p.how !== 'need'), need = needs(S); $('.none', el).hidden = S.pills.length > 0;
    keyed($('.pills', el), plan, x => x.id, () => `<li><button class="cap-b" data-pill>${pill()}</button><b></b><button class="link" data-undo>Undo</button><span></span></li>`, (li, x) => {
      const t = dayOf(S, T).pills[x.id], s = dose(S, x, T), b = $('[data-pill]', li); li.classList.toggle('awake', t != null); li.classList.toggle('rest', t == null && !s.due); setText($('b', li), x.name);
      setText($('span', li), t != null ? `Taken ${clock(t)}` : s.hold ? `On hold. ${x.when || ''}`.trim() : s.missed ? `Was due ${near(s.missed, T)}` : s.due ? x.when || (x.how == null ? 'Today' : 'Due today') : `Next ${[...new Set([near(s.next, T), short(s.next)])].join(', ')}`);
      b.disabled = s.hold; b.setAttribute('aria-label', t != null ? `${x.name}, taken` : `Take ${x.name}`); $('[data-undo]', li).hidden = t == null; });
    $('.need', el).hidden = !need.length;
    keyed($('.need ul', el), need, x => x.id, () => '<li><b></b><span></span><button class="btn" data-took>Took it</button></li>', (li, x) => {
      const l = taken(S, T).filter(t => t.id === x.id), now = l.filter(t => t.date === T); setText($('b', li), x.name); li.classList.toggle('now', now.length > 0);
      setText($('span', li), now.length ? `${now.length > 1 ? `${now.length} today, last` : 'Today'}${now[0].at == null ? '' : ` ${clock(now[0].at)}`}` : l.length ? `Last ${near(l[0].date, T)}` : 'Not taken yet'); $('button', li).setAttribute('aria-label', `Took ${x.name}`); });
    const m = mixed(S, T); setText($('.mix', el), m ? `${m.n} doses with ${m.what} today. Check the daily limit on the pack.` : ''); $('.mix', el).hidden = !m;
  },
};

const when = (d, T) => [...new Set([near(d, T), ...(d === T ? [] : [short(d)])])].join(', ').replace(/^./, c => c.toUpperCase());
// Every time one was taken, newest first, and a way to add one from earlier.
function all() {
  const S = store.S, T = today(), l = taken(S, T), months = [...new Set(l.map(t => ym(t.date)))], need = needs(S), hm = Math.floor(nowMin()), p2 = n => String(n).padStart(2, '0');
  const tally = mo => { const c = {}; for (const t of l) if (ym(t.date) === mo) c[t.name] = (c[t.name] || 0) + 1; return Object.entries(c).map(([n, k]) => `${esc(n)} ${k}`).join(', '); };
  sheet('When I took them', `${l.length ? months.map(mo => `<h3>${monthName(mo, true)}</h3><p class="note">${tally(mo)}</p><ul class="doses">${l.filter(t => ym(t.date) === mo).map(t => `<li data-d="${t.date}" data-i="${t.i}"><b>${esc(t.name)}</b><span>${when(t.date, T)}${t.at == null ? '' : `, ${clock(t.at)}`}</span><button class="round" data-rm aria-label="Remove">${icon('close')}</button></li>`).join('')}</ul>`).join('') : '<p class="note">Nothing yet. Each one you take is kept here with its day and time.</p>'}
    <h3>Add an earlier one</h3><form>${field('Medicine', `<select name="id">${need.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select>`)}<div class="two">${field('Day', `<input type="date" name="d" value="${T}" max="${T}" required>`)}${field('Time, if you know it', `<input type="time" name="t" value="${p2(Math.floor(hm / 60))}:${p2(hm % 60)}">`)}</div><footer><span></span><button class="btn main">Add</button></footer></form>`, el => {
    on(el, 'click', '[data-rm]', b => { const { d, i } = b.closest('li').dataset, back = commit(S => S.days[d].took = S.days[d].took.filter((_, k) => k !== +i)); all(); toast('Removed.', () => { back(); all(); }); });
    $('form', el).onsubmit = e => { e.preventDefault(); const f = e.target, d = f.d.value, p = need.find(x => x.id === f.id.value) || need.find(x => x.id === f.elements.id.value), [h, m] = f.t.value.split(':').map(Number); if (!p || !d || d > T) return; const back = commit(S => { const x = openDay(S, d); x.took = [...(x.took || []), { id: p.id, name: p.name, at: f.t.value ? h * 60 + m : null }].sort((a, b) => a.at - b.at); }); all(); toast('Added.', () => { back(); all(); }); };
  });
}
function edit() {
  const how = v => [['', 'Every day'], ...DAYS.map((d, i) => [String(i), `Every ${d}`]), ['need', 'Only when needed'], ['hold', 'On hold']].map(([k, l]) => `<option value="${k}" ${k === String(v ?? '') ? 'selected' : ''}>${l}</option>`).join(''), hint = v => v === 'need' ? 'What’s in it' : v === 'hold' ? 'Why' : 'When';
  const row = p => `<li data-id="${esc(p.id)}"><input name="n" aria-label="Name" value="${esc(p.name)}" placeholder="Name" autocomplete="off"><button type="button" class="round" data-rm aria-label="Remove">${icon('close')}</button><select name="how" aria-label="How often">${how(p.how)}</select><input name="w" aria-label="Note" value="${esc(p.when || '')}" placeholder="${hint(p.how)}" autocomplete="off"></li>`;
  sheet('Medicine and supplements', `<form><ul class="edit meds">${store.S.pills.map(row).join('')}</ul><button type="button" class="btn quiet" data-more>${icon('add')}Add a medicine</button><footer><span></span><button class="btn main">Save</button></footer></form>`, el => {
    const f = $('form', el), ul = $('ul', f); on(ul, 'click', '[data-rm]', b => b.closest('li').remove()); ul.addEventListener('change', e => { if (e.target.name === 'how') $('[name=w]', e.target.closest('li')).placeholder = hint(e.target.value); });
    $('[data-more]', f).onclick = () => { ul.insertAdjacentHTML('beforeend', row({ id: uid(), name: '' })); $('input', ul.lastElementChild).focus(); }; if (!store.S.pills.length) $('[data-more]', f).click();
    f.onsubmit = e => { e.preventDefault(); const list = $$('li', ul).map(li => { const v = $('[name=how]', li).value, was = store.S.pills.find(p => p.id === li.dataset.id), same = was && String(was.how ?? '') === v; return { id: li.dataset.id, name: $('[name=n]', li).value.trim(), when: $('[name=w]', li).value.trim(), ...(v === '' ? {} : { how: /\d/.test(v) ? +v : v }), ...(same ? was.from && { from: was.from } : { from: today() }) }; }).filter(p => p.name); const back = commit(S => S.pills = list); closeSheet(); toast('Saved.', back); };
  });
}
