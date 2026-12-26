// The dock: Money's own pages along the bottom, like the one on a Mac. Icons near the pointer grow, the name floats above, a dot sits under the open one.
import { calm } from './ui.js';
export const PAGES = [
  { id: 'dashboard', name: 'Dashboard', d: '<path d="M4 11.500q4-5 8-7.500 4 2.500 8 7.500v8q-8 1.300-16 0z"/><path d="M9.500 19.800v-5.300q2.500-1 5 0v5.300"/>' },
  { id: 'transactions', name: 'Transactions', d: '<path d="M6 3.800q6-.8 12 0v16.700l-3-1.900-3 1.900-3-1.900-3 1.900z"/><path d="M9.300 8.500h5.400M9.300 12h5.400M9.300 15.300h3"/>' },
  { id: 'cards', name: 'Cards', d: '<path d="M3.500 8.500q0-2 2-2.200 6.500-.8 13 0 2 .2 2 2.200v7.300q0 2-2 2.200-6.500.8-13 0-2-.2-2-2.200z"/><path d="M3.600 10.600q8.400-.8 16.800 0M7 15h3.500"/>' },
  { id: 'savings', name: 'Savings', d: '<path d="M12 20.500q.3-6-.2-9.500"/><path d="M11.900 12.500Q6 12.800 4.500 6.500q6.800-.3 7.400 6zM12 10q.6-6 7.500-6.200.3 6.800-7.500 6.200z"/><path d="M7.500 20.600q4.500-1 9 0"/>' },
  { id: 'reports', name: 'Reports', d: '<path d="M4 4.500q-.3 8 0 15.200 8 .4 16 .1"/><path d="M7.500 15.500l3.600-4.600 3 2.600 5-6.500"/><path d="M15.800 6.700l3.500.1-.2 3.400"/>' },
  { id: 'fy', name: 'FY', full: 'Financial year', d: '<path d="M4.200 6.500q7.800-.9 15.600 0 .4 6.500 0 13-7.800.8-15.600 0-.4-6.500 0-13z"/><path d="M4.200 10.500h15.600M8.500 4v4M15.500 4v4M8.600 15.200l2.300 2 4.300-4"/>' },
  { id: 'budgets', name: 'Budgets', d: '<path d="M11 5.200A7.700 7.700 0 1 0 18.800 13H11z"/><path d="M14.300 3.500q5.500.8 6.300 6.300h-6.300z"/>' },
  { id: 'people', name: 'People', d: '<circle cx="9" cy="8.300" r="3.300"/><path d="M3 19.500q.4-5.500 6-5.500t6 5.500M15.300 5.300q3 .4 2.900 3.200-.1 2.300-2.400 2.900M17.300 14.300q3.500.8 3.700 5.200"/>' },
  { id: 'preferences', name: 'Preferences', d: '<path d="M4 7.500h8.500M17.500 7.500H20M4 16.500h2.500M11.500 16.500H20"/><circle cx="15" cy="7.500" r="2.500"/><circle cx="9" cy="16.500" r="2.500"/>' },
];
const item = p => `${p.id === 'preferences' ? '<li class="dk-line" aria-hidden="true"></li>' : ''}<li class="dk-i t-${p.id}"><a href="#money${p.id === 'dashboard' ? '' : '/' + p.id}"><span class="dk-tile"><svg viewBox="0 0 24 24" aria-hidden="true">${p.d}</svg></span><b>${p.name}</b></a></li>`;
export const dock = () => `<nav class="dock" aria-label="Money pages"><ul>${PAGES.map(item).join('')}</ul></nav>`;

export function place(root, id) {
  const nav = root.querySelector('.dock'); if (!nav._on) wire(nav);
  nav.querySelectorAll('.dk-i').forEach((li, i) => { const a = li.firstChild; PAGES[i].id === id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  const ul = nav.firstChild, on = nav.querySelector(`.t-${id}`); if (ul.scrollWidth > ul.clientWidth) ul.scrollTo({ left: on.offsetLeft - (ul.clientWidth - on.offsetWidth) / 2, behavior: calm() ? 'instant' : 'smooth' });
}
function wire(nav) {
  nav._on = true; const L = [...nav.querySelectorAll('.dk-i')]; let mids = null;
  // Each icon is measured before anything grows, so the sizes never chase the pointer.
  const grow = x => { mids ||= L.map(li => { const r = li.getBoundingClientRect(); return r.left + r.width / 2; }); L.forEach((li, i) => { const d = Math.min(1, Math.abs(x - mids[i]) / 130); li.style.setProperty('--s', (1 + .5 * Math.cos(d * Math.PI / 2) ** 2).toFixed(3)); }); };
  const rest = () => { nav.classList.remove('near'); L.forEach(li => li.style.removeProperty('--s')); mids = null; };
  nav.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !calm()) requestAnimationFrame(() => nav.classList.add('near')); });
  nav.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !calm()) grow(e.clientX); }); nav.addEventListener('pointerleave', rest); addEventListener('resize', rest);
  nav.addEventListener('keydown', e => { const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key], i = L.findIndex(li => li.contains(e.target)); if (by && i >= 0) { e.preventDefault(); L[(i + by + L.length) % L.length].firstChild.focus(); } });
}
