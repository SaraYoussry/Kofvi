-- Feature ideas sent from inside the Kofvi planners ("Suggest a feature").
-- Run once in Supabase > SQL Editor. Read the ideas in Table Editor > feature_requests.
-- Signed-in buyers can only ADD an idea; nobody can read others' ideas from the app.

create table if not exists public.feature_requests (
  id bigint generated always as identity primary key,
  product text not null check (length(product) between 1 and 60),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  email text,
  message text not null check (length(btrim(message)) between 3 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists feature_requests_created_idx on public.feature_requests (created_at desc);
alter table public.feature_requests enable row level security;

drop policy if exists "Feature requests: add own" on public.feature_requests;
create policy "Feature requests: add own" on public.feature_requests for insert to authenticated
  with check (user_id = auth.uid());

grant insert on public.feature_requests to authenticated;
