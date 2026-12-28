# ADHD Life Planner: update history

Each update gets a version number. Add it here AND to `VERSIONS` in `app/adhd/whatsnew/whatsnew.js`
(newest first). People already using the planner then see a one-time "What's new" pop-up, and
Settings shows the current version.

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
