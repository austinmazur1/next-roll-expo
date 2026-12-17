-- Sessions (training logs) and follow_ups (focus items for next time).
-- A focus item is open while completed_at is null; done once it has a date.

create type public.session_type as enum ('gi', 'no_gi', 'open_mat', 'drilling', 'competition');

-- ─── sessions ────────────────────────────────────────────────────────────────

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  -- Filled in from the caller's Clerk token; the app never sends it.
  -- Deleting a profile (account deletion) deletes its sessions.
  owner_id text not null default (auth.jwt() ->> 'sub')
    references public.profiles (id) on delete cascade,
  trained_on date not null,
  duration_minutes integer not null,
  type public.session_type not null,
  notes text,
  created_at timestamptz not null default now(),

  constraint sessions_duration_range check (duration_minutes between 30 and 360),
  -- The app stops at the user's local "today". The database runs in UTC and can't
  -- trust a client's date, so this backstop allows UTC today + 1 day: the smallest
  -- slack that never rejects a real same-day session in any time zone. It only
  -- gets looser as time passes, so existing rows always keep satisfying it.
  constraint sessions_trained_on_not_future check (trained_on <= current_date + 1),
  constraint sessions_notes_length check (notes is null or char_length(notes) <= 300)
);

-- History and "last 3 sessions" queries: a user's sessions, newest first.
create index sessions_owner_trained_on_idx on public.sessions (owner_id, trained_on desc);

alter table public.sessions enable row level security;

grant select, insert, update, delete on public.sessions to authenticated;

create policy "Users can read their own sessions"
  on public.sessions for select
  to authenticated
  using (owner_id = (select auth.jwt() ->> 'sub'));

create policy "Users can create their own sessions"
  on public.sessions for insert
  to authenticated
  with check (owner_id = (select auth.jwt() ->> 'sub'));

create policy "Users can update their own sessions"
  on public.sessions for update
  to authenticated
  using (owner_id = (select auth.jwt() ->> 'sub'))
  with check (owner_id = (select auth.jwt() ->> 'sub'));

create policy "Users can delete their own sessions"
  on public.sessions for delete
  to authenticated
  using (owner_id = (select auth.jwt() ->> 'sub'));

-- ─── follow_ups ──────────────────────────────────────────────────────────────

create table public.follow_ups (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null default (auth.jwt() ->> 'sub')
    references public.profiles (id) on delete cascade,
  -- null = quick add. Deleting the session keeps the item (it becomes a quick add),
  -- so open focus items are never lost with a deleted session.
  session_id uuid references public.sessions (id) on delete set null,
  body text not null,
  -- null = open, a timestamp = done.
  completed_at timestamptz,
  -- clock_timestamp() (not now()) so items saved in one transaction still get
  -- distinct, ordered times: the order they were added in the form.
  created_at timestamptz not null default clock_timestamp(),

  constraint follow_ups_body_length check (char_length(btrim(body)) between 1 and 200)
);

-- Home's "open focus items" list.
create index follow_ups_owner_open_idx on public.follow_ups (owner_id) where completed_at is null;
-- Session detail: a session's focus items (also speeds up ON DELETE SET NULL).
create index follow_ups_session_id_idx on public.follow_ups (session_id);

alter table public.follow_ups enable row level security;

grant select, insert, update, delete on public.follow_ups to authenticated;

create policy "Users can read their own focus items"
  on public.follow_ups for select
  to authenticated
  using (owner_id = (select auth.jwt() ->> 'sub'));

-- A focus item may only link to a session the same user owns.
-- (The subquery also runs under RLS, so other users' sessions are invisible to it.)
create policy "Users can create their own focus items"
  on public.follow_ups for insert
  to authenticated
  with check (
    owner_id = (select auth.jwt() ->> 'sub')
    and (
      session_id is null
      or exists (
        select 1 from public.sessions s
        where s.id = session_id and s.owner_id = (select auth.jwt() ->> 'sub')
      )
    )
  );

create policy "Users can update their own focus items"
  on public.follow_ups for update
  to authenticated
  using (owner_id = (select auth.jwt() ->> 'sub'))
  with check (
    owner_id = (select auth.jwt() ->> 'sub')
    and (
      session_id is null
      or exists (
        select 1 from public.sessions s
        where s.id = session_id and s.owner_id = (select auth.jwt() ->> 'sub')
      )
    )
  );

create policy "Users can delete their own focus items"
  on public.follow_ups for delete
  to authenticated
  using (owner_id = (select auth.jwt() ->> 'sub'));

-- ─── log_session ─────────────────────────────────────────────────────────────

-- Saves a session and its focus items in ONE transaction: if anything fails
-- (a rule, a policy, the network mid-call), nothing is saved.
-- SECURITY INVOKER: runs as the caller, so every insert is checked by RLS exactly
-- like a direct insert. Returns the new session's id.
create function public.log_session(
  p_trained_on date,
  p_duration_minutes integer,
  p_type public.session_type,
  p_notes text default null,
  p_focus_items text[] default '{}'
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_session_id uuid;
begin
  insert into public.sessions (trained_on, duration_minutes, type, notes)
  values (
    p_trained_on,
    p_duration_minutes,
    p_type,
    -- Blank notes are stored as null, so "no notes" has a single representation.
    nullif(btrim(p_notes), '')
  )
  returning id into v_session_id;

  -- One row per focus item, in the order they were sent.
  insert into public.follow_ups (session_id, body)
  select v_session_id, btrim(item.body)
  from unnest(coalesce(p_focus_items, '{}')) with ordinality as item (body, position)
  order by item.position;

  return v_session_id;
end;
$$;

revoke execute on function public.log_session from public, anon;
grant execute on function public.log_session to authenticated;
