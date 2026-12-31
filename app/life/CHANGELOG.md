# Life Atlas 2027 changelog

Every update gets a version. Add it here AND to `LVER` in the app source (newest first), so existing buyers see a one-time "What's new" note and Settings shows the number.

## 1.15 (Dec 30, 2026)
Calm rule (Sara, after a buyer found the planner overwhelming): fewer choices shown at once, nothing taken away. Code in app/life/plan/ (plan.js + plan.css, injected by build_life.py right after recur.js).
- + opens one line: "Type it the way you'd say it". A live preview shows what each line becomes (to-do, event, repeating event or to-do, spending) with its day, time, category; Change opens the full form filled in. Several lines add several things at once ("Add 3 things"). Understands today/tonight/tomorrow/yesterday, weekday names, next week, this weekend, in N days/weeks, Jan 12, 12 Jan, 2/14, the 20th, 3pm, 3:30, at 3, noon, 7-9pm, 10am-12pm, for 2 hours, $ amounts (spending category guessed from your own categories), someday, and every repeat 1.14 knows. The forms (To-do, Event, Spending) sit under it; Water, Journal and Brain dump & lists under More. Forms show a "Back to quick add" link instead of the 6-tab row.
- Move a to-do: When in the task sheet and in the To-do form is now Today / Tomorrow / Next week / Pick a day / Someday (dated to-dos wait in Later with `on` and land on their day; Later rows show the day). To-dos from earlier days have a Move button (Today, Tomorrow, Next week, Someday, or pick a day) instead of "Move to today".
- Missed repeats: a repeating to-do whose day went by undone (or the planner wasn't opened that day) gets `miss`; Today shows one quiet line with Do today (`ext` = today keeps it on today's list that day) or Skip. Cleared by its next day.
- Repeat picker (events, to-dos, chores, routine steps) shows the 4 most used choices; Weekdays, Every 2 weeks, Pick days, Every few days are under More (open straight away when one of them is picked).

## 1.14 (Dec 30, 2026)
- Repeats (app/life/recur/recur.js + recur.css, injected by build_life.py before cloud.js), asked by buyer Kathrine. One rule shape everywhere: `rep` (daily, weekdays, weekly, biweekly, monthly, days, every), `days` (0-6), `nn` (every N days), `start`, `skip`.
- Events: Repeats chips in + Add › Event and in the event sheet. The series lives in `S.evr`; real events are made in `S.events` for the next 180 days (id `<series>~<date>`, `ser`), so every view, the calendar link (no SQL change) and the safe sync treat them as normal events. Instances older than 60 days are dropped; past ones are frozen (`x:1`) when the series changes.
- One day vs all: the sheet of a repeating event shows "Change <day> only" (that day becomes its own event, `x:1`, its date goes in `skip`), "Skip <day>", the skipped days (tap to bring back) and "Delete all repeats". Saving changes every repeat; a changed date moves the series (picked days: only that weekday moves). Picking "Just once" stops the repeat and keeps that day.
- Dragging or resizing a repeating event asks "Just <day>" / "All repeats" / "Cancel".
- To-dos: Repeats in the task sheet and + Add › Task. A repeating to-do comes back to Today on its days (ticks reset), waits in Later with its next date between them, never turns overdue or gets cleared at week end. New "Repeats" tab in All tasks.
- Chores (rooms, plants, pets, Sunday reset): "How often" in the item sheet + "Also show it in my to-do list". The linked to-do (`ck-<hash>`, `ck` = list key) ticks with the chore both ways; deleting the to-do switches the link off.
- Routine steps: "Which days" in the step sheet; a step only shows (and counts) on its days, in Productivity and My day.
- Jot (+ Add) lines like "Team meeting every Monday at 10am" or "Water plants every 3 days", sent to Today or a day, become a repeating event (with a time) or to-do. Understands every day/weekday/other week/2 weeks/N days/month, weekday names and lists ("Mon and Thu"), am/pm or "at 10".
- Fix: the hidden message pill (toast) still caught taps, so the + button on phones could not be tapped for a moment after a message. It now lets taps through while hidden.

## 1.13 (Dec 29, 2026)
- Safe sync between devices (app/shared/ksafe.js, prepended to cloud.js by build_life.py; same engine as ADHD 1.5 and Book Tracker 1.1). Before, every save replaced the whole planner in the account, so a device holding an older copy (a laptop tab left open, a phone Home Screen app reopened from the background) could overwrite newer work from another device. Now a device only saves on top of the account copy it last saw (`updated_at`); if another device saved in between, it fetches that copy and merges three ways: changes from both sides are kept, lists merge item by item, a deletion never wipes an edit made on the other device.
- Checks for other devices' changes when the planner comes back to the screen, on focus and every 30 seconds while open (waits while you type or a pop-up is open).
- What's new: one-line notes (like 1.12.2's) now show as rows; they showed as single letters.

## 1.12.4 (Dec 15, 2026)
- Savings jars: an open jar now takes the full row (jar left, name and amounts right, quick amounts, amount box, Add / Take out underneath) instead of squeezing into a narrow column.
- Focus and rest timers: the big time is sized to the ring, so 25:00 no longer touches the circle on any screen.

## 1.12.3 (Dec 14, 2026)
- Night: white text over photos stays white (word of the year, goal card titles, recipe hero, hub tiles, greeting); it was recoloured dark.

## 1.12.2 (Dec 14, 2026)
- Work › Files & links: image files show a thumbnail, other files a type badge (PDF, DOCX...). Tap opens an in-drawer preview (images, PDF, text) with Back + Download; other types download. Signed URLs via cloud.js __kSign (15 min, cached 12 min client side), download uses Supabase download name.
- Download button on every uploaded file.
- No flash: modal() skips the open animation (#mbox.nomo) when a pop-up or drawer is re-rendered while already open (all modals, not only the Work drawer).

## 1.12.1 (Dec 14, 2026)
- Pip faces the way she walks (the sprite was flipped on the wrong leg of her stroll, so she walked backwards).

## 1.12 (Dec 14, 2026)
- Christmas surprise (December only): snowflake button in the top bar (xmasBtn) plays soft real-looking snowfall (canvas, round blurred flakes with depth and sway, ~9.5 s, a gentle dusk dim so white snow shows on light pages) and an illustrated Santa sleigh (img/sleigh.webp, watercolour cut-out) flying across on an arc with a golden sparkle trail; Pip says Merry Christmas on Home. Never blocks taps (pointer-events none); reduced motion = short still snow, no sleigh.

## 1.11 (Dec 11, 2026)
- Pip, a pixel-art duck buddy (hubs.js PIPF sprite grids, pipSvg run-length rects). Fixed bottom-right on Home only (#pip, z 55; raised when the music player is on; phone above tab bar). Moods: idle (blink, occasional waddle), happy hop + hearts when pipScore() goes up in save() (tasks added/done, water, habits, priorities), sleepy 22:00-06:00, hungry (2+ days since S.pip.last, empty bowl), missed you (4+ days, tear); first gain after hungry/sad = fed (crumbs + thank you). Santa hat in December. Speech bubbles fade after ~5 s; no notifications.
- Settings › Your buddy: name, show on Home, speech bubbles, feathers (Sunny / Cream / Mocha). S.pip {on,name,v,bub,last,gd}.
- Night recolour skips .pxd sprites.

## 1.10.2 (Dec 11, 2026)
- Night: outlined ransom letters (r3, Caprasimo) drawn as plain light letters, no stroke or shadow (the dark stroke left marks inside t and y).

## 1.10.1 (Dec 10, 2026)
- Night colourway redone as neutral graphite (like the ADHD planner dark mode): surfaces from one grey ramp (page ~#0F1115, cards raised), colour kept only in moments (ransom tiles, rings, charts, mood bars). Text-aware mapping keeps muted labels readable; bright tiles keep dark letters. Renamed "Espresso night" to "Night". Start Here empty tick circles visible. Light | Dark switch in the top bar (lmToggle, S.palDay remembers the light palette); light border colours map to white hairlines (nBor), SVG text fills text-aware. Phone top bar: +Add hidden (bottom + button covers it), Sample ribbon shows only Start my own.

## 1.10 (Dec 10, 2026)
- New colourway "Espresso night" (first dark mode). Built at runtime from the light CSS: nightApply() in the app recolours every colour rule (light surfaces to deep espresso, dark ink to cream, hue kept) into a #nightcss sheet under #app[data-night] on the latte base, and a MutationObserver recolours inline colours (charts, chips, tiles); switching back restores them. Photos dimmed slightly.

## 1.9.2 (Dec 10, 2026)
- Work: projects are a calm list (status dot, client, due, money to come) with a List | Board switch. Board = Active / Waiting on client / Finished columns, drag to move (desktop); folders are small chips.
- Project opens in a side drawer with tabs: Notes, Doc (long rich text: bold, italic, heading, lists, checklist lines, inline notes; a row of coloured sticky notes on top; saves as you type, capped at 60k characters), Files & links (paste any link; upload small files up to 2 MB each, 25 MB per buyer, stored in planner-files/<user>/life/files; not signed in: up to 400 KB kept in the plan), Money.

## 1.9.1 (Dec 10, 2026)
- People: birthday countdown pill ("5 d") no longer stretches across the row (class clashed with Home's Coming up grid).

## 1.9 (Dec 10, 2026)
- Planning: Year view (birthdays, holidays, trips, school breaks, days off; add US holidays in one tap; next year shown from November).
- Projects: dated steps that land in that day's to-dos (ticks sync both ways), timeline, cover photo, archive, Use again.
- New hubs: Trips (plan, packing, bookings, to-dos, spending, notes, Use again), People (birthdays countdown, gift ideas, reach-out reminders, own photos), Closet (own photos, filter by type/colour/season, outfits on week days, Wore it today, wishlist, sizes; no cost per wear).
- Jot it down: quick add defaults to a note you send to brain dump, today, a day, a project, grocery or Home.
- Growth: dreams list, "how I want to feel", vision board add/remove, Make it a goal.
- Home: Coming up section, Customize Home (reorder/hide sections), drag handles on tasks and lists, Start Here checklist, "How this page works" tips, weekly review card.
- Settings: week start day, "Your own" colours (kept light and readable).

## 1.8 (Dec 10, 2026)
- Work hub: folders, projects (client, fee, due, status), client notes per project with Important/pinned, payments log, monthly income goal, Expected this month / Paid this month / Still owed, Payments to come.
- Cycle: "My period ended" button on the cycle card (with undo) + "My period usually lasts X days" and "This period has ended" in the cycle window. Period phase now uses your period length instead of a fixed 5 days.

## 1.7 (Dec 10, 2026)
- Edit everything (QA pass): tap any task (Home + Productivity), project card, book, goal (new Edit button; delete inside), brain-dump note or list item (routines, courses, maintenance, plants, pets, pantry, records, rooms…) to rename / change details / delete. Vision board captions open on tap (pencil no longer on top of the camera).
- Fitness: several workouts on one day: "Workout 1 of 2" + tap a name to switch the card. Active tile shows % or ✓ and minutes left.
- Sample "My goal right now" = Earn $3k per month. Phone: long amounts in Transactions no longer push the page sideways.

## 1.6 (Dec 10, 2026)
- Fitness: workout days (Back day, Leg day, Gentle stretch…) with type tag, photo (or your own) and minutes. Repeat on chosen weekdays, one date, or no set day. Day strip, today's workout card, exercise list, streak / minutes / completed stats. Workouts show in the Planning week (all-day row) and in Home "My day".
- Set logger: weight and reps with − / +, Complete set, automatic rest countdown (+15s / Skip), progress dots, finish summary (sets, time, lb lifted).
- Home: "My goal right now" sticky note next to the photos. Change it, mark it reached, and see the history with dates added, changed and reached.
- Monthly backup (on by default): once a month the whole planner is saved to the buyer's private folder (planner-files/<user>/life/backups/YYYY-MM.json). If it fails (offline etc.), Home shows a reminder bar with Try again / Download a copy. Settings: on/off, Back up now, Restore a monthly backup.
- Home: new default banner photos (suit + laptop bag mirror selfie, and a money / keys / passport still life).
- Cycle card: clearer words ("cycle day 3", "Period · day 3", started date + next period date) and a "My cycle is usually N days · change" setting.
- Medicines: Dose box + When dropdown (Morning / Midday / Evening); old "1000 IU · morning" text is split automatically.
- Planning: hovering an empty hour shows its time; a click adds a 1-hour event on the hour.

## 1.5 (Dec 10, 2026)
- Recipes: tap a recipe for a full page (photo, ingredient checklist, numbered steps, notes, link). Add or edit recipes with your own photo, ingredients, steps and link. "Add to grocery list" sends the ingredients to Grocery.

## 1.4 (Dec 10, 2026)
- Home "My day": Morning / During the day / Evening cards with routines, medicines (sorted by the time words in their note), habits, water, next meeting, mood and 3 reflection prompts (saved into journal history at midnight).
- Calmer Growth: word of the year on a photo, photo on every goal (camera to use your own), one next small step per goal, life balance folded.
- Water glasses look the same on every page.

## 1.3 (Dec 10, 2026)
- Planning week view is now an hour-by-hour grid with an all-day row.
- Drag events to another day/time (Week, Month, Home Today's plan), pull the bottom edge to change the length. On phones: hold, then drag.
- Tap an event to edit or delete it; click or drag an empty spot to add one. Synced events stay read-only.
- Focus timer: tap the task name to rename it or pick one of today's tasks.
- Hub tiles on Home: the icon no longer hides under the photo on hover.
- Add a song list: Play / Remove aligned.

## 1.2 (Dec 10, 2026)
- New Home: week strip, "Olivia, it's Wednesday" header, Start my day / Quick add / Word of the year / Focus, 4 tiles, big three + to-dos next to an hour-by-hour Today's plan.
- Same band header on every hub page.
- Calendar sync: bring Google / Outlook / Apple calendars in (read-only, refreshed every 30 min) and subscribe to the planner from your calendar app (needs `life_calendar_feed` SQL).
- Calmer Settings: colours moved here from the top bar, extra options folded away, version + What's new.
- Vinyl music player on Home (YouTube link or MP3 from the device).
- New timer cards: Focus (Productivity) and Rest between sets (Fitness).

## 1.1 (Dec 8, 2026)
- Fitness, finances, debts, plants & pets, symptoms, cycle alerts, grocery from meal plan.

## 1.0 (Dec 7, 2026)
- First release.
