# Kofvi website + Content Planner

This repo serves two things on GitHub Pages:

- **kofvi.com** (root `index.html` + `assets/`): the Kofvi shop homepage. Buyers purchase on Etsy (kofvi.etsy.com).
- **kofvi.com/planner/** (`planner/index.html`): the "My planners" hub. It lists every web app planner, shows which ones the signed-in account has unlocked, and links to each demo.
- **kofvi.com/planner/social/** (`planner/social/`): the Kofvi Content Planner. Demo with no sign-in: `/planner/social/?demo`.

## Content Planner

A scrapbook-style social media planner that runs in the browser. Buyers sign in with an email link, and their plan and photos sync to their own private account on every device.

- **App:** `planner/social/index.html` (built) + `planner/config.js` (public Supabase settings, shared by every planner)
- **Source:** `app/src.html` and `app/assets.js`. After editing, run `python3 build.py` to rebuild `planner/social/index.html`.
- **Database:** `supabase/migrations/` (run the files in date order). Product id: `social-media-planner`.

## Safe sync between devices

Every planner saves to one `planners` row per account and product. A device only saves on top of the copy it last saw (`updated_at`); if another device saved in between, it fetches that copy, merges it with its own and saves again, so an older copy (an open laptop tab, a phone Home Screen app reopened later) can never overwrite newer work. Planners also check for other devices' changes when they come back on screen and every 30 seconds.

- ADHD (1.5), Life Atlas (1.13) and Book Tracker (1.1): shared engine `app/shared/ksafe.js` (three-way merge: lists merge item by item, a deletion never wipes an edit made elsewhere), added to each planner by its build script.
- Content Planner (1.2): per-item change stamps in `app/src.html`. The Wedding Edit (1.1): its own merge in `app/wedding/cloud.js`.

## One-time setup

1. **Database.** In Supabase, open **SQL Editor**, paste the whole migration file and press **Run** (skip this if the Supabase GitHub integration already applied it).
2. **Keys.** In Supabase, go to **Project Settings > API** and copy the **Project URL** and the **anon / publishable** key into `planner/config.js`. Never use the service_role or secret key.
3. **Sign-in links.** In Supabase, go to **Authentication > URL Configuration**:
   - Site URL: `https://kofvi.com/planner/`
   - Redirect URLs: add `https://kofvi.com/planner/**` (covers the hub and every planner).
4. **Hosting.** GitHub repo **Settings > Pages**: deploy from branch `main`, folder `/ (root)`.
5. **Custom domain.** The `CNAME` file sets `kofvi.com`. At Namecheap (Advanced DNS) delete the Shopify records (A `@` 23.227.38.65, CNAME `www` shops.myshopify.com) and add A `@` 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153 and CNAME `www` sarayoussry.github.io. In **Settings > Pages > Custom domain** type `kofvi.com`, then tick **Enforce HTTPS** once the check passes.

## Access codes

Each planner has its own access code (printed in its Etsy download PDF). A new buyer needs a code to create an account. A signed-in buyer can enter another planner's code to unlock that planner on the same account. Returning buyers only need their email.

In Supabase **SQL Editor**:

```sql
-- add a new code
insert into public.access_codes (code, product, note) values ('KOFVI-NEW-CODE', 'social-media-planner', 'Etsy PDF v2');
-- retire an old code (existing accounts keep working)
update public.access_codes set active = false where code = 'KOFVI-SOCIAL-2027';
```

## The Wedding Edit (kofvi.com/planner/wedding/)

- **Source:** `app/wedding/app.html` (the planner), `app/wedding/cloud.js` (account layer), `app/wedding/rsvp.html` (guest RSVP page). Run `python3 app/wedding/build_wedding.py` to rebuild `planner/wedding/`, `rsvp/index.html` and `404.html`.
- **Product id:** `wedding-planner`. Demo with no sign-in: `/planner/wedding/?demo`.
- **RSVP links:** `kofvi.com/rsvp/<names>-<code>` (404.html sends them to `/rsvp/`). Guests read the page and send replies through `rsvp_page()` and `rsvp_send()`; replies land in the couple's guest list. Database: `supabase/migrations/20261205190000_wedding_rsvp.sql`.
- **Shared plans (1.1):** the plan owner adds people in Setup › Share this plan (`plan_invite()`); they sign in at `/planner/wedding/?invite` with that email, no access code (`plan_join()`, `plan_members`). Everyone edits the owner's `planners` row. Saves only land on the version they started from (`updated_at`); otherwise the app fetches the newer copy, merges field by field and list item by item, and saves again. Shared plans check for others' changes every 5 seconds. Database: `supabase/migrations/20261221150000_wedding_shared_plans.sql`.
- **Several weddings (1.1, for wedding planners):** Setup › Your weddings › New wedding saves another plan as product `wedding-planner#<6 chars>` on the same account; each has its own sharing (`plan_members.product`) and RSVP page (`rsvp_pages.product`). Delete removes the plan, its members and its RSVP page.
- **Languages (1.2):** English, Ukrainian, French and Spanish. The app keeps writing English; `app/wedding/i18n.js` shows it in the chosen language (Setup › Language, the welcome card, the sign-in screen; saved in `localStorage` `kofvi-wed-lang`, or `?lang=uk|fr|es`). Words live in `app/wedding/i18n/*.tsv` (English, Ukrainian, French, Spanish; `{0}` = a number, date or amount, `{name}` = a named value, plural forms split by ‖; a 5th column `s` marks a starter text that a new plan starts with in its language). Dates, times (24h) and grouped amounts are shown the local way. The RSVP page has its own language (RSVP page › Language guests see, sent as `lang` in `rsvp_pages.data`); guests can switch it at the bottom of the form. New sentences in the code: wrap text with names in `KF('… {name} …',{name})`, then add the line to a `.tsv` and rebuild (the build checks every line has 3 translations with the same placeholders).
- **Changelog:**
  - 1.2 (2026-12-21): Ukrainian, French and Spanish (whole app, sign-in, sharing, starter lists and the guest RSVP page); RSVP page in the guests' own language; the chosen currency now shows on every amount (it always showed $), Ukrainian hryvnia added; phone fixes for timeline cards and long chips; What's new note.
  - 1.1 (2026-12-21): share a plan with a partner, wedding planner or family, each with their own sign-in; live updates; two people editing at once never lose changes; switch between your own and shared plans; wedding planners can run several weddings from one account; What's new note.
  - 1.0 (2026-12-05): launch.

## Support: let a buyer in without email (ADHD Life Planner)

For a buyer who never receives the sign-in email. In Supabase **SQL Editor**, change the email and pick a password, then press **Run**:

```sql
update auth.users set encrypted_password = crypt('Kofvi-Lisa-2027', gen_salt('bf')),
  email_confirmed_at = coalesce(email_confirmed_at, now())
where email = lower('buyer@example.com');
insert into public.user_products (user_id, product, code)
select id, 'adhd-planner', 'support' from auth.users where email = lower('buyer@example.com')
on conflict do nothing;
```

If it says **UPDATE 0**, the buyer has no account yet: go to **Authentication > Users > Add user > Create new user**, type the email and password, tick **Auto Confirm User**, then run only the `insert` part above.

The buyer opens kofvi.com/planner/adhd, taps **Got a password from Kofvi support?**, and types the email + password. Same on every device.
