// Holidays, each with its own small drawing. Same pen as the rest: ink, paper and a little colour.
import { svg } from './ink.js';
const turn = (n, f, r = 0) => Array.from({ length: n }, (_, i) => f(r + i * 360 / n, i)).join('');
const at = (a, x, y, body) => `<g transform="translate(${x} ${y}) rotate(${a})">${body}</g>`;
const FLAME = '<path class="fire" d="M0-9Q5.500-2.500 4 2 2.800 5.500 0 5.500T-4 2Q-5.500-2.500 0-9z"/>';
const petals = (n, r, w, cls = 'fire') => turn(n, a => `<path class="${cls}" transform="rotate(${a.toFixed(1)})" d="M0 0Q${-w} ${-r * .6} 0 ${-r}Q${w} ${-r * .6} 0 0z"/>`);
const burst = (x, y, n, a, b) => `<g transform="translate(${x} ${y})">${turn(n, (d, i) => `<path transform="rotate(${d})" d="M0 ${-a}V${i % 2 ? -b * .72 : -b}"/>${i % 2 ? '' : `<circle class="fire" transform="rotate(${d})" cx="0" cy="${-b - 3.5}" r="1.900"/>`}`)}</g>`;
const flag = body => `<path d="M14 6v54M9 60h10"/><circle class="solid" cx="14" cy="5" r="1.500"/>${body}`;
const crescent = (x, y, r, fill) => `<path class="${fill}" transform="translate(${x} ${y}) rotate(-28)" d="M${r * .35} ${-r * .94}A${r} ${r} 0 1 0 ${r * .35} ${r * .94}A${r * .78} ${r * .78} 0 1 1 ${r * .35} ${-r * .94}z"/>`;
const marigold = (x, y, s, cls) => `<g transform="translate(${x} ${y}) scale(${s})">${petals(11, 17, 7, cls)}<g transform="scale(.5)">${petals(8, 17, 8, cls === 'gold' ? 'fire' : 'gold')}</g></g>`;
const PIC = {
  // a canopy with drapes and garlands, and the fire in the middle
  mandap: `<path class="paper" d="M3 59h58v3H3zM8 55h48v4H8z"/><path class="paper" d="M11 55V25h4.500v30zM48.500 55V25H53v30z"/><path class="fire" d="M7 25Q14 11 32 8q18 3 25 17z"/><path class="hair" d="M32 8q-9 7-10 17M32 8q9 7 10 17"/><path class="gold" d="M32 1l2.500 4-2.500 3-2.500-3z"/><path class="paper" d="M15.500 25h8q0 14-8 20zM48.500 25h-8q0 14 8 20z"/><path class="hair" d="M7 25h50"/>${[[8, 27], [14, 30.5], [20, 32.6], [26, 33.6], [32, 34], [38, 33.6], [44, 32.6], [50, 30.5], [56, 27]].map(([x, y], i) => `<circle class="${i % 2 ? 'fire' : 'gold'}" cx="${x}" cy="${y}" r="2.700"/>`).join('')}<path class="paper" d="M25 49h14l-2 6H27z"/><g transform="translate(32 44) scale(.8)">${FLAME}</g>`,
  // a fire in its stepped pit
  havan: `<path class="fire" d="M32 3q3 9 10 15 6 7 3 18H19q-5-10 3-17 1 5 5 6-2-12 5-22z"/><path class="gold" d="M32 18q7 7 6 18H26q-2-9 6-18z"/><path class="paper" d="M12 36h40l-4 9H16z"/><path class="paper" d="M9 45h46v7H9zM5 52h54v8H5z"/><path class="hair" d="M20 45v7M32 45v7M44 45v7M14 52v8M26 52v8M38 52v8M50 52v8"/>`,
  // a hand with henna
  mehendi: `<path class="paper" d="M20 62V53Q12 46 12 36V20a3.500 3.500 0 0 1 7 0V31V10a3.500 3.500 0 0 1 7 0V30V6a3.500 3.500 0 0 1 7 0V30V11a3.500 3.500 0 0 1 7 0V36l6-8a3.700 3.700 0 0 1 6 4.500L42 48q-2 3-2 6v8z"/><path class="fire" d="M12 22v-2a3.500 3.500 0 0 1 7 0v2zM19 13v-3a3.500 3.500 0 0 1 7 0v3zM26 9V6a3.500 3.500 0 0 1 7 0v3zM33 14v-3a3.500 3.500 0 0 1 7 0v3z"/><g transform="translate(27 42) scale(.52)">${petals(9, 17, 7)}<circle class="paper" r="4"/></g><path class="hair" d="M20.500 55.500h19.500M20 59h20M15.500 26v.01M22.500 18v5M29.500 14v7M36.500 19v5"/>`,
  // a bowl of turmeric, with leaves and petals
  haldi: `<path class="leaf" d="M42 27Q44 12 58 7q3 14-10 22z"/><path class="leaf" d="M24 27Q20 12 7 8q-2 14 10 21z"/><path class="gold" d="M10 34Q16 17 32 17t22 17z"/><path class="hair" d="M22 29q3-6 9-7M38 25q4 1 6 5"/><path class="paper" d="M5 34h54q-2 22-20 23H25Q7 56 5 34z"/><path class="paper" d="M23 57h18v4H23z"/><path class="gold" d="M14 41a3.500 3.500 0 1 0 7 0 3.500 3.500 0 1 0-7 0zM28.500 43.500a3.500 3.500 0 1 0 7 0 3.500 3.500 0 1 0-7 0zM43 41a3.500 3.500 0 1 0 7 0 3.500 3.500 0 1 0-7 0z"/>`,
  // the palanquin she leaves in
  doli: `<path d="M1 21q31-9 62 0"/><path class="fire" d="M13 30Q16 12 32 11t19 19z"/><path class="gold" d="M32 4l3 4-3 3-3-3z"/><path class="paper" d="M13 30h38v24H13z"/><path class="fire" d="M15 30h9q0 14-9 20zM49 30h-9q0 14 9 20z"/><path class="hair" d="M24 30h16M20 17q-4 5-4 13M44 17q4 5 4 13M13 46h38"/>${[16, 22, 28, 34, 40, 46].map(x => `<circle class="gold" cx="${x + 1.5}" cy="31" r="2.200"/>`).join('')}<path d="M16 54v6M48 54v6M11 54h42"/>`,
  // hills, snow and tea gardens
  hills: `<circle class="gold" cx="47" cy="15" r="8"/><path class="paper" d="M2 48L22 14l10 16 8-11 22 29z"/><path class="hair" d="M15 26l5 4 3-3 5 3M35 26l4 3 3-2 4 1"/><path class="leaf" d="M2 48q8-8 16 0 7-8 15 0 7-8 15 0 7-7 14 0v11H2z"/><path class="hair" d="M8 54q4-3 8 0M24 54q4-3 8 0M42 54q4-3 8 0"/>`,
  // two glasses under a string of lights
  toast: `<path d="M3 5q29 13 58 0"/>${[[10, 9.5], [21, 12], [32, 13], [43, 12], [54, 9.5]].map(([x, y], i) => `<circle class="${i % 2 ? 'fire' : 'gold'}" cx="${x}" cy="${y + 2}" r="2.800"/>`).join('')}${[[-14, 21, 28], [14, 43, 28]].map(([a, x, y]) => at(a, x, y, '<path class="paper" d="M-8-4H8Q8 13 0 14T-8-4z"/><path class="gold" d="M-7.500 3H7.500Q5 13 0 14T-7.500 3z"/><path d="M0 14V29M-7 30H7"/>')).join('')}<path class="hair" d="M32 18v4M27.500 20l1.500 3M36.500 20L35 23"/>`,
  // a camera
  camera: '<path class="paper" d="M5 20h13l4-8h20l4 8h13v35H5z"/><path class="fire" d="M5 27h54v7H5z"/><circle class="paper" cx="32" cy="36" r="13.500"/><circle class="gold" cx="32" cy="36" r="8"/><path class="hair" d="M27.500 34q1-3 4-3.500"/><circle class="solid" cx="52" cy="23.700" r="1.200"/><path d="M10 20v-4h6v4"/>',
  // three marigolds and their leaves
  flowers: `<path class="leaf" d="M32 40Q14 38 6 52q16 6 26-12zM32 40q18-2 26 12-16 6-26-12zM32 38Q22 20 32 5q10 15 0 33z"/>${marigold(18, 28, .85, 'gold')}${marigold(46, 28, .85, 'fire')}${marigold(32, 42, 1, 'gold')}`,
  // two rings
  rings: '<circle class="gold" cx="23" cy="38" r="18"/><circle class="gold" cx="42" cy="38" r="18"/><circle class="open" cx="23" cy="38" r="12.500"/><circle class="open" cx="42" cy="38" r="12.500"/><path d="M34.200 23.500a18 18 0 0 1 0 29"/><path class="fire" d="M23 19l-8-7 3.500-6h9L31 12z"/><path class="hair" d="M15 12h16M20 12l3 7 3-7"/>',
  // a lotus on the water
  lotus: '<path class="paper" d="M32 48Q10 48 4 28q14 0 28 20zM32 48q22 0 28-20-14 0-28 20z"/><path class="fire" d="M32 48Q14 38 16 17q14 8 16 31zM32 48q18-10 16-31-14 8-16 31z"/><path class="gold" d="M32 48Q20 28 32 8q12 20 0 40z"/><path class="hair" d="M8 55q6-4 12 0t12 0 12 0 12 0M20 60q6-3 12 0t12 0"/>',
  // fireworks
  newyear: burst(25, 25, 12, 5, 16) + burst(48, 43, 8, 3, 8.500) + '<path class="hair" d="M25 47q0 8-3 13M48 57q0 3-1 5"/>',
  // a kite with bows on its tail
  kite: '<path class="paper" d="M38 4l17 21-25 17L18 15z"/><path class="fire" d="M38 4L18 15l19.500 6.500z"/><path class="hair" d="M38 4l-8 38M18 15l37 10"/><path d="M30 42q-10 1-9 8t-9 11"/><path class="solid" d="M22 45.500l-4-3-.500 5zM22 45.500l4 2.500 .500-5zM18.500 55l-5-1 1.500 4.500zM18.500 55l3 4 2-4.500z"/>',
  // the wheel with 24 spokes
  wheel: `<g transform="translate(32 32)"><circle class="paper" r="25"/><circle class="hair" r="21.500"/><g class="hair">${turn(24, a => `<path class="hair" transform="rotate(${a})" d="M0-5V-21.500"/>`)}</g>${turn(24, a => `<circle class="solid" transform="rotate(${a})" cx="0" cy="-23.200" r=".5"/>`, 7.5)}<circle class="fire" r="5"/></g>`,
  // the tricolour on its pole
  flag: flag('<path class="paper" d="M14 9q11-5 21 0t21 0v30q-11 5-21 0t-21 0z"/><path class="fire" d="M14 9q11-5 21 0t21 0v10q-11 5-21 0t-21 0z"/><path class="leaf" d="M14 29q11-5 21 0t21 0v10q-11 5-21 0t-21 0z"/><circle class="hair" cx="35" cy="24" r="4"/><path class="hair" d="M35 20v8M31 24h8M32.200 21.200l5.600 5.600M37.800 21.200l-5.600 5.600"/>'),
  // the moon and the trident
  trident: crescent(52, 16, 9, 'gold') + '<path d="M26 60V9M26 34q-13-1-12-20M26 34q13-1 12-20M20 38h12"/><path class="solid" d="M26 4l3.500 8h-7zM14 9l3 7h-5.500zM38 9l2.500 7H35z"/><path class="paper" d="M20 43l12 9v-9l-12 9z"/><path class="hair" d="M32 47.500q5 1 6 5"/>',
  // a lantern under a new moon
  lantern: crescent(49, 15, 9, 'gold') + '<path d="M26 3v7"/><circle cx="26" cy="12" r="2.500"/><path class="paper" d="M15 26q2-9 11-11.500Q35 17 37 26z"/><path class="paper" d="M14 26h24l3 9-5 17H16l-5-17z"/><path class="hair" d="M21 26l-2 9 3 17M31 26l2 9-3 17M11 35h30"/><path class="paper" d="M17 52h18l3 7H14z"/>' + at(0, 26, 41, FLAME),
  // three crosses would be busy: one, on a hill at dusk
  cross: '<path class="fire" d="M14 50a18 18 0 0 1 36 0z"/><path class="paper" d="M4 58q28-17 56 0z"/><path class="paper" d="M29.500 51V22H19v-6h10.500V5h6v11H46v6H35.500v29z"/>',
  // a pot with mango leaves and a coconut
  pot: '<path class="paper" d="M20 32Q8 41 13 51q4 8 19 8t19-8Q56 41 44 32z"/><path class="hair" d="M12 45q20 6 40 0"/><path class="paper" d="M18 27.500h28V32H18z"/><path class="leaf" d="M27 27Q14 25 9 13q14 1 18 14zM37 27q13-2 18-14-14 1-18 14zM27 27q-9-7-7-18 9 5 9 18zM37 27q9-7 7-18-9 5-9 18z"/><path class="fire" d="M24 27.500Q23 15 32 6q9 9 8 21.500z"/><path class="hair" d="M32 6q-3 11-2 21M32 6q3 11 2 21"/>',
  // an open book and a pen
  book: '<path class="paper" d="M32 24Q20 15 5 19v33q15-4 27 5 12-9 27-5V19Q44 15 32 24z"/><path d="M32 24v33"/><path class="hair" d="M11 27q8-1 15 3M11 34q8-1 15 3M11 41q8-1 15 3M38 37q7-4 15-3M38 44q7-4 15-3"/><path class="fire" d="M52 3l5 4-13 19-6 3 1-7z"/><path class="hair" d="M39 22l5 4"/>',
  // a hammer and a spanner
  tools: '<path class="paper" d="M15 8q-5 7 1 13l5 1 26 31q4 5 8 1t-1-8L24 19l-1-6q-2-5-8-5l5 6-3 4z"/><path class="fire" d="M49 21l4 4-34 35-6-6z"/><path class="solid" d="M33 13l8-7 20 19-8 8z"/>',
  // a domed gate under the moon
  dome: crescent(48, 14, 8, 'gold') + '<path d="M5 59h54"/><path class="paper" d="M13 59V37h32v22"/><path class="paper" d="M15 37q-5-14 14-23 19 9 14 23z"/><path d="M29 14V8"/><circle class="solid" cx="29" cy="7" r="1.500"/><path class="solid" d="M23 59V50q0-5 6-8 6 3 6 8v9z"/><path class="paper" d="M50 59V31h6v28zM49 31q0-5 4-8 4 3 4 8z"/><path class="hair" d="M50 40h6"/>',
  // modaks on a plate
  modak: '<path class="paper" d="M35 41q-3-11 10-20 13 9 10 20z"/><path class="paper" d="M9 41Q6 30 19 21q13 9 10 20z"/><path class="hair" d="M45 21q-5 9-4 20M45 21q5 9 4 20M19 21q-5 9-4 20M19 21q5 9 4 20"/><path class="paper" d="M20 42Q15 24 32 8q17 16 12 34z"/><path class="hair" d="M32 8q-8 15-6 34M32 8q8 15 6 34M32 8v34"/><path class="fire" d="M4 42h56q-3 12-16 12H20Q7 54 4 42z"/><path class="hair" d="M12 47q20 4 40 0"/>',
  // round glasses and a walking stick
  glasses: '<circle class="paper" cx="18" cy="26" r="12"/><circle class="paper" cx="46" cy="26" r="12"/><path d="M30 24q2-3 4 0M6 25L3 18M58 25l3-7"/><path class="hair" d="M12 24q1-5 6-6M40 24q1-5 6-6"/><path class="line2" d="M14 58l36-9"/><circle class="fire" cx="51.500" cy="48.500" r="2.800"/>',
  // a marigold string
  marigold: `<path d="M4 9q28 26 56 0"/><g transform="translate(32 30)">${petals(14, 17, 6.5, 'gold')}<g transform="scale(.55)">${petals(9, 17, 7)}</g><circle class="solid" r="2.500"/></g><path class="leaf" d="M9 13q-6 9 0 19 6-9 0-19zM55 13q-6 9 0 19 6-9 0-19zM20 20q-5 8-2 17 6-8 2-17zM44 20q5 8 2 17-6-8-2-17z"/><path class="hair" d="M32 47v6"/><circle class="fire" cx="32" cy="56" r="3"/>`,
  // a bow, drawn
  bow: '<path d="M18 6Q56 10 58 46"/><path d="M18 6q-3-2-6 1M58 46q2 3-1 6"/><path class="hair" d="M18 6L16 48l42-2"/><path d="M13 51L49 15"/><path class="fire" d="M55 9l-3 11-8-8z"/><path class="solid" d="M13 51l-7 1 4-6zM17 47l-1 8-5 4 1-8z"/>',
  // a rocket on its way up
  rocket: '<path class="fire" d="M42 4q9 7 8 17H34q-1-10 8-17z"/><path class="paper" d="M34 21h16v21H34z"/><path class="hair" d="M34 27l16 8M34 34l16 8M41 21l9 5"/><path d="M50 21v40"/><path class="hair" d="M39 46v8M43 46v12M36 45v4"/><path d="M14 10v7M10.500 13.500h7M18 34v5M15.500 36.500h5M8 48v5M5.500 50.500h5"/>',
  // a clay lamp
  lamp: `<g>${turn(9, a => `<path class="hair" transform="translate(32 25) rotate(${a})" d="M0-18V-23"/>`, -80)}</g><g transform="translate(32 26) scale(1.500)">${FLAME}</g><path class="paper" d="M5 36q27 9 54 0-3 19-27 19T5 36z"/><path class="hair" d="M12 45q20 7 40 0"/><path d="M22 58h20"/><circle class="solid" cx="24" cy="50" r=".6"/><circle class="solid" cx="32" cy="51" r=".6"/><circle class="solid" cx="40" cy="50" r=".6"/>`,
  // two bands, no wheel
  bands: flag('<path class="gold" d="M14 9q11-5 21 0t21 0v30q-11 5-21 0t-21 0z"/><path class="fire" d="M14 24q11-5 21 0t21 0v15q-11 5-21 0t-21 0z"/>'),
  // a tree with its star
  tree: '<path class="paper" d="M28 53h8v7h-8z"/><path class="leaf" d="M32 12L21 27h5L15 40h6L9 54q23 5 46 0L43 40h6L38 27h5z"/><path class="hair" d="M25 27q7 5 15-1M20 41q12 6 23-3"/><circle class="fire" cx="26" cy="36" r="2.300"/><circle class="fire" cx="38" cy="35" r="2.300"/><circle class="fire" cx="20" cy="50" r="2.300"/><circle class="fire" cx="33" cy="48" r="2.300"/><circle class="fire" cx="45" cy="50" r="2.300"/><path class="gold" d="M32 2l2.500 5 5.500.800-4 3.900 1 5.500-5-2.600-5 2.600 1-5.500-4-3.900 5.500-.800z"/>',
  // powder in the air
  colours: '<path class="gold" d="M20 34q-12-3-9-13 1-9 11-8 7-9 14-1 10-1 9 9 4 9-6 12-9 7-19 1z"/><path class="wash" d="M36 44q-5-9 4-13 9-6 15 2 7 8-1 14-10 7-18-3z"/><path class="paper" d="M8 44h22q0 14-11 14T8 44z"/><path class="hair" d="M10 49q9 3 18 0"/><path class="dot" d="M8 12v.01M52 12v.01M57 22v.01M38 58v.01M5 30v.01"/>',
  // a string of paper flags, for any other day
  flags: '<path d="M3 14q29 18 58 0"/><path class="fire" d="M7 16.500l12 4.500-8 13z"/><path class="gold" d="M20 21.500l12 1.500-6 14z"/><path class="fire" d="M33 23l12-2-5 14z"/><path class="paper" d="M46 20.500l11-4.500-2 14z"/>',
};
// [drawing, what the day is called]. The first that fits wins.
const DAYS = [['newyear', /new year[’'`]?s?( day)?|new year[’'`]?s eve/], ['kite', /mak[ae]ra? ?sank?ran?th?i|sankranth?i|pongal|lohri|uttarayan/], ['wheel', /republic day/], ['flag', /(india )?independence day/], ['trident', /(maha )?shiv[ae]?ratri/], ['dome', /bakrid|eid al-?adha|muharram|milad( un nabi)?/], ['lantern', /ramzan|ramadan|eid( al-?fitr| ul-?fitr)?|ramzan ?\/ ?eid al-?fitr/], ['cross', /good friday|easter( sunday)?/], ['pot', /ugadi|gudi padwa|onam|vishu|tamil new year/], ['book', /(dr\.? )?(b\.? ?r\.? )?ambedkar[’'`]?s? (birthday|jayanth?i)/], ['tools', /may day|labou?r day/], ['modak', /ganesh(a)? chaturthi|vinayaka? chaturthi/], ['glasses', /gandhi jayanth?i/], ['bow', /vij[ay]+a?da[sh]+a?mi|dussehra|dasara|ram(a)? navami/], ['marigold', /(maha ?nab?v?ami|ayu[dt]ha ?poo?ja|ayudha puja|durga puja|navratri).*/], ['rocket', /naraka chaturdashi|chhoti diwali/], ['lamp', /deepavali|diwali/], ['bands', /kannada raj?yoth?sava|karnataka rajyoth?sava/], ['tree', /christmas( day| eve)?|x-?mas/], ['colours', /holi/]];
const flat = s => s.toLowerCase().trim();
// Only a title that is the day itself counts, so “New Year’s with friends” stays a plan.
export const isFeast = title => DAYS.some(([, r]) => new RegExp(`^(?:${r.source})$`).test(flat(title)));
export const feast = title => svg(64, 64, PIC[(DAYS.find(([, r]) => r.test(flat(title))) || ['flags'])[0]], 'feast');
// The wedding: the canopy on the day itself, each function by its name, and a different picture for each day of leave.
const WED = ['flowers', 'rings', 'lotus', 'lamp', 'marigold'], FUNCTIONS = [['camera', /shoot|photo/], ['havan', /havan|hawan|puja|pooja/], ['mehendi', /mehe?ndi|henna/], ['rings', /engagement|ring ceremony|sagai|roka/], ['haldi', /haldi/], ['doli', /vidai|bidaai/], ['hills', /\boff to\b|honeymoon|hills|trip/], ['toast', /reception|sangeet|cocktail|party/]];
export const isBig = x => x.look === 'wedding' && !x.len && /\bwedding\b/i.test(x.title) && !/pre.?wed|shoot/i.test(x.title);
export const wedding = x => svg(64, 64, PIC[x.len ? WED[x.part % WED.length] : isBig(x) ? 'mandap' : (FUNCTIONS.find(([, r]) => r.test(flat(x.title))) || ['flowers'])[0]], isBig(x) ? 'feast big' : 'feast');
// A garland that hangs across a day. It is highest at both edges, so neighbouring days join into one long string.
export const garland = (n = 15, swags = 1) => { const y = f => { f = f * swags % 1; return 3 + 56 * f * (1 - f); }; return `<svg class="garland feast" aria-hidden="true">${Array.from({ length: n * swags }, (_, i) => { const f = (i + .5) / (n * swags); return `<svg x="${(f * 100).toFixed(2)}%" y="${y(f).toFixed(1)}" overflow="visible">${i % 3 === 1 ? '<path class="leaf" d="M0 4q-6 8 0 17 6-9 0-17z"/>' : ''}${marigold(0, 0, .52, i % 2 ? 'fire' : 'gold')}</svg>`; }).join('')}</svg>`; };
