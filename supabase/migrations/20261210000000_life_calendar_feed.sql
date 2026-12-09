-- Life Atlas 2027: calendar sync (Dec 2026, version 1.2).
-- Bringing calendars IN already works: it uses calendar_fetch() from 20261209220000_calendar_sync.sql.
-- This adds the private calendar link OUT for Life Atlas: events and bill due dates, which Google Calendar,
-- Outlook and Apple Calendar can subscribe to:
--   <supabase url>/rest/v1/rpc/life_calendar_feed?t=<secret>&apikey=<publishable key>
-- It reuses the same secret per account (calendar_feeds, calendar_feed_link) and helpers (kofvi_ics_text, kofvi_ics_times).
-- Run once in Supabase > SQL Editor, after the calendar_sync migration. Safe to run again.

create or replace function public.life_calendar_feed(t text)
returns public."*/*"
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  d     jsonb;
  inc   jsonb;
  tz    text;
  L     text[] := array['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kofvi//Life Atlas 2027//EN', 'CALSCALE:GREGORIAN',
                        'METHOD:PUBLISH', 'X-WR-CALNAME:My Life Atlas', 'REFRESH-INTERVAL;VALUE=DURATION:PT1H',
                        'X-PUBLISHED-TTL:PT1H'];
  stamp text := 'DTSTAMP:' || to_char(now() at time zone 'UTC', 'YYYYMMDD"T"HH24MISS"Z"');
  it    jsonb;
  i     int := 0;
  day   date;
  ts    timestamp;
  te    timestamp;
  bday  int;
  oldest date := current_date - 60;
begin
  if length(coalesce(t, '')) >= 32 then
    select p.data into d
    from public.calendar_feeds f join public.planners p on p.user_id = f.user_id and p.product = 'life-atlas'
    where f.token = t;
  end if;

  if d is null then
    L := L || 'X-WR-CALDESC:This calendar link was turned off in the planner.'::text;
  else
    inc := coalesce(d -> 'cal' -> 'feed', '{}'::jsonb);
    tz  := d -> 'cal' ->> 'tz';
    if tz is not null and not exists (select 1 from pg_timezone_names where name = tz) then tz := null; end if;
    if tz is not null then L := L || ('X-WR-TIMEZONE:' || tz); end if;

    -- Events (Planning). Events brought in from another calendar (src) are not sent back out.
    if coalesce(inc ->> 'events', 'true') <> 'false' then
      for it in select * from jsonb_array_elements(case when jsonb_typeof(d -> 'events') = 'array' then d -> 'events' else '[]'::jsonb end) loop
        begin
          i := i + 1;
          continue when jsonb_typeof(it) <> 'object' or coalesce(it ->> 'd', '') = '' or it ? 'src';
          day := (it ->> 'd')::date;
          continue when day < oldest;
          if coalesce(it ->> 'ad', '') <> '' then
            L := L || array['BEGIN:VEVENT', 'UID:life-' || coalesce(it ->> 'id', i::text) || '@kofvi.com', stamp,
                            'SUMMARY:' || kofvi_ics_text(it ->> 't'),
                            'DTSTART;VALUE=DATE:' || to_char(day, 'YYYYMMDD'), 'DTEND;VALUE=DATE:' || to_char(day + 1, 'YYYYMMDD'), 'END:VEVENT'];
          else
            ts := day + (it ->> 's')::time;
            te := day + coalesce(nullif(it ->> 'e', '')::time, (it ->> 's')::time + interval '1 hour');
            if te <= ts then te := ts + interval '30 minutes'; end if;
            L := L || array['BEGIN:VEVENT', 'UID:life-' || coalesce(it ->> 'id', i::text) || '@kofvi.com', stamp,
                            'SUMMARY:' || kofvi_ics_text(it ->> 't')]
                   || kofvi_ics_times(ts, te, tz, false)
                   || case when coalesce(it ->> 'n', '') <> '' then array['LOCATION:' || kofvi_ics_text(it ->> 'n')] else array[]::text[] end
                   || 'END:VEVENT'::text;
          end if;
        exception when others then null;
        end;
      end loop;
    end if;

    -- Bills, every month on their due day
    if coalesce(inc ->> 'bills', 'true') <> 'false' then
      for it in select * from jsonb_array_elements(case when jsonb_typeof(d -> 'bills') = 'array' then d -> 'bills' else '[]'::jsonb end) loop
        begin
          bday := greatest(1, (it ->> 'day')::numeric::int);
          day := case when bday > 28 then (date_trunc('month', current_date) + interval '1 month - 1 day')::date
                      else make_date(extract(year from current_date)::int, extract(month from current_date)::int, bday) end;
          L := L || array['BEGIN:VEVENT', 'UID:lifebill-' || md5(coalesce(it ->> 'n', '')) || '@kofvi.com', stamp,
                          'SUMMARY:' || kofvi_ics_text('Pay ' || coalesce(nullif(it ->> 'n', ''), 'bill') ||
                              case when coalesce(it ->> 'a', '') ~ '^[0-9]+(\.[0-9]+)?$' and (it ->> 'a')::numeric > 0 then ' ($' || (it ->> 'a') || ')' else '' end),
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
    json_build_object('Content-Disposition', 'inline; filename="my-life-atlas.ics"'),
    json_build_object('Cache-Control', 'max-age=300'))::text, true);
  return convert_to(array_to_string(L, E'\r\n') || E'\r\n', 'UTF8');
end;
$$;
revoke all on function public.life_calendar_feed(text) from public;
grant execute on function public.life_calendar_feed(text) to anon, authenticated;
