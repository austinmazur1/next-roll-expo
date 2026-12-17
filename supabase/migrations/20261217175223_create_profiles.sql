-- Profiles: one row per Clerk user, created at the end of onboarding.
-- A user is "onboarded" exactly when their profile row exists.

create type public.belt_color as enum ('white', 'blue', 'purple', 'brown', 'black');

create table public.profiles (
  -- The Clerk user id (the `sub` claim of the Clerk session token).
  -- Filled in by the database from the caller's token; the app never sends it.
  id text primary key default (auth.jwt() ->> 'sub'),
  display_name text not null
    check (char_length(btrim(display_name)) between 1 and 50),
  belt_color public.belt_color not null,
  belt_stripes smallint not null default 0
    check (belt_stripes between 0 and 4),
  -- Date of the most recent promotion only (no history). Optional.
  promotion_date date,
  created_at timestamptz not null default now()
);

-- Row Level Security: every request is denied unless a policy allows it.
alter table public.profiles enable row level security;

grant select, insert, update, delete on public.profiles to authenticated;

-- Each user can only see and change their own profile row.
-- `(select auth.jwt() ->> 'sub')` is evaluated once per query instead of once per row.
create policy "Users can read their own profile"
  on public.profiles for select
  to authenticated
  using (id = (select auth.jwt() ->> 'sub'));

create policy "Users can create their own profile"
  on public.profiles for insert
  to authenticated
  with check (id = (select auth.jwt() ->> 'sub'));

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (id = (select auth.jwt() ->> 'sub'))
  with check (id = (select auth.jwt() ->> 'sub'));

create policy "Users can delete their own profile"
  on public.profiles for delete
  to authenticated
  using (id = (select auth.jwt() ->> 'sub'));
