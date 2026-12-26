// What a brand new planner looks like. Your own cards, limits and names arrive with your Excel file or your Google Sheet.
export const PERSON_COLOURS = ['--c3', '--c5', '--c6', '--c2', '--c4', '--c1'];
export const INCOME_TYPES = { salary: 'Salary', reimburse: 'Reimbursements', freelance: 'Freelance', bonus: 'Bonus', gift: 'Gifts', prize: 'Prize', cashback: 'Cashback', interest: 'Interest', refund: 'Tax refund', other: 'Others' };
export const TAGS = { gift: 'From the monthly gift', back: 'Pays me back', mom: 'Mom pays', extra: 'Extra gift' };

const cat = (id, name, budget, words = '') => ({ id, name, budget, words });
export const CATS = [
  cat('blinkit', 'Blinkit', 'food', 'blinkit bread milk eggs'), cat('instamart', 'Instamart', 'food', 'instamart'), cat('swiggy', 'Swiggy', 'food', 'swiggy zomato order mcd dominos pizza burger biryani'),
  cat('grocery', 'Physical grocery', 'food', 'grocery groceries vegetables sabzi fruit fruits aloo kirana'), cat('bigbasket', 'BigBasket', 'food', 'bigbasket bb'),
  cat('dineout', 'Dine out', 'food', 'coffee chai cafe lunch dinner breakfast brunch restaurant starbucks tea dessert icecream momos snack snacks dosa'), cat('other-food', 'Other food apps', 'food', 'zepto food'),
  cat('physical', 'Physical shopping', 'shopping', 'mall store shop stationery sketchbook'), cat('amazon', 'Amazon', 'shopping', 'amazon'), cat('clothes', 'Clothes and bags', 'shopping', 'clothes bag shoes myntra zara hm dress kurta jeans top shirt jacket ajio'),
  cat('interior', 'Interior', 'shopping', 'lamp interior decor curtain ikea plant'), cat('movies', 'Movies', 'shopping', 'movie movies pvr inox cinema bookmyshow'), cat('books', 'Books', 'shopping', 'book books manga manhwa comic kindle'), cat('other-shop', 'Other apps', 'shopping', 'flipkart nykaa uber ola auto cab metro rapido petrol canva procreate'),
  cat('medicine', 'Medicine', 'shopping', 'medicine medicines pharmacy apollo doctor 1mg pharmeasy tablets'), cat('salon', 'Salon', 'shopping', 'salon waxing facial parlour'), cat('eyes', 'Eyes', 'shopping', 'lenses lenskart glasses eyes contacts'), cat('hair', 'Hair', 'shopping', 'haircut hair'), cat('nails', 'Nails', 'shopping', 'nails manicure nail'), cat('trip', 'Trip', 'shopping', 'hotel flight train airbnb'), cat('toiletries', 'Toiletries', 'shopping', 'shampoo soap toiletries skincare sunscreen moisturiser'),
  cat('notion', 'Notion', 'bills', 'notion'), cat('internet', 'Airtel or Jio internet', 'bills', 'airtel jio internet wifi recharge'), cat('netflix', 'Netflix', 'bills', 'netflix'), cat('prime', 'Prime', 'bills', 'prime'), cat('apple', 'Apple', 'bills', 'apple icloud'), cat('hotstar', 'Hotstar', 'bills', 'hotstar'), cat('crunchyroll', 'Crunchyroll', 'bills', 'crunchyroll'), cat('youtube', 'YouTube', 'bills', 'youtube'), cat('membership', 'Zomato or Swiggy membership', 'bills', 'membership'), cat('other-bill', 'Other bills', 'bills', 'bill subscription electricity'),
  cat('missing', 'Missing', 'cushion', 'missing'), cat('unexpected', 'Unexpected', 'cushion', 'unexpected repair emergency'),
];

export function starter() {
  return {
    v: 1, start: '2027-01-01', demo: null, ready: false,
    settings: { voice: 'honest', theme: 'auto', sipPlan: 10000, usual: 0, lastBackup: null, backupEvery: 7, changes: 0 },
    accounts: [{ id: 'bank', name: 'Main account', open: 0, main: true }, { id: 'cash', name: 'Cash', open: 0, main: false }],
    cards: [{ id: 'card', name: 'My card', start: 1, pay: 20, due: null, limit: 5000, from: 'bank', skin: 'tide' }],
    cats: CATS.map(c => ({ ...c })),
    budgets: [
      { id: 'bills', name: 'Bills', limit: 2000, colour: '--c3' }, { id: 'food', name: 'Food', limit: 4000, colour: '--c1', everyday: true }, { id: 'shopping', name: 'Shopping', limit: 5000, colour: '--c5', everyday: true },
      { id: 'cushion', name: 'Cushion', limit: 1500, colour: '--c6' }, { id: 'savings', name: 'Savings', limit: 10000, colour: '--c4', save: true },
    ],
    people: [{ id: 'mom', name: 'Mom', colour: '--c5', open: 0 }, { id: 'dad', name: 'Dad', colour: '--c4', open: 0 }],
    bills: [], incomes: [], sips: [], pots: [], goals: [], trips: [], moves: {}, skips: {}, amounts: {}, fy: {}, txns: [],
  };
}
