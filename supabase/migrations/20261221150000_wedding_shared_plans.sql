-- The Wedding Edit 1.1: shared plans, and several weddings per account (for wedding planners).
-- The plan owner invites people by email (a partner, a wedding planner, family). Each person signs in
-- with their own email on their own devices and edits the same plan. Invited people need no access code.
-- Run once in Supabase > SQL Editor, after 20261205190000_wedding_rsvp.sql. Safe to run again.

-- 1. Who can open whose plan. One row per invited email.
create table if not exists public.plan_members (
  owner       uuid not null references auth.users (id) on delete cascade,
  product     text not null,
  email       text not null check (email = lower(trim(email)) and email like '%_@_%'),
  name        text check (name is null or length(name) <= 80),
  owner_email text,
  member      uuid references auth.users (id) on delete cascade,
  invited_at  timestamptz not null default now(),
  joined_at   timestamptz,
  primary key (owner, product, email)
);
create index if not exists plan_members_member_idx on public.plan_members (member);
alter table public.plan_members enable row level security;

-- Is the signed-in person a joined member of this plan? (security definer: no policy loops)
create or replace function public.is_plan_member(p_owner uuid, p_product text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.plan_members
                 where owner = p_owner and product = p_product and member = auth.uid());
$$;
revoke all on function public.is_plan_member(uuid, text) from public;
grant execute on function public.is_plan_member(uuid, text) to authenticated;

-- The owner and everyone on a plan can see who is on it. Owners remove people; people can leave.
-- Adding people and joining only happen through plan_invite() and plan_join() below.
drop policy if exists "Plan members: read"   on public.plan_members;
drop policy if exists "Plan members: remove" on public.plan_members;
create policy "Plan members: read" on public.plan_members for select to authenticated
  using (owner = auth.uid() or member = auth.uid() or public.is_plan_member(owner, product));
create policy "Plan members: remove" on public.plan_members for delete to authenticated
  using (owner = auth.uid() or member = auth.uid());

-- 2. Invite someone to my plan. Returns ok | self | exists | limit | denied | bad-email.
create or replace function public.plan_invite(p_product text, p_email text, p_name text default null)
returns text language plpgsql security definer set search_path = public as $$
declare v_email text := lower(trim(coalesce(p_email, '')));
        v_me text := lower(coalesce(auth.jwt() ->> 'email', ''));
begin
  if auth.uid() is null then return 'denied'; end if;
  if not exists (select 1 from public.user_products where user_id = auth.uid() and product = split_part(p_product, '#', 1)) then return 'denied'; end if;
  if not exists (select 1 from public.planners where user_id = auth.uid() and product = p_product) then return 'denied'; end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v_email) > 254 then return 'bad-email'; end if;
  if v_email = v_me then return 'self'; end if;
  if exists (select 1 from public.plan_members where owner = auth.uid() and product = p_product and email = v_email) then return 'exists'; end if;
  if (select count(*) from public.plan_members where owner = auth.uid() and product = p_product) >= 10 then return 'limit'; end if;
  insert into public.plan_members (owner, product, email, name, owner_email, member, joined_at)
  select auth.uid(), p_product, v_email, nullif(left(trim(coalesce(p_name, '')), 80), ''), v_me, u.id, case when u.id is null then null else now() end
  from (select 1) x left join auth.users u on lower(u.email) = v_email;
  return 'ok';
end $$;
revoke all on function public.plan_invite(text, text, text) from public;
grant execute on function public.plan_invite(text, text, text) to authenticated;

-- 3. Signed-in person joins every plan their email was invited to. Returns how many plans they joined just now.
create or replace function public.plan_join()
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if auth.uid() is null then return 0; end if;
  update public.plan_members set member = auth.uid(), joined_at = now()
  where email = lower(coalesce(auth.jwt() ->> 'email', '')) and member is null;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.plan_join() from public;
grant execute on function public.plan_join() to authenticated;

-- 4. Members read and save the shared plan (never create or delete it).
drop policy if exists "Members read shared planner"   on public.planners;
drop policy if exists "Members update shared planner" on public.planners;
create policy "Members read shared planner" on public.planners for select to authenticated
  using (public.is_plan_member(user_id, product));
create policy "Members update shared planner" on public.planners for update to authenticated
  using (public.is_plan_member(user_id, product)) with check (public.is_plan_member(user_id, product));

-- 5. Each RSVP page belongs to one wedding. Members keep it up to date and see that wedding's replies.
alter table public.rsvp_pages add column if not exists product text not null default 'wedding-planner';
drop policy if exists "RSVP pages: members"          on public.rsvp_pages;
drop policy if exists "RSVP replies: members read"   on public.rsvp_replies;
drop policy if exists "RSVP replies: members delete" on public.rsvp_replies;
create policy "RSVP pages: members" on public.rsvp_pages for all to authenticated
  using (public.is_plan_member(owner, product)) with check (public.is_plan_member(owner, product));
create policy "RSVP replies: members read" on public.rsvp_replies for select to authenticated
  using (exists (select 1 from public.rsvp_pages p where p.code = rsvp_replies.code and public.is_plan_member(p.owner, p.product)));
create policy "RSVP replies: members delete" on public.rsvp_replies for delete to authenticated
  using (exists (select 1 from public.rsvp_pages p where p.code = rsvp_replies.code and public.is_plan_member(p.owner, p.product)));

-- 5b. Wedding planners: more weddings on one account. Extra weddings are saved as product 'wedding-planner#<id>'
--     and need The Wedding Edit unlocked on the account. (The first wedding keeps using 'wedding-planner'.)
drop policy if exists "Create extra wedding plan" on public.planners;
drop policy if exists "Update extra wedding plan" on public.planners;
create policy "Create extra wedding plan" on public.planners for insert to authenticated
  with check (auth.uid() = user_id and product ~ '^wedding-planner#[a-z0-9]{6}$'
              and exists (select 1 from public.user_products up where up.user_id = auth.uid() and up.product = 'wedding-planner'));
create policy "Update extra wedding plan" on public.planners for update to authenticated
  using (auth.uid() = user_id and product ~ '^wedding-planner#[a-z0-9]{6}$')
  with check (auth.uid() = user_id and product ~ '^wedding-planner#[a-z0-9]{6}$'
              and exists (select 1 from public.user_products up where up.user_id = auth.uid() and up.product = 'wedding-planner'));

-- 6. Invited people can create an account without an access code (only with the exact invited email).
create or replace function public.enforce_access_code()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.plan_members where email = lower(trim(coalesce(new.email, ''))) and member is null) then
    return new;
  end if;
  if not exists (
    select 1 from public.access_codes
    where upper(code) = upper(trim(coalesce(new.raw_user_meta_data ->> 'access_code', '')))
      and active
  ) then
    raise exception 'A valid access code is needed to create a planner account';
  end if;
  return new;
end;
$$;
