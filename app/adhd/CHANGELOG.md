# ADHD Life Planner: update history

Each update gets a version number. Add it here AND to `VERSIONS` in `app/adhd/whatsnew/whatsnew.js`
(newest first). People already using the planner then see a one-time "What's new" pop-up, and
Settings shows the current version.

## 1.6 (Dec 30, 2026)
Found in a deep test as a brand-new buyer (after Caroline's income question).
- A new day now starts fresh: water, meds taken, mood, energy and focus minutes reset each morning, and habit ticks reset each Monday. Before, nothing reset, so Monday's 8 glasses still showed on Tuesday. Each day's numbers are kept in `S.x.days` (things done, habit ticks, mood, energy, water). The planner also refreshes itself if it is left open past midnight.
- No more made-up numbers for buyers. Plan › Year showed 168 random green "done" days; Goals › Look back showed invented stats (38 things done, 46 habit ticks, $560 saved, 21 workout days, fake wins and past months) and saved them into the account. Both now use only the buyer's own history: things ticked, habit ticks, jar deposits, books and courses finished, workout and movement days, mood. Months before the buyer started say "Before you started". The demo keeps its sample data.
- Mind: the mood chart uses real daily moods (the 14-day history never moved before), the average skips days with no mood, the "best days follow a morning walk" line is replaced by a pattern worked out from the buyer's own moods, the Treats cards show the Dopamine menu (editable) instead of a fixed list, and the "2 weeks" dropdown that did nothing is gone.
- Wellness: weight, body fat, muscle, body water, visceral fat, measurements, steps, calories and macros could not be typed anywhere. New "Check in" (body) and "Log today" (food and steps) forms, with empty states until the first entry. Removed made-up numbers for buyers: sleep 7h 12m 11:40 PM to 6:52 AM (now the last logged night), meal calories 420/610/530, workout dots, the 4.6 km today, "Last scan Dec 27", measurement and body-water deltas, last week's water glasses. Activity now comes from the Workout log, Movement log and "I moved". The + on Today's activity opens the movement log. Upcoming workouts have a date (they used "days from today", which never moved), can be added and edited.
- Today: new buyers no longer see the sample "Sunset by the Seine" memory photo; the card asks for photos instead.
- Money: income can have several lines (pay, side job, bonus), each every month or one month only (`S.incomes`; `S.income` is kept as this month's total). Settings shows the total with a link. The "December" dropdown that did nothing is now a plain label. With no debts the debt card says "No debts added" (it said "Debt-free in Dec 2026 · 0 months"), and debts can be added and renamed from the card.
- Start fresh also clears the new history and income lines.

## 1.5.3 (Dec 30, 2026)
- Monthly income can now be typed in (buyer Caroline couldn't find how). Before, the Money page showed "Income $X − bills − spending − debt" but nothing let you change the income, and "Start fresh" set it to 0 for good. Now there's a "Monthly income (take-home pay)" box on Money, under Where it went, and the same field in Settings › Money.
- "Free" this month no longer takes off the extra debt payment when there are no debts (after "Start fresh" the sample $50 stayed and was subtracted). Start fresh now sets it to 0.

## 1.5.2 (Dec 30, 2026)
- Quick add: a repeating meeting ("Team meeting every Monday at 10am") was guessed as a one-time Event (calendar block) and saved for the first Monday only, though the preview said "Every Mon" (buyer Kathrine couldn't get a weekly work meeting). Anything with a repeat is now saved as a timed repeating to-do, which shows at its time in Plan › Calendar every week. Meetings get 60 minutes unless a length is typed.
- Quick add phrases: "every other / second week" now means every 2 weeks; "at 9:30" with no date no longer goes to Important info; "every Monday on Jan 15" starts on Jan 15 and drops the date from the title; "weekdays on Jan 15" starts then; "every Monday" typed on a Monday starts today. Checked with 98 phrase combinations (preview = saved repeat, date and time).
- Picked-days and weekday repeats now start on their first real day (also fixed for existing items and planned chores), so calendar apps don't show an extra event on the start date.
- One day vs all: a repeating item's edit sheet shows "Change <day> only" (makes a one-time copy for that day and skips it in the series) and "Skip <day>", with a list of skipped days to undo. Delete is labelled "Delete all repeats". Skips are stored as `skip` dates and sent to the calendar link as EXDATE (needs SQL 20261230040000) and in the downloaded .ics.
- Dragging a repeating item in the calendar asks "Just <day>" or "All repeats" (before, it moved the whole series silently, and picked-days repeats didn't move at all).
- Week view: daily and weekday repeats that have a time now show on the grid; only untimed ones stay in the strip.

## 1.5.1 (Dec 29, 2026)
- Routine steps: a tick now carries the day it was made (`dd`), and "done today" is worked out from it on every screen. Before, each device cleared all ticks on its first open of a new day, and when its copy merged with another device's, that clear could undo a tick made on the other device that morning (found in the live two-device test).
- Chore chart: stars carry the week they belong to (`wk`) instead of a Monday-morning wipe, for the same reason.
- Planned chores: the linked to-do's id now comes from the chore's name (`ch-<name>-<hash>`), so two devices create the same to-do instead of one each. Older 1.3 links are replaced once (this week's stars are kept) and any doubles are removed.

## 1.5 (Dec 29, 2026)
- Safe sync between devices (app/shared/ksafe.js, same idea as social 1.2 and the wedding app's shared plans). Before, every save replaced the whole planner in the account, so a device holding an older copy (a laptop tab left open, a phone Home Screen app reopened from the background) could overwrite newer work from another device. Now a device only saves on top of the account copy it last saw (`updated_at`); if another device saved in between, it fetches that copy and merges three ways (the copy it last saw, its own, the other device's): changes from both sides are kept, lists merge item by item, a deletion never wipes an edit made on the other device.
- The planner checks for other devices' changes when it comes back to the screen (phones), when the window gets focus, and every 30 seconds while open. It waits while you are typing or have a pop-up open.

## 1.4 (Dec 28, 2026)
- Period tracker: clearer card. "Period · day 3" or "Cycle day 12" (never "day 3 of 28"), the date the last period started, the next expected period with its date, and a link to change the usual cycle length.
- Period end: tap "My period ended", or it is counted as ended after your usual period length (shown on the card, changeable). The bell asks if it really ended.
- Changing usual cycle or period length now really drives predictions; "Use my average again" switches back.

## 1.3 (Dec 28, 2026)
- To-dos can repeat every few days (every 3 days, every 10 days...). Quick add understands "every 3 days" and "every other day".
- Chores can be planned (every day, picked days or every few days). Planned chores show up in the to-do list, and ticking one ticks the chore chart too. The chart starts fresh every Monday.
- Routine steps can have their own schedule (every day, picked days or every few days). Steps not due today are tucked under "Not today", and routine ticks clear each new day.
- Calendar link and calendar file include the new repeats (the link needs the 1.3 SQL in Supabase).

## 1.2.2 (Dec 16, 2026)
- Sign-in: "Got a password from Kofvi support?" for buyers who never receive the sign-in email (support sets the password, see README).

## 1.2.1 (Dec 16, 2026)
- Sign-in: two clear steps (email, then code). The code screen stays put if the iPad or phone reloads the page while you check your email.
- "Send a new code" and "Use a different email" buttons, and a countdown-style message when a new code can't be sent yet.
- Sign-in only: no What's new pop-up, since signed-in users see no change.

## 1.2 (Dec 9, 2026)
- Calendar sync: Google, Outlook and Apple Calendar events show inside the planner and refresh by themselves.
- Private calendar link: tasks, events, birthdays and bills show up in Google, Apple or Outlook Calendar.
- Small sync icon on events that came from another calendar.
- Phone: "use it like an app" bar with Add to Home Screen steps.

## 1.1 (Dec 8, 2026)
- Period tracker, Symptoms log, Workout log, Plants & pets.
- New look: Chambray.

## 1.0 (Nov 2026)
- First release.
