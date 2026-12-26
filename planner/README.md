# Planner 2027

A personal planner. Plain web files, nothing to build, nothing to pay for. So far it has four pages: Today, Calendar, Work and Self-care.

**No personal data is in these files.** What you type stays in the browser on your own device. `js/sample.js` is made up.

- Colours: `css/theme.css`, one block per look.
- Rules (head shower, streaks, what's next): `js/logic.js`. Work that comes back every month: `js/repeat.js`. Quick add: `js/parse.js`. Tests: `npm test`.
- `js/jobs.js` holds the jobs under Work: one main job and any freelance. Finishing a job hides its open work without deleting it.
- The Calendar page: `js/cal.js` decides what falls on which day, `js/calendar.js` draws the day, week, month and year, `css/calendar.css` styles them.
- Holidays: `js/feast.js` knows them by name and holds a drawing for each. An all-day event called “Holi” or “Diwali” gets one by itself; any other can be given one under “On the pinned week it is”. The look “My wedding, with garlands” dresses the wedding day and its leave. Functions such as Mehendi or Reception find their drawing by name.
- Self-care: `js/care.js` has the page and its box on Today, `js/vessel.js` draws a bottle, jar or tube for each step by its name, `css/care.css` styles them. The head shower rule is `hair()` in `js/logic.js`.
- Drinks: `js/drinks.js` has the drawings and the list, `drink()` in `js/logic.js` does the counting, all in ml. Only what counts as water fills the glass.
- Medicine: `js/meds.js`, with `dose()` and `mixed()` in `js/logic.js`. A medicine is daily, on one weekday, only when needed, or on hold.
- The period log: `js/cycle.js`, with the counting in `cycle()` in `js/logic.js`. The calendar shows it on the month and the year only (`js/stream.js` draws the line), beside past days when the water or a brushing was missed (`slips()` in `js/logic.js`). Water, mood and this box are the same boxes on both pages: they move to Self-care while it is open.
- Notebook: `js/notebook.js` is the open book, `js/pinboard.js` the sticky notes, `js/notes.js` the rules for both. A pinned task is the task itself (`pinned`), so ticking it on the board ticks it everywhere. Writing saves by itself, half a second after you stop.
- The hello at the top of Today: `js/hello.js`. The name and the picture are set in Settings and never live in these files.
- Dream: `js/dream.js` is the page, `js/aims.js` the rules for goals, the bucket list and medals, `js/vistas.js` the scenes on the cards. Medals, and the negative ones, are never saved: they are worked out from the days.
- Looking back: `js/back.js` is the page (week, month, my year in days), `js/look.js` the rules. Everything on it is worked out from the days; only "I closed this week" is saved, in `looks`. Tearing off a month opens its month.
- Cinephile: `js/watch.js` is the page, `js/screen.js` the rules, `js/scenes.js` the drawings. It is laid out like a streaming service: one title across the top, rows of cards that grow under the pointer, and a page for each title that opens over the rest. The planner colours are turned round for this page only, at the top of `css/watch.css`. A film with a day is a ticket on the Calendar. The two are kept in step by `sync`, so a ticket made anywhere shows up here. New episode days show on the Calendar and under Coming up. `seen` holds the seasons watched before this one, and `back` the next part or season with its day.
- Food and Shopping: `js/kitchen.js` is the Food page, `js/shopping.js` the Shopping page, `js/food.js` the rules for both, `js/pantry.js` the drawings. What a planned dish needs goes to the groceries, unless it is always at home, already on the list, or was bought in the last three days. Taking the meal out takes those things off again. Eating out, parties and ordering in are meals with `out` set. One still to come has a card on the Calendar, and `syncOuts` keeps the two together. Today shows the day's meals only when there are some, and only the groceries needed by today (`buyToday`).
- Library: `js/library.js` is the page, `js/shelf.js` the rules. Planned and finished days show on the Calendar by themselves. "I read today" is the same habit as on Today. Book covers are kept on the device, made small first.
- Fitness: `js/fitness.js` is the page, `js/fit.js` the rules, `js/gear.js` the drawings. `js/health.js` reads the file the iPhone’s Health app exports, as a stream, in the browser. A phone and a watch are not counted twice: hour by hour, the higher one wins, so totals can differ a little from the Health app. Sleep and Medicine move here from Today while the page is open.
- My list on Today: personal tasks kept in sight, dated or not (`mine`). A task with `from` runs over several days. When it follows Today’s list, the two share a column (`layout()` in `js/app.js`).
- Each box on Today is one object with `html`, `mount` and `update`: `js/body.js`, `js/life.js`, `js/work.js`, `js/plan.js`, `js/month.js`.
