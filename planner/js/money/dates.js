// Dates are plain "YYYY-MM-DD" strings. Maths is done on whole days, so time zones can't shift a day.
export const n = iso => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 864e5;
export const iso = num => new Date(num * 864e5).toISOString().slice(0, 10);
export const add = (d, days) => iso(n(d) + days);
export const diff = (a, b) => n(b) - n(a);
export const ym = d => d.slice(0, 7);
export const pad = x => String(x).padStart(2, '0');
export const addM = (m, k) => { const t = +m.slice(0, 4) * 12 + (+m.slice(5, 7) - 1) + k; return `${Math.floor(t / 12)}-${pad(t % 12 + 1)}`; };
export const dim = m => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate();
export const on = (m, day) => `${m}-${pad(Math.min(day, dim(m)))}`; // the 31st of a short month is its last day
export const deviceToday = () => { const t = new Date(); return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`; };
export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const weekday = d => DAY[(n(d) + 4) % 7];
export const short = d => `${+d.slice(8)} ${MON[+d.slice(5, 7) - 1]}`;
export const long = d => `${weekday(d)} ${+d.slice(8)} ${MONTH[+d.slice(5, 7) - 1]}`;
export const monthName = (m, year) => MONTH[+m.slice(5, 7) - 1] + (year ? ' ' + m.slice(0, 4) : '');
