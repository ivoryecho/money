// Reads the file the iPhone's Health app exports. It is opened here, in the browser, and goes nowhere else.
// The file can be very large, so it is read as a stream and never held whole.
import { n, iso, pad } from './dates.js';
const Q = 'HKQuantityTypeIdentifier', C = 'HKCategoryTypeIdentifier';
const TOTAL = { [Q + 'StepCount']: 'steps', [Q + 'DistanceWalkingRunning']: 'km', [Q + 'FlightsClimbed']: 'flights', [Q + 'ActiveEnergyBurned']: 'kcal' };
const MEAN = { [Q + 'RestingHeartRate']: 'hr', [Q + 'RespiratoryRate']: 'breath', [Q + 'BodyTemperature']: 'temp', [Q + 'OxygenSaturation']: 'o2' };
const KIND = { Walking: 'walk', Hiking: 'walk', Running: 'run', Cycling: 'cycle', Yoga: 'yoga' };
const LIFT = /Strength|Functional|Core|Interval|CrossTraining|Mixed|Elliptical|Stair|Cardio|Rowing|Pilates|Gymnastics|Fitness/;
const TEXT = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'" }, plain = s => s.replace(/&(amp|lt|gt|quot|apos);/g, x => TEXT[x]);
const attr = (t, k) => { const i = t.indexOf(` ${k}="`); if (i < 0) return null; const a = i + k.length + 3; return t.slice(a, t.indexOf('"', a)); };
const km = (v, u) => v * ({ km: 1, mi: 1.609344, m: .001, ft: .0003048, yd: .0009144 }[u] ?? 1), mins = (v, u) => v * ({ min: 1, s: 1 / 60, hr: 60 }[u] ?? 1);
// "2026-12-25 07:12:33 +0530" as minutes, on the clock the person was living by.
let memoD = '', memoN = 0; const when = s => { const d = s.slice(0, 10); if (d !== memoD) { memoD = d; memoN = n(d); } return memoN * 1440 + +s.slice(11, 13) * 60 + +s.slice(14, 16) + +s.slice(17, 19) / 60; };

export function reader(since) {
  const from = n(since) * 1440, sums = { steps: new Map(), km: new Map(), flights: new Map(), kcal: new Map() }, means = {}, beats = {}, stood = {}, asleep = {}, inBed = {}, moves = []; let move = null, seen = 0;
  const day = m => iso(Math.floor(m / 1440)), put = (o, k, v) => (o[k] ||= []).push(v);
  // The iPhone and a watch both count the same walk. Keep each one's hours apart, and later believe whichever counted more in that hour.
  const spread = (k, src, a, b, v) => { let h = sums[k].get(src); if (!h) sums[k].set(src, h = new Map()); const x = Math.floor(a / 60), y = Math.max(x, Math.ceil(b / 60) - 1), len = b - a; for (let i = x; i <= y; i++) { const part = len > 0 && x !== y ? (Math.min(b, i * 60 + 60) - Math.max(a, i * 60)) / len : 1; h.set(i, (h.get(i) || 0) + v * part); } };
  const close = () => { if (move && move.min >= 1) moves.push(move); move = null; };
  function tag(t) {
    if (t.startsWith('<Record ')) {
      const type = attr(t, 'type'), tot = TOTAL[type], mean = MEAN[type], heart = type === Q + 'HeartRate', sleep = type === C + 'SleepAnalysis', stand = type === C + 'AppleStandHour'; if (!tot && !mean && !heart && !sleep && !stand) return;
      const s = attr(t, 'startDate'), e = attr(t, 'endDate') || s; if (!s) return; const a = when(s), b = when(e); if (b < from) return; seen++;
      if (sleep) { const v = attr(t, 'value') || ''; if (b > a && /Asleep|InBed/.test(v)) put(/Asleep/.test(v) ? asleep : inBed, day(b + 360), [a, b]); return; }
      if (stand) { if (/Stood$/.test(attr(t, 'value') || '')) (stood[day(a)] ||= new Set()).add(Math.floor(a / 60)); return; }
      const v = +attr(t, 'value'), u = attr(t, 'unit'); if (!Number.isFinite(v)) return;
      if (tot) return spread(tot, attr(t, 'sourceName'), a, b, tot === 'km' ? km(v, u) : tot === 'kcal' && u === 'kJ' ? v / 4.184 : v);
      if (heart) { const x = beats[day(a)] ||= [v, v]; if (v < x[0]) x[0] = v; if (v > x[1]) x[1] = v; return; }
      put(means[mean] ||= {}, day(a), mean === 'temp' && u === 'degF' ? (v - 32) * 5 / 9 : mean === 'o2' && v <= 1 ? v * 100 : v);
    } else if (t.startsWith('<Workout ')) {
      close(); const s = attr(t, 'startDate'); if (!s) return; const a = when(s); if (a < from) return; seen++; const type = (attr(t, 'workoutActivityType') || '').replace('HKWorkoutActivityType', ''), kind = KIND[type] || (LIFT.test(type) ? 'lift' : 'other'), at = Math.floor(a % 1440), dist = attr(t, 'totalDistance');
      move = { id: `h-${s.slice(0, 10)}-${pad(Math.floor(at / 60))}${pad(at % 60)}`, date: s.slice(0, 10), start: at, min: Math.round(mins(+attr(t, 'duration') || 0, attr(t, 'durationUnit'))) || Math.round(when(attr(t, 'endDate') || s) - a), kind };
      if (kind === 'other' || kind === 'lift' && !/Functional|Traditional/.test(type)) { const w = plain(type).replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase(); if (w && w !== 'other') move.name = w[0].toUpperCase() + w.slice(1); }
      if (+dist > 0) move.km = Math.round(km(+dist, attr(t, 'totalDistanceUnit')) * 100) / 100; if (t.endsWith('/>')) close();
    } else if (move && t.startsWith('<WorkoutStatistics ')) { const v = +attr(t, 'sum'); if (v > 0 && /Distance(WalkingRunning|Cycling|Swimming)$/.test(attr(t, 'type') || '')) move.km = Math.round(km(v, attr(t, 'unit')) * 100) / 100; }
    else if (move && t.startsWith('<MetadataEntry ')) { if (attr(t, 'key') === 'HKIndoorWorkout' && +attr(t, 'value') === 1 && move.kind === 'walk') move.kind = 'iwalk'; }
    else if (t.startsWith('</Workout>')) close();
    else if (t.startsWith('<ActivitySummary ')) { const d = attr(t, 'dateComponents'), v = +attr(t, 'appleStandHours'); if (d && d >= since && v > 0) put(means.stand ||= {}, d, v); }
  }
  let rest = '';
  return {
    text(chunk) { const s = rest + chunk; let i = 0; for (;;) { const a = s.indexOf('<', i); if (a < 0) { rest = ''; return; } const b = s.indexOf('>', a); if (b < 0) { rest = s.slice(a); return; } const c = s.charCodeAt(a + 1); if (c === 82 || c === 87 || c === 65 || c === 77 || c === 47) tag(s.slice(a, b + 1)); i = b + 1; } },
    done() {
      close(); const days = {}, D = d => days[d] ||= {}, round = (v, k) => Math.round(v * k) / k;
      for (const [k, bySrc] of Object.entries(sums)) { const best = new Map(); for (const h of bySrc.values()) for (const [i, v] of h) if (v > (best.get(i) || 0)) best.set(i, v); const by = {}; for (const [i, v] of best) if (i * 60 >= from) { const d = day(i * 60); by[d] = (by[d] || 0) + v; } for (const d in by) D(d)[k] = round(by[d], k === 'km' ? 100 : 1); }
      for (const [k, by] of Object.entries(means)) for (const d in by) if (d >= since) D(d)[k] = k === 'stand' ? Math.max(...by[d]) : round(by[d].reduce((a, b) => a + b, 0) / by[d].length, { breath: 10, temp: 100 }[k] || 1);
      for (const d in stood) if (d >= since) D(d).stand ??= stood[d].size;
      for (const d in beats) if (d >= since) [D(d).lo, D(d).hi] = beats[d].map(Math.round);
      const both = new Set([...Object.keys(asleep), ...Object.keys(inBed)]);
      for (const d of both) if (d >= since) { let end = -1, sum = 0; for (const [a, b] of (asleep[d] || inBed[d]).sort((x, y) => x[0] - y[0])) if (b > end) { sum += b - Math.max(a, end); end = b; } if (sum >= 1) D(d).sleep = Math.min(720, Math.round(sum)); }
      return { days, moves, seen };
    },
  };
}

// The export is a zip. Its list of contents is at the very end, and says where the records start.
async function records(file) {
  const bytes = async (a, b) => new DataView(await file.slice(a, b).arrayBuffer()), big = (v, i) => Number(v.getBigUint64(i, true));
  const head = await bytes(0, 4); if (head.byteLength < 4 || head.getUint32(0, true) !== 0x04034b50) return file.stream();
  const at0 = Math.max(0, file.size - 65600), end = await bytes(at0, file.size); let i = end.byteLength - 22; while (i >= 0 && end.getUint32(i, true) !== 0x06054b50) i--; if (i < 0) throw new Error('zip');
  let size = end.getUint32(i + 12, true), start = end.getUint32(i + 16, true);
  if (start === 0xffffffff || size === 0xffffffff) { const z = await bytes(big(end, i - 20 + 8), big(end, i - 20 + 8) + 56); size = big(z, 40); start = big(z, 48); }
  const dir = await bytes(start, start + size), names = new TextDecoder(); let best = null;
  for (let p = 0; p + 46 <= dir.byteLength && dir.getUint32(p, true) === 0x02014b50;) {
    const nl = dir.getUint16(p + 28, true), xl = dir.getUint16(p + 30, true), name = names.decode(new Uint8Array(dir.buffer, p + 46, nl)); let full = dir.getUint32(p + 24, true), packed = dir.getUint32(p + 20, true), off = dir.getUint32(p + 42, true);
    for (let x = p + 46 + nl, stop = x + xl; x + 4 <= stop; x += 4 + dir.getUint16(x + 2, true)) if (dir.getUint16(x, true) === 1) { let y = x + 4; if (full === 0xffffffff) { full = big(dir, y); y += 8; } if (packed === 0xffffffff) { packed = big(dir, y); y += 8; } if (off === 0xffffffff) off = big(dir, y); }
    if (/\.xml$/i.test(name) && !/_cda\.xml$/i.test(name) && (!best || full > best.full)) best = { full, packed, off, how: dir.getUint16(p + 10, true) };
    p += 46 + nl + xl + dir.getUint16(p + 32, true);
  }
  if (!best) throw new Error('empty'); const l = await bytes(best.off, best.off + 30), a = best.off + 30 + l.getUint16(26, true) + l.getUint16(28, true), body = file.slice(a, a + best.packed);
  return best.how === 0 ? body.stream() : body.stream().pipeThrough(new DecompressionStream('deflate-raw'));
}
export async function readHealth(file, since, tell = () => {}) {
  const r = reader(since), dec = new TextDecoder(), s = (await records(file)).getReader(); let got = 0, last = 0, first = true;
  for (;;) { const { done, value } = await s.read(); if (done) break; const text = dec.decode(value, { stream: true }); if (first) { first = false; if (!text.trimStart().startsWith('<')) throw new Error('not health'); }
    r.text(text); got += value.length; if (got - last > 8e6) { last = got; tell(got); await new Promise(ok => setTimeout(ok)); } }
  r.text(dec.decode()); const out = r.done(); if (!out.seen) throw new Error('nothing'); return out;
}
