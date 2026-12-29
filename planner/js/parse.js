// Quick add. Plain rules, no AI, no internet: it reads one line and decides where it belongs.
import { rideName, rideTitle } from './ride.js';
import { findTopic, bare as plain } from './study.js';
import { MON, add, diff, n, clock, near, hours, short } from './dates.js';
import { litres } from './logic.js';
import { findBook, reading } from './shelf.js';
import { findTitle } from './screen.js';
import { findDish, priced, slotName, outOf, outStart } from './food.js';
import { LIMIT, nameOf, readTemp, toF } from './fit.js';
const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const FOOD = new Set(('milk curd dahi paneer cheese butter ghee cream yogurt eggs egg bread buns pav rice atta flour maida besan sooji suji poha oats dal daal toor moong chana rajma chole sugar jaggery salt oil mustard turmeric haldi jeera cumin chilli chillies masala garam pepper cinnamon cardamom tea chai coffee biscuits chips namkeen maggi noodles pasta sauce ketchup honey jam peanut almonds cashews walnuts raisins dates seeds makhana banana bananas apple apples orange oranges mango mangoes grapes papaya pomegranate guava lemon lemons lime watermelon strawberries berries avocado avocados onion onions potato potatoes tomato tomatoes garlic ginger carrot carrots beans peas spinach palak methi coriander mint cabbage cauliflower broccoli capsicum cucumber brinjal okra bhindi lauki mushroom mushrooms corn beetroot radish pumpkin tofu chicken fish mutton prawns soap shampoo toothpaste detergent tissues tissue sponge juice water-can soda ice-cream icecream chocolate').split(' '));
const UNITS = 'kg|kgs|g|gm|gms|gram|grams|l|ltr|litre|litres|ml|packet|packets|pack|packs|dozen|bunch|box|boxes|bottle|bottles|can|cans|loaf';
const VERB = /^(buy|get|call|email|mail|message|text|send|pay|book|finish|start|write|read|draw|sketch|clean|wash|fix|return|pick|drop|order|check|ask|make|plan|review|update|submit|cancel|renew|print|pack|find|search|look|learn|try|organise|organize|sort|reply|remind|take|bring|prepare|prep|upload|download|share|schedule|talk|visit|water|change|replace|charge|iron|fold|cook|collect|deliver|post|file|apply|sign|confirm|follow|measure|scan|export|backup|back up|move|set|design|research|thank|wish)\b/;
const EVENTISH = /\b(dentist|doctor|appointment|meeting|lunch|dinner|breakfast|brunch|coffee with|movie|film|concert|party|wedding|flight|train|trip|holiday|birthday|anniversary|function|puja|pooja|interview|class|workshop|exhibition|haircut|salon|facial|call with|standup|stand-up|sangeet|mehendi|engagement|on leave|ooo|out of office)\b/;
const WORK = /\b(work|client|office|standup|stand-up|sprint|review meeting|design review|deck|invoice|manager|team|presentation|stakeholder)\b/;
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const tidy = s => s.replace(/\s+/g, ' ').replace(/^[\s,.-]+|[\s,-]+$/g, '').replace(/^(on|at|by|for|the)\s+/i, '').replace(/\s+(on|at|by|from|for)$/i, '').trim();

function findDate(t, today, past = false) {
  const take = (re, f) => { const m = t.match(re); if (!m) return null; const d = f(m); return d ? { date: d, rest: t.replace(m[0], ' ') } : null; };
  const dow = (n(today) + 4) % 7, mons = MON.join('|').toLowerCase();
  const md = (day, mi) => { let y = +today.slice(0, 4); const max = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mi]; if (mi < 0 || mi > 11 || day < 1 || day > max) return null; const mk = y => { const s = `${y}-${String(mi + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`; return add(s, 0); }; const d = mk(y); return past ? (d > today ? mk(y - 1) : d) : d < today ? mk(y + 1) : d; };
  const day = k => { for (let i = 0; i < 62; i++) { const d = add(today, past ? -i : i); if (+d.slice(8) === k) return d; } return null; };
  // A year typed out is taken at its word.
  const full = (d, mon, y) => { const mi = MON.findIndex(x => x.toLowerCase() === mon.toLowerCase()), s = `${y}-${String(mi + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`; return +d > 0 && +d < 32 && add(s, 0) === s ? s : null; };
  const said = take(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?(?: of)? (${mons})[a-z]*,? (20\\d\\d)\\b`, 'i'), m => full(m[1], m[2], m[3])) || take(new RegExp(`\\b(${mons})[a-z]* (\\d{1,2})(?:st|nd|rd|th)?,? (20\\d\\d)\\b`, 'i'), m => full(m[2], m[1], m[3])); if (said) return said;
  return take(/\b(yesterday|last night)\b/i, () => add(today, -1)) || take(/\bday after tomorrow\b/i, () => add(today, 2)) || take(/\b(tomorrow|tmrw|tmr|tom)\b/i, () => add(today, 1)) || take(/\b(today|tonight)\b/i, () => today)
    || take(/\bin (\d{1,3}) days?\b/i, m => add(today, +m[1])) || take(/\bin (?:a|1) week\b/i, () => add(today, 7)) || take(/\bin (\d{1,2}) weeks\b/i, m => add(today, 7 * m[1]))
    || take(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?(?: of)? (${mons})[a-z]*\\b`, 'i'), m => md(+m[1], MON.findIndex(x => x.toLowerCase() === m[2].toLowerCase())))
    || take(new RegExp(`\\b(${mons})[a-z]* (\\d{1,2})(?:st|nd|rd|th)?\\b`, 'i'), m => md(+m[2], MON.findIndex(x => x.toLowerCase() === m[1].toLowerCase())))
    || take(/\b(\d{1,2})\/(\d{1,2})\b/, m => md(+m[1], +m[2] - 1))
    || take(/\b(next |this |on )?(sun(?:day)?|mon(?:day)?|tue(?:s|sday)?|wed(?:s|nesday)?|thu(?:r|rs|rsday)?|fri(?:day)?|sat(?:urday)?)\b/i, m => { if (/^(sun|sat)$/i.test(m[2]) && !m[1] && !/^\s*($|\d|at |from )/i.test(t.slice(m.index + m[0].length))) return null; const w = DAYS.indexOf(m[2].slice(0, 3).toLowerCase()); let k = (w - dow + 7) % 7; if (!k) k = 7; if (/next/i.test(m[1] || '') && k + (dow + 6) % 7 < 7) k += 7; return add(today, past ? (k % 7) - 7 : k); })
    || take(/\b(?:on |by )?(?:the )?(\d{1,2})(?:st|nd|rd|th)\b(?! (?:birthday|anniversary|floor|standard|std|class|birth))/i, m => day(+m[1]));
}
// A day still to come, said in a line about money: "rent 9000 5 jan", "gift 500 on friday". A month most of a year away means the one just gone.
export function soon(line, today) {
  if (/\b(spent|paid)\b/i.test(line)) return null; const d = findDate(line, today); if (!d || d.date <= today || n(d.date) - n(today) > 183 && !/20\d\d/.test(line)) return null;
  return { date: d.date, rest: d.rest.replace(/\b(on|by|due|for)\s*$/i, '').replace(/\s+/g, ' ').trim() };
}
export function findTime(t) {
  const to24 = (h, ap) => ap === 'p' ? h % 12 + 12 : ap === 'a' ? h % 12 : h >= 1 && h <= 7 ? h + 12 : h;
  const min = (h, m, ap) => { h = +h; m = +(m || 0); return h > 23 || m > 59 || ap && h > 12 ? null : to24(h, ap?.[0]?.toLowerCase()) * 60 + m; };
  let m = t.match(/\b(?:from |at )?(\d{1,2})(?:[:.](\d{2}))? ?(am|pm)? ?(?:-|–|to) ?(\d{1,2})(?:[:.](\d{2}))? ?(am|pm)\b/i);
  if (m) { const e = min(m[4], m[5], m[6]); let s = min(m[1], m[2], m[3] || m[6]); if (s != null && e != null) { if (s >= e && !m[3]) s -= 720; if (s >= 0 && s < e) return { start: s, end: e, rest: t.replace(m[0], ' ') }; } }
  m = t.match(/\b(?:at |by )?(\d{1,2})(?:[:.](\d{2}))? ?(am|pm)\b/i) || t.match(/\b(?:at |by )?(\d{1,2}):(\d{2})()\b/i) || t.match(/\bat (\d{1,2})()()\b(?! ?(?:rs|₹|rupees))/i);
  if (m) { const s = min(m[1], m[2], m[3]); if (s != null) return { start: s, end: null, rest: t.replace(m[0], ' ') }; }
  m = t.match(/\b(?:at )?(noon|midnight)\b/i); if (m) return { start: m[1].toLowerCase() === 'noon' ? 720 : 1425, end: null, rest: t.replace(m[0], ' ') };
  return null;
}
const isFood = s => { const w = s.toLowerCase().replace(/[^a-z\s-]/g, ' ').split(/\s+/).filter(x => x && !new RegExp(`^(${UNITS}|and|of|some|more|a|the|fresh|brown|white|green|red|baby|sweet|powder|leaves)$`).test(x)); return w.length > 0 && w.length <= 3 && w.every(x => FOOD.has(x) || FOOD.has(x.replace(/s$/, ''))); };

// Returns { to, sure, ... }. "to" is one of: water, drink, note, sticky, book, line, sleep, fit, move, pill, hair, serum, iron, parlour, period, care, again, habit, money, buy, meal, shop, event, task.
export function parse(line, S, today) {
  const raw = line.trim().replace(/^[-*•]\s*/, ''); let t = raw, m; const low = raw.toLowerCase();
  if (!raw) return null;
  if ((m = low.match(/^(?:drank |had |\+ ?)?(\d{1,2}|a|one|two|three|four)? ?(?:glass(?:es)?|cups?)(?: (?:of )?water)?$/)) || (m = low.match(/^(?:drank |had )?(?:some )?water()$/))) return { to: 'water', sure: true, ml: 250 * ({ a: 1, one: 1, two: 2, three: 3, four: 4 }[m[1]] || m[1] || 1) };
  if ((m = low.match(/^(?:drank |had )?(\d{2,4}) ?ml(?: (?:of )?water)?$/)) || (m = low.match(/^(?:drank |had )?(\d(?:\.\d+)?) ?(?:l|lit(?:re|er)s?)(?: of)? water$/))) return { to: 'water', sure: true, ml: Math.round(low.includes('ml') ? +m[1] : m[1] * 1000) };
  if (m = low.match(/^(?:drank|had) (?:an? |some |my )?(.+)$/)) { const d = S.drinks?.find(d => !d.water && d.name.toLowerCase() === m[1]); if (d) return { to: 'drink', sure: true, id: d.id, name: d.name, ml: d.ml }; }
  if ((m = low.match(/^(?:slept|sleep)(?: for)? (\d{1,2})(?:[.:](\d{1,2}))? ?(?:h|hr|hrs|hours?)?(?: ?(\d{1,2}) ?(?:m|min|mins)?)?$/)) || (m = low.match(/^(\d{1,2})(?:\.(\d))? ?(?:h|hrs?|hours?)(?: ?(\d{1,2}) ?(?:m|mins?)?)?(?: of)? sleep$/))) { const dot = low.includes('.') ? +`0.${m[2] || 0}` * 60 : +(m[2] || 0), v = Math.round((m[1] * 60 + dot + +(m[3] || 0)) / 15) * 15; if (v <= 720) return { to: 'sleep', sure: true, min: v }; }
  { // The notebook and the pinboard: "note: ask about paint", "idea: paper lamp", "pin: gate code 4512"
    const m = raw.match(/^(note|notes|journal|idea|ideas)\s*[:,-]\s*(.+)$/i) || raw.match(/^(note to self|write down)\b[\s:,-]+(.+)$/i), st = raw.match(/^(?:sticky(?: note)?|pin|pinboard|stick)\s*[:,-]\s*(.+)$/i); if (st) return { to: 'sticky', sure: true, text: cap(st[1]) };
    if (m) { let text = m[2], sec = /^idea/i.test(m[1]) && S.secs?.find(s => /^ideas?$/i.test(s.name))?.id; text = text.replace(/(^|\s)#([\p{L}\d]{2,})/u, (all, a, b) => { const s = S.secs?.find(s => s.name.toLowerCase().startsWith(b.toLowerCase())); if (!s) return all; sec = s.id; return ''; }).trim(); if (text) return { to: 'note', sure: true, text: cap(text), sec: sec || S.secs?.[0]?.id }; }
  }
  { // The Library: "book: Small Hours by Devika Rao", "started reading Small Hours", "quote: a line worth keeping"
    let m = raw.match(/^(?:book|library|to read)\s*:\s*(.+)$/i) || raw.match(/^(?:i )?want to read\s+(.+)$/i), split = s => { const k = s.match(/^(.+)\s+by\s+(\S.*)$/i); return { title: cap((k ? k[1] : s).trim()), by: k ? k[2].trim() : '' }; }; if (m) return { to: 'book', sure: true, state: 'next', ...split(m[1]) };
    if ((m = raw.match(/^(?:i )?(?:just )?(started|began|finished|completed) reading\s+(.+)$/i))) { const state = /^(st|b)/i.test(m[1]) ? 'now' : 'done', v = split(m[2]), b = S.books && findBook(S, v.title); return { to: 'book', sure: true, state, ...v, ...(b ? { id: b.id, title: b.title } : {}) }; }
    if ((m = raw.match(/^(?:quote|saved line)\s*:\s*(.+)$/i))) { const b = S.books && reading(S), text = m[1].replace(/^["“]|["”]$/g, ''); return b ? { to: 'line', sure: true, id: b.id, title: b.title, text } : { to: 'note', sure: true, text, sec: S.secs?.[0]?.id }; }
  }
  { // Food and Shopping: "dinner: pasta tomorrow", "rajma for lunch on tuesday", "want: desk lamp 4200", "shopping: bulbs"
    const SLOT = { breakfast: 'am', lunch: 'noon', snack: 'tea', tea: 'tea', dinner: 'pm' }; let m = raw.match(/^(breakfast|lunch|snack|dinner)\s*:\s*(.+)$/i), what = m?.[2], slot = m?.[1]; if (!m && (m = raw.match(/^(?!.*\b(?:with|buy|get|book|table)\b)(.+?) for (breakfast|lunch|snack|dinner)\b(.*)$/i)) && !findTime(raw)) { what = `${m[1]} ${m[3]}`; slot = m[2]; }
    if (what) { const d = findDate(what, today), text = cap(tidy(d ? d.rest : what)), dish = S.dishes && findDish(S, text); if (text) return { to: 'meal', sure: true, slot: SLOT[slot.toLowerCase()], date: d?.date || today, text: dish ? dish.name : text, dish: dish?.id || null }; }
    const OUT = [['dine', /^(?:dine|dining|eat|eating|dinner) out\b/i], ['lunch', /^lunch out\b/i], ['order', /^order(?:ing)? (?:in|food)\b/i], ['guests', /^(?:guests|friends|people|family) over\b/i], ['party', /^(?:house ?)?party(?=\s*$|\s+(?:at|with|on|this|next|today|tonight|tomorrow|\d|sun|mon|tue|wed|thu|fri|sat))/i], ['cafe', /^(?:brunch|café|cafe)(?=\s*$|\s+(?:at|with|on|this|next|today|tomorrow|\d|sun|mon|tue|wed|thu|fri|sat))/i]].find(o => o[1].test(raw));
    if (OUT) { let t = raw.replace(OUT[1], ' '); const d = findDate(t, today); if (d) t = d.rest; const tm = findTime(t); if (tm) t = tm.rest; const w = t.match(/\bwith\s+(.+)$/i); if (w) t = t.slice(0, w.index); let start = tm?.start ?? outStart(OUT[0]); if (tm && start < (/\btonight\b/i.test(raw) ? 720 : 660) && OUT[0] !== 'cafe' && !/\d ?am\b/i.test(raw)) start += 720; return { to: 'out', sure: true, out: OUT[0], date: d?.date || today, start, place: cap(tidy(t.replace(/^[\s:,-]*(?:at|from|in)\s+/i, ' '))), who: w ? `With ${tidy(w[1])}` : '' }; }
    m = raw.match(/^(?:want|wish ?list|i want|wish)\s*:\s*(.+)$/i) || raw.match(/^i want (?:to buy )?(?:a |an |the )?((?!to\b).+)$/i); if (m) { const v = priced(m[1]); return { to: 'shop', sure: true, kind: 'want', ...v, text: cap(v.text) }; }
    m = raw.match(/^(?:shopping|shop|for (?:the )?(?:home|house))\s*:\s*(.+)$/i); if (m) { const d = findDate(m[1], today), v = priced(tidy(d ? d.rest : m[1])); return { to: 'shop', sure: true, kind: 'home', ...v, text: cap(v.text), by: d?.date || null }; }
    m = raw.match(/^(?:grocery|groceries)\s*:\s*(.+)$/i); if (m) { const d = findDate(m[1], today); return { to: 'buy', sure: true, items: (d ? tidy(d.rest) : m[1]).split(/\s*,\s*/).map(cap).filter(Boolean), ...(d ? { date: d.date } : {}) }; }
  }
  { // Travel: "trip to goa 14 jan to 18 jan", "trip to goa 14-18 jan", "pack: sunscreen"
    m = raw.match(/^pack\s*:\s*(.+)$/i); if (m) return { to: 'pack', sure: true, items: m[1].split(/\s*,\s*/).map(cap).filter(Boolean) };
    m = raw.match(/^(?:trip|travel|travelling|holiday) (?:to|in) (.+)$/i); if (m) { const mons = MON.join('|'), t = m[1].replace(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)? ?(?:-|–|to) ?(\\d{1,2}(?:st|nd|rd|th)?) (${mons})([a-z]*)`, 'i'), '$1 $3 to $2 $3'), a = findDate(t, today), b = a && findDate(a.rest, a.date); if (a && !findTime(a.rest)) return { to: 'event', sure: true, title: `Trip to ${cap(tidy((b || a).rest.replace(/\b(to|till|until|from)\s*$/i, '').replace(/\s+(from|to|till|until)(?=\s|$)/gi, ' ')))}`, date: a.date, until: b && b.date > a.date ? b.date : null, start: null, end: null, cal: 'home', look: 'pass', count: true, pri: 0 }; }
  }
  { // Dream: "goal: Learn to swim by 30 june", "bucket list: see Ladakh", "someday: hot air balloon"
    let m = raw.match(/^(?:new )?goal\s*:\s*(.+)$/i); if (m) { const d = findDate(m[1], today), title = cap((d ? d.rest : m[1]).replace(/\s+/g, ' ').replace(/\s+(?:on|by|before)\s*$/i, '').trim()); if (title) return { to: 'goal', sure: true, title, date: d?.date || null }; }
    m = raw.match(/^(?:bucket ?list|bucket|someday|one day)\s*:\s*(.+)$/i); if (m) { const v = priced(m[1]); return { to: 'wish', sure: true, title: cap(v.text), cost: v.price || null }; }
  }
  { // Learning: "learn: Kerning", "history: The Cholas", "lesson: Masks tomorrow 7pm", "test: French on friday"
    let m = raw.match(/^(learn|course|skill|work skill|history)\s*:\s*(.+)$/i) || raw.match(/^(?:i )?(want to learn)(?: about)?\s+(.+)$/i); if (m) { const d = findDate(m[2], today), title = cap((d ? d.rest : m[2]).replace(/\s+/g, ' ').replace(/\s+(?:on|by|from)\s*$/i, '').trim()); if (title) return { to: 'learn', sure: true, shelf: /skill/i.test(m[1]) ? 'work' : /^history/i.test(m[1]) ? 'history' : 'course', title, date: d?.date || null }; }
    m = raw.match(/^(lesson|class|practice|practise|test|exam|webinar|talk)\s*:\s*(.+)$/i); if (m) { const d = findDate(m[2], today); let t = d ? d.rest : m[2]; const tm = findTime(t); if (tm) t = tm.rest; const text = cap(tidy(t)), x = S.learn && findTopic(S, text), kind = { lesson: 'lesson', class: 'lesson', practice: 'practice', practise: 'practice', test: 'test', exam: 'test', webinar: 'talk', talk: 'talk' }[m[1].toLowerCase()]; if (text) return { to: 'study', sure: true, kind, topic: x?.id || null, text: x && plain(x.title) === plain(text) ? '' : text, title: x && plain(x.title) === plain(text) ? x.title : text, date: d?.date || today, start: tm?.start ?? null }; }
  }
  { // Cinephile: "movie: Salt Road on saturday", "series: Small Hours", "started watching Cedar", "watched episode 5 of Paper Moons"
    let m = raw.match(/^(movie|film|show|series|tv|tv show|anime|watch|to watch)\s*:\s*(.+)$/i) || raw.match(/^(?:i )?(want to watch)\s+(.+)$/i); if (m) { const out = /\s+(?:which\s+)?(?:comes? out|releases?|releasing|is out|is coming(?: out)?|coming(?: out)?)(?: on)?(?=\s)/i; let rel = out.test(m[2]); if (rel) m[2] = m[2].replace(out, ''); const d = findDate(m[2], today), title = cap(tidy(d ? d.rest : m[2])) || cap(m[2]), x = S.shows && findTitle(S, title); return { to: 'watch', sure: true, do: 'add', kind: /^(show|series|tv)/i.test(m[1]) ? 'show' : /^anime/i.test(m[1]) ? 'anime' : 'film', title: x?.title || title, id: x?.id || null, date: d?.date || null, ...(rel && d ? { rel } : {}) }; }
    m = raw.match(/^(?:i )?(?:just )?(?:started|began) watching\s+(.+)$/i); if (m) { const x = S.shows && findTitle(S, m[1]); return { to: 'watch', sure: true, do: 'start', kind: 'show', title: x?.title || cap(m[1].trim()), id: x?.id || null }; }
    m = raw.match(/^(?:i )?(?:just )?(?:watched|saw)\s+(?:episode|ep)\s*(\d{1,4})\s+of\s+(.+)$/i) || (m = raw.match(/^(?:i )?(?:just )?(?:watched|saw)\s+(.+?),?\s+(?:episode|ep)\s*(\d{1,4})$/i)) && [0, m[2], m[1]]; if (m) { const x = S.shows && findTitle(S, m[2]); return { to: 'watch', sure: true, do: 'ep', ep: +m[1], kind: 'show', title: x?.title || cap(m[2].trim()), id: x?.id || null }; }
  }
  { // Fitness: "6000 steps", "walked 4.2 km yesterday", "5 flights", "heart 72", "temp 98.6", "45 min cycling"
    const f = findDate(low, today, true), when = f && f.date <= today ? f.date : null, w = (when ? f.rest : low).replace(/(\d),(?=\d)/g, '$1').replace(/\s+/g, ' ').trim().replace(/^(?:i )?(?:just )?(?:did |had )?/, ''), at = when ? { date: when } : {}, put = (key, v) => (v >= LIMIT[key][0] && v <= LIMIT[key][1] && v > 0 ? { to: 'fit', sure: true, key, val: v, ...at } : null); let q;
    if (when || !f) {
      const hit = (q = w.match(/^(?:walked )?(\d{1,5}) steps(?: (?:walked|done))?$/) || w.match(/^steps (\d{1,5})$/)) ? put('steps', +q[1]) : (q = w.match(/^(?:walked )(\d{1,3}(?:\.\d+)?) ?(?:km|kms|kilomet(?:re|er)s?)$/)) ? put('km', +q[1]) : (q = w.match(/^(?:climbed |took )?(\d{1,3}) (?:flights?|floors?)(?: of stairs| climbed)?$/)) ? put('flights', +q[1]) : (q = w.match(/^(?:burn(?:ed|t) )?(\d{1,5}) ?(?:kcals?|k ?calories?|calories?|cals?)(?: burn(?:ed|t))?$/)) && /burn/.test(w) ? put('kcal', +q[1]) : (q = w.match(/^(?:stood|standing) (?:for )?(\d{1,2}) ?(?:h|hrs?|hours?)$/)) ? put('stand', +q[1])
        : (q = w.match(/^(?:my )?(?:resting )?(?:heart(?: ?rate)?|pulse|hr) (?:is |was )?(\d{2,3})(?: ?bpm)?$/)) ? put('hr', +q[1]) : (q = w.match(/^(?:breath(?:s|ing)?|respiratory rate) (\d{1,2}(?:\.\d)?)$/)) ? put('breath', +q[1]) : (q = w.match(/^(?:my )?(?:body )?(?:temp|temperature|fever) (?:is |was |of )?(\d{2,3}(?:\.\d+)?) ?(?:°|degrees?)? ?[fc]?$/)) ? put('temp', readTemp(+q[1])) : (q = w.match(/^(?:oxygen|spo2|o2|blood oxygen) (?:is |was )?(\d{2,3}) ?%?$/)) ? put('o2', +q[1]) : null; if (hit) return hit;
      const KIND = [['iwalk', /^(?:indoor walk(?:ing)?|treadmill|walked indoors)$/], ['walk', /^(?:walk(?:ing|ed)?|outdoor walk)$/], ['lift', /^(?:workout|work ?out|worked out|gym|weights|strength|exercised?)$/], ['cycle', /^(?:cycl(?:ing|ed|e)|bike|biking|bike ride)$/], ['run', /^(?:run(?:ning)?|ran|jog(?:ging|ged)?)$/], ['yoga', /^yoga$/]], len = w.match(/\b(?:for )?(\d{1,3}) ?(?:m|mins?|minutes?)\b/) || w.match(/\b(?:for )?(\d)(?:\.(\d))? ?(?:h|hrs?|hours?)\b/);
      if (len) { let rest = w.replace(len[0], ' '); const far = rest.match(/\b(\d{1,3}(?:\.\d+)?) ?kms?\b/); if (far) rest = rest.replace(far[0], ' '); rest = rest.replace(/\b(?:of|and|a|an)\b/g, ' ').replace(/[,\s]+/g, ' ').trim(); const k = KIND.find(([, re]) => re.test(rest)), min = /h/.test(len[0].replace('the', '').replace(/m.*$/, '')) ? Math.round((+len[1] + +(len[2] ? `.${len[2]}` : 0)) * 60) : +len[1]; if (k && min) return { to: 'move', sure: true, kind: k[0], min, ...(far ? { km: +far[1] } : {}), ...at }; }
    }
  }
  { // Hair and parlour days: "straightened my hair", "hair serum yesterday", "got a facial and a manicure on 20 nov"
    const f = findDate(low, today, true), when = f && f.date <= today ? f.date : null, w = (when ? f.rest : low).replace(/\s+/g, ' ').trim(), at = when ? { date: when } : {};
    if (/^(?:i )?(?:just )?(?:straightened|ironed) (?:my )?hair$|^(?:did )?(?:hair )?straighten(?:ing|ed)?(?: (?:my )?hair)?(?: done)?$/.test(w) && (when || !f)) return { to: 'iron', sure: true, ...at };
    if (/^(?:i )?(?:put on |applied |used |did )?(?:my )?hair ?serum(?: done| on)?$/.test(w) && (when || !f)) return { to: 'serum', sure: true, ...at };
    const went = /^(?:i )?(?:just )?(?:went|got|had|did|done)\b/.test(w) || /\bdone$/.test(w), past = when && when < today, kinds = [/\bfacial\b/.test(w) && 'facial', /\bmanicure\b/.test(w) && 'mani', /\bpedicure\b/.test(w) && 'pedi', /\bhair ?(?:cut|spa|colou?r)\b|\bhair at (?:the )?(?:parlou?r|salon)\b/.test(w) && 'hair'].filter(Boolean);
    if (kinds.length && (went || past) && (when || !f) && !findTime(low)) return { to: 'parlour', sure: true, kinds, ...at };
  }
  if ((m = low.match(/^(?:my )?periods? (started|came|began|ended|finished|stopped|over|start|end)(?: (.+))?$/)) || (m = low.match(/^(?:got )?(?:my )?(period)s?(?: (today|yesterday|on .+))?$/))) { const d = m[2] ? findDate(m[2], today, true) : null; if (!m[2] || d && d.date <= today && !tidy(d.rest)) return { to: 'period', sure: true, end: /^(end|fin|stop|over)/.test(m[1]), ...(d ? { date: d.date } : {}) }; }
  for (const part of ['am', 'pm']) { const s = (S.care?.[part] || []).find(s => s.how === 'many' && s.name.toLowerCase() === low.replace(/^(?:put on |applied )/, '')); if (s) return { to: 'again', sure: true, part, id: s.id, name: s.name }; }
  if ((m = low.match(/^(?:done |did |finished )?(?:my )?(morning|evening|night)(?: skin)?(?: ?care| routine)?(?: done)?$/)) && /skin|routine|care/.test(low)) return { to: 'care', sure: true, part: m[1] === 'morning' ? 'am' : 'pm' };
  if (/^(done |did |had )?(a )?(head ?shower|hair ?wash|washed (my )?hair)( done)?$/.test(low)) return { to: 'hair', sure: true };
  if (/^(?:i )?(?:took |did |had )?(?:a |my )?(?:head ?shower|hair ?wash|washed (?:my )?hair)\b/.test(low)) { const d = findDate(low, today, true); if (d && !tidy(d.rest.replace(/^(?:i )?(?:took |did |had )?(?:a |my )?(?:head ?shower|hair ?wash|washed (?:my )?hair)/, ''))) return { to: 'hair', sure: true, date: d.date }; }
  // Seen already: "saw the Paddington movie on 12th with Tara".
  if ((m = raw.match(/^(?:i )?(?:just )?(saw|watched|went to see|(?:completed|finished) watching) (.+)$/i)) && !/\b(dentist|doctor|episodes?|season)\b/i.test(low)) {
    const st = m[2].match(/,?\s*\b(?:started|began)\b\s*(.+)$/i), sd = st && findDate(st[1], today, true); if (sd) m[2] = m[2].slice(0, st.index);
    const d = findDate(m[2], today, true), rest = tidy(d ? d.rest : m[2]), w = rest.match(/^(.*?)\s+(with .+)$/i), name = tidy((w ? w[1] : rest).replace(/^(?:the|a|an) (?=.+ (?:movie|film|anime|series|show)$)/i, '').replace(/\s+(?:movie|film|anime|series|show)$/i, ''));
    if (name) return { to: 'event', sure: m[1].toLowerCase() !== 'saw' || /\b(movie|film)\b/.test(low), title: cap(name), text: cap(raw), note: [w && cap(w[2]), sd && `Started ${short(sd.date)}`].filter(Boolean).join('. '), look: 'ticket', seen: true, cal: 'home', date: d?.date || today, start: null, end: null, pri: 0 };
  }
  // A ride: "train to Jaipur fri 6am from Delhi", "flight AI 2745 DEL to BOM 12 jan 7:10am to 9:20am seat 15C".
  if (m = raw.match(/^(?:my )?(flight|plane|train|metro|bus|cab|taxi|uber|ola|car|auto|rickshaw|bike|scooter|scooty|ferry|boat)\b[:, ]+(.+)$/i)) {
    const w = m[1].toLowerCase(), way = { plane: 'flight', taxi: 'cab', uber: 'cab', ola: 'cab', car: 'cab', rickshaw: 'auto', scooter: 'bike', scooty: 'bike', boat: 'ferry' }[w] || w, r = { way, name: /^(uber|ola)$/.test(w) ? cap(w) : '' }; let q = m[2];
    const pick = (re, k) => { const x = q.match(re); if (x) { r[k] = x[1].toUpperCase(); q = q.replace(x[0], ' '); } };
    pick(/\b(?:pnr|booking(?: code)?) ?:? ?([a-z0-9]{5,12})\b/i, 'code'); pick(/\bseat ?:? ?(\d{1,3} ?[a-z]?)\b(?! ?(?:am|pm))/i, 'seat'); pick(/\bcoach ?:? ?([a-z]{1,2}\d{1,2})\b/i, 'coach'); pick(/\bgate ?:? ?([a-z]?\d{1,3}[a-z]?)\b/i, 'gate'); pick(/\b(?:terminal|platform) ?:? ?(\d{1,2}[a-z]?)\b/i, 'hall'); if (way === 'flight') { pick(/\b(t\d)\b/i, 'hall'); pick(/\b((?:[A-Z]{2}|\d[A-Z]|[A-Z]\d) ?-?\d{2,4})\b/, 'no'); } if (way === 'train') pick(/\b(\d{5})\b/, 'no');
    const d = findDate(q, today); if (d) q = d.rest; const span = q.match(/\b(\d{1,2}(?:[:.]\d{2})? ?(?:am|pm)) ?(?:-|–|to|till|until|,? ?arriv\w*(?: at)?) ?(\d{1,2}(?:[:.]\d{2})? ?(?:am|pm))\b/i), a = findTime(span ? span[1] : q); if (span) { q = q.replace(span[0], ' '); a.end = findTime(span[2]).start; } else if (a) q = a.rest;
    q = q.replace(/\s+/g, ' ').replace(/[,.;]+(?= |$)/g, '').replace(/ (?:on|at|by)$/i, '').trim(); const to = q.match(/^to (.+?)(?: from (.+))?$/i), both = !to && q.match(/^(?:from )?(.+?) to (.+)$/i), place = s => cap(tidy(s || ''));
    if ((d || a) && (to || both)) { Object.assign(r, { from: place(to ? to[2] : both[1]), to: place(to ? to[1] : both[2]), date: d?.date || today, start: a?.start ?? null, end: a?.end ?? null, who: ['flight', 'train', 'bus', 'ferry'].includes(way) ? S.settings?.name || '' : '' }); if (r.to) return { to: 'ride', sure: true, title: rideTitle(r), text: rideTitle(r), date: r.date, ride: r }; }
  }
  // A parcel on its way, and a list of things to carry.
  if (!findTime(raw) && !/\b(review|design|meeting|artwork|files?)\b/.test(low) && ((m = raw.match(/^(?:package|parcel|delivery)\b[: ]+(?:of |for )?(.+)$/i)) || /\b(?:parcel|package|order|amazon|flipkart|myntra|courier)\b/.test(low) && (m = raw.match(/^(.+?) (?:is )?(?:arriving|arrives|coming|to arrive)\b(.*)$/i)))) {
    const all = m.slice(1).filter(Boolean).join(' '), d = findDate(all, today), rest = tidy(d ? d.rest : all), c = rest.match(/^(.+?)\s+(?:by|via|with)\s+([\w .&-]+)$/i), f = (c ? c[1] : rest).match(/^(.*?)\s+from\s+(.+)$/i), what = tidy((f ? f[1] : c ? c[1] : rest).replace(/^(?:my|the) /i, '')); if (what) return { to: 'card', type: 'parcel', sure: true, title: cap(what), text: cap(what), from: f ? cap(tidy(f[2])) : '', courier: c ? cap(tidy(c[2])) : '', date: d?.date || today };
  }
  if (m = raw.match(/^(don[’']?t forget(?: to (?:bring|take|pack))?|(?:things )?to (?:bring|pack|carry)|pack(?:ing list)?)\b[: ]+(.+,.+)$/i)) {
    const d = findDate(m[2], today), items = (d ? d.rest : m[2]).split(/\s*,\s*(?:and )?/).map(x => cap(tidy(x))).filter(Boolean); return { to: 'card', type: 'list', sure: true, title: cap(m[1]), text: cap(m[1]), items, date: d?.date || today };
  }
  const bare = low.replace(/^(took|taken|had|did|done)\s+(my\s+)?/, '').replace(/\s+(done|taken)$/, '');
  const pill = S.pills.find(p => p.name.toLowerCase() === bare && (p.how !== 'need' || bare !== low)); if (pill) return { to: 'pill', sure: true, id: pill.id, title: pill.name };
  const habit = S.habits.find(h => h.id !== 'steps' && (h.name.toLowerCase() === bare || h.name.toLowerCase() === low)); if (habit) return { to: 'habit', sure: true, id: habit.id, title: habit.name };
  if (/^(i )?read( today)?$/.test(low)) { const h = S.habits.find(h => /\bread\b/i.test(h.name)); if (h) return { to: 'habit', sure: true, id: h.id, title: h.name }; }

  const pri = /!{3}\s*$/.test(t) || /!\s*$/.test(t) && !/!!\s*$/.test(t) ? 3 : /!!\s*$/.test(t) ? 2 : 0; if (pri) t = t.replace(/\s*!+\s*$/, '');
  let cal = null; t = t.replace(/(^|\s)#(work|personal|home)\b/i, (_, a, b) => { cal = b.toLowerCase() === 'work' ? 'work' : 'home'; return ' '; }); const jobs = (S.jobs || []).filter(j => !j.done); let job, project = null;
  // A # finds a job by its full name first, then a project, then a job by how it starts.
  t = t.replace(/(^|\s)#([\p{L}\d]{2,})/u, (all, a, b) => { b = b.toLowerCase(); const p = S.projects.find(p => !p.done && p.name.toLowerCase().split(/\s+/).some(w => w.startsWith(b))), exact = jobs.find(j => j.name.toLowerCase() === b), j = exact || !p && jobs.find(j => j.name.toLowerCase().startsWith(b)); if (j) job = j.id; else if (p) project = p.id; else return all; cal = 'work'; return ' '; });
  if (!project) job ??= jobs.find(j => ` ${low.replace(/[^\p{L}\d]+/gu, ' ')} `.includes(` ${j.name.toLowerCase()} `))?.id; if (job) cal ||= 'work'; cal ||= WORK.test(low) ? 'work' : 'home';
  { const d = findDate(raw, today), q = d && !findTime(raw) && tidy(d.rest).replace(/^(buy|get)\s+/i, ''); if (q && isFood(q) && !/\d{2,}$|₹/.test(q)) return { to: 'buy', sure: true, date: d.date, items: q.split(/\s*(?:,|\band\b)\s*/i).map(cap).filter(Boolean) }; }
  if (isFood(raw.replace(/^(buy|get)\s+/i, '')) && !/\d+(\.\d+)? ?(rs|rupees)|₹/i.test(raw)) { const q = raw.replace(/^(buy|get)\s+/i, ''); const last = q.match(/^[a-z ]+ (\d{2,6})$/i); if (!last) return { to: 'buy', sure: true, items: q.split(/\s*(?:,|\band\b)\s*/i).map(cap).filter(Boolean) }; }

  m = t.match(/^(?:add )?(?:to )?my list\b[: ]+(.+)$/i) || t.match(/^(.+?) (?:someday|some day|sometime|whenever)$/i); if (m) { const d = findDate(m[1], today), text = cap(tidy(d ? d.rest : m[1])); if (text) return { to: 'task', sure: true, mine: true, title: text, text, cal: 'home', project: null, date: d?.date || null, start: null, end: null, pri }; }

  const d = findDate(t, today); if (d) t = d.rest; const tm = findTime(t); if (tm) t = tm.rest;
  if (!tm && !(d && EVENTISH.test(low))) { // an amount with a name, or a name with an amount
    if (d) t = t.replace(/\b(on|by|due|for)\s*$/i, ' ');
    m = t.match(/(?:₹|\brs\.? ?)\s*([\d,]+(?:\.\d+)?)/i) || t.match(/\b(?:spent |paid )([\d,]+)\b/i) || t.match(/^\s*[a-z][a-z' ]* ([\d,]{2,})\s*$/i) || t.match(/^\s*([\d,]{2,}) (?:on |for )?[a-z][a-z' ]*$/i);
    if (m) { const amt = +m[1].replace(/,/g, ''), what = tidy(t.replace(m[0].includes('₹') || /rs|spent|paid/i.test(m[0]) ? m[0] : m[1], ' ').replace(/\b(spent|paid|rupees|rs)\b/gi, ' ')); if (amt) return { to: 'money', sure: !VERB.test(what.toLowerCase()) && !(amt < 100 && !/₹|rs|spent|paid/i.test(raw)), amt, title: cap(what) || 'Something', cal, date: soon(raw, today)?.date || findDate(raw, today, true)?.date || today, start: null, end: null, pri: 0, text: cap(raw) }; }
  }
  const title = cap(tidy(t)) || cap(raw), base = { title, text: title, cal, job, project, date: d?.date || null, start: tm?.start ?? null, end: tm ? tm.end ?? Math.min(1439, tm.start + 60) : null, pri }, verb = VERB.test(title.toLowerCase());
  if (tm) return { ...base, to: 'event', sure: true, date: base.date || today };
  if (/\b(birthday|anniversary)\b/i.test(title) && d) return { ...base, to: 'event', sure: true, yearly: true, count: true };
  if (d && !verb && EVENTISH.test(low)) return { ...base, to: 'event', sure: true, count: /\b(wedding|trip|holiday|function|flight|sangeet|mehendi|engagement)\b/i.test(low) };
  if (verb || pri || project || /^(to|need to|remember to) /i.test(title)) return { ...base, to: 'task', sure: true, date: base.date || today };
  return { ...base, to: 'task', sure: false, date: base.date || today };
}
export function describe(p, S, today) {
  if (p.to === 'water') return `Water, ${litres(p.ml)}`;
  if (p.to === 'drink') return `${p.name}, ${litres(p.ml)}`;
  if (p.to === 'sleep') return `Sleep, ${hours(p.min)}`;
  if (p.to === 'note') return `Notebook, ${S.secs.find(s => s.id === (p.sec || S.secs[0].id))?.name}`; if (p.to === 'sticky') return 'Pinboard, a sticky note';
  if (p.to === 'book') return `Bibliophile, ${p.title}, ${{ next: 'bucket list', now: 'reading', done: 'read' }[p.state]}`; if (p.to === 'line') return `Bibliophile, a line from ${p.title}`;
  if (p.to === 'watch') return `Cinephile, ${p.title}, ${p.do === 'start' ? 'watching' : p.do === 'ep' ? `episode ${p.ep} watched` : p.date ? near(p.date, today) : 'up next'}`;
  if (p.to === 'fit') { const v = p.val, s = { steps: `${v.toLocaleString('en-IN')} steps`, km: `${v} km walked`, flights: `${v} ${v === 1 ? 'flight' : 'flights'} of stairs`, kcal: `${v.toLocaleString('en-IN')} kcal burned`, stand: `${v} ${v === 1 ? 'hour' : 'hours'} with standing`, hr: `resting heart ${v}`, breath: `${v} breaths a minute`, temp: `temperature ${toF(v)}°F`, o2: `oxygen ${v}%` }[p.key]; return `Fitness, ${s}, ${near(p.date || today, today)}`; }
  if (p.to === 'move') return `Fitness, ${nameOf(p).toLowerCase()}, ${p.min} min${p.km ? `, ${p.km} km` : ''}, ${near(p.date || today, today)}`;
  if (p.to === 'hair') return `Head shower, done ${near(p.date || today, today)}`;
  if (p.to === 'iron') return `Straightened hair, ${near(p.date || today, today)}`;
  if (p.to === 'serum') return `Hair serum, ${near(p.date || today, today)}`;
  if (p.to === 'parlour') return `Parlour, ${p.kinds.map(k => ({ facial: 'facial', mani: 'manicure', pedi: 'pedicure', hair: 'hair' })[k]).join(', ')}, ${near(p.date || today, today)}`;
  if (p.to === 'again') return `Self-care, ${p.name.toLowerCase()} once more`;
  if (p.to === 'period') return `Period log, ${p.end ? 'ended' : 'started'} ${near(p.date || today, today)}`;
  if (p.to === 'care') return `Self-care, ${p.part === 'am' ? 'morning' : 'evening'} skin done`;
  if (p.to === 'ride') return `Calendar, a ticket for ${near(p.date, today)}, ${rideName(p.ride.way).toLowerCase()}`;
  if (p.to === 'card') return p.type === 'parcel' ? `Calendar, a parcel for ${near(p.date, today)}` : `Calendar, a list of ${p.items.length} for ${near(p.date, today)}`;
  if (p.to === 'pill') return `Medicine, ${p.title} taken`;
  if (p.to === 'habit') return `Habits, ${p.title}`;
  if (p.to === 'money') return 'Not saved here. Write it in your Money planner.';
  if (p.to === 'buy') return `Groceries, ${p.items.join(', ')}${p.date && p.date !== today ? `, ${near(p.date, today)}` : ''}`;
  if (p.to === 'pack') return `Travel, in the bag, ${p.items.join(', ')}`; if (p.to === 'goal') return `Dream, a goal, ${p.title}${p.date ? `, by ${near(p.date, today)}` : ''}`; if (p.to === 'wish') return `Dream, bucket list, ${p.title}${p.cost ? `, ₹${p.cost.toLocaleString('en-IN')}` : ''}`;
  if (p.to === 'learn') return `Learning, ${{ course: 'courses', work: 'work skills', history: 'history' }[p.shelf]}, ${p.title}${p.date ? `, ${near(p.date, today)}` : ''}`; if (p.to === 'study') return `Learning and Calendar, ${p.title}, ${near(p.date, today)}${p.start != null ? `, ${clock(p.start)}` : ''}`;
  if (p.to === 'out') return `Food${p.date >= today ? ' and Calendar' : ''}, ${[outOf(p.out)[2].toLowerCase(), p.place].filter(Boolean).join(', ')}, ${near(p.date, today)}, ${clock(p.start)}`;
  if (p.to === 'meal') return `Food, ${p.text}, ${near(p.date, today)}, ${slotName(p.slot).toLowerCase()}`;
  if (p.to === 'shop') return `Shopping, ${p.kind === 'want' ? 'things I want' : 'for the house'}, ${p.text}${p.price ? `, ₹${p.price.toLocaleString('en-IN')}` : ''}${p.by ? `, ${near(p.by, today)}` : ''}`;
  if (p.mine) return `My list${p.date ? `, by ${near(p.date, today)}` : ''}`;
  const when = near(p.date, today); const jb = p.job && p.cal === 'work' ? `, ${S.jobs.find(j => j.id === p.job)?.name}` : '';
  if (p.look === 'pass') return `Travel, ${short(p.date)}${p.until ? ` to ${short(p.until)}` : ''}`;
  if (p.to === 'event') return `Calendar, ${when}${diff(today, p.date) > 1 && diff(today, p.date) < 7 ? ` ${short(p.date)}` : ''}${p.start != null ? `, ${clock(p.start)}` : ''}${jb}`;
  const pr = S.projects.find(x => x.id === p.project); return `Tasks, ${when}${jb}${pr ? `, ${pr.name}` : ''}`;
}
