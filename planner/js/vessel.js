// What stands on the shelf: one ink drawing for each kind of thing. The name of a step picks its drawing, or it is chosen by hand.
import { svg } from './ink.js';
const DRAW = {
  pump: ['M22 58Q22 51 30 51H50Q58 51 58 58V112Q58 117.500 52 117.500H28Q22 117.500 22 112z', '<path class="paper" d="M34 51V43.500H46V51"/><path d="M40 43.500V32M46 25.500H31Q21.500 25.500 21.500 34M46 25.500Q50 25.500 50 29T46 32H31.500"/><path class="hair" d="M29 72h22M29 77h14M53 62v18"/>'],
  dropper: ['M26 72Q26 62 34 61H46Q54 62 54 72V112Q54 117.500 49 117.500H31Q26 117.500 26 112z', '<path class="paper" d="M32 61V50H48V61zM35 50V38Q35 29 40 29T45 38V50"/><path class="hair" d="M36 53v5M40 53v5M44 53v5M40 63V103M32 84h16M32 89h10"/>'],
  jar: ['M14 85H66V108Q66 117.500 56 117.500H24Q14 117.500 14 108z', '<path class="paper" d="M12 71.500Q40 69 68 71.500V85Q40 87.500 12 85z"/><path class="hair" d="M18 75v6M23 75v6.500M28 75v6.500M57 75v6.500M62 75v6M28 98h24M34 103h12"/>'],
  tube: ['M22 36H58L53.500 102H26.500z', '<path class="paper" d="M27.500 102H52.500V114Q52.500 117.500 49 117.500H31Q27.500 117.500 27.500 114z"/><path class="hair" d="M23 42H57M28 36v6M34 36v6M40 36v6M46 36v6M52 36v6M32 106v8M36 106v8M33 78h14M35 83h10"/>'],
  sunny: ['M22 36H58L53.500 102H26.500z', '<path class="paper" d="M27.500 102H52.500V114Q52.500 117.500 49 117.500H31Q27.500 117.500 27.500 114z"/><path class="hair" d="M23 42H57M28 36v6M34 36v6M40 36v6M46 36v6M52 36v6M32 106v8M36 106v8"/><circle cx="40" cy="66" r="5.500"/><path class="hair" d="M40 53v4M40 75v4.500M27.500 66h3.500M49 66h4M31.500 57.500l2.500 2.500M48.500 57l-2.500 3M31.500 75l2.500-2.500M48.500 75l-2.500-2.500"/>'],
  bottle: ['M25 62Q25 53 34 51H46Q55 53 55 62V112Q55 117.500 49 117.500H31Q25 117.500 25 112z', '<path class="paper" d="M34 51V36Q40 34.500 46 36V51z"/><path class="hair" d="M37.500 39v9M42 39v9M31 74h18M31 79h12M50 64v16"/>'],
  spray: ['M26 60Q26 51 34 50H46Q54 51 54 60V112Q54 117.500 49 117.500H31Q26 117.500 26 112z', '<path class="paper" d="M34 50V38H46V50zM36 38V31H44V38"/><path class="dot" d="M27 33v.01M21 29v.01M20.500 36v.01M14 25v.01M13.500 32.500v.01M14 40v.01"/><path class="hair" d="M31 80h18M31 85h10"/>'],
  stick: ['M30 82H50V113Q50 117.500 46 117.500H34Q30 117.500 30 113z', '<path class="paper" d="M33 82V71H47V82"/><path class="paper" d="M35 71V60Q37 53.500 45 53V71z"/><path class="hair" d="M34.500 90v18M39 90v10"/>'],
  sachet: ['M18 54L22 57 26.500 54 31 57 35.500 54 40 57 44.500 54 49 57 53.500 54 58 57 62 54V117.500H18z', '<path class="hair" d="M18 63H62"/><path d="M40 73Q52 73 51.500 87 50.500 103 40 106 29.500 103 28.500 87 28 73 40 73z"/><path class="hair" d="M33 85q2.500-2 5 0M42 85q2.500-2 5 0M36.500 96q3.500 2 7 0"/>'],
};
// At the parlour: a bowl and brush, a bottle of polish, a foot bath.
export const PLACE = {
  facial: '<path class="liq" d="M10 82H70Q69 104 54 111V117.500H26V111Q11 104 10 82z"/><path class="paper" d="M61 82L71 45Q73.500 40 76 42T76 48L67 82"/><path class="hair" d="M66 82q-1-6 2-9M20 92q3 8 9 12M28 111H52M8 82H72"/><path d="M8 82H72"/><path class="hair" d="M24 74q3-4 0-8t0-8M38 74q3-4 0-8t0-8"/>',
  mani: '<path class="liq" d="M24 80Q24 72 32 72H48Q56 72 56 80V110Q56 117.500 48 117.500H32Q24 117.500 24 110z"/><path class="paper" d="M33 72L34.500 30Q40 26 45.500 30L47 72z"/><path class="hair" d="M38 34L37 66M40 72V100M37.500 94Q40 104 42.500 94z M30 82v12M34 72h12"/>',
  pedi: '<path class="liq" d="M8 84H72L66 112Q65 117.500 59 117.500H21Q15 117.500 14 112z"/><path class="paper" d="M5 78H75V84H5z"/><path class="hair" d="M20 98q5-4 10 0t10 0 10 0 10 0M24 106q5-4 10 0t10 0 10 0"/><path class="paper" d="M46 78V58Q56 55 66 58V78z"/><path class="hair" d="M46 63Q56 60 66 63M46 67Q56 64 66 67"/><path class="dot" d="M20 68v.01M27 60v.01M33 69v.01"/>',
};
export const place = k => svg(80, 120, PLACE[k], 'vessel');
const NAME = { pump: 'Pump', dropper: 'Dropper', jar: 'Jar', tube: 'Tube', sunny: 'Sunscreen', bottle: 'Bottle', spray: 'Spray', stick: 'Balm', sachet: 'Mask' };
export const KINDS = Object.keys(DRAW), kindName = k => NAME[k];
const BY = [[/\b(spf|sun ?screen|sun ?block|sun)\b/, 'sunny'], [/\b(lip|balm|stick)\b/, 'stick'], [/\b(sheet mask|face mask|face pack|peel|sachet|patch(es)?)\b/, 'sachet'], [/\b(mist|spray|rose ?water)\b/, 'spray'], [/\b(serum|oil|drops|ampoule|vitamin|niacinamide|hyaluronic|retinol|retinal|acid|aha|bha|peptides?)\b/, 'dropper'],
  [/\b(cleans\w*|face ?wash|wash|foam|lotion|shower gel)\b/, 'pump'], [/\b(eye|gel|ointment|spot|scrub|exfoliat\w*|tooth\w*)\b/, 'tube'], [/\b(cream|moisturi[sz]\w*|butter|mask|clay|night)\b/, 'jar']];
export const kindOf = s => DRAW[s.draw] ? s.draw : BY.find(([r]) => r.test(String(s.name).toLowerCase()))?.[1] || 'bottle';
export const vessel = kind => { const [body, rest] = DRAW[kind] || DRAW.bottle; return svg(80, 120, `<path class="liq" d="${body}"/>${rest}`, 'vessel'); };
// The shower. The water runs when a head shower is ticked.
export const rose = () => svg(150, 170, `<path class="paper" d="M150 9H96Q60 9 58 36H66Q68 17 96 17H150z"/><path d="M54 36H70V44H54z"/><path class="paper" d="M54 44Q30 48 24 66H100Q94 48 70 44z"/><path class="paper" d="M20 66H104V72Q62 75 20 72z"/><path class="hair" d="M37 56q5-5 12-6.500M112 9v8M118 9v8"/><g class="fall">${[28, 39, 50, 62, 74, 85, 96].map((x, i) => `<path pathLength="60" d="M${x} ${78 + i % 2 * 3}L${x + (x - 62) * .3} ${156 - Math.abs(i - 3) * 3}"/>`).join('')}</g>`, 'rose');
