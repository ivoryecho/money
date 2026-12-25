// Made-up days, so the page can be felt before it is used. None of this is real.
import { add, ym, nowMin } from './dates.js';
const BOXES = ['list', 'work', 'mine', 'money', 'coming', 'trip', 'habits', 'month', 'sleep', 'water', 'pills', 'mood', 'care', 'cycle'];
// A plain place to start. Every step can be renamed, moved, added or taken out. loose means now and then.
const steps = () => ({ am: [{ id: 'a1', name: 'Cleanser' }, { id: 'a2', name: 'Serum' }, { id: 'a3', name: 'Moisturiser' }, { id: 'a4', name: 'Sunscreen' }], pm: [{ id: 'n1', name: 'Cleanser' }, { id: 'n2', name: 'Serum' }, { id: 'n3', name: 'Night cream' }, { id: 'n4', name: 'Lip balm' }] });
const DRINKS = [...[250, 500, 1000, 1200].map(ml => ({ id: `w${ml}`, name: 'Water', ml, water: true })), { id: 'juice', name: 'Juice', ml: 210 }, { id: 'coffee', name: 'Coffee', ml: 100 }, { id: 'lemontea', name: 'Lemon honey tea', ml: 100 }, { id: 'cold', name: 'Cold drink', ml: 210 }];
export const blank = today => ({
  v: 1, sample: false, settings: { ml: true, goal: 2000, start: 6, end: 24, hair: 3, steps: 8000, order: 2, calView: 'week', cals: { work: true, home: true } },
  boxes: BOXES.map(id => ({ id, on: true })), events: [], tasks: [], jobs: [{ id: 'main', name: 'Main job', main: true, done: null }], projects: [], repeats: [], made: [], buy: [], pills: [], drinks: DRINKS.map(d => ({ ...d })), habits: [{ id: 'read', name: 'I read today' }], days: {}, fit: {}, moves: [],
  weather: {}, period: [], hair: { log: [], serum: [], iron: [] }, care: steps(), parlour: { facial: [], mani: [], pedi: [], hair: [] }, money: { safe: null, spends: [], bills: [] }, pad: ym(today), covers: {}, pins: [], weeks: {}, months: {},
});
// Made-up things have these short ids. Anything else was added for real, and stays when the made-up days go.
const MADE_UP = /^[tejrwsm]\d+$/;
export const real = S => { const own = k => S[k].filter(x => !MADE_UP.test(x.id)); return { fit: Object.fromEntries(Object.entries(S.fit).filter(([, f]) => !f.fake)), moves: own('moves'), days: Object.fromEntries(Object.entries(S.days).filter(([, d]) => !d.fake)), pills: S.pills.filter(p => !/^p\d$/.test(p.id)), drinks: S.drinks, weather: S.weather, tasks: own('tasks').map(t => MADE_UP.test(t.project) ? { ...t, project: null, date: t.date || S.pad + '-01' } : t), events: own('events'), jobs: own('jobs'), projects: own('projects'), repeats: own('repeats'), made: S.made, money: { safe: null, spends: S.money.spends.filter(x => !MADE_UP.test(x.id)), bills: S.money.bills.filter(x => !MADE_UP.test(x.id)) }, hair: { ...S.hair, log: S.hair.log.filter(d => S.hair.fake && !S.hair.fake.includes(d)), serum: S.hair.serum.filter(d => !S.hair.made?.includes('serum' + d)), iron: S.hair.iron.filter(d => !S.hair.made?.includes('iron' + d)), fake: [], made: [] }, care: S.care, period: S.period.filter(p => !/^c\d$/.test(p.id)), parlour: Object.fromEntries(Object.entries(S.parlour).map(([k, l]) => [k, l.filter(d => !S.hair.made?.includes(k + d))])), patches: S.patches, pins: S.pins, weeks: S.weeks, months: S.months }; };
export function sample(today) {
  const S = blank(today), D = k => add(today, k); S.sample = true;
  const now = nowMin(), soon = now > 540 && now < 1200 ? Math.ceil((now + 38) / 5) * 5 : 960;
  const ev = (id, title, k, start, len, cal, more) => ({ id, title, date: D(k), start, end: start == null ? null : start + len, cal, place: '', travel: 0, count: false, ...more });
  const day = [ev('e1', 'Team stand-up', 0, 600, 20, 'work'), ev('e2', 'Packaging review', 0, 720, 60, 'work', { place: 'Meeting room 2' }), ev('e3', 'Lunch with Meera', 0, 810, 60, 'home', { place: 'The corner cafe' }), ev('e5', 'Client call', 0, 1050, 45, 'work'), ev('e6', 'Dinner at home', 0, 1230, 60, 'home')];
  S.events = [...day.filter(e => e.end <= soon - 20 || e.start >= soon + 60), ev('e4', 'Dentist', 0, soon, 45, 'home', { place: 'Smile Studio, second floor', travel: 25 }),
    ev('e7', 'Portfolio critique', 1, 690, 60, 'work'), ev('e8', 'Film with Tara', 2, 1140, 150, 'home'), ev('e9', 'Quarter planning', 4, 600, 120, 'work'),
    ev('e10', 'Trip to Goa', 17, null, 0, 'home', { count: true, until: D(20), made: D(-24) }), ev('e11', 'Meera’s birthday', 38, null, 0, 'home', { count: true, yearly: true, made: D(-20) })];
  const tk = (id, text, cal, more) => ({ id, text, cal, date: today, done: null, top: false, pri: 0, ord: +id.slice(1), ...more });
  S.tasks = [tk('t1', 'Send the packaging files to print', 'work', { top: true, pri: 3 }), tk('t2', 'Choose three colours for the hallway', 'home', { top: true }), tk('t3', 'Call the tailor about the blouse', 'home', { top: true, done: today }),
    tk('t4', 'Reply to Farhan about the icon set', 'work', { date: D(-1) }), tk('t5', 'Renew the library card', 'home'), tk('t6', 'Water the money plant', 'home', { done: today }), tk('t7', 'Sharpen pencils, order 4B', 'home', { pri: 1 })];
  S.tasks.push(tk('t21', 'Find a lettering class', 'home', { date: null, mine: true }), tk('t22', 'Frame the three small prints', 'home', { date: D(6), mine: true }));
  S.jobs = [{ id: 'main', name: 'Studio', main: true, done: null }, { id: 'w1', name: 'Tea company', main: false, done: null }];
  S.projects = [{ id: 'j1', job: 'w1', name: 'Tea box packaging', due: D(12), done: false, note: 'Uncoated stock, two inks only.\nPrinter needs files a week before.' }, { id: 'j2', name: 'Icon set', due: D(6), done: false, note: 'Farhan wants 24 px and 32 px.' }, { id: 'j3', name: 'Portfolio refresh', due: null, done: false, note: '' }];
  S.tasks[0].project = 'j1'; S.tasks[3].project = 'j2';
  const step = (id, project, text, date, done = null) => tk(id, text, 'work', { project, date, done });
  S.tasks.push(step('t11', 'j1', 'Measure the inner tray', D(-6), D(-6)), step('t12', 'j1', 'Ink the leaf border', D(-3), D(-2)), step('t13', 'j1', 'Pick the paper stock', D(-2), D(-2)), step('t14', 'j1', 'Check the first proof', D(5)), step('t15', 'j1', 'Photograph the finished box', null),
    step('t16', 'j2', 'Draw the first twelve', D(-4), D(-3)), step('t17', 'j2', 'Draw the last twelve', D(2)), step('t18', 'j2', 'Export and name the files', null), step('t19', 'j3', 'Choose six projects to show', D(-8), D(-7)), step('t20', 'j3', 'Write a short line for each', null));
  S.buy = [{ id: 'b1', text: 'Milk', done: null }, { id: 'b2', text: 'Lemons', done: null }, { id: 'b3', text: 'Coriander', done: today }];
  S.pills = [{ id: 'p1', name: 'Vitamin D', when: 'After breakfast' }, { id: 'p2', name: 'Iron', when: 'After lunch' }, { id: 'p3', name: 'Magnesium', when: 'Before bed' }, { id: 'p4', name: 'Headache tablet', how: 'need', when: '' }];
  S.habits = [{ id: 'read', name: 'I read today' }, { id: 'h2', name: 'Draw for ten minutes' }, { id: 'h3', name: 'Stretch' }];
  S.hair.log = [D(-7), D(-4)]; S.hair.fake = [...S.hair.log]; S.hair.serum = [D(-4)]; S.hair.iron = [D(-4), D(-15)].reverse(); S.parlour = { facial: [D(-51), D(-20)], mani: [D(-20)], pedi: [D(-36)], hair: [D(-33)] };
  S.hair.made = [...['serum', 'iron'].flatMap(k => S.hair[k].map(d => k + d)), ...Object.entries(S.parlour).flatMap(([k, l]) => l.map(d => k + d))];
  const sl = [435, 450, 390, 480, 300, 465, 420, 510], wa = [6, 8, 5, 8, 7, 4, 8, 6], mo = [3, 2, 3, 4, 1, 2, 3, 4, 3, 2, 3, 3, 0, 2, 4];
  for (let k = 1; k <= 24; k++) S.days[D(-k)] = { sleep: sl[k % 8], fake: true, water: wa[k % 8] * 250, pills: { p1: 550, p2: 850 }, mood: { am: [mo[k % 15], mo[(k + 4) % 15]] }, habits: [...(k !== 13 ? ['read'] : []), ...(k % 3 ? ['h2'] : []), ...(k > 3 && k < 14 ? ['h3'] : [])] };
  S.period = [{ id: 'c1', start: D(-75), end: D(-71) }, { id: 'c2', start: D(-46), end: D(-42) }, { id: 'c3', start: D(-18), end: D(-14) }];
  const full = { am: ['a1', 'a2', 'a3', 'a4'], pm: ['n1', 'n2', 'n3', 'n4'] }, did = (p, n) => ({ ids: full[p].slice(0, n), n, of: 4 });
  for (let k = 1; k <= 24; k++) S.days[D(-k)].care = { ...(k % 7 !== 5 ? { am: did('am', k % 6 === 2 ? 3 : 4) } : {}), ...(k % 5 !== 3 ? { pm: did('pm', k % 8 === 4 ? 2 : 4) } : {}) };
  const st = [9120, 6480, 10350, 7210, 4300, 8460, 11200, 5900, 7840], fl = [6, 3, 9, 4, 1, 5, 12]; for (let k = 1; k <= 27; k++) S.fit[D(-k)] = { fake: true, steps: st[k % 9] + k * 13, km: Math.round((st[k % 9] + k * 13) * .072) / 100, flights: fl[k % 7], stand: 7 + k * 5 % 6, hr: 61 + k * 7 % 6, lo: 54 + k % 3, hi: 118 + k * 11 % 34, breath: 14 + k * 3 % 5 / 2, o2: 96 + k * 2 % 4, ...(k % 4 === 1 ? { temp: 36.5 + k % 5 / 10 } : {}) };
  S.fit[today] = { fake: true, steps: 5240, km: 3.77, flights: 4, stand: 7, hr: 62, lo: 55, hi: 124, breath: 15, o2: 98, temp: 36.7 };
  S.moves = [['m1', 'iwalk', 0, 32, 2.4], ['m2', 'lift', 1, 45], ['m3', 'cycle', 3, 38, 11.2], ['m4', 'iwalk', 4, 28, 2.1], ['m5', 'yoga', 6, 25], ['m6', 'lift', 8, 50]].map(([id, kind, k, min, km]) => ({ id, kind, date: D(-k), min, ...(km ? { km } : {}) }));
  S.days[today] = { fake: true, sleep: 435, water: 750, pills: { p1: 560 }, mood: {}, habits: ['h2'], care: { am: did('am', 2) } };
  S.money = { safe: 18450, spends: [{ id: 's1', title: 'Auto to work', amt: 140, date: today }], bills: [{ id: 'm1', title: 'Electricity', amt: 2140, date: D(3) }, { id: 'm2', title: 'Home internet', amt: 1179, date: D(9) }, { id: 'm3', title: 'Phone', amt: 649, date: D(14) }] };
  return S;
}
