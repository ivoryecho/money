// Made-up days, so the page can be felt before it is used. None of this is real.
import { add, ym, nowMin } from './dates.js';
const BOXES = ['sleep', 'water', 'pills', 'mood', 'money', 'coming', 'list', 'habits', 'month'];
export const blank = today => ({
  v: 1, sample: false, settings: { glass: 250, goal: 8, start: 6, end: 24, hair: 3 },
  boxes: BOXES.map(id => ({ id, on: true })), events: [], tasks: [], buy: [], pills: [], habits: [{ id: 'read', name: 'I read today' }], days: {},
  hair: { log: [] }, money: { safe: null, spends: [], bills: [] }, pad: ym(today), covers: {},
});
export function sample(today) {
  const S = blank(today), D = k => add(today, k); S.sample = true;
  const now = nowMin(), soon = now > 540 && now < 1200 ? Math.ceil((now + 38) / 5) * 5 : 960;
  const ev = (id, title, k, start, len, cal, more) => ({ id, title, date: D(k), start, end: start == null ? null : start + len, cal, place: '', travel: 0, count: false, ...more });
  const day = [ev('e1', 'Team stand-up', 0, 600, 20, 'work'), ev('e2', 'Packaging review', 0, 720, 60, 'work', { place: 'Meeting room 2' }), ev('e3', 'Lunch with Meera', 0, 810, 60, 'home', { place: 'The corner cafe' }), ev('e5', 'Client call', 0, 1050, 45, 'work'), ev('e6', 'Dinner at home', 0, 1230, 60, 'home')];
  S.events = [...day.filter(e => e.end <= soon - 20 || e.start >= soon + 60), ev('e4', 'Dentist', 0, soon, 45, 'home', { place: 'Smile Studio, second floor', travel: 25 }),
    ev('e7', 'Portfolio critique', 1, 690, 60, 'work'), ev('e8', 'Film with Tara', 2, 1140, 150, 'home'), ev('e9', 'Quarter planning', 4, 600, 120, 'work'),
    ev('e10', 'Trip to Goa', 17, null, 0, 'home', { count: true, made: D(-24) }), ev('e11', 'Meera’s birthday', 38, null, 0, 'home', { count: true, yearly: true, made: D(-20) })];
  const tk = (id, text, cal, more) => ({ id, text, cal, date: today, done: null, top: false, pri: 0, ord: +id.slice(1), ...more });
  S.tasks = [tk('t1', 'Send the packaging files to print', 'work', { top: true, pri: 3 }), tk('t2', 'Choose three colours for the hallway', 'home', { top: true }), tk('t3', 'Call the tailor about the blouse', 'home', { top: true, done: today }),
    tk('t4', 'Reply to Farhan about the icon set', 'work', { date: D(-1) }), tk('t5', 'Renew the library card', 'home'), tk('t6', 'Water the money plant', 'home', { done: today }), tk('t7', 'Sharpen pencils, order 4B', 'home', { pri: 1 })];
  S.buy = [{ id: 'b1', text: 'Milk', done: null }, { id: 'b2', text: 'Lemons', done: null }, { id: 'b3', text: 'Coriander', done: today }];
  S.pills = [{ id: 'p1', name: 'Vitamin D', when: 'After breakfast' }, { id: 'p2', name: 'Iron', when: 'After lunch' }, { id: 'p3', name: 'Magnesium', when: 'Before bed' }];
  S.habits = [{ id: 'read', name: 'I read today' }, { id: 'h2', name: 'Draw for ten minutes' }, { id: 'h3', name: 'Stretch' }];
  S.hair.log = [D(-7), D(-4)];
  const sl = [435, 450, 390, 480, 300, 465, 420, 510], wa = [6, 8, 5, 8, 7, 4, 8, 6], mo = [3, 2, 3, 4, 1, 2, 3, 4, 3, 2, 3, 3, 0, 2, 4];
  for (let k = 1; k <= 24; k++) S.days[D(-k)] = { sleep: sl[k % 8], water: wa[k % 8], pills: { p1: 550, p2: 850 }, mood: { am: [mo[k % 15], mo[(k + 4) % 15]] }, habits: [...(k !== 13 ? ['read'] : []), ...(k % 3 ? ['h2'] : []), ...(k > 3 && k < 14 ? ['h3'] : [])] };
  S.days[today] = { sleep: 435, water: 3, pills: { p1: 560 }, mood: {}, habits: ['h2'] };
  S.money = { safe: 18450, spends: [{ id: 's1', title: 'Auto to work', amt: 140, date: today }], bills: [{ id: 'm1', title: 'Electricity', amt: 2140, date: D(3) }, { id: 'm2', title: 'Home internet', amt: 1179, date: D(9) }, { id: 'm3', title: 'Phone', amt: 649, date: D(14) }] };
  return S;
}
