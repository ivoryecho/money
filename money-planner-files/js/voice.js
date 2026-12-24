// How the app talks. Three moods for the same facts. Jokes are about the spending, never about the person,
// and never about medicine, bills, emergencies or what other people bought.
import { rs0 as rs } from './ui.js';
import { ym, addM, short, weekday, monthName, dim } from './dates.js';
import { waiting } from './store.js';
const pick = (v, g, h, b) => v === 'gentle' ? g : v === 'brutal' ? b : h;

export function headline(S, E) {
  const v = S.settings.voice, d = E.daily, day = `${weekday(E.nextSalary.date)} ${short(E.nextSalary.date)}`;
  if (waiting() && !(S.ready && E.safe.amount < 0)) return S.ready ? { bold: `From ${short(S.start)}, ${rs(d.amount)} a day.`, nudge: 'Every number here is for that morning.', mood: 'asleep' } : { bold: `We start on ${short(S.start)}.`, nudge: 'Set your balances now and the first day will be right.', mood: 'asleep' };
  const top = topCat(E), low = E.forecast(45).low;
  if (E.safe.amount < 0) return { bold: `You are ${rs(-E.safe.amount)} short until payday.`, nudge: pick(v, 'Nothing new today. We will find the gap together.', 'The money is already promised elsewhere. Spend nothing you can move.', 'That is not a balance, that is a cliff. Step back from the apps.'), mood: 'worried' };
  if (d.amount < 50) return { bold: `You can spend ${rs(d.amount)} a day.`, nudge: d.by === 'budget' ? pick(v, 'Your everyday budgets are used up. Cook, walk, wait.', 'The everyday budgets are done for this month. The fridge is not.', 'The budget has left the building. Do not follow it with a delivery order.') : pick(v, 'Very tight until payday. Small steps.', 'Tight. Let payday do the shopping.', 'Tight. Even the coffee is a strategy meeting now.'), mood: 'worried' };
  const food = E.thisMonth.list.find(b => b.id === 'food'), gone = E.monthGone(ym(E.today)), hot = E.thisMonth.list.filter(b => b.everyday && b.pct > gone + .08).sort((a, b) => b.pct - a.pct)[0];
  if (hot) { const c = top[hot.id]; return { bold: `You can spend ${rs(d.amount)} a day.`, nudge: pick(v, `Maybe slow down on ${c}.`, `Go easy on ${c}.`, `Put ${c} down and back away slowly.`), mood: 'alert' }; }
  if (food && food.pct < gone - .06) return { bold: `You can spend ${rs(d.amount)} a day.`, nudge: pick(v, 'Food is under plan. Nicely done.', 'Food is under plan. Look at you, cooking like an adult.', 'Food is under plan. Suspicious, but I will allow it.'), mood: 'happy' };
  return { bold: `You can spend ${rs(d.amount)} a day.`, nudge: pick(v, `All steady until ${day}.`, `Steady until ${day}. Keep it boring.`, `Fine until ${day}. Do not get creative.`), mood: 'calm' };
}
function topCat(E) { const o = {}; for (const b of E.S.budgets) { const L = E.S.cats.filter(c => c.budget === b.id && c.id !== 'medicine').map(c => [c.name, E.thisMonth.byCat[c.id] || 0]).sort((a, b) => b[1] - a[1]); o[b.id] = L[0]?.[1] ? L[0][0] : b.name.toLowerCase(); } return o; }

const SAFE_TO_TEASE = { food: 1, shopping: 1 };
export function feedback(S, E, m) { // honest notes for the month, best and worst first
  const v = S.settings.voice, out = [], now = m === ym(E.today), M = E.budgetMonth(m), gone = E.monthGone(m), left = now ? dim(m) - +E.today.slice(8) + 1 : 0, prev = addM(m, -1);
  for (const b of M.list) {
    if (b.save) { if (b.used > b.limit) out.push({ good: 2, id: b.id, a: `${rs(b.used)} saved against a ${rs(b.limit)} plan.`, b: pick(v, 'That is a gift to later you.', 'Extra saving is the only kind of overspending I respect.', 'Fine. I am impressed. Do not make it weird.') }); else if (!now && b.used < b.limit) out.push({ good: -1, id: b.id, a: `${rs(b.used)} saved of ${rs(b.limit)}.`, b: `${rs(b.limit - b.used)} short. Moving even ${rs(Math.ceil((b.limit - b.used) / 4 / 100) * 100)} on payday closes a quarter of it.` }); continue; }
    if (b.person) { if (b.left < 0) out.push({ good: 0, id: b.id, a: `${b.name}'s gift is ${rs(-b.left)} over ${rs(b.limit)}.`, b: 'Next one could be tagged "Pays me back", or raise the gift if this is the real number.' }); continue; }
    const med = E.inMonth(m).filter(t => t.kind === 'spend' && t.cat === 'medicine').reduce((s, t) => s + E.lines(t).reduce((a, l) => a + l.amt, 0), 0), over = b.used - b.limit;
    if (over > 0) {
      const top = S.cats.filter(c => c.budget === b.id && c.id !== 'medicine').map(c => [c.name, M.byCat[c.id] || 0]).sort((x, y) => y[1] - x[1])[0], tease = SAFE_TO_TEASE[b.id] && !(b.id === 'shopping' && over <= med);
      const step = now ? `Next step: nothing more from ${b.name.toLowerCase()} for ${left} ${left === 1 ? 'day' : 'days'}, or move ${rs(over)} in from another budget.` : `Next step: ${top?.[0] || b.name} alone was ${rs(top?.[1] || 0)}. Halve that and you are ${b.used - (top?.[1] || 0) / 2 <= b.limit ? 'back inside the plan' : rs(b.used - (top?.[1] || 0) / 2 - b.limit) + ' over instead of ' + rs(over)}.`;
      out.push({ good: tease ? -2 : 0, id: b.id, a: `${rs(b.used)} on ${b.name.toLowerCase()} against a ${rs(b.limit)} plan.`, b: (tease ? pick(v, 'A bit over. It happens.', over > b.limit ? "You didn't have a budget, you had a suggestion." : 'The plan was right there. It could see you.', over > b.limit ? 'The budget has filed a missing person report.' : 'The budget said stop. You said "one more".') + ' ' : '') + step });
    } else if (b.used > 0 && b.pct < gone - .05 && SAFE_TO_TEASE[b.id]) out.push({ good: 1, id: b.id, a: `${rs(now ? b.limit * gone - b.used : b.left)} under on ${b.name.toLowerCase()}${now ? ' so far' : ''}.`, b: b.id === 'food' ? pick(v, 'Lovely, steady work.', 'Look at you, cooking like an adult.', 'Who are you and what did you do with the delivery apps?') : pick(v, 'Your cart and your account both thank you.', 'The cart was full and you closed the tab. Respect.', 'You looked at it. You left it. Growth.') });
    else if (now && b.pct > gone + .1 && SAFE_TO_TEASE[b.id]) out.push({ good: -1, id: b.id, a: `${Math.round(b.pct * 100)}% of ${b.name.toLowerCase()} is gone, ${Math.round(gone * 100)}% of the month is.`, b: `${pick(v, 'A little fast.', 'You are sprinting a marathon.', 'Slow. Down.')} Keep it to ${rs(Math.floor(Math.max(0, b.left / left)))} a day from here and it still works.` });
  }
  const t = E.totals(m), p = E.totals(prev), hasPrev = prev >= ym(S.start);
  if (!now && hasPrev && t.wentOut < p.wentOut * .95) out.push({ good: 1, id: 'all', a: `${rs(p.wentOut - t.wentOut)} less than ${monthName(prev)}.`, b: pick(v, 'A quieter month. Good.', 'Same life, smaller bill. Do that again.', 'See? You can do it when you want to.') });
  return out.sort((a, b) => Math.abs(b.good) - Math.abs(a.good));
}
export const afterAdd = (S, E, t) => { // one short line after saving an entry
  const v = S.settings.voice, l = E.lines(t)[0], b = l?.budget && E.thisMonth.list.find(x => x.id === l.budget); if (!b || ym(t.date) !== ym(E.today)) return 'Saved.';
  if (b.left < 0 && SAFE_TO_TEASE[b.id] && t.cat !== 'medicine') return `Saved. ${b.name} is now ${rs(-b.left)} over. ${pick(v, 'We can move some across.', 'We need to talk.', 'Hands off the wallet.')}`;
  return `Saved. ${rs(Math.max(0, b.left))} left for ${b.name.toLowerCase()}.`;
};
