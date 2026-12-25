// The rules for Food and Shopping, with no drawing in them.
// Dishes sit in S.dishes, planned meals in S.meals, groceries in S.buy, what I tap most in S.usual, what is always at home in S.pantry, everything else to buy in S.shop.
import { add, diff, near } from './dates.js';
export const SLOTS = [['am', 'Breakfast'], ['noon', 'Lunch'], ['tea', 'Snack'], ['pm', 'Dinner']];
export const slotName = k => SLOTS.find(s => s[0] === k)?.[1] || '';
export const USUAL = ['Milk', 'Curd', 'Paneer', 'Eggs', 'Bread', 'Butter', 'Onions', 'Tomatoes', 'Potatoes', 'Coriander', 'Lemons', 'Bananas', 'Apples', 'Atta', 'Rice', 'Dal', 'Tea', 'Biscuits'];
export const PANTRY = ['Salt', 'Sugar', 'Oil', 'Haldi', 'Jeera', 'Red chilli powder', 'Garam masala', 'Water'];
// Only suggestions. Nothing is mine until I tap it.
export const STARTERS = [
  ['Poha', ['am', 'tea'], 'Poha, Onions, Potatoes, Peanuts, Lemons, Coriander'], ['Upma', ['am'], 'Sooji, Onions, Carrots, Green chillies, Curry leaves'], ['Aloo paratha', ['am'], 'Atta, Potatoes, Coriander, Curd, Butter'], ['Masala dosa', ['am', 'pm'], 'Dosa batter, Potatoes, Onions, Coconut, Curry leaves'], ['Besan chilla', ['am', 'tea'], 'Besan, Onions, Tomatoes, Coriander'], ['Masala omelette', ['am'], 'Eggs, Onions, Tomatoes, Bread'], ['Fruit bowl', ['am', 'tea'], 'Bananas, Apples, Papaya'],
  ['Rajma chawal', ['noon', 'pm'], 'Rajma, Rice, Onions, Tomatoes, Ginger, Garlic'], ['Chole', ['noon', 'pm'], 'Chana, Onions, Tomatoes, Ginger, Garlic'], ['Dal and rice', ['noon', 'pm'], 'Dal, Rice, Tomatoes, Garlic, Coriander'], ['Curd rice', ['noon'], 'Rice, Curd, Curry leaves, Pomegranate'], ['Kadhi chawal', ['noon'], 'Curd, Besan, Rice, Onions'], ['Bhindi and roti', ['noon', 'pm'], 'Bhindi, Atta, Onions'], ['Palak paneer', ['noon', 'pm'], 'Palak, Paneer, Onions, Garlic, Cream'], ['Veg pulao', ['noon', 'pm'], 'Rice, Peas, Carrots, Beans, Onions'], ['Khichdi', ['pm'], 'Rice, Moong dal, Ghee, Peas'], ['Pasta', ['pm'], 'Pasta, Tomatoes, Garlic, Cheese'],
  ['Grilled sandwich', ['tea', 'am'], 'Bread, Cheese, Tomatoes, Cucumber'], ['Chai and biscuits', ['tea'], 'Tea, Milk, Ginger, Biscuits'], ['Roasted makhana', ['tea'], 'Makhana, Ghee'],
];
const words = (...l) => new RegExp(`\\b(?:${l.join('|')})`, 'i');
export const AISLES = [
  ['spice', 'Spices and oil', words('salt', '(?:mustard |olive |coconut )?oil', 'haldi', 'turmeric', 'jeera', 'cumin', 'red chilli', 'chilli powder', '\\w*\\s?masala\\b', 'pepper\\b', 'cinnamon', 'cardamom', 'mustard', 'hing', 'ajwain', 'vinegar', 'soy sauce', 'sauce', 'ketchup', 'saffron')],
  ['snack', 'Tea and snacks', words('tea\\b', 'chai', 'coffee', 'biscuit', 'cookie', 'chips', 'namkeen', 'maggi', 'noodle', 'chocolate', 'juice', 'soda', 'peanut', 'almond', 'cashew', 'walnut', 'raisin', 'dates\\b', 'seeds', 'makhana', 'honey', 'jam\\b', 'ice.?cream', 'popcorn')],
  ['dairy', 'Milk, bread and eggs', words('milk', 'curd', 'dahi', 'paneer', 'cheese', 'butter', 'ghee', 'cream', 'yogh?urt', 'egg(?!plant)', 'bread', 'bun', 'pav\\b', 'tofu', 'dosa batter', 'idli batter')],
  ['grain', 'Rice, flour and dal', words('rice', 'atta', 'flour', 'maida', 'besan', 'sooji', 'suji', 'poha', 'oats', 'dal\\b', 'daal', 'toor', 'moong', 'masoor', 'urad', 'chana', 'rajma', 'chole', 'pasta', 'sugar', 'jaggery', 'quinoa', 'vermicelli', 'daliya')],
  ['fruit', 'Fruit', words('banana', 'apple', 'orange', 'mango', 'grape', 'papaya', 'pomegranate', 'guava', 'watermelon', 'strawberr', 'berr', 'avocado', 'kiwi', 'pear\\b', 'pineapple', 'fruit')],
  ['veg', 'Vegetables', words('onion', 'potato', 'tomato', 'garlic', 'ginger', 'carrot', 'bean', 'peas', 'spinach', 'palak', 'methi', 'coriander', 'mint', 'cabbage', 'cauliflower', 'broccoli', 'capsicum', 'cucumber', 'brinjal', 'eggplant', 'okra', 'bhindi', 'lauki', 'mushroom', 'corn', 'beetroot', 'radish', 'pumpkin', 'lemon', 'lime\\b', 'green chill', 'chill', 'curry lea', 'coconut', 'vegetable', 'sabzi', 'salad', 'lettuce')],
  ['meat', 'Chicken and fish', words('chicken', 'fish', 'mutton', 'prawn')],
  ['house', 'Soap and cleaning', words('soap', 'shampoo', 'toothpaste', 'detergent', 'tissue', 'sponge', 'dishwash', 'garbage', 'cleaner', 'phenyl')],
  ['else', 'Everything else', null],
];
export const aisleOf = t => AISLES.find(a => !a[2] || a[2].test(t))[0];
const SHELF = ['veg', 'fruit', 'dairy', 'grain', 'spice', 'snack', 'meat', 'house', 'else']; // the order I walk the shop in
// "2 kg onions", "Onion" and "onions 1 kg" are the same thing.
const UNIT = 'kg|kgs|g|gm|gms|grams?|l|ltr|litres?|ml|packets?|packs?|dozen|bunch|box(?:es)?|bottles?|cans?|loaf|cups?|tbsp|tsp|pieces?|pcs';
export const keyOf = t => t.toLowerCase().replace(new RegExp(`\\b\\d+(?:[.,/]\\d+)?\\s*(?:${UNIT})?\\b|\\b(?:a|an|some|fresh|of|half|${UNIT})\\b`, 'g'), ' ').replace(/[^\p{L}\p{M}\s-]/gu, ' ').replace(/\s+/g, ' ').trim().split(' ').map(w => w.length > 3 ? w.replace(/(?<=tomat|potat|mang)oes$/, 'o').replace(/ies$/, 'y').replace(/([^s])s$/, '$1') : w).join(' ');
export const openBuy = (S, t) => { const k = keyOf(t); return k ? S.buy.find(b => !b.done && keyOf(b.text) === k) : null; };
export const buyList = (S, today) => { const l = S.buy.filter(b => !b.done || b.done === today); return SHELF.map(id => ({ id, name: AISLES.find(a => a[0] === id)[1], items: l.filter(b => aisleOf(b.text) === id) })).filter(g => g.items.length); };

export const dishOf = (S, m) => m.dish ? S.dishes.find(d => d.id === m.dish) : null;
export const mealName = (S, m) => dishOf(S, m)?.name || m.text;
export const mealsAt = (S, date, slot) => S.meals.filter(m => m.date === date && m.slot === slot);
export const findDish = (S, t) => { const k = t.toLowerCase().trim(); return S.dishes.find(d => d.name.toLowerCase() === k) || null; };
const FRESH = 3; // bought in the last three days still counts as being at home
export const atHome = (S, t, today) => { const k = keyOf(t); return S.pantry.some(p => keyOf(p) === k) || S.buy.some(b => b.done && keyOf(b.text) === k && diff(b.done, today) >= 0 && diff(b.done, today) <= FRESH); };
// Put what a dish needs on the groceries, unless it is at home or already there. Hands back what was added.
export function fetchFor(S, dish, mealId, today, uid) {
  const added = []; for (const text of dish.items) {
    if (atHome(S, text, today)) continue; const b = openBuy(S, text); if (b) { if (b.for && mealId) b.for.push(mealId); continue; }
    S.buy.push({ id: uid(), text, done: null, ...(mealId ? { for: [mealId] } : {}) }); added.push(text);
  } return added;
}
export function plan(S, v, today, uid) {
  const m = { id: uid(), date: v.date, slot: v.slot, dish: v.dish || null, text: v.text || '' }; S.meals.push(m);
  const d = dishOf(S, m); return { meal: m, added: d && m.date >= today ? fetchFor(S, d, m.id, today, uid) : [] };
}
// Taking a meal out also takes out what was only bought for it. Things I typed myself stay.
export function unplan(S, id) {
  const ev = S.meals.find(m => m.id === id)?.ev; if (ev) S.events = S.events.filter(e => e.id !== ev);
  S.meals = S.meals.filter(m => m.id !== id);
  S.buy = S.buy.filter(b => { if (!b.for?.includes(id)) return true; b.for = b.for.filter(x => x !== id); return b.for.length > 0 || !!b.done; });
}
export const weekMeals = (S, from) => S.meals.filter(m => diff(from, m.date) >= 0 && diff(from, m.date) < 7);
export function repeatWeek(S, from, today, uid) { for (const m of weekMeals(S, add(from, -7))) { if (m.out) continue; const date = add(m.date, 7); if (date >= today) plan(S, { ...m, date }, today, uid); } }
export const forWhat = (S, b, today) => { const m = (b.for || []).map(id => S.meals.find(x => x.id === id)).filter(Boolean).sort((a, z) => a.date.localeCompare(z.date))[0]; return m ? `${mealName(S, m)}, ${near(m.date, today)}` : b.date && b.date !== today ? `To buy ${/^\d/.test(near(b.date, today)) ? 'on ' : ''}${near(b.date, today)}` : ''; };
export function setItems(text) { const seen = new Set(); return text.split(/[\n,]/).map(s => s.trim()).filter(s => { const k = keyOf(s) || s.toLowerCase(); return s && !seen.has(k) && seen.add(k); }).map(s => s[0].toUpperCase() + s.slice(1)); }

/* Shopping: things for the house, and things I want */
export const newThing = (id, v, today) => ({ id, text: '', kind: 'home', price: null, link: '', note: '', pic: null, done: null, date: today, by: null, spent: null, ...v });
export const things = (S, kind) => S.shop.filter(x => x.kind === kind && !x.done);
// House things given a day join Today's list on it, and stay until I have them.
export const shopToday = (S, today) => S.shop.filter(x => x.kind === 'home' && (x.done ? x.done === today && x.by : x.by && x.by <= today));
export const got = S => S.shop.filter(x => x.done).sort((a, b) => b.done.localeCompare(a.done));
export const waited = (x, today) => { const k = diff(x.date, today); return k <= 0 ? 'New today' : k === 1 ? 'Wanted since yesterday' : k < 14 ? `Wanted for ${k} days` : k < 60 ? `Wanted for ${Math.floor(k / 7)} weeks` : `Wanted for ${Math.floor(k / 30)} months`; };
// "Bedsheet 1200", "Desk lamp ₹2,500"
export function priced(line) { const m = line.trim().match(/^(.*?\S)\s+(?:for\s+)?(?:₹|rs\.?\s*)?\s*([\d,]{2,9})(?:\s*(?:rs|rupees))?$/i); const n = m && +m[2].replace(/,/g, ''); return n ? { text: m[1], price: n } : { text: line.trim(), price: null }; }
export const webLink = s => { const t = String(s || '').trim(); if (!t) return ''; try { const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`); return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : ''; } catch { return ''; } };

/* Eating out, ordering in, having people over. It is a meal like any other, and one still to come is also on the Calendar. */
export const OUTS = [ // id, what the button says, what it is called, when, how long, what to ask
  ['dine', 'Dine out', 'Dinner out', 1200, 120, 'Where'], ['lunch', 'Lunch out', 'Lunch out', 780, 90, 'Where'], ['party', 'Party', 'Party', 1200, 180, 'Whose, or where'],
  ['order', 'Order in', 'Order in', 1200, 60, 'What, or from where'], ['cafe', 'Café or brunch', 'Café', 660, 90, 'Where'], ['guests', 'Guests over', 'Guests over', 1200, 180, 'Who’s coming'],
];
export const outOf = k => OUTS.find(o => o[0] === k);
export const slotAt = min => min < 690 ? 'am' : min < 930 ? 'noon' : min < 1110 ? 'tea' : 'pm';
const START = { am: 540, noon: 780, tea: 1020, pm: 1200 };
// Dropped on breakfast it can't be at eight in the evening, so the time follows the tier.
export const outStart = (kind, slot) => { const s = outOf(kind)[3]; return !slot || slotAt(s) === slot ? s : START[slot]; };
export const outTitle = m => [outOf(m.out)[2], m.place].filter(Boolean).join(', ');
const card = (S, m) => m.ev ? S.events.find(e => e.id === m.ev) : null;
function post(S, m, uid) {
  let e = card(S, m); if (!e) { e = { id: uid(), cal: 'home', travel: 0, count: false, yearly: false, made: m.date }; S.events.push(e); m.ev = e.id; }
  Object.assign(e, { title: m.text, date: m.date, start: m.start, end: Math.min(1439, m.start + outOf(m.out)[4]), place: m.place, note: m.who, look: 'table' });
}
// today and now decide whether it is still ahead. Something already over is only kept on the Food page.
export function planOut(S, v, today, now, uid) {
  let m = v.id && S.meals.find(x => x.id === v.id); if (!m) S.meals.push(m = { id: uid(), dish: null, ev: null });
  Object.assign(m, { out: v.out, date: v.date, start: v.start, slot: slotAt(v.start), place: v.place || '', who: v.who || '' }); m.text = outTitle(m);
  if (m.ev || m.date > today || m.date === today && m.start > now) post(S, m, uid); return m;
}
export function moveMeal(S, id, date, slot, today, now, uid) { const m = S.meals.find(x => x.id === id); if (m.out) return planOut(S, { ...m, date, start: m.slot === slot ? m.start : START[slot] }, today, now, uid); m.date = date; m.slot = slot; return m; }
// Changes made on the Calendar come back here. Says whether anything changed.
export function syncOuts(S) {
  let changed = false; S.meals = S.meals.filter(m => {
    if (!m.ev) return true; const e = card(S, m); if (!e) { changed = true; return false; }
    const v = { date: e.date, text: e.title, place: e.place || '', who: e.note || '', start: e.start ?? m.start }; if (Object.keys(v).some(k => m[k] !== v[k])) { if (v.start !== m.start) m.slot = slotAt(v.start); Object.assign(m, v); changed = true; } return true;
  }); return changed;
}
export const outsAhead = (S, today) => S.meals.filter(m => m.out && m.date >= today).sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start);
export const outsIn = (S, month) => OUTS.map(([k, , name]) => [name, S.meals.filter(m => m.out === k && m.date.startsWith(month)).length]).filter(x => x[1]);

/* What Today shows */
export const mealsOn = (S, date) => SLOTS.flatMap(([k]) => mealsAt(S, date, k));
// To buy today: what I wrote down without a day, what I gave today, and what today's meals or tomorrow's breakfast need. The rest waits.
export function buyToday(S, today) {
  const need = b => { const l = (b.for || []).map(id => S.meals.find(m => m.id === id)).filter(Boolean).map(m => m.slot === 'am' ? add(m.date, -1) : m.date).sort(); return b.date || l[0] || today; };
  const open = S.buy.filter(b => !b.done), now = open.filter(b => need(b) <= today); return { now: [...now, ...S.buy.filter(b => b.done === today)], later: open.length - now.length };
}
