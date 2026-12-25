// One wide box on Today: Today's list on the left, work on the right.
import { own } from './plan.js';
import { work } from './work.js';
import { $ } from './ui.js';
export const list = {
  id: 'list', name: 'Today’s list and Work',
  html: () => `<div class="t-own" role="group" aria-label="Today’s list">${own.html()}</div><div class="t-work" role="group" aria-label="Work">${work.html()}</div>`,
  mount(el) { own.mount($('.t-own', el)); work.mount($('.t-work', el)); },
  update(el) { own.update($('.t-own', el)); work.update($('.t-work', el)); },
};
