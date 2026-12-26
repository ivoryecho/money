// The sheet that slides up on a phone and sits in the middle on a Mac.
import { $, icon } from './ui.js';

const dlg = () => $('#sheet');
export function openSheet({ title, sub = '', body, save = 'Save', onSave, onDelete, delText = 'Delete', extra = '', cls = '', after }) {
  const d = dlg(); d.className = cls; d.oninput = d.onchange = null; // what the last form listened for must not touch this one
  d.innerHTML = `<form method="dialog" novalidate><header><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div><button type="button" class="ib" data-close aria-label="Close">${icon('x')}</button></header><div class="body">${body}<p class="err" role="alert" hidden></p></div>${onSave || onDelete || extra ? `<footer>${onDelete ? `<button type="button" class="btn ghost" data-del>${icon('trash')}${delText}</button>` : ''}${extra}<span></span>${onSave ? `<button class="btn" data-save>${save}</button>` : ''}</footer>` : ''}</form>`;
  if (!d.open) d.showModal(); const form = $('form', d);
  form.onsubmit = e => { e.preventDefault(); if (!onSave) return; const data = Object.fromEntries(new FormData(form)); const err = onSave(data, form); if (typeof err === 'string') { const p = $('.err', d); p.textContent = err; p.hidden = false; p.scrollIntoView({ block: 'nearest' }); } else if (err !== false) closeSheet(); };
  $('[data-close]', d).onclick = closeSheet; if (onDelete) $('[data-del]', d).onclick = () => { onDelete(); closeSheet(); };
  after?.(d); const first = $('input:not([type=checkbox]):not([type=date]):not([type=hidden])', d); if (first && matchMedia('(hover:hover)').matches) first.focus(); return d;
}
export function closeSheet() { const d = dlg(); if (!d.open) return; d.classList.add('closing'); setTimeout(() => { d.classList.remove('closing'); d.close(); }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 170); }
