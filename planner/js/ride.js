// A ride: a flight, a train, a cab, any way of getting somewhere. The rules only, no drawing.
// It lives in S.pins (type "ride") when I add it on the Calendar, or in a trip's bookings when I add it there. Both draw the same ticket.
import { add, clock, diff, short } from './dates.js';
export const RIDES = [['flight', 'Flight'], ['train', 'Train'], ['metro', 'Metro'], ['bus', 'Bus'], ['cab', 'Car or cab'], ['auto', 'Auto'], ['bike', 'Bike or scooter'], ['ferry', 'Ferry'], ['other', 'Another way']];
export const isRide = way => RIDES.some(r => r[0] === way);
export const rideName = way => RIDES.find(r => r[0] === way)?.[1] || 'Ride';
// What each kind of ticket has on it: the tinted band first, then the line under it.
const BAND = {
  flight: [['board', 'Boarding'], ['hall', 'Terminal'], ['gate', 'Gate'], ['no', 'Flight']],
  train: [['hall', 'Platform'], ['coach', 'Coach'], ['seat', 'Seat or berth'], ['no', 'Train']],
  metro: [['line', 'Line'], ['hall', 'Platform'], ['gate', 'Exit']],
  bus: [['board', 'Be there by'], ['hall', 'Pick-up'], ['no', 'Bus']],
  cab: [['hall', 'Pick-up'], ['no', 'Car number']],
  auto: [['hall', 'Pick-up'], ['no', 'Auto number']],
  bike: [['hall', 'Parked at'], ['no', 'Bike number']],
  ferry: [['board', 'Boarding'], ['hall', 'Pier'], ['no', 'Ferry']],
  other: [['board', 'Be there by'], ['hall', 'Meet at'], ['no', 'Number']],
};
const FOOT = {
  flight: [['who', 'Passenger'], ['seat', 'Seat'], ['cls', 'Class'], ['name', 'Airline']],
  train: [['who', 'Passenger'], ['cls', 'Class'], ['name', 'Train name']],
  metro: [['name', 'Which metro']],
  bus: [['who', 'Passenger'], ['seat', 'Seat'], ['cls', 'Type'], ['name', 'Company']],
  cab: [['driver', 'Driver'], ['name', 'Company']],
  auto: [['driver', 'Driver'], ['name', 'Company']],
  bike: [['name', 'Rented from']],
  ferry: [['who', 'Passenger'], ['seat', 'Seat'], ['cls', 'Deck'], ['name', 'Company']],
  other: [['name', 'What it is'], ['who', 'Passenger'], ['seat', 'Seat']],
};
export const band = way => BAND[way] || BAND.other, foot = way => FOOT[way] || FOOT.other, asks = way => [...band(way), ...foot(way)];
export const KEYS = ['board', 'hall', 'gate', 'coach', 'line', 'seat', 'no', 'cls', 'driver', 'who', 'name', 'code', 'stops', 'long'];
export const changes = way => ['flight', 'train', 'metro', 'bus', 'ferry', 'other'].includes(way);
export const codeName = way => way === 'train' ? 'PNR' : 'Booking code';

// Airport codes I needn't look up. Cities with two airports of their own are left out, so a ticket never shows the wrong one.
const PORTS = { DEL: 'Delhi', BOM: 'Mumbai', BLR: 'Bengaluru', MAA: 'Chennai', CCU: 'Kolkata', HYD: 'Hyderabad', PNQ: 'Pune', AMD: 'Ahmedabad', JAI: 'Jaipur', COK: 'Kochi', LKO: 'Lucknow', IXC: 'Chandigarh', SXR: 'Srinagar', GAU: 'Guwahati', UDR: 'Udaipur', JDH: 'Jodhpur', VNS: 'Varanasi', IXL: 'Leh', TRV: 'Thiruvananthapuram', DED: 'Dehradun', ATQ: 'Amritsar', IDR: 'Indore', NAG: 'Nagpur', PAT: 'Patna', BBI: 'Bhubaneswar', BHO: 'Bhopal' };
const HERE = new Set([...Object.keys(PORTS), 'GOI', 'GOX', 'IXB', 'IXE', 'IXZ', 'VTZ', 'RPR', 'IXR', 'CJB', 'STV', 'BDQ', 'CCJ', 'TRZ', 'IXM', 'IXJ', 'DXN', 'NMI', 'HSR', 'KNU', 'GOP', 'AYJ', 'DBR', 'JSA', 'DHM', 'KUU', 'HJR', 'AGR', 'JLR', 'RAJ', 'JGA', 'BHJ']);
const ALSO = { bangalore: 'BLR', 'new delhi': 'DEL', bombay: 'BOM', calcutta: 'CCU', madras: 'MAA', cochin: 'COK', banaras: 'VNS', trivandrum: 'TRV' };
// "Delhi", "DEL", "Delhi (DEL)" and "NDLS New Delhi" all read well: a short code when there is one, the place under it.
export function stop(text, way) {
  const t = (text || '').trim(), m = t.match(/^(.+?)\s*\(([A-Z]{2,5})\)$/); if (m) return { code: m[2], name: m[1] };
  const f = t.match(/^([A-Z]{2,5})[ ,-]+(.*[a-z].*)$/); if (f) return { code: f[1], name: f[2] };
  if (way !== 'flight') return { code: '', name: t }; if (/^[A-Z]{3}$/.test(t)) return { code: t, name: PORTS[t] || '' };
  const k = ALSO[t.toLowerCase()] || Object.keys(PORTS).find(k => PORTS[k].toLowerCase() === t.toLowerCase()); return { code: k || '', name: t };
}
const said = (t, way) => { const s = stop(t, way); return s.name || s.code; };
export const rideTitle = r => { const a = said(r.from, r.way), b = said(r.to, r.way); return a && b ? `${a} to ${b}` : b ? `${rideName(r.way)} to ${b}` : a ? `${rideName(r.way)} from ${a}` : r.name || rideName(r.way); };

// An arrival before the start is the next morning. Longer than that, I say the day myself.
export const daysOn = r => r.days || (r.start != null && r.end != null && r.end <= r.start ? 1 : 0);
export const arrives = r => add(r.date, daysOn(r));
export function takes(r) {
  if (r.long) return r.long; if (r.start == null || r.end == null) return '';
  // Clocks change on the way to another country, so the two times can't be taken from each other.
  if (r.way === 'flight' && [r.from, r.to].some(t => { const c = stop(t, 'flight').code; return c && !HERE.has(c); })) return '';
  const m = r.end - r.start + daysOn(r) * 1440, h = Math.floor(m / 60), k = m % 60; return [h && `${h} ${h === 1 ? 'hour' : 'hours'}`, k && `${k} ${k === 1 ? 'minute' : 'minutes'}`].filter(Boolean).join(' ');
}
export const rode = (r, today, now) => { const d = arrives(r); return d < today || d === today && (r.end ?? r.start ?? 1441) <= now; };
export const rideSub = r => [r.start != null ? `${clock(r.start)}${r.end != null ? ` to ${clock(r.end)}` : ''}` : '', rideName(r.way), r.seat && `seat ${r.seat}`].filter(Boolean).join(', ');
export const fresh = (id, r) => ({ id, type: 'ride', way: r.way, from: r.from || '', to: r.to || '', date: r.date, start: r.start ?? null, end: r.end ?? null, days: r.days || 0, ...Object.fromEntries(KEYS.map(k => [k, r[k] || ''])) });
export const extraDays = (date, until) => until && until > date ? diff(date, until) : 0;
export const lands = r => `${clock(r.end)}${daysOn(r) ? `, ${short(arrives(r))}` : ''}`;
