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

## Usage & bugs dashboard (kofvi.com/planner/stats/, owner only)

- Every planner page loads `/planner/config.js`, which loads `/planner/kofvi-usage.js`. It records that a signed-in buyer opened a planner today (with phone/tablet/computer and Home Screen yes/no), counts `?demo` views anonymously, and sends short JavaScript error messages (emails and long numbers removed). It never reads planner data.
- Database: `supabase/migrations/20261208040000_usage_dashboard.sql` (run after the ideas inbox SQL). Tables `usage_days`, `usage_demo_days`, `app_errors`; the page reads everything through `kofvi_dashboard()`, which only `kofvi_admins` can call and which returns counts only.
- A planner can report a problem it caught itself with `KofviUsage.report("Save failed: ...")`.
- After changing `kofvi-usage.js`, bump `?v=` in `config.js` (the ADHD planner's service worker caches it).
