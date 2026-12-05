-- The Wedding Edit (kofvi.com/planner/wedding/): guest RSVP pages and replies.
-- Run once in Supabase > SQL Editor. The plan itself uses the existing planners table (product 'wedding-planner').

-- 1. One public RSVP page per couple. Only the couple can create or change it.
create table if not exists public.rsvp_pages (
  code text primary key check (code ~ '^[a-z0-9]{5}$'),
  owner uuid not null references auth.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.rsvp_pages enable row level security;
drop policy if exists "RSVP pages: own" on public.rsvp_pages;
create policy "RSVP pages: own" on public.rsvp_pages for all to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());

-- 2. Replies from guests. Guests never read this table; only the couple can read and delete their own replies.
create table if not exists public.rsvp_replies (
  id bigint generated always as identity primary key,
  code text not null references public.rsvp_pages(code) on delete cascade,
  owner uuid not null references auth.users(id) on delete cascade,
  reply jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists rsvp_replies_owner_idx on public.rsvp_replies (owner, id);
alter table public.rsvp_replies enable row level security;
drop policy if exists "RSVP replies: owner reads" on public.rsvp_replies;
drop policy if exists "RSVP replies: owner deletes" on public.rsvp_replies;
create policy "RSVP replies: owner reads" on public.rsvp_replies for select to authenticated using (owner = auth.uid());
create policy "RSVP replies: owner deletes" on public.rsvp_replies for delete to authenticated using (owner = auth.uid());

-- 3. What guests can do (no sign-in): read one page by its code, and send one reply to it.
create or replace function public.rsvp_page(p_code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select data from public.rsvp_pages where code = lower(p_code)
$$;

create or replace function public.rsvp_send(p_code text, p_reply jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
declare o uuid; n int;
begin
  if p_reply is null or jsonb_typeof(p_reply) <> 'object' or length(p_reply::text) > 6000 then return false; end if;
  select owner into o from public.rsvp_pages where code = lower(p_code);
  if o is null then return false; end if;
  select count(*) into n from public.rsvp_replies where code = lower(p_code);
  if n >= 3000 then return false; end if;
  insert into public.rsvp_replies (code, owner, reply) values (lower(p_code), o, p_reply);
  return true;
end $$;

revoke all on function public.rsvp_page(text) from public;
revoke all on function public.rsvp_send(text, jsonb) from public;
grant execute on function public.rsvp_page(text) to anon, authenticated;
grant execute on function public.rsvp_send(text, jsonb) to anon, authenticated;

-- 4. The Etsy access code is added separately (not stored in this public repo):
-- insert into public.access_codes (code, product, note) values ('KOFVI-WED-....', 'wedding-planner', 'The Wedding Edit Etsy PDF');
