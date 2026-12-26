// Every drawing, in one hand: a fine ink line, almost no colour.
const r1 = x => Math.round(x * 10) / 10;
export const svg = (w, h, body, cls = '') => `<svg class="ink ${cls}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${body}</svg>`;

// Uneven rays, like a pen that lifts between strokes.
const ray = (a, from, to, bend = .05) => { const p = (r, b = 0) => `${r1(Math.cos(a + b) * r)} ${r1(Math.sin(a + b) * r)}`; return `M${p(from)}Q${p((from + to) / 2, bend)} ${p(to)}`; };
export const sun = (r = 11) => { let d = ''; for (let i = 0; i < 16; i++) d += ray(i / 16 * 6.283, r + 4 + (i % 3) * .6, r + (i % 2 ? 7.5 : 11.5) + (i * 7 % 3) * .5, i % 2 ? .05 : -.04); return `<g class="rays"><path d="${d}"/></g><circle class="disc" r="${r}"/><path class="hair" d="M${-r * .45} ${-r * .5}q${r * .4} ${-r * .3} ${r * .85} 0"/>`; };
// Lit part of a moon, from a thin sliver (0) to full (1).
export const moonLit = (r, p) => { p = Math.max(.04, Math.min(1, p)); const rx = r1(Math.abs(1 - 2 * p) * r); return `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${rx} ${r} 0 0 ${p < .5 ? 0 : 1} 0 ${-r}z`; };
export const moon = (r = 12) => `<circle class="dark" r="${r}"/><path class="disc" d="${moonLit(r, .34)}" transform="rotate(-24)"/><path class="hair" d="M${r + 6} ${-r}v5m-2.500-2.500h5M${-r - 7} ${-r + 3}v4m-2-2h4"/>`;

export const compass = () => svg(48, 48, `<circle cx="24" cy="24" r="20"/><circle class="hair" cx="24" cy="24" r="16.500"/><path class="hair" d="M24 1.500v5M24 41.500v5M1.500 24h5M41.500 24h5M10 10l2.500 2.500M35.500 35.500L38 38M38 10l-2.500 2.500M12.500 35.500L10 38"/><g class="needle"><path class="solid" d="M24 10.500l3.600 13.500h-7.200z"/><path d="M24 37.500l3.600-13.500h-7.200z"/><circle class="paper" cx="24" cy="24" r="1.700"/></g>`);
export const boat = `<g class="boat"><path class="paper" d="M-21 0L-7 2.500 0-15 7.500 2.200 21-.5Q17 9.500 11.500 12.500H-11Q-17 9 -21 0z"/><path d="M-7 2.500Q0 7 7.500 2.200M0-15L.4 12.300"/><path class="hair" d="M2.500-7l3 7.500M2.300-3l2 5M-13 7.500l5 3.500M-9.500 6.500l4 3.500"/></g>`;
// A birthday number is its own candle. Two rings for a marriage.
export const flame = '<path class="fire" d="M0-9Q5.500-2.500 4 2 2.800 5.500 0 5.500T-4 2Q-5.500-2.500 0-9z"/>';
export const candle = () => svg(40, 64, `<g transform="translate(20 13)">${flame}</g><path d="M20 19v5"/><path class="paper" d="M13.500 24.500q6.500-2 13 0V60q-6.500 2-13 0z"/><path class="hair" d="M13.800 34l12.500-5M13.800 44l12.500-5M13.800 54l12.500-5"/>`);
export const rings = () => svg(66, 52, `<circle cx="24" cy="30" r="17"/><circle class="hair" cx="24" cy="30" r="13.500"/><circle cx="43" cy="30" r="17"/><circle class="hair" cx="43" cy="30" r="13.500"/><path class="fire" d="M24 12.500l-5-5 2.500-4h5l2.500 4z"/>`);
export const wave = (x, y, n) => `M${x} ${y}` + 'q4-3.500 8 0t8 0'.repeat(n);

// Mood faces. Only eyes, a mouth and a line that nearly closes.
const FACE = [
  '<path d="M13.500 18l4.500 1.500M26.500 18L22 19.500"/><path d="M14 28.500q6-6.500 12 0"/>',
  '<path class="dot" d="M15.500 18v1M24.500 18v1"/><path d="M15 27.500q5-3.500 10 0"/>',
  '<path class="dot" d="M15.500 17.500v1.200M24.500 17.500v1.200"/><path d="M15 26.200q5 .5 10 0"/>',
  '<path class="dot" d="M15.500 17v1.200M24.500 17v1.200"/><path d="M14.500 24.500q5.500 5 11 0"/>',
  '<path d="M13 18.500q2.500-3.500 5 0M22 18.500q2.500-3.500 5 0"/><path d="M13.500 23.500q6.500 9.500 13 0-6.500 2-13 0z"/>',
];
export const face = i => svg(40, 40, `<path class="paper" d="M22 5.200C12 3.800 4.500 11 5 20.500 5.500 29.500 12.500 35.300 21 35c9-.4 14.500-7.500 14-15.500C34.500 11 29 5.500 19.500 5.300"/>${FACE[i]}`);
export const mouth = i => svg(16, 12, `<path d="${['M3 9q5-6 10 0', 'M3 8q5-3 10 0', 'M3 6.500h10', 'M3 5q5 3.500 10 0', 'M2.500 3.500q5.500 9 11 0'][i]}"/>`);
export const energy = i => { let d = ''; const n = [0, 4, 8, 8, 12][i], l = [0, 4, 4, 7, 9][i]; for (let k = 0; k < n; k++) d += ray(k / n * 6.283 - 1.57, 9.5, 9.5 + l - (k % 2 && i > 2 ? 2.5 : 0)); return svg(40, 40, `<g transform="translate(20 20)"><circle class="paper" r="6.500"/>${i === 0 ? '<path class="hair" d="M-4 2h8M-3 4.500h6"/>' : ''}<path d="${d}"/></g>`); };

export const pill = () => svg(64, 64, `<g class="zz"><path d="M45 13h6l-6 7h6M54 6h4.500l-4.500 5.500h4.500"/></g><g class="spark"><path d="M11 17l4 4M8 30h5M53 17l-4 4M56 30h-5M32 3v5"/></g>
  <g class="cap"><path class="paper" d="M21.500 32V21.500C21.500 15 26 11 32 11s10.500 4 10.500 10.500V32"/><path class="half" d="M21.500 32v10.500C21.500 49 26 53 32 53s10.500-4 10.500-10.500V32q-10.500 1.500-21 0z"/><path class="hair" d="M25.500 24v-3q.3-4 3.500-5.500"/></g>
  <g class="shut"><path d="M24 33q2.200 2 4.400 0M35.600 33q2.200 2 4.400 0"/></g><g class="open"><path class="dot" d="M27.500 24.500v1.500M36.500 24.500v1.500"/><path d="M28.500 38.500q3.500 4 7 0"/></g>`);

// Small line icons for the menu and buttons.
export const STAR = '<path d="M12 3.800q1.500 3.300 2.600 5.200 2.300.300 5.700 1-2.500 2.200-4.200 4 .300 2.300 1 5.700-2.900-1.500-5.100-2.800-2.200 1.300-5.100 2.800.700-3.400 1-5.700-1.700-1.800-4.200-4 3.400-.700 5.700-1 1.100-1.900 2.600-5.200z"/>';
const I = {
  today: '<path d="M3 15.500h18M6.500 15.500a5.500 5.500 0 0 1 11 0M12 6V3.500M5.500 8.500L4 7M18.500 8.500L20 7M7 19h10"/>',
  calendar: '<path d="M4 6.500h16V20H4zM4 10.500h16M8.500 4v4M15.500 4v4"/><path class="dot" d="M8.500 14.500v.01M12 14.500v.01M15.500 14.500v.01"/>',
  back: '<path d="M14.500 5.500L8 12l6.500 6.500"/>', on: '<path d="M9.500 5.500L16 12l-6.500 6.500"/>', drop: '<path d="M12 3.500q6 7 6 11a6 6 0 0 1-12 0q0-4 6-11z"/>',
  work: '<path d="M4 8.500h16v10.500H4zM9 8.500V5.500h6v3M4 13q8 3.500 16 0M12 13.500v2"/>',
  add: '<path d="M12 4.500v15M4.500 12h15"/>', minus: '<path d="M5 12h14"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
  arrange: '<path d="M4 4.500h9v7H4zM16.500 4.500H20v7h-3.500zM4 15h5v4.500H4zM12.500 15H20v4.500h-7.500z"/>',
  settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.200"/><circle cx="9" cy="17" r="2.200"/>',
  more: '<path d="M4 7h16M4 12h16M4 17h10"/>',
  notebook: '<path d="M12 6.500Q8.500 4 3.500 5v13q5-1 8.500 1.500 3.500-2.500 8.500-1.500V5Q15.500 4 12 6.500zM12 6.500V19.500M6.500 9q1.500-.200 3 .300M6.500 12.500q1.500-.200 3 .300"/>',
  library: '<path d="M4.500 5h4v15h-4zM8.500 7.500h4V20h-4zM13.200 6.600l3.700-1.100 4 13.600-3.700 1.100zM3 20h10.500M4.500 8.500h4M4.500 16.500h4M8.500 11h4"/>',
  search: '<circle cx="10.500" cy="10.500" r="6"/><path d="M15 15l5 5"/>', pin: '<path class="low" d="M9 4h6l-.800 6 3.300 3.500H6.500L9.800 10z"/><path d="M12 13.500V21"/>', bin: '<path d="M5 7h14M9.500 7V4.500h5V7M6.800 7l1 13h8.400l1-13M10.500 10.500v6M13.500 10.500v6"/>',
  fitness: '<path d="M4 17.500q-.600-5.500 1-10 2 1.200 4.200-.200 1.600 3.500 5 5.200 2.500 1 5 1.300 1.500.400 1.300 3.700zM4 17.500q0 2.500 2 2.500h12.500q2 0 2-2.500M10 9.800l2.200-1.200M12 12l2-1.200"/>',
  care: '<path d="M8 12h8q2 0 2 2v5.500q0 1.500-1.500 1.500h-9Q6 21 6 19.500V14q0-2 2-2zM10 12V8.500h4V12M12 8.500V4.500M12 4.500H7.500Q6 4.500 6 6.500M6 16h12"/>',
  iron: '<path d="M7 10.500L20.500 5v3.800L9 12.500zM7 13.500L20.500 19v-3.800L9 11.500z"/><circle cx="5.500" cy="12" r="2.300"/>', mirror: '<circle cx="12" cy="8.500" r="5.500"/><path d="M12 14v6.500M9.500 8q.5-2 2.500-2.500"/>',
  short: '<path class="low" d="M7.300 14.500H16.700L16 20H8z"/><path d="M6 4H18L16.300 20.500H7.700z"/><path d="M7.300 14.500h9.400"/>',
  bristle: '<g transform="rotate(42 12 12)"><path class="low" d="M5.500 1.500H10.500V8.500H5.500z"/><path d="M10.500 1.500Q13.500 .800 13.500 3.500V21.500Q13.500 23 12 23T10.500 21.500zM10.500 1.500H5.500V8.500H10.500M5.500 5H10.500"/></g>',
  thumb: '<path d="M8.200 10.800q2.600-2.300 3-6.300.300-1.500 1.700-1.200 1.800.500 1.800 2.900 0 1.700-.700 3.300h4.300q2 .200 1.700 2.200l-1.200 6q-.500 1.800-2.400 1.800H8.200zM4.300 10.800h3.900v8.700H4.300z"/>', heart: '<path d="M12 19.800q-8.200-5.300-8.200-10.600 0-4.200 3.900-4.400 2.900 0 4.300 3 1.400-3 4.300-3 3.900.200 3.900 4.400 0 5.300-8.200 10.600z"/>', star: STAR, play: '<path d="M7.500 5q0-1.400 1.300-.800l10 6.600q1.200 1.200 0 2.400l-10 6.600Q7.500 20.400 7.500 19z" fill="currentColor"/>', info: '<circle cx="12" cy="12" r="8.500"/><path d="M12 11.300v5M12 7.800v.01"/>',
  learn: '<path d="M2.500 9.500L12 5l9.500 4.500L12 14zM6.500 11.800v4.700q5.500 4 11 0v-4.700M21.500 9.500v6"/>', skill: '<path d="M12 3.500l5 8.500-3.300 6h-3.400L7 12zM12 3.500v8.500M9 20.500h6"/><circle cx="12" cy="13" r="1.200"/>', history: '<path d="M4 9.500L12 4l8 5.500zM5.500 9.500h13M7 12v6M12 12v6M17 12v6M4 20.500h16M5.500 18h13"/>', path: '<circle cx="6" cy="6" r="2.300"/><circle cx="18" cy="18" r="2.300"/><path d="M8.300 6H14q3.500 0 3.500 3T14 12h-4q-3.500 0-3.500 3t3.500 3h5.700"/>', ribbon: '<circle cx="12" cy="9" r="5.500"/><path d="M8.500 13.500L7 20.500l5-2.700 5 2.700-1.500-7M10 9l1.500 1.500L14.200 7.700"/>',
  test: '<path d="M5.500 4h13v16.500h-13zM8.500 8.500l1.200 1.200L12 7.300M14 8.700h2M8.500 14l1.200 1.200L12 12.800M14 14.200h2"/>', talk: '<path d="M4 5h16v10.500h-8.500L7 19.500v-4H4zM8 8.700h8M8 11.800h5"/>', pause: '<path d="M8.500 5.500v13M15.500 5.500v13" stroke-width="3.400"/>', clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5.200l3.300 2"/>',
  watch: '<path d="M4 8.500h16v10.500H4zM12 8.500L8 4M12 8.500L16.500 4M7.500 19l-1 2M16.500 19l1 2M7 11.500h7.500v4.500H7z"/><path class="dot" d="M17.300 12v.01M17.300 15v.01"/>', food: '<path d="M7 9V7q0-3.500 5-3.500T17 7v2M5.500 9h13v4h-13zM5.500 13h13v4h-13zM5.500 17h13v2q0 1.500-1.500 1.500H7q-1.500 0-1.500-1.500z"/>', shopping: '<path d="M4 12.500V4.500h8l8 8-7.500 7.500z"/><circle cx="8" cy="8.500" r="1.300"/>',
  brush: '<path d="M3.500 20.500L20.500 3.500M12.300 11.700L8.800 8.200 14.500 2.500 18 6M10.700 6.300l2.300 2.300M12.600 4.400l2.300 2.300"/>', bath: '<path d="M2.500 12h19v1.500q0 5-5 5h-9q-5 0-5-5zM7 18.500L6 21M17 18.500l1 2.500M5.500 12V6q0-2.500 2.300-2.500T10 6M8.300 6.500h3.400"/>', shower: '<path d="M4 21V7q0-3.500 3.700-3.500T11.500 7v1.500M7 12q0-3.500 4.500-3.500T16 12zM8.500 14.500l-.500 2M11.500 14.500v2M14.500 14.500l.500 2M8 19l-.300 1.500M11.500 19v1.500M15 19l.300 1.500"/>', capsule: '<g transform="rotate(45 12 12)"><rect x="3" y="8" width="18" height="8" rx="4"/><path d="M12 8v8M15 10.500h2.500"/></g>',
  travel: '<path d="M3 14.500l6 1.500 3-10.500 3.200 10.300 5.800-1.300q-1 5-4 6H7.500Q4 19.500 3 14.500zM9 16q3 2 6.200-.200M12 5.500V20.300"/>', flight: '<path d="M10 13.500L3.500 11l1-1.500 7 .5L16 5.500q2.500-2 3.500-1t-1 3.500L14 12.500l.5 7-1.500 1-2.500-6.500-3.500 3 .3 2-1 1-1.300-3-3-1.300 1-1 2 .300z"/>', train: '<path d="M6.500 4h11v12.500h-11zM6.500 10.500h11M8.500 16.500L6 20.500M15.500 16.500l2.500 4M12 4v6.500"/><path class="dot" d="M9 13.600v.01M15 13.600v.01"/>', bus: '<path d="M4 6h16v11H4zM4 11.500h16M9.300 6v5.500M14.700 6v5.500"/><circle cx="8" cy="18" r="1.800"/><circle cx="16" cy="18" r="1.800"/>', cab: '<path d="M3.500 17v-4.500l2.500-1 2-4.500h8l2.500 4.500 2 1V17zM6 11.500h12.500M12 7v4.500"/><circle cx="7.500" cy="17.500" r="1.800"/><circle cx="16.500" cy="17.500" r="1.800"/>', stay: '<path d="M3.500 19.500V6M3.500 16.500h17v3M20.500 16.500V13q0-2-2-2h-8v5.500"/><circle cx="7" cy="12.500" r="1.800"/>', ticket: '<path d="M3.500 7.500h17v3q-1.600.300-1.600 1.500t1.600 1.500v3h-17v-3q1.600-.300 1.600-1.500t-1.600-1.500zM14.500 7.500v1.500M14.500 11.300v1.500M14.500 15v1.500"/>',
  metro: '<path d="M7 3.500h10q1.500 0 1.500 1.500v10q0 2-2 2h-9q-2 0-2-2V5q0-1.500 1.500-1.500zM5.500 11.500h13M9.500 3.500v2.500h5V3.500M3.500 20.500h17M8 17l-1.500 3.500M16 17l1.500 3.500"/><path class="dot" d="M9 14.300v.01M15 14.300v.01"/>', auto: '<path d="M3.500 17v-6.500q.5-5 5-5h6q3 0 4 5l2 2V17zM3.500 10.500h15M13 5.500v11.500"/><circle cx="7" cy="17.500" r="1.900"/><circle cx="17.500" cy="17.500" r="1.900"/>', bike: '<circle cx="6" cy="16.500" r="3.200"/><circle cx="18.300" cy="16.500" r="3.200"/><path d="M6 16.500l3-5.500h6l-3 5.500zM15 11l-1.500-4.500H17M15 11l3.300 5.500M7 11h3"/>', ferry: '<path d="M3 13.500h18l-2.500 5h-13zM6 13.500V9.500h11v4M9 9.500V5.500h4.500v4M2.500 21q2.400-1.500 4.800 0t4.700 0 4.700 0 4.800 0"/>', other: '<path d="M12 21V3.500M12 5h6.500l2 2-2 2H12M12 11H5.500l-2 2 2 2H12"/>',
  money: '<path d="M4.500 8.500q0-2 2-2.300 6-1 11.500 0 1.500.3 1.500 2.300M4.500 8.500v8.500q0 2 2 2.200 6 .7 11.500 0 2-.2 2-2.200v-6.300q0-2-2-2.100-6.500-.3-13.500-.1z"/><path d="M20 12.300h-3.700q-1.800.1-1.800 1.800t1.800 1.800H20"/>',
  dream: '<path d="M2.500 19.500L10 9l4 5.500 2-2.500 5.500 7.500zM10 9V3.500l5 1.800L10 7"/>', flag: '<path d="M6.500 21V4M6.500 4.500q3-1.500 5.500 0t6 0v8q-3 1.500-6 0t-5.500 0"/>', moon: '<path d="M14.500 4A8.300 8.300 0 1 0 20 15.500 7 7 0 0 1 14.500 4zM17 5.500h3l-3 3.500h3"/>', purse: '<path d="M5 10h14l1.500 7.500Q20.500 20 18 20H6q-2.500 0-2.500-2.500zM6 10q.500-4.500 6-4.500T18 10M10.500 5.500q-.500-2 1-2.300M13.500 5.500q.500-2-1-2.300M9.500 10v2.500h5V10"/>',
  look: '<path d="M6.500 3.500h11M6.500 20.500h11M8 3.500v3q0 3 4 5.500 4-2.500 4-5.500v-3M8 20.500v-3q0-3 4-5.500 4 2.500 4 5.500v3"/><path class="low" d="M9.300 18.500q2.700-3 5.400 0v2H9.300z"/>',
  turn: '<path d="M5 9.500Q8 5 12.500 5q6.500.500 7 7M19 14.500Q16 19 11.500 19 5 18.500 4.500 12M4.500 5v4.700H9M19.500 19v-4.700H15"/>',
  grip: '<path class="dot" d="M9 6.500v.01M15 6.500v.01M9 12v.01M15 12v.01M9 17.500v.01M15 17.500v.01"/>', up: '<path d="M6 14.500l6-6 6 6"/>', down: '<path d="M6 9.500l6 6 6-6"/>',
  tick: '<path class="tk" pathLength="1" d="M5 12.800q2.600 2.400 4.300 5.200Q12.500 10 19.500 5.500"/>', edit: '<path d="M4.500 19.500l1-4.500L16 4.500l3.500 3.500L9 18.500z"/>', image: '<path d="M4 5h16v14H4zM4 16l5-5 4 4 2.500-2.500L20 16.500"/><circle cx="15.500" cy="9" r="1.300"/>',
};
export const icon = k => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
// Progress as a route: solid behind, dotted ahead, a flag at the end. --f says how far.
export const track = () => '<i class="track" aria-hidden="true"><u></u></i>';
export const mark = cal => `<i class="mk ${cal}" role="img" aria-label="${cal === 'work' ? 'Work' : 'Personal'}"></i>`;
export const ring = (id, name) => `<div class="ring" id="ring-${id}"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/><circle class="on" cx="24" cy="24" r="21" pathLength="1"/></svg><b></b><span>${name}</span></div>`;
