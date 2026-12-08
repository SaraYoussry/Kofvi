-- Kofvi ideas inbox (kofvi.com/planner/ideas/): lets the shop owner read and sort feature_requests.
-- Run once in Supabase > SQL Editor, AFTER 20261208030000_feature_requests.sql.

-- 1. Status + private note on each idea.
alter table public.feature_requests add column if not exists status text not null default 'new'
  check (status in ('new','planned','done','not now'));
alter table public.feature_requests add column if not exists note text;

-- 2. Who may open the inbox. Add yourself with the separate line Claude gave you (it is not in this file,
--    so your email never goes into the public repository).
create table if not exists public.kofvi_admins (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.kofvi_admins enable row level security;   -- no policies: the app can't read or change it

create or replace function public.is_kofvi_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.kofvi_admins where user_id = auth.uid())
$$;
revoke all on function public.is_kofvi_admin() from public;
grant execute on function public.is_kofvi_admin() to authenticated;

-- 3. Only admins can read, sort and delete ideas. Buyers can still only add.
drop policy if exists "Feature requests: admin reads" on public.feature_requests;
drop policy if exists "Feature requests: admin updates" on public.feature_requests;
drop policy if exists "Feature requests: admin deletes" on public.feature_requests;
create policy "Feature requests: admin reads" on public.feature_requests for select to authenticated using (public.is_kofvi_admin());
create policy "Feature requests: admin updates" on public.feature_requests for update to authenticated using (public.is_kofvi_admin()) with check (public.is_kofvi_admin());
create policy "Feature requests: admin deletes" on public.feature_requests for delete to authenticated using (public.is_kofvi_admin());
grant select, update, delete on public.feature_requests to authenticated;
