// Shopping: price tags for what I want, a tick list for the house, and what I got. Groceries live on Food.
import { store, commit, today, uid } from './store.js';
import { newThing, things, got, waited, priced, webLink } from './food.js';
import { rupees } from './logic.js';
import { near } from './dates.js';
import { shrink } from './month.js';
import { seedOf } from './shelf.js';
import { icon } from './ink.js';
import { $, esc, on, calm, keyed, setText, seg, sheet, closeSheet, toast, field } from './ui.js';
const S_ = () => store.S, get = id => S_().shop.find(x => x.id === id), TONE = ['straw', 'oat', 'sage', 'clay', 'mist'], cap = s => s.replace(/^./, c => c.toUpperCase());
let root, all = false;
const cost = l => l.reduce((n, x) => n + (x.price || 0), 0);
function buy(id) { const x = get(id), back = commit(S => S.shop.find(y => y.id === id).done = today()); toast(x.kind === 'want' ? `${x.text}. It’s yours now.` : `${x.text}. Got it.`, back); }
function gotTag(id) {
  const el = $(`.sp-tag[data-k="${CSS.escape(id)}"] .sp-card`, root); if (!el || calm()) return buy(id);
  // The string is cut and the tag drops off the rail.
  el.animate([{ transform: 'none' }, { transform: 'rotate(9deg)', offset: .25 }, { transform: 'translateY(340px) rotate(-16deg)', opacity: 0 }], { duration: 420, easing: 'cubic-bezier(.5,0,.9,.6)' }).onfinish = () => buy(id);
}
/* One thing: look at it, change it, or say I got it */
function edit(id, kind = 'want') {
  const x = id ? get(id) : newThing('', { kind }, today()); let pic = x.pic; const link = webLink(x.link);
  sheet(id ? esc(x.text) : kind === 'want' ? 'Something I want' : 'Something for the house', `${id && link && !x.done ? `<p class="sp-go"><a class="btn" href="${esc(link)}" target="_blank" rel="noopener noreferrer">Open where I saw it</a></p>` : ''}<form>${field('What is it?', `<input name="text" value="${esc(x.text)}" maxlength="120" autocomplete="off" required>`)}<div class="two">${field('Price, if I know', `<input name="price" value="${x.price ?? ''}" inputmode="numeric" maxlength="10" autocomplete="off" placeholder="₹">`)}<div class="field"><span>Where it goes</span>${seg('kind', [['want', 'Wish'], ['home', 'House']], x.kind)}</div></div><div data-by>${field('Get it on, if it has a day', `<input type="date" name="by" value="${x.by || ''}">`)}<p class="note">It joins Today’s list on that day.</p></div>
    ${field('Where I saw it', `<input name="link" value="${esc(x.link)}" maxlength="600" autocomplete="off" placeholder="A link or a shop">`)}<div class="dump">${field('Note', `<textarea name="note" rows="3" placeholder="Size, colour, why I want it">${esc(x.note)}</textarea>`)}</div><fieldset><legend>Picture</legend><div class="sp-pick"><i></i><label class="btn">Choose a picture<input type="file" accept="image/*"></label><button type="button" class="link" data-nopic>Remove it</button></div></fieldset><p class="err" role="alert"></p>
    <footer>${id ? '<button type="button" class="btn quiet" data-del>Delete</button>' : '<span></span>'}<span>${id ? `<button type="button" class="btn" data-got>${x.done ? 'Put it back on the list' : 'Got it'}</button>` : ''}<button class="btn main">${id ? 'Save' : 'Add it'}</button></span></footer></form>`, el => {
    const f = $('form', el), E = f.elements, err = $('.err', f), show = () => { $('.sp-pick i', f).style.backgroundImage = pic ? `url(${pic})` : ''; $('.sp-pick i', f).hidden = $('[data-nopic]', f).hidden = !pic; }; show(); const day = () => $('[data-by]', f).hidden = E.kind.value !== 'home'; day(); f.addEventListener('change', day); if (!id) E.text.focus();
    $('[type=file]', f).onchange = async e => { try { pic = await shrink(e.target.files[0], 560); err.textContent = ''; show(); } catch { err.textContent = 'That file would not open. Try a JPG or PNG.'; } }; $('[data-nopic]', f).onclick = () => { pic = null; show(); };
    const read = () => { const raw = E.price.value.replace(/[₹,\s]|rs\.?/gi, ''), text = E.text.value.trim(); if (!text) { E.text.focus(); return null; } if (raw && !(+raw >= 0)) { err.textContent = 'Write the price as a number, like 2500.'; E.price.focus(); return null; } return { text, price: raw ? Math.round(+raw) : null, kind: E.kind.value, by: E.kind.value === 'home' && E.by.value || null, link: E.link.value.trim(), note: E.note.value.trim(), pic }; };
    f.onsubmit = e => { e.preventDefault(); const v = read(); if (!v) return; const back = commit(S => { if (id) Object.assign(S.shop.find(y => y.id === id), v); else S.shop.push(newThing(uid(), v, today())); }); closeSheet(); toast(id ? 'Saved.' : v.kind === 'want' ? `${v.text} is on the rail.` : `${v.text} is on the house list.`, back); };
    const g = $('[data-got]', f); if (g) g.onclick = () => { const v = read(); if (!v) return; if (x.done) { const back = commit(S => Object.assign(S.shop.find(y => y.id === id), v, { done: null })); closeSheet(); return toast(`${v.text} is back on the list.`, back); } commit(S => Object.assign(S.shop.find(y => y.id === id), v)); closeSheet(); setTimeout(() => gotTag(id), calm() ? 0 : 180); };
    const d = $('[data-del]', f); if (d) d.onclick = () => { const back = commit(S => S.shop = S.shop.filter(y => y.id !== id)); closeSheet(); toast(`${x.text} is off the list.`, back); };
  });
}
function ends() { const r = $('.sp-row', root); if (!r) return; const over = r.scrollWidth - r.clientWidth > 4; $('.sp-slide', root).hidden = !over; $('[data-slide="-1"]', root).disabled = r.scrollLeft < 4; $('[data-slide="1"]', root).disabled = r.scrollLeft > r.scrollWidth - r.clientWidth - 4; }

export const page = {
  html: bar => `<header class="head"><h1 class="title"><b>Shopping</b></h1><p class="sum big"></p><div class="side">${bar}</div></header>
    <section class="night sp-want" aria-labelledby="sp-w"><header><div><h2 id="sp-w">Things I want</h2><p></p></div><div class="sp-top"><div class="sp-slide"><button class="round" data-slide="-1" aria-label="Tags to the left">${icon('back')}</button><button class="round" data-slide="1" aria-label="Tags to the right">${icon('on')}</button></div><button class="btn main" data-add="want">${icon('add')}Add a wish</button></div></header><div class="sp-row"><ul></ul></div><div class="sp-none"><p>Seen something nice? Hang it here and wait a while. If you still want it in a month, it’s probably a good one.</p></div></section>
    <div class="sp-under"><section class="box sp-home" aria-labelledby="sp-h"><header><h2 id="sp-h">For the house</h2><b class="sp-sum"></b></header><p class="left"></p><ul class="sp-list"></ul><form class="new"><button class="tick" aria-label="Add for the house">${icon('add')}</button><input name="t" placeholder="Add something, like doormat 450" autocomplete="off" enterkeyhint="done" aria-label="Add something for the house, with a price if you know it"></form><p class="sp-food">Food is on its own list. <a class="link" href="#food">Groceries</a></p></section>
    <section class="sp-got" aria-labelledby="sp-g"><h2 id="sp-g">Got it</h2><p class="left"></p><ul></ul><button class="link" data-all></button></section></div>`,
  mount(el) {
    root = el; const row = $('.sp-row', el); row.addEventListener('scroll', ends, { passive: true }); new ResizeObserver(ends).observe(row);
    on(el, 'click', '[data-slide]', b => row.scrollBy({ left: b.dataset.slide * row.clientWidth * .8, behavior: calm() ? 'auto' : 'smooth' })); on(el, 'click', '[data-add]', b => edit(null, b.dataset.add)); on(el, 'click', '[data-open]', b => edit(b.closest('li').dataset.k));
    on(el, 'click', '.sp-tag [data-got]', b => gotTag(b.closest('li').dataset.k)); on(el, 'click', '.sp-list .tick', b => { const li = b.closest('li'), id = li.dataset.k; b.setAttribute('aria-pressed', true); li.classList.add('done'); setTimeout(() => get(id) && !get(id).done && buy(id), calm() ? 0 : 420); });
    on(el, 'click', '.sp-got [data-back]', b => { const x = get(b.closest('li').dataset.k), back = commit(S => S.shop.find(y => y.id === x.id).done = null); toast(`${x.text} is back on the list.`, back); });
    on(el, 'click', '[data-spent]', b => { const x = get(b.closest('li').dataset.k), back = commit(S => { const y = S.shop.find(z => z.id === x.id); y.spent = uid(); S.money.spends.push({ id: y.spent, title: y.text, amt: y.price, date: today() }); if (S.money.safe != null) S.money.safe -= y.price; }); toast(`${rupees(x.price)} counted in today’s spending.`, back); });
    on(el, 'click', '[data-all]', () => { all = !all; page.update(el); });
    $('.sp-home .new', el).onsubmit = e => { e.preventDefault(); const i = e.target.t, v = priced(i.value); if (!v.text) return i.focus(); i.value = ''; commit(S => S.shop.push(newThing(uid(), { ...v, text: cap(v.text), kind: 'home' }, today()))); i.focus(); };
  },
  update(el) {
    const S = S_(), t = today(), W = things(S, 'want'), H = things(S, 'home'), G = got(S), n = W.filter(x => x.price == null).length;
    setText($('.sum.big', el), H.length ? `${H.length} ${H.length === 1 ? 'thing' : 'things'} for the house.` : W.length ? 'Nothing needed for the house.' : 'Nothing on the list.');
    setText($('.sp-want header p', el), !W.length ? 'The bucket list, with prices.' : cost(W) ? `${rupees(cost(W))} if I bought it all${n ? `, and ${n} without a price` : ''}` : `${W.length} on the rail`); $('.sp-none', el).hidden = W.length > 0; $('.sp-row', el).hidden = !W.length;
    keyed($('.sp-row ul', el), W, x => x.id, x => `<li class="sp-tag" style="--r:${(seedOf(x.id + x.text) % 5 - 2) * .7}deg;--d:${seedOf(x.text) % 4}"><div class="sp-card"><i class="sp-pic"></i><button data-open><b></b><strong></strong><small></small></button><button class="link" data-got>Got it</button></div></li>`, (li, x) => { $('.sp-card', li).className = `sp-card f-${TONE[S.shop.indexOf(x) % TONE.length]}`; const p = $('.sp-pic', li); if (p.dataset.p !== (x.pic || '').slice(-40)) { p.dataset.p = (x.pic || '').slice(-40); p.style.backgroundImage = x.pic ? `url(${x.pic})` : ''; } p.hidden = !x.pic; setText($('b', li), x.text); setText($('strong', li), x.price == null ? 'No price yet' : rupees(x.price)); $('strong', li).classList.toggle('sp-no', x.price == null); setText($('small', li), waited(x, t)); $('[data-got]', li).setAttribute('aria-label', `Got it: ${x.text}`); });
    setText($('.sp-sum', el), cost(H) ? rupees(cost(H)) : ''); setText($('.sp-home .left', el), H.length ? 'Tick it when it’s in the bag.' : 'Nothing needed right now.');
    keyed($('.sp-list', el), H, x => x.id, () => `<li class="task"><button class="tick" aria-pressed="false">${icon('tick')}</button><button class="txt" data-open><span></span><small></small></button><em></em></li>`, (li, x) => { li.classList.remove('done'); $('.tick', li).setAttribute('aria-pressed', false); $('.tick', li).setAttribute('aria-label', `Got it: ${x.text}`); setText($('.txt span', li), x.text); setText($('.txt small', li), x.note); setText($('em', li), x.price == null ? '' : rupees(x.price)); });
    setText($('.sp-got .left', el), G.length ? '' : 'What you buy moves here, with the day.'); $('.sp-got .left', el).hidden = G.length > 0;
    keyed($('.sp-got ul', el), all ? G : G.slice(0, 6), x => x.id, () => '<li><button data-open><b></b><small></small></button><span></span></li>', (li, x) => { setText($('b', li), x.text); setText($('small', li), `${cap(near(x.done, t))}${x.price == null ? '' : `, ${rupees(x.price)}`}${x.spent ? ', in my spending' : ''}`); const h = `${x.price && !x.spent && x.done === t ? '<button class="link" data-spent>Count in spending</button>' : ''}<button class="link" data-back aria-label="Put back: ${esc(x.text)}">Put back</button>`; const s = $('span', li); if (s.dataset.h !== h) { s.dataset.h = h; s.innerHTML = h; } });
    const m = $('[data-all]', el); m.hidden = G.length <= 6; setText(m, all ? 'Show fewer' : `Show all ${G.length}`); ends();
  },
};
