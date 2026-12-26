// The tear-off month. When a month is over its page can be pulled off, and that opens the month reset.
import { store, commit, today } from './store.js';
import { padState } from './logic.js';
import { MONTH, monthName, addM, near } from './dates.js';
import { $, on, calm, toast, sheet, closeSheet } from './ui.js';
const page = (m, left, cls) => { const c = store.S.covers[m]; return `<div class="leaf ${cls} ${c ? 'art' : ''}" ${c ? `style="--art:url(${c})"` : ''}>${c ? '<i></i>' : ''}<b>${+m.slice(5)}</b><span>${monthName(m).slice(0, 3)}, ${m.slice(0, 4)}</span><small>${left ?? ''}</small></div>`; };

export const month = {
  id: 'month', name: 'Tear-off month', cls: 'flat',
  html: () => `<div class="pad"><div class="bind">${'<i></i>'.repeat(6)}</div><div class="under"></div><div class="over" role="button" tabindex="0"></div></div>`,
  mount(el) {
    const o = $('.over', el); let moved = false; const open = () => { if (!moved) covers(el); };
    o.addEventListener('click', open); o.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    o.addEventListener('pointerdown', e => { if (e.button || this.tearing) return; o.setPointerCapture(e.pointerId); moved = false; const x0 = e.clientX, y0 = e.clientY; let pull = 0;
      const mv = m => { const dy = m.clientY - y0, dx = m.clientX - x0; pull = Math.max(0, dy + Math.abs(dx) * .35); if (pull > 6) moved = true; if (!moved) return; const st = padState(store.S, today()), give = st.ended ? 1 : .45, p = pull * give; o.classList.add('pull'); o.style.transform = `perspective(600px) translateY(${p * .16}px) rotateX(${-Math.min(34, p * .28)}deg) rotateZ(${Math.max(-9, Math.min(9, (dx || 1) * .05 + p * .02))}deg)`; };
      const up = () => { o.removeEventListener('pointermove', mv); o.removeEventListener('pointerup', up); o.removeEventListener('pointercancel', up); setTimeout(() => moved = false, 60); if (!moved) return; o.classList.remove('pull'); const st = padState(store.S, today()); if (st.ended && pull > 90) return this.tear(el); o.style.transform = ''; if (!st.ended && pull > 60) toast(st.left ? `${monthName(st.month)} still has ${st.left} ${st.left === 1 ? 'day' : 'days'} in it.` : `${monthName(st.month)} ends tonight. Tear it tomorrow.`); };
      o.addEventListener('pointermove', mv); o.addEventListener('pointerup', up); o.addEventListener('pointercancel', up); });
  },
  update(el) {
    if (this.tearing) return; const st = padState(store.S, today()), say = st.ended ? 'Over. Pull it off.' : st.left === 0 ? `Last day of ${monthName(st.month)}` : `${st.left} ${st.left === 1 ? 'day' : 'days'} left in ${monthName(st.month)}`;
    $('.under', el).innerHTML = page(st.next, '', ''); const o = $('.over', el); o.innerHTML = page(st.month, say, st.ended ? 'over-now' : ''); o.setAttribute('aria-label', `${monthName(st.month, true)}. ${say}. Open the month page.`);
  },
  // pretend: tear it for the feel of it, then put it back
  tear(el, pretend = false) {
    const o = $('.over', el), m = store.S.pad; this.tearing = true; o.classList.add('torn'); const done = () => { this.tearing = false; o.classList.remove('torn'); o.style.transform = ''; if (!pretend) commit(S => S.pad = addM(m, 1)); else this.update(el); location.hash = `look/month/${m}`; if (pretend) toast(`Just a try. ${monthName(m)} is back on its pad.`); };
    if (calm()) return done(); const s = o.style.transform || 'perspective(600px)'; const a = o.animate([{ transform: s, opacity: 1 }, { transform: 'perspective(600px) translate(14px, 40px) rotateX(-20deg) rotateZ(7deg)', opacity: 1, offset: .35 }, { transform: 'perspective(600px) translate(70px, 420px) rotateX(24deg) rotateZ(24deg)', opacity: 0 }], { duration: 720, easing: 'cubic-bezier(.45,.05,.7,.6)' }); a.onfinish = done;
  },
};

function covers(el) {
  const st = padState(store.S, today()), y = +st.month.slice(0, 4) < 2027 ? 2027 : +st.month.slice(0, 4);
  const cell = m => `<li>${`<label class="cover ${store.S.covers[m] ? 'art' : ''}" ${store.S.covers[m] ? `style="--art:url(${store.S.covers[m]})"` : ''}><input type="file" accept="image/*" data-m="${m}" aria-label="Cover for ${monthName(m)}"><b>${+m.slice(5)}</b></label>`}<span>${monthName(m).slice(0, 3)}${store.S.covers[m] ? `<button class="link" data-clear="${m}">Remove</button>` : ''}</span></li>`;
  sheet('Month pages', `<p class="note">${st.ended ? `${monthName(st.month)} is over. Tear it off to look back at it.` : `${monthName(st.month)} can be torn off from ${near(addM(st.month, 1) + '-01', today())}.`}</p>
    <button class="btn ${st.ended ? 'main' : ''}" data-tear>${st.ended ? `Tear off ${monthName(st.month)}` : 'Try the tear now'}</button> <button class="btn" data-look>Look back at ${monthName(st.month)}</button>
    <h3>Your ${y} covers</h3><p class="note">Tap a month and choose your drawing. An upright picture fits best.</p><ol class="covers">${MONTH.map((_, i) => cell(`${y}-${String(i + 1).padStart(2, '0')}`)).join('')}</ol>`, s => {
    $('[data-tear]', s).onclick = () => { closeSheet(); setTimeout(() => { el.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }); setTimeout(() => month.tear(el, !st.ended), 380); }, 200); };
    $('[data-look]', s).onclick = () => { closeSheet(); location.hash = `look/month/${st.month}`; };
    on(s, 'change', '[data-m]', async i => { try { const c = await shrink(i.files[0]); commit(S => S.covers[i.dataset.m] = c); covers(el); toast('Cover added.'); } catch { toast('That file would not open. Try a JPG or PNG.'); } });
    on(s, 'click', '[data-clear]', b => { const back = commit(S => delete S.covers[b.dataset.clear]); covers(el); toast('Cover removed.', () => { back(); covers(el); }); });
  });
}
export async function shrink(file, most = 900) {
  const u = URL.createObjectURL(file), im = new Image(); im.src = u; await im.decode(); const k = Math.min(1, most / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = im.naturalWidth * k; c.height = im.naturalHeight * k;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); return c.toDataURL('image/jpeg', .85);
}
