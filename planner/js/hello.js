// The top of Today: a greeting over the date, a picture that stands taller than the card, and the add bar with the rings beside it.
import { store, commit } from './store.js';
import { $, esc, on, setText, toast, field, toggle } from './ui.js';

export function update(el) {
  const { name, pic, hello } = store.S.settings, img = $('img', el), h = $('h2', el), off = hello === false; h.hidden = off;
  setText(h, name ? `Hi, ${name}!` : 'Hi there!'); img.hidden = off || !pic; el.classList.toggle('alone', off || !pic);
  if (pic && img.getAttribute('src') !== pic) img.src = pic; if (!pic) img.removeAttribute('src');
}

// Keeps see-through parts see-through, and trims the empty space around a cut-out so it stands on the card.
async function cutout(file) {
  const im = await createImageBitmap(file), k = Math.min(1, 900 / Math.max(im.width, im.height)), c = document.createElement('canvas'), w = c.width = Math.round(im.width * k), h = c.height = Math.round(im.height * k), x = c.getContext('2d');
  x.drawImage(im, 0, 0, w, h); im.close(); const a = x.getImageData(0, 0, w, h).data; let l = w, t = h, r = -1, b = -1;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (a[(j * w + i) * 4 + 3] > 12) { if (i < l) l = i; if (i > r) r = i; if (j < t) t = j; b = j; }
  if (r < 0) throw new Error('empty'); const o = document.createElement('canvas'); o.width = r - l + 1; o.height = b - t + 1; o.getContext('2d').drawImage(c, -l, -t); return o.toDataURL('image/webp', .9);
}
export const setHtml = () => { const s = store.S.settings; return `<h3>The hello</h3><form class="hi-set">${toggle('hello', 'Say hi on Today', s.hello !== false)}${field('My name', `<input name="name" value="${esc(s.name || '')}" maxlength="24" autocomplete="off">`)}<div class="two acts"><label class="btn">${s.pic ? 'Change the picture' : 'Add a picture'}<input type="file" accept="image/*"></label>${s.pic ? '<button type="button" class="link" data-nopic>Take it off</button>' : ''}</div><p class="note">A picture with no background looks best.</p></form>`; };
export function setWire(el, again) {
  const f = $('.hi-set', el); f.addEventListener('submit', e => e.preventDefault());
  f.addEventListener('change', async e => {
    const i = e.target; if (i.name === 'hello') return commit(S => S.settings.hello = i.checked); if (i.name === 'name') return commit(S => S.settings.name = i.value.trim());
    if (i.type === 'file' && i.files[0]) try { const p = await cutout(i.files[0]), back = commit(S => S.settings.pic = p); again(); toast('Your picture is on Today.', back); } catch { toast('That file didn’t open as a picture. Try another one.'); }
  });
  on(f, 'click', '[data-nopic]', () => { const back = commit(S => S.settings.pic = null); again(); toast('Taken off.', back); });
}
