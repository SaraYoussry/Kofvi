-- Kofvi usage + bug dashboard (kofvi.com/planner/stats/).
-- Run once in Supabase > SQL Editor, AFTER 20261208032000_ideas_inbox.sql (it uses kofvi_admins + is_kofvi_admin()).
--
-- Privacy: this only records THAT a planner was opened (one row per buyer, planner and day, with an open count
-- and phone/tablet/computer), plus short JavaScript error messages. It never reads or stores what buyers write
-- in their planners. Nobody can read these tables from the app except through kofvi_dashboard(), which only
-- admins can call and which returns counts, never emails or ids.

-- 1. Opens: one row per buyer, planner and day.
create table if not exists public.usage_days (
  user_id   uuid not null references auth.users(id) on delete cascade,
  product   text not null check (length(product) between 1 and 40),
  day       date not null default (now() at time zone 'utc')::date,
  opens     int  not null default 1,
  device    text check (device in ('phone','tablet','computer')),
  installed boolean not null default false,          -- opened as a Home Screen app
  primary key (user_id, product, day)
);
create index if not exists usage_days_day_idx on public.usage_days (day, product);
alter table public.usage_days enable row level security;   -- no policies: only the functions below touch it

-- 2. Demo opens (?demo links from Etsy), anonymous: just a count per planner and day.
create table if not exists public.usage_demo_days (
  product text not null check (length(product) between 1 and 40),
  day     date not null default (now() at time zone 'utc')::date,
  opens   int  not null default 1,
  primary key (product, day)
);
alter table public.usage_demo_days enable row level security;

-- 3. JavaScript errors, grouped: the same error on the same day is one row with a count.
create table if not exists public.app_errors (
  id         bigint generated always as identity primary key,
  product    text not null check (length(product) between 1 and 40),
  day        date not null default (now() at time zone 'utc')::date,
  message    text not null,
  source     text not null default '',
  device     text,
  hits       int  not null default 1,
  first_seen timestamptz not null default now(),
  last_seen  timestamptz not null default now(),
  fixed      boolean not null default false,
  unique (product, day, message, source)
);
create index if not exists app_errors_day_idx on public.app_errors (day desc);
alter table public.app_errors enable row level security;

-- Which accounts hit an error (only so the dashboard can say "3 buyers"; never shown).
create table if not exists public.app_error_users (
  error_id bigint not null references public.app_errors(id) on delete cascade,
  user_id  uuid   not null references auth.users(id) on delete cascade,
  primary key (error_id, user_id)
);
alter table public.app_error_users enable row level security;

-- Admins can read errors and tick "fixed".
drop policy if exists "App errors: admin reads" on public.app_errors;
drop policy if exists "App errors: admin updates" on public.app_errors;
create policy "App errors: admin reads" on public.app_errors for select to authenticated using (public.is_kofvi_admin());
create policy "App errors: admin updates" on public.app_errors for update to authenticated using (public.is_kofvi_admin()) with check (public.is_kofvi_admin());
grant select, update on public.app_errors to authenticated;

-- 4. Called by the planners when a signed-in buyer opens one.
create or replace function public.log_planner_open(p_product text, p_device text default null, p_installed boolean default false)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or p_product !~ '^[a-z0-9-]{2,40}$' then return; end if;
  insert into public.usage_days (user_id, product, device, installed)
  values (auth.uid(), p_product, case when p_device in ('phone','tablet','computer') then p_device end, coalesce(p_installed,false))
  on conflict (user_id, product, day) do update
    set opens = least(usage_days.opens + 1, 500),
        device = coalesce(excluded.device, usage_days.device),
        installed = usage_days.installed or excluded.installed;
end $$;
revoke all on function public.log_planner_open(text,text,boolean) from public;
grant execute on function public.log_planner_open(text,text,boolean) to authenticated;

-- 5. Called by the demo pages (no sign-in).
create or replace function public.log_demo_open(p_product text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_product not in ('adhd-planner','life-atlas','wedding-planner','social-media-planner','book-tracker') then return; end if;
  insert into public.usage_demo_days (product) values (p_product)
  on conflict (product, day) do update set opens = least(usage_demo_days.opens + 1, 1000000);
end $$;
revoke all on function public.log_demo_open(text) from public;
grant execute on function public.log_demo_open(text) to anon, authenticated;

-- 6. Called by the planners when a JavaScript error happens (signed in or demo).
create or replace function public.log_app_error(p_product text, p_message text, p_source text default '', p_device text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_id bigint; v_day date := (now() at time zone 'utc')::date;
begin
  if p_product !~ '^[a-z0-9-]{2,40}$' or coalesce(btrim(p_message),'') = '' then return; end if;
  -- flood guard: at most 300 different errors a day
  if (select count(*) from public.app_errors where day = v_day) >= 300 then return; end if;
  insert into public.app_errors (product, message, source, device)
  values (p_product, left(btrim(p_message), 300), left(coalesce(p_source,''), 200),
          case when p_device in ('phone','tablet','computer') then p_device end)
  on conflict (product, day, message, source) do update
    set hits = least(app_errors.hits + 1, 100000), last_seen = now()
  returning id into v_id;
  if auth.uid() is not null and v_id is not null then
    insert into public.app_error_users (error_id, user_id) values (v_id, auth.uid()) on conflict do nothing;
  end if;
  -- housekeeping now and then: errors older than 90 days, opens older than 400 days
  if random() < 0.02 then
    delete from public.app_errors where day < v_day - 90;
    delete from public.usage_days where day < v_day - 400;
    delete from public.usage_demo_days where day < v_day - 400;
  end if;
end $$;
revoke all on function public.log_app_error(text,text,text,text) from public;
grant execute on function public.log_app_error(text,text,text,text) to anon, authenticated;

-- 7. Everything the dashboard shows, as counts. Admins only. Your own (admin) accounts are left out.
create or replace function public.kofvi_dashboard(p_days int default 30)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare d0 date := (now() at time zone 'utc')::date; n int := greatest(7, least(coalesce(p_days,30), 180)); out jsonb;
begin
  if not public.is_kofvi_admin() then raise exception 'not allowed'; end if;
  with
  buyers as (select up.* from public.user_products up where up.user_id not in (select user_id from public.kofvi_admins)),
  ud as (select u.* from public.usage_days u where u.user_id not in (select user_id from public.kofvi_admins)),
  pl as (select p.user_id, p.product, p.updated_at from public.planners p where p.user_id not in (select user_id from public.kofvi_admins)),
  prods as (select product from buyers union select product from ud union select product from pl
            union select product from public.usage_demo_days),
  per as (
    select pr.product,
      (select count(*) from buyers b where b.product = pr.product) as buyers,
      (select count(*) from buyers b where b.product = pr.product and b.granted_at > now() - interval '7 days') as new_7d,
      (select count(*) from buyers b where b.product = pr.product and b.granted_at > now() - interval '30 days') as new_30d,
      (select count(distinct user_id) from ud where ud.product = pr.product and ud.day = d0) as active_today,
      (select count(distinct user_id) from ud where ud.product = pr.product and ud.day > d0 - 7) as active_7d,
      (select count(distinct user_id) from ud where ud.product = pr.product and ud.day > d0 - 30) as active_30d,
      (select coalesce(sum(opens),0) from ud where ud.product = pr.product and ud.day > d0 - 7) as opens_7d,
      (select coalesce(sum(opens),0) from ud where ud.product = pr.product and ud.day > d0 - 30) as opens_30d,
      (select count(*) from pl where pl.product = pr.product and pl.updated_at > now() - interval '7 days') as saved_7d,
      (select count(*) from pl where pl.product = pr.product and pl.updated_at > now() - interval '30 days') as saved_30d,
      (select count(*) from buyers b where b.product = pr.product
         and not exists (select 1 from pl where pl.user_id = b.user_id and pl.product = b.product)) as never_saved,
      (select max(pl.updated_at) from pl where pl.product = pr.product) as last_save,
      (select max(ud.day) from ud where ud.product = pr.product) as last_open,
      (select count(distinct user_id) from ud where ud.product = pr.product and ud.installed and ud.day > d0 - 30) as installed_30d,
      (select jsonb_object_agg(dv, c) from (select coalesce(device,'unknown') dv, count(distinct user_id) c from ud
         where ud.product = pr.product and ud.day > d0 - 30 group by 1) x) as devices_30d,
      (select coalesce(sum(opens),0) from public.usage_demo_days dd where dd.product = pr.product and dd.day > d0 - 7) as demo_7d,
      (select coalesce(sum(opens),0) from public.usage_demo_days dd where dd.product = pr.product and dd.day > d0 - 30) as demo_30d,
      (select coalesce(sum(hits),0) from public.app_errors e where e.product = pr.product and e.day > d0 - 7 and not e.fixed) as errors_7d,
      (select jsonb_agg(jsonb_build_object('day', g.day::date, 'active', coalesce(a.active,0), 'opens', coalesce(a.opens,0)) order by g.day)
         from generate_series(d0 - (n - 1), d0, interval '1 day') as g(day)
         left join (select day, count(distinct user_id) active, sum(opens) opens from ud where ud.product = pr.product group by day) a
           on a.day = g.day::date) as daily
    from prods pr
  )
  select jsonb_build_object(
    'today', d0,
    'days', n,
    'tracking_since', (select min(day) from public.usage_days),
    'products', coalesce((select jsonb_agg(to_jsonb(per) order by per.buyers desc, per.product) from per), '[]'::jsonb),
    'all_daily', (select jsonb_agg(jsonb_build_object('day', g.day::date, 'active', coalesce(a.active,0)) order by g.day)
         from generate_series(d0 - (n - 1), d0, interval '1 day') as g(day)
         left join (select day, count(distinct user_id) active from ud group by day) a on a.day = g.day::date),
    'active_7d_all', (select count(distinct user_id) from ud where day > d0 - 7),
    'active_30d_all', (select count(distinct user_id) from ud where day > d0 - 30),
    'buyers_all', (select count(distinct user_id) from buyers),
    'errors', coalesce((select jsonb_agg(e order by e.last_seen desc) from (
         select ae.product, ae.message, ae.source, bool_and(ae.fixed) as fixed, array_agg(ae.id) as ids,
                sum(ae.hits) as hits, max(ae.last_seen) as last_seen, min(ae.first_seen) as first_seen,
                (select count(distinct eu.user_id) from public.app_error_users eu where eu.error_id = any(array_agg(ae.id))) as buyers,
                (select jsonb_object_agg(dv, c) from (select coalesce(a2.device,'unknown') dv, sum(a2.hits) c from public.app_errors a2
                   where a2.product = ae.product and a2.message = ae.message and a2.source = ae.source and a2.day > d0 - 14 group by 1) x) as devices
         from public.app_errors ae where ae.day > d0 - 14
         group by ae.product, ae.message, ae.source
         order by max(ae.last_seen) desc limit 100) e), '[]'::jsonb)
  ) into out;
  return out;
end $$;
revoke all on function public.kofvi_dashboard(int) from public;
grant execute on function public.kofvi_dashboard(int) to authenticated;
