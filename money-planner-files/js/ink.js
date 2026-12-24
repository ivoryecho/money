// The hand-drawn side: a cat who lives in a boat folded from a shopping receipt, and the goal pictures.
const face = {
  calm: '<path d="M46 45q3.500 3 7 0M65 45q3.500 3 7 0"/><path d="M57 51q2 2 4 0"/>',
  happy: '<path d="M46 46q3.500-4.500 7 0M65 46q3.500-4.500 7 0"/><path class="fill" d="M55 50q4 6.500 8 0z"/>',
  alert: '<ellipse class="fill" cx="49.500" cy="45" rx="2.500" ry="3.600"/><ellipse class="fill" cx="68.500" cy="45" rx="2.500" ry="3.600"/><path d="M57 52h4"/>',
  worried: '<path d="M46 42l6 3-6 3M72 42l-6 3 6 3"/><path d="M55 53q2-2.500 4 0t4 0"/>',
  asleep: '<path d="M46 45h7M65 45h7"/><path d="M57.500 51q1.500 1 3 0"/>',
};
const head = m => `<g class="cat-head"><path class="p" d="M39 34L37 18q8 1 13 8 9-2.500 18 0 5-7 13-8l-2 16q5 6 3 14-3 11-23 11T36 48q-2-8 3-14z"/><path class="blush" d="M42 50.500h5M71 50.500h5"/><path class="patch" d="M68 26q5-7 13-8l-2 16q-3-5-11-8z"/><g class="eyes">${face[m]}</g>${m === 'worried' ? '<path class="sweat" d="M84 30q5 7 0 10-5-3 0-10z"/>' : ''}</g>`;
const scarf = '<path class="scarf" d="M43 57q16 7 32 0l1 6q-17 7-34 0z"/><path class="scarf tail2" d="M44 60q-10 1-17-5-3 6 1 11 9 3 16-1z"/>';
export function cat(mood = 'calm', prop = '') {
  const bail = mood === 'worried', cheer = mood === 'happy';
  const arm = bail ? '<g class="bail"><path class="p" d="M76 66q9-1 13-10l5 3q-4 13-16 15z"/><path class="tin" d="M88 46h13l-2 13h-9z"/><path class="splash" d="M104 44q5-7 10-3M103 50q7-3 11 2"/></g>'
    : cheer ? '<path class="p" d="M76 66q10-4 11-15l6 1q0 17-14 22zM42 66Q32 62 31 51l-6 1q0 17 14 22z"/>'
      : prop === 'rod' ? '<g class="rod"><path d="M80 70L116 30"/><path class="thin" d="M116 30v62"/><path class="p" d="M74 66q7 0 10-4l4 5q-5 7-13 7z"/></g>'
        : '<path class="cup" d="M62 66h12v7q-1 4-6 4t-6-4zM74 68q5 0 4 3-1 3-5 2"/><path class="steam thin" d="M66 62q-2-3 0-5t0-5M71 62q-2-3 0-5"/>';
  return `<svg class="cat ${mood}" viewBox="0 0 128 124" aria-hidden="true"><g class="ink">
    <path class="p tail" d="M86 84q16-2 15-17-1-8 5-9 7 1 6 11-1 21-24 23z"/>
    <path class="p" d="M42 60q17 7 34 0 9 14 8 32H34q-1-18 8-32z"/>${scarf}${head(mood)}${arm}
    <g class="boat"><path class="p" d="M8 82l25 6 26-10 26 10 25-6q-7 24-21 34H29Q15 106 8 82z"/><path class="fold" d="M33 88l26 28 26-28M59 78v38"/><path class="thin print" d="M20 91l7 9M27 91l6 8M91 99l6-9M85 100l5-6M44 112l5-1M69 111l6 1"/><path class="thin" d="M8 82l3.500 2.500 2.500-1 2.500 3 3-1.500 3 2.500 3-1"/></g></g>
    ${mood === 'asleep' ? '<g class="zz"><path d="M90 26h7l-7 8h7M102 12h9l-9 10h9"/></g>' : ''}</svg>`;
}
export const empty = (title, line, act = '', mood = 'calm', prop = 'rod') => `<div class="empty">${cat(mood, prop)}<div><b>${title}</b><em>${line}</em>${act}</div></div>`;

const S = (bg, body) => `<svg class="scene" viewBox="0 0 160 120" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><rect x="-500" y="-300" width="1160" height="720" fill="${bg}"/>${body}</svg>`;
const L = 'stroke="var(--line)" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round"';
export const SCENES = {
  tablet: ['Drawing', () => S('#ffb59b', `<circle cx="122" cy="30" r="17" fill="#ffe3a8"/><g transform="rotate(-9 78 62)"><rect x="34" y="28" width="88" height="66" rx="8" fill="#15122e" ${L}/><rect x="41" y="35" width="74" height="52" rx="3" fill="#fffdf8"/><path d="M52 74q8-28 20-18t12 6 16-18" fill="none" stroke="#dd3a86" stroke-width="4" stroke-linecap="round"/><path d="M84 71q8-6 17 1" fill="none" stroke="#2f63ea" stroke-width="3" stroke-linecap="round"/></g><path d="M100 82l34-46 9 6-34 47-11 5z" fill="#fff" ${L}/><path d="M100 82l9 7" ${L}/>`)],
  trip: ['Trip', () => S('#9fd2f3', `<circle cx="116" cy="36" r="15" fill="#ffdf8c"/><path d="M-300 130L-190 62l50 40 60-52 60 46L42 38l26 34 20-22 50 46 40-38 52 44 60-54 190 90z" fill="#7a55ee" ${L}/><path d="M42 38l-14 19 9 4 6-5 7 6 6-5z" fill="#fffdf8" ${L}/><path d="M-400 100q100-18 200-4t200 0 77 0 90-4 200 6 200-8v232H-400z" fill="#1a9e86" ${L}/><path d="M92 24l24-10-8 21-6-9z" fill="#fffdf8" ${L}/>`)],
  umbrella: ['Rainy day', () => S('#6d7fe8', `<path d="M-40 20l-5 13M-80 60l-5 13M-22 84l-5 13M196 20l-5 13M232 62l-5 13M176 80l-5 13M22 14l-5 13M52 8l-5 13M132 12l-5 13M146 44l-5 13M16 56l-5 13M104 6l-4 10" stroke="#dbe5ff" stroke-width="3" stroke-linecap="round"/><path d="M80 30v62q0 12-10 12t-10-9" fill="none" ${L}/><path d="M28 68q4-42 52-44 48 2 52 44-8-8-17 0-9-8-18 0-8-8-17 0-9-8-18 0-8-8-17 0-9-8-17 0z" fill="#f5a524" ${L}/><path d="M63 68q1-28 17-44 16 16 17 44" fill="none" ${L}/>`)],
  camera: ['Camera', () => S('#bfe6d2', `<path d="M54 40l7-13h34l7 13h22q8 0 8 8v44q0 8-8 8H34q-8 0-8-8V48q0-8 8-8z" fill="#15122e" ${L}/><path d="M26 56h106v26H26z" fill="#dd3a86"/><circle cx="79" cy="69" r="24" fill="#fffdf8" ${L}/><circle cx="79" cy="69" r="15" fill="#2f63ea" ${L}/><path d="M70 66q2-7 9-7" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="118" cy="48" r="3" fill="#c9f58a"/>`)],
  home: ['Home', () => S('#ffd9b8', `<path d="M22 58l58-38 58 38" fill="none" ${L}/><path d="M34 52v50h92V52L80 22z" fill="#fffdf8" ${L}/><path d="M66 102V72q14-14 28 0v30z" fill="#7a55ee" ${L}/><rect x="44" y="60" width="14" height="14" fill="#f5a524" ${L}/><rect x="102" y="60" width="14" height="14" fill="#f5a524" ${L}/><path d="M104 32V18h12v22z" fill="#ff5c35" ${L}/><path d="M-400 102h960" ${L}/>`)],
  gift: ['Something nice', () => S('#f3c1e2', `<rect x="36" y="56" width="88" height="48" rx="4" fill="#dd3a86" ${L}/><rect x="28" y="42" width="104" height="18" rx="4" fill="#ff5c35" ${L}/><path d="M72 42h16v62H72z" fill="#c9f58a" ${L}/><path d="M80 42q-34 0-30-18 6-14 30 18 24-32 30-18 4 18-30 18z" fill="#c9f58a" ${L}/>`)],
};
export const scene = k => (SCENES[k] || SCENES.gift)[1]();

export function celebrate(title, line) { // manga speed lines, then gone. Never blocks a tap.
  const el = document.createElement('div'); el.className = 'party'; let rays = '';
  for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283, w = .012 + (i * 7 % 5) * .006, r = 30 + (i * 13 % 9); rays += `<path d="M${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}L${(Math.cos(a - w) * 160).toFixed(1)} ${(Math.sin(a - w) * 160).toFixed(1)}L${(Math.cos(a + w) * 160).toFixed(1)} ${(Math.sin(a + w) * 160).toFixed(1)}z"/>`; }
  el.innerHTML = `<svg class="rays" viewBox="-100 -100 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${rays}</svg><div class="party-in" role="status">${cat('happy')}<b></b><em></em></div>`;
  el.querySelector('b').textContent = title; el.querySelector('em').textContent = line; document.body.append(el); setTimeout(() => el.classList.add('bye'), 2300); setTimeout(() => el.remove(), 2700);
}
