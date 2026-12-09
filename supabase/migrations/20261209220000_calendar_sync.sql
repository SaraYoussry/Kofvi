-- ADHD Life Planner: calendar sync (Dec 2026).
-- 1. calendar_fetch(): the buyer pastes a calendar link (Google "secret address in iCal format", iCloud public calendar
--    link, Outlook published ICS link). Browsers can't read other sites' calendar files, so the database reads the link
--    and hands the calendar text to the planner, which shows the events and refreshes them every time it opens.
-- 2. calendar_feed(): a private calendar link of the buyer's own planner (tasks, events, birthdays, bills) that
--    Google Calendar, Outlook and Apple Calendar can subscribe to:
--    <supabase url>/rest/v1/rpc/calendar_feed?t=<secret>&apikey=<publishable key>
-- Run once in Supabase > SQL Editor. Safe to run again.

-- The http extension lets the database fetch a calendar link.
create extension if not exists http with schema extensions;

-- Secret link per account. No policies on purpose: the browser never reads this table directly.
create table if not exists public.calendar_feeds (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  token      text not null unique,
  created_at timestamptz not null default now()
);
alter table public.calendar_feeds enable row level security;

-- Returns the signed-in buyer's secret link token. p_new = true makes a new one (the old link stops working).
create or replace function public.calendar_feed_link(p_new boolean default false)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  tok text;
begin
  if uid is null then
    raise exception 'Sign in first';
  end if;
  select token into tok from public.calendar_feeds where user_id = uid;
  if tok is null or p_new then
    tok := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
    insert into public.calendar_feeds (user_id, token) values (uid, tok)
    on conflict (user_id) do update set token = excluded.token, created_at = now();
  end if;
  return tok;
end;
$$;
revoke all on function public.calendar_feed_link(boolean) from public;
grant execute on function public.calendar_feed_link(boolean) to authenticated;

-- PostgREST "any media type" handler: lets calendar_feed() answer calendar apps, whatever Accept header they send,
-- with a real text/calendar file instead of JSON.
do $$
begin
  if not exists (select 1 from pg_type where typname = '*/*' and typnamespace = 'public'::regnamespace) then
    create domain public."*/*" as bytea;
  end if;
end;
$$;

create or replace function public.kofvi_ics_text(p text)
returns text language sql immutable as $$
  select left(replace(replace(replace(replace(replace(coalesce(p, ''), '\', '\\'), ';', '\;'), ',', '\,'), E'\r', ''), E'\n', '\n'), 250);
$$;

-- One timed event's DTSTART/DTEND lines. Repeating ones keep the buyer's time zone (so daylight saving is right),
-- one-off ones are written in UTC, which every calendar app reads the same way.
create or replace function public.kofvi_ics_times(p_start timestamp, p_end timestamp, p_tz text, p_repeat boolean)
returns text[] language sql immutable as $$
  select case
    when p_tz is not null and p_repeat then
      array['DTSTART;TZID=' || p_tz || ':' || to_char(p_start, 'YYYYMMDD"T"HH24MISS'),
            'DTEND;TZID='   || p_tz || ':' || to_char(p_end,   'YYYYMMDD"T"HH24MISS')]
    when p_tz is not null then
      array['DTSTART:' || to_char((p_start at time zone p_tz) at time zone 'UTC', 'YYYYMMDD"T"HH24MISS"Z"'),
            'DTEND:'   || to_char((p_end   at time zone p_tz) at time zone 'UTC', 'YYYYMMDD"T"HH24MISS"Z"')]
    else
      array['DTSTART:' || to_char(p_start, 'YYYYMMDD"T"HH24MISS'), 'DTEND:' || to_char(p_end, 'YYYYMMDD"T"HH24MISS')]
  end;
$$;

-- The feed itself. Anyone holding the secret link can read it (that's how calendar subscriptions work).
create or replace function public.calendar_feed(t text)
returns public."*/*"
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  uid   uuid;
  d     jsonb;
  inc   jsonb;
  tz    text;
  cur   text;
  L     text[] := array['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kofvi//ADHD Life Planner//EN', 'CALSCALE:GREGORIAN',
                        'METHOD:PUBLISH', 'X-WR-CALNAME:My Life Planner', 'REFRESH-INTERVAL;VALUE=DURATION:PT1H',
                        'X-PUBLISHED-TTL:PT1H'];
  ev    text[];
  stamp text := 'DTSTAMP:' || to_char(now() at time zone 'UTC', 'YYYYMMDD"T"HH24MISS"Z"');
  it    jsonb;
  i     int := 0;
  day   date;
  hrs   numeric;
  hre   numeric;
  rec   text;
  rr    text;
  ts    timestamp;
  wd    text[] := array['SU','MO','TU','WE','TH','FR','SA'];
  bday  int;
  oldest date := current_date - 60;
begin
  if length(coalesce(t, '')) >= 32 then
    select p.data into d
    from public.calendar_feeds f join public.planners p on p.user_id = f.user_id and p.product = 'adhd-planner'
    where f.token = t;
  end if;

  if d is null then
    L := L || 'X-WR-CALDESC:This calendar link was turned off in the planner.'::text;
  else
    inc := coalesce(d -> 'x' -> 'cal' -> 'feed', '{}'::jsonb);
    tz  := d -> 'x' -> 'cal' ->> 'tz';
    if tz is not null and not exists (select 1 from pg_timezone_names where name = tz) then tz := null; end if;
    cur := coalesce(d ->> 'cur', '$');
    if tz is not null then L := L || ('X-WR-TIMEZONE:' || tz); end if;

    -- Tasks with a date (one-time tasks that are done are left out). Tasks with a time are timed events.
    if coalesce(inc ->> 'tasks', 'true') <> 'false' then
      for it in select * from jsonb_array_elements(case when jsonb_typeof(d -> 'tasks') = 'array' then d -> 'tasks' else '[]'::jsonb end) loop
        begin
          i := i + 1;
          continue when jsonb_typeof(it) <> 'object' or coalesce(it ->> 'date', '') = '' or it ? 'src';
          rec := coalesce(it ->> 'rec', 'none');
          day := (it ->> 'date')::date;
          continue when rec = 'none' and (coalesce(it ->> 'done', 'false') = 'true' or day < oldest);
          rr := case rec
                  when 'daily' then 'FREQ=DAILY'
                  when 'weekdays' then 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR'
                  when 'weekly' then 'FREQ=WEEKLY'
                  when 'biweekly' then 'FREQ=WEEKLY;INTERVAL=2'
                  when 'monthly' then 'FREQ=MONTHLY'
                  when 'days' then (select 'FREQ=WEEKLY;BYDAY=' || string_agg(wd[x::int + 1], ',')
                                    from unnest(string_to_array(coalesce(it ->> 'days', ''), ',')) x where x ~ '^[0-6]$')
                  else null end;
          continue when rec <> 'none' and rr is null;
          ev := array['BEGIN:VEVENT', 'UID:task-' || coalesce(it ->> 'id', i::text) || '@kofvi.com', stamp,
                     'SUMMARY:' || kofvi_ics_text(it ->> 't')];
          hrs := nullif(it ->> 'at', '')::numeric;
          if hrs is null then
            ev := ev || array['DTSTART;VALUE=DATE:' || to_char(day, 'YYYYMMDD'), 'DTEND;VALUE=DATE:' || to_char(day + 1, 'YYYYMMDD'), 'TRANSP:TRANSPARENT'];
          else
            ts := day + make_interval(mins => round(hrs * 60)::int);
            ev := ev || kofvi_ics_times(ts, ts + make_interval(mins => greatest(15, coalesce(nullif(it ->> 'min', '')::numeric, 15))::int), tz, rr is not null);
          end if;
          if rr is not null then ev := ev || ('RRULE:' || rr); end if;
          L := L || ev || 'END:VEVENT'::text;
        exception when others then null;
        end;
      end loop;
    end if;

    if coalesce(inc ->> 'events', 'true') <> 'false' then
      -- Calendar events (Plan page). Events brought in from another calendar (src) are not sent back out.
      i := 0;
      for it in select * from jsonb_array_elements(case when jsonb_typeof(d -> 'x' -> 'blocks') = 'array' then d -> 'x' -> 'blocks' else '[]'::jsonb end) loop
        begin
          i := i + 1;
          continue when jsonb_typeof(it) <> 'object' or coalesce(it ->> 'd', '') = '' or it ? 'src';
          day := (it ->> 'd')::date;
          continue when day < oldest;
          hrs := (it ->> 's')::numeric;
          hre := greatest(hrs + 0.25, coalesce(nullif(it ->> 'e', '')::numeric, hrs + 1));
          ev := array['BEGIN:VEVENT', 'UID:event-' || md5(coalesce(it ->> 't', '') || (it ->> 'd') || i::text) || '@kofvi.com', stamp,
                     'SUMMARY:' || kofvi_ics_text(it ->> 't')]
               || kofvi_ics_times(day + make_interval(mins => round(hrs * 60)::int), day + make_interval(mins => round(hre * 60)::int), tz, false);
          L := L || ev || 'END:VEVENT'::text;
        exception when others then null;
        end;
      end loop;

      -- Hosting events (People > Events), all day
      for it in select * from jsonb_array_elements(case when jsonb_typeof(d -> 'x' -> 'events') = 'array' then d -> 'x' -> 'events' else '[]'::jsonb end) loop
        begin
          day := (it ->> 'date')::date;
          continue when day is null or day < oldest;
          L := L || array['BEGIN:VEVENT', 'UID:host-' || md5(coalesce(it ->> 'n', '') || (it ->> 'date')) || '@kofvi.com', stamp,
                          'SUMMARY:' || kofvi_ics_text(it ->> 'n'),
                          'DTSTART;VALUE=DATE:' || to_char(day, 'YYYYMMDD'), 'DTEND;VALUE=DATE:' || to_char(day + 1, 'YYYYMMDD'), 'END:VEVENT'];
        exception when others then null;
        end;
      end loop;
    end if;

    -- Birthdays and special dates, every year
    if coalesce(inc ->> 'dates', 'true') <> 'false' then
      for it in select * from jsonb_array_elements(case when jsonb_typeof(d -> 'x' -> 'dates') = 'array' then d -> 'x' -> 'dates' else '[]'::jsonb end) loop
        begin
          day := (it ->> 'date')::date;
          continue when day is null;
          L := L || array['BEGIN:VEVENT', 'UID:date-' || md5(coalesce(it ->> 'n', '') || coalesce(it ->> 'kind', '') || (it ->> 'date')) || '@kofvi.com', stamp,
                          'SUMMARY:' || kofvi_ics_text(coalesce(it ->> 'n', '') || case when coalesce(it ->> 'kind', '') <> '' then ': ' || (it ->> 'kind') else '' end),
                          'DTSTART;VALUE=DATE:' || to_char(day, 'YYYYMMDD'), 'DTEND;VALUE=DATE:' || to_char(day + 1, 'YYYYMMDD'),
                          'RRULE:FREQ=YEARLY', 'TRANSP:TRANSPARENT', 'END:VEVENT'];
        exception when others then null;
        end;
      end loop;
    end if;

    -- Bills, every month on their due day
    if coalesce(inc ->> 'bills', 'true') <> 'false' then
      for it in select * from jsonb_array_elements(case when jsonb_typeof(d -> 'bills') = 'array' then d -> 'bills' else '[]'::jsonb end) loop
        begin
          bday := greatest(1, (it ->> 'day')::numeric::int);
          -- a due day after the 28th means "the last day of the month" in calendars, so short months still get it
          day := case when bday > 28 then (date_trunc('month', current_date) + interval '1 month - 1 day')::date
                      else make_date(extract(year from current_date)::int, extract(month from current_date)::int, bday) end;
          L := L || array['BEGIN:VEVENT', 'UID:bill-' || md5(coalesce(it ->> 'n', '')) || '@kofvi.com', stamp,
                          'SUMMARY:' || kofvi_ics_text('Pay ' || coalesce(nullif(it ->> 'n', ''), 'bill') ||
                              case when coalesce(it ->> 'amt', '') ~ '^[0-9]+(\.[0-9]+)?$' and (it ->> 'amt')::numeric > 0 then ' (' || cur || (it ->> 'amt') || ')' else '' end),
                          'DTSTART;VALUE=DATE:' || to_char(day, 'YYYYMMDD'), 'DTEND;VALUE=DATE:' || to_char(day + 1, 'YYYYMMDD'),
                          'RRULE:FREQ=MONTHLY;BYMONTHDAY=' || case when bday > 28 then '-1' else bday::text end, 'TRANSP:TRANSPARENT', 'END:VEVENT'];
        exception when others then null;
        end;
      end loop;
    end if;
  end if;

  L := L || 'END:VCALENDAR'::text;
  perform set_config('response.headers', json_build_array(
    json_build_object('Content-Type', 'text/calendar; charset=utf-8'),
    json_build_object('Content-Disposition', 'inline; filename="my-life-planner.ics"'),
    json_build_object('Cache-Control', 'max-age=300'))::text, true);
  return convert_to(array_to_string(L, E'\r\n') || E'\r\n', 'UTF8');
end;
$$;
revoke all on function public.calendar_feed(text) from public;
grant execute on function public.calendar_feed(text) to anon, authenticated;

-- Reads a calendar link for a signed-in buyer and returns the calendar text. Only calendar files come back.
create or replace function public.calendar_fetch(p_url text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  u    text := trim(coalesce(p_url, ''));
  host text;
  r    record;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  u := regexp_replace(u, '^webcals?://', 'https://', 'i');
  if u !~* '^https://[^/\s]+(/\S*)?$' or length(u) > 2000 then raise exception 'That does not look like a calendar link'; end if;
  host := lower(substring(u from '^https://([^/:?#]+)'));
  if host !~ '\.[a-z]{2,}$' or host ~ '^[0-9.]+$' or host ~ '(^|\.)(localhost|local|internal|supabase\.co|supabase\.com)$' or u ~ '^https://[^/]*@' then
    raise exception 'That link can''t be used';
  end if;
  perform http_set_curlopt('CURLOPT_TIMEOUT', '7');
  select * into r from http_get(u);
  if r.status <> 200 then raise exception 'The calendar answered with error %', r.status; end if;
  if length(r.content) > 5000000 then raise exception 'That calendar is too big to bring in'; end if;
  if position('BEGIN:VCALENDAR' in upper(left(ltrim(r.content, E'﻿ \r\n\t'), 200))) = 0 then
    raise exception 'That link is not a calendar file';
  end if;
  return r.content;
end;
$$;
revoke all on function public.calendar_fetch(text) from public;
grant execute on function public.calendar_fetch(text) to authenticated;
