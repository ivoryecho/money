// What there is to drink: its size, its drawing, and the sheet that changes the list. Only water fills the big glass.
import { store, commit, uid } from './store.js';
import { litres } from './logic.js';
import { svg, icon } from './ink.js';
import { $, $$, esc, on, sheet, closeSheet, toast } from './ui.js';
const DRAW = {
  glass: '<path class="wet" d="M13 24H35L33.500 41H14.500z"/><path d="M11 12H37L34 42H14z"/><path class="hair" d="M31 18l-1 11"/>',
  bottle: '<path class="wet" d="M15 25H33V41Q33 43.500 30 43.500H18Q15 43.500 15 41z"/><path d="M20 10H28V14Q33 16.500 33 21V41Q33 43.500 30 43.500H18Q15 43.500 15 41V21Q15 16.500 20 14zM20 5H28V10H20z"/><path class="hair" d="M29.500 22v8"/>',
  litre: '<path class="wet" d="M13 19H35V41Q35 44 32 44H16Q13 44 13 41z"/><path d="M20 8H28V11Q35 13 35 18V41Q35 44 32 44H16Q13 44 13 41V18Q13 13 20 11zM19 3.500H29V8H19z"/><path class="hair" d="M13 25H35M13 34H35M31 28v3"/>',
  flask: '<path class="wet" d="M12 18H33V41Q33 44 30 44H15Q12 44 12 41z"/><path d="M12 13H33V41Q33 44 30 44H15Q12 44 12 41zM15 13V9H30V13M18 9Q18 4 22.500 4T27 9"/><path d="M33 18Q41 18 41 27T33 36"/><path class="hair" d="M16 21v14M20 26h9M20 31h6"/>',
  juice: '<path class="paper" d="M12 17H33L31 43H14z"/><path class="brew juice" d="M12.600 24H32.400L31 43H14z"/><path d="M12 17H33L31 43H14z"/><path class="hair" d="M13 24H32"/><path d="M22 24L27 6H33"/><circle class="paper" cx="34" cy="17" r="7"/><path class="hair" d="M34 10V24M28 13.500l12 7M40 13.500l-12 7"/>',
  coffee: '<path class="paper" d="M10 20H33V34Q33 42 25 42H18Q10 42 10 34z"/><path class="brew coffee" d="M10 25H33V34Q33 42 25 42H18Q10 42 10 34z"/><path d="M10 20H33V34Q33 42 25 42H18Q10 42 10 34z"/><path d="M33 23Q41 22 41 28.500T32 35"/><path class="hair" d="M10 25H33M17 15q3-3 0-6M25 15q3-3 0-6"/>',
  tea: '<path class="paper" d="M7 22H35Q35 38 25 40H17Q7 38 7 22z"/><path class="brew tea" d="M7.700 26H34.300Q32.500 38 25 40H17Q9.500 38 7.700 26z"/><path d="M7 22H35Q35 38 25 40H17Q7 38 7 22z"/><path d="M35 25Q42 24 41 29.500T32 34M9 44H33"/><path d="M19 22A7.500 7.500 0 0 1 34 22"/><path class="hair" d="M26.500 15V22M21 17l5 5M32 17l-5 5M12 16q3-3 0-6"/>',
  can: '<path class="paper" d="M14 12L17 7H31L34 12V38L31 43H17L14 38z"/><path class="brew cola" d="M14 30Q24 18 34 24V38L31 43H17L14 38z"/><path d="M14 12L17 7H31L34 12V38L31 43H17L14 38z"/><path class="hair" d="M14 12H34M14 38H34M21 7q3 3 6 0"/><path d="M14 30Q24 18 34 24"/>',
};
const kind = d => d.water ? (d.ml <= 330 ? 'glass' : d.ml <= 750 ? 'bottle' : d.ml <= 1000 ? 'litre' : 'flask') : [[/tea|chai|kahwa/, 'tea'], [/coffee|latte|milk|cocoa/, 'coffee'], [/juice|lemonade|nimbu|coconut|smoothie|shake/, 'juice'], [/cold|soda|cola|can|fizz/, 'can']].find(([r]) => r.test(d.name.toLowerCase()))?.[1] || 'juice';
export const tone = name => ({ coffee: 'coffee', tea: 'tea', can: 'cola' })[kind({ name })] || 'juice';
export const drawing = d => svg(48, 48, DRAW[kind(d)]);

export function editDrinks() {
  const row = d => `<li data-id="${esc(d.id)}"><input name="n" aria-label="Name" value="${esc(d.name)}" placeholder="Name" autocomplete="off"><label class="ml"><input name="ml" aria-label="Size in ml" type="number" inputmode="numeric" min="10" max="5000" value="${d.ml || ''}"><span>ml</span></label><button type="button" class="round" data-rm aria-label="Remove">${icon('close')}</button><label class="switch"><span>Counts as water</span><input type="checkbox" name="w" ${d.water ? 'checked' : ''}><i></i></label></li>`;
  sheet('What I drink', `<form><ul class="edit cups">${store.S.drinks.map(row).join('')}</ul><button type="button" class="btn quiet" data-more>${icon('add')}Add a drink</button><footer><span class="note">${litres(store.S.settings.goal)} a day. Change that in Settings.</span><button class="btn main">Save</button></footer></form>`, el => {
    const f = $('form', el), ul = $('ul', f); on(ul, 'click', '[data-rm]', b => b.closest('li').remove());
    $('[data-more]', f).onclick = () => { ul.insertAdjacentHTML('beforeend', row({ id: uid(), name: '' })); $('input', ul.lastElementChild).focus(); };
    f.onsubmit = e => { e.preventDefault(); const list = $$('li', ul).map(li => ({ id: li.dataset.id, name: $('[name=n]', li).value.trim(), ml: Math.round(+$('[name=ml]', li).value), water: $('[name=w]', li).checked })).filter(d => d.name && d.ml > 0); const back = commit(S => S.drinks = list); closeSheet(); toast('Saved.', back); };
  });
}
