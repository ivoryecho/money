// Turns "swiggy 480 cash mom" into an entry. No internet, no AI: a word list plus what you typed before.
import { MON, add, on, ym, addM } from './dates.js';
const clean = s => s.toLowerCase().replace(/[^\p{L}\p{N}. ]/gu, ' ').replace(/\s+/g, ' ').trim();
const title = s => s ? s[0].toUpperCase() + s.slice(1) : s;
// way is 'out' or 'in' when you pressed Spent or Came in yourself. Without it the words decide.
export function parse(text, S, E, today, way) {
  let t = ' ' + text.toLowerCase().replace(/₹|\brs\.?(?=\s|\d)|\binr\b/g, ' ').replace(/(\d),(?=\d)/g, '$1').replace(/[,;]/g, ' ').replace(/\s+/g, ' ') + ' ';
  const out = { kind: 'spend', date: today, amt: 0, desc: '', cat: null, splits: [], sure: {} }, take = (re, fn) => { const m = t.match(re); if (m) { t = t.replace(m[0], ' '); fn(m); return true; } };
  const plus = /^ \+ ?\d/.test(t); t = t.replace(/^ \+ ?/, ' ');
  // dates first, so "on 5th" is not mistaken for an amount
  take(/ yesterday /, () => out.date = add(today, -1)) || take(/ today /, () => {}) || take(new RegExp(` (?:on )?(\\d{1,2})(?:st|nd|rd|th)? (${MON.join('|').toLowerCase()})[a-z]* `), m => { const mi = MON.findIndex(x => x.toLowerCase() === m[2]) + 1; let d = on(`${today.slice(0, 4)}-${String(mi).padStart(2, '0')}`, +m[1]); if (d > add(today, 31)) d = on(`${+today.slice(0, 4) - 1}-${String(mi).padStart(2, '0')}`, +m[1]); out.date = d; }) || take(/ (?:on )?(?:the )?(\d{1,2})(?:st|nd|rd|th) /, m => { let d = on(ym(today), +m[1]); if (d > today) d = on(addM(ym(today), -1), +m[1]); out.date = d; });
  take(/ (\d+(?:\.\d+)?)\s?(k|l|lakh)? /, m => out.amt = Math.round(+m[1] * (m[2] === 'k' ? 1e3 : m[2] ? 1e5 : 1) * 100) / 100);
  // "transfer 5000 kotak to cash": the first account gives, the second one gets
  if (/ (transfer|transferred|move|moved|shift|shifted) /.test(t)) {
    const at = S.accounts.map(a => { const w = clean(a.name).split(' ')[0]; return [a, t.indexOf(` ${w} `), w]; }).filter(x => x[1] >= 0).sort((a, b) => a[1] - b[1]), main = S.accounts.find(a => a.main) || S.accounts[0];
    if (at.length) { let [a, b] = at.map(x => x[0]); const only = !b, into = new RegExp(` (to|into) ${at[0][2]} `).test(t); if (only) { if (into) { b = a; a = main; } else b = main; } else if (into && !new RegExp(` (to|into) ${at[1][2]} `).test(t)) [a, b] = [b, a]; if (a.id !== b.id) return { ...out, kind: 'move', acct: a.id, to: b.id, splits: [], desc: `${a.name} to ${b.name}` }; }
  }
  // "add 10 in cash" and "+10 cash" put money in. "add coffee 250" is still a coffee
  const adds = / (add+(?:ed)?|deposit(?:ed)?|credited|topped up|top up) /.test(t); t = t.replace(/ (add+(?:ed)?|deposit(?:ed)?|credited|topped up|top up|came in) (?=.)/, m => { if (/came in/.test(m)) way ||= 'in'; return ' '; });
  // who
  const people = S.people.filter(p => { const re = new RegExp(` (?:for |with )?${p.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:'s)? `); p._m = null; return re.test(t); });
  const paidBy = people.find(p => new RegExp(`(?:paid by|by) ${p.name.toLowerCase()} `).test(t) || new RegExp(` ${p.name.toLowerCase()} paid (?!me|back)`).test(t));
  const gaveBack = people.length && !paidBy && / (paid back|paid me|gave me|gave|returned|sent me|paid me back|from) /.test(t);
  const split = / (split|half|shared|share|with) /.test(t) && people.length > 0;
  // where from: a bank name can be both a card and an account. Alone it means the main account, with "card" after it the card
  const wantsCard = / (cc|credit card|credit|card) /.test(t), wantsAcct = / (upi|bank|account|acc|debit) /.test(t);
  const word = n => clean(n).split(' ')[0];
  const cards = S.cards.map(c => [c, c.later ? ['pay later', 'paylater', 'apl'] : clean(c.name.replace(/[()]/g, ' ')).split(' ').filter(w => w !== 'card' && w !== 'my')]), accts = S.accounts.map(a => [a, / balance$/i.test(a.name) ? [clean(a.name)] : [word(a.name)]]);
  const hit = (L) => { for (const [x, ws] of L) for (const w of ws) if (w && t.includes(` ${w} `)) return [x, w]; };
  const hc = hit(cards), ha = hit(accts); let src = null, used = null;
  if (hc && ha && hc[1] === ha[1]) { const card = wantsCard || (!wantsAcct && !ha[0].main); src = card ? { card: hc[0].id } : { acct: ha[0].id }; used = hc[1]; }
  else if (ha && (!hc || wantsAcct)) { src = { acct: ha[0].id }; used = ha[1]; } else if (hc) { src = { card: hc[0].id }; used = hc[1]; }
  if (used) t = t.replace(` ${used} `, ' '); if (src) out.sure.src = true;
  const before = ' ' + t;
  t = t.replace(/ (credit card|cc|card|credit|upi|debit|account|split|half|shared|paid back|paid me back|paid me|gave me|gave|returned|sent me|paid by|paid|for|with|by|from|via|on|using|me|the) (?=)/g, ' ').replace(/ (for|with|by|from|via|on|using|me|the|and) /g, ' ');
  for (const p of people) t = t.replace(new RegExp(` ${p.name.toLowerCase()}(?:'s)? `), ' ');
  let words = clean(t); const main = S.accounts.find(a => a.main) || S.accounts[0], bare = words.replace(/\b(in|to|into|my|money|it|got|received|income)\b/g, ' ').replace(/\s+/g, ' ').trim();
  if (!way && (plus || adds && !bare)) way = 'in';
  const income = way !== 'out' && (!people.length || way === 'in') && [[/ (tax|itr|tds) refund /, 'refund'], [/salary/, 'salary'], [/freelance|client/, 'freelance'], [/bonus/, 'bonus'], [/ (gift|shagun) /, 'gift', 1], [/ (prize|won) /, 'prize', 1], [/cashback/, 'cashback'], [/interest/, 'interest'], [/reimburse/, 'reimburse'], [/ (got|received|income) /, 'other']].find(([re, , only]) => (!only || way === 'in') && re.test(before));
  // someone gave me money: it clears what they owe me, and if they owe nothing it is simply money from them
  const owes = p => (E.everyone?.find(x => x.id === p.id)?.net || 0) >= 1, giver = way !== 'out' && (gaveBack || way === 'in') && people[0], paysBack = giver && (owes(giver) || / (paid back|paid me back|returned) /.test(before));
  if (giver && !paysBack && !(income && income[1] !== 'other')) return { ...out, kind: 'income', type: 'gift', who: giver.id, desc: title(bare) || `From ${giver.name}`, auto: !bare, acct: src?.acct || main.id };
  if (income && !paysBack || way === 'in' && !giver) return { ...out, kind: 'income', type: income?.[1] || 'other', desc: title(bare) || 'Money in', auto: !bare, acct: src?.acct || main.id };
  if (giver) { const p = giver; return { ...out, kind: 'back', who: p.id, dir: 'in', desc: `${p.name} paid back`, acct: src?.acct || main.id }; }
  if (adds) words = words.replace(/^(in|to|into) (?=.)/, '');
  // category: what you chose last time for these words, then the word list
  const past = words && [...S.txns].reverse().find(x => x.kind === 'spend' && !x.occ && clean(x.desc) === words);
  const ws = words.split(' '); let best = null, score = 0;
  for (const c of S.cats) { const list = (c.words || '').split(' ').concat(clean(c.name)); for (const w of ws) if (w.length > 1) for (const l of list) { const s = l === w ? 3 : l.length > 3 && w.length > 3 && (l.startsWith(w) || w.startsWith(l)) ? 2 : 0; if (s > score) { score = s; best = c; } } }
  out.cat = past?.cat || best?.id || 'other-shop'; out.sure.cat = !!(past || best);
  out.desc = title(words) || (out.sure.cat ? S.cats.find(c => c.id === out.cat).name : 'Something');
  if (paidBy) out.payer = paidBy.id; else Object.assign(out, src || (past?.card ? { card: past.card } : { acct: past?.acct && !past.payer ? past.acct : main.id }));
  const others = people.filter(p => p !== paidBy);
  if (!others.length) out.splits = [{ who: 'me', amt: out.amt }];
  else { const tagFor = p => { const b = S.budgets.find(b => b.person === p.id); return b && !split && out.amt >= 600 ? 'gift' : 'back'; }; // small orders he pays back, bigger ones usually come from the gift
    const k = split ? others.length + 1 : others.length, each = Math.floor(out.amt / k * 100) / 100; out.splits = others.map(p => ({ who: p.id, amt: each, tag: tagFor(p) })); const rest = Math.round((out.amt - each * others.length) * 100) / 100; if (split) out.splits.unshift({ who: 'me', amt: rest }); else out.splits[0].amt = Math.round((out.splits[0].amt + rest) * 100) / 100; }
  return out;
}
