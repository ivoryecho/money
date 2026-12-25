// Shared pieces: the sheet, the small message with Undo, dragging to reorder.
import { icon } from './ink.js';
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const on = (el, type, sel, fn) => el.addEventListener(type, e => { const t = e.target.closest(sel); if (t && el.contains(t)) fn(t, e); });

let toastT;
export function toast(text, undo) {
  const el = $('#toast'), host = $('#sheet').open ? $('#sheet') : document.body; if (el.parentNode !== host) host.append(el);
  el.innerHTML = `<span>${esc(text)}</span>${undo ? '<button class="link">Undo</button>' : ''}`; el.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(hideToast, undo ? 7000 : 3600);
  if (undo) $('button', el).onclick = () => { hideToast(); undo(); };
}
export const hideToast = () => { clearTimeout(toastT); $('#toast').classList.remove('show'); };

export function sheet(title, body, wire) {
  const d = $('#sheet'); if ($('#toast').parentNode === d) document.body.append($('#toast')); d.className = '';
  d.innerHTML = `<div class="sheet"><header><h2>${title}</h2><button class="round" data-close aria-label="Close">${icon('close')}</button></header>${body}</div>`;
  if (!d.open) d.showModal(); d.scrollTop = 0; wire?.(d.firstElementChild);
}
export function closeSheet() {
  const d = $('#sheet'); if (!d.open || d.classList.contains('bye')) return; d.classList.add('bye');
  setTimeout(() => { d.classList.remove('bye'); d.close(); if ($('#toast').parentNode === d) document.body.append($('#toast')); }, calm() ? 0 : 170);
}
export function wireSheet() {
  const d = $('#sheet'); let downOn; d.addEventListener('pointerdown', e => downOn = e.target);
  d.addEventListener('click', e => { if (e.target.closest('[data-close]') || e.target === d && downOn === d) closeSheet(); });
  d.addEventListener('cancel', e => { e.preventDefault(); closeSheet(); });
}
export const seg = (name, opts, val) => `<div class="seg" role="radiogroup">${opts.map(([v, l]) => `<label><input type="radio" name="${name}" value="${v}" ${String(v) === String(val) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>`;
export const field = (label, input) => `<label class="field"><span>${label}</span>${input}</label>`;
export const toggle = (name, label, on) => `<label class="switch"><span>${label}</span><input type="checkbox" name="${name}" ${on ? 'checked' : ''}><i></i></label>`;

// Keep the rows that are already there, so a tick or a cross-out can finish moving.
export function keyed(box, items, key, make, patch) {
  const old = new Map([...box.children].map(c => [c.dataset.k, c])), first = !box.dataset.ready; box.dataset.ready = 1; let at = 0;
  for (const x of items) {
    const k = String(key(x)); let el = old.get(k); old.delete(k);
    if (!el) { const t = document.createElement('template'); t.innerHTML = make(x).trim(); el = t.content.firstChild; el.dataset.k = k; if (!first) { el.classList.add('new'); setTimeout(() => el.classList.remove('new'), 400); } }
    if (box.children[at] !== el) box.insertBefore(el, box.children[at] || null); patch?.(el, x); at++;
  }
  for (const el of old.values()) el.remove();
}
export const setText = (el, s) => { if (el && el.textContent !== s) el.textContent = s; };

// Drag by the handle to reorder. Rows can live in more than one list. Works with a finger, a pen or a mouse.
export function sortable(root, lists, rowSel, onDrop) {
  on(root, 'pointerdown', '.grip', (h, e) => {
    if (e.button) return; const row = h.closest(rowSel); if (!row) return; e.preventDefault(); h.setPointerCapture(e.pointerId);
    const y0 = e.clientY; let gap = 0, moved = false; row.classList.add('held');
    const from = [row.parentNode, [...row.parentNode.children].indexOf(row)];
    const put = y => { row.style.transform = `translateY(${y - y0 - gap}px)`; };
    const move = ev => {
      if (Math.abs(ev.clientY - y0) > 4) moved = true; put(ev.clientY);
      const r = row.getBoundingClientRect(), mid = r.top + r.height / 2, shift = fn => { const a = row.offsetTop; fn(); gap += row.offsetTop - a; put(ev.clientY); };
      const up = row.previousElementSibling, dn = row.nextElementSibling, L = $$(lists, root), li = L.indexOf(row.parentNode);
      if (up && mid < up.getBoundingClientRect().top + up.offsetHeight / 2) shift(() => up.before(row));
      else if (dn && mid > dn.getBoundingClientRect().top + dn.offsetHeight / 2) shift(() => dn.after(row));
      else if (!up && li > 0 && mid < L[li].getBoundingClientRect().top) shift(() => L[li - 1].append(row));
      else if (!dn && li < L.length - 1 && mid > L[li].getBoundingClientRect().bottom) shift(() => L[li + 1].prepend(row));
    };
    const end = () => {
      h.removeEventListener('pointermove', move); h.removeEventListener('pointerup', end); h.removeEventListener('pointercancel', end);
      row.classList.remove('held'); row.style.transform = ''; if (moved && (row.parentNode !== from[0] || [...row.parentNode.children].indexOf(row) !== from[1])) onDrop(row);
    };
    h.addEventListener('pointermove', move); h.addEventListener('pointerup', end); h.addEventListener('pointercancel', end);
  });
}
