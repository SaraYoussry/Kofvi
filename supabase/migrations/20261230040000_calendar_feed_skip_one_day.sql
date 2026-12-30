-- ADHD planner 1.5.2 (Dec 30, 2026): a repeat skipped or moved for one day in the planner (task.skip = list of dates)
-- is left out of the private calendar link too (EXDATE). Same feed as 20261228030000 plus the EXDATE lines.
-- Run once in Supabase > SQL Editor. Safe to run again.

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
  sk    text;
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
                  when 'every' then 'FREQ=DAILY;INTERVAL=' || greatest(2, least(365, coalesce(round(nullif(it ->> 'n', '')::numeric)::int, 3)))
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
          if rr is not null and jsonb_typeof(it -> 'skip') = 'array' then
            for sk in select jsonb_array_elements_text(it -> 'skip') loop
              continue when sk !~ '^\d{4}-\d{2}-\d{2}$';
              if hrs is null then
                ev := ev || ('EXDATE;VALUE=DATE:' || replace(sk, '-', ''));
              else
                ev := ev || ((case when tz is not null then 'EXDATE;TZID=' || tz || ':' else 'EXDATE:' end)
                             || to_char(sk::date + make_interval(mins => round(hrs * 60)::int), 'YYYYMMDD"T"HH24MISS'));
              end if;
            end loop;
          end if;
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
