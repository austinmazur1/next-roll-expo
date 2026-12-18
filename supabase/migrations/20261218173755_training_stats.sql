-- Home's progress numbers, counted where the data lives so the app never has to
-- download every session.
--
-- p_today is the user's LOCAL date (the database runs in UTC), so "this week" and
-- "this month" match the user's calendar. Weeks run Monday to Sunday.
--
-- streak_weeks: consecutive weeks with at least one session, counting back from
-- this week. If this week has no session yet, counting starts from last week, so a
-- streak isn't "broken" on a Monday morning before you've trained.
--
-- sessions_since_promotion is null when the profile has no promotion date.

create function public.training_stats(p_today date)
returns table (
  sessions_this_week integer,
  streak_weeks integer,
  minutes_this_month integer,
  sessions_since_promotion integer,
  total_sessions integer
)
language sql
stable
security invoker
set search_path = ''
as $$
  with mine as (
    -- RLS already limits this to the caller's rows; the filter makes it explicit.
    select s.trained_on, s.duration_minutes
    from public.sessions s
    where s.owner_id = (select auth.jwt() ->> 'sub')
  ),
  bounds as (
    select
      date_trunc('week', p_today)::date as week_start,
      date_trunc('month', p_today)::date as month_start
  ),
  trained_weeks as (
    select distinct date_trunc('week', m.trained_on)::date as week_start
    from mine m
  ),
  anchor as (
    -- This week if it already has a session, otherwise last week.
    select case
      when exists (select 1 from trained_weeks w, bounds b where w.week_start = b.week_start)
        then b.week_start
      else b.week_start - 7
    end as week_start
    from bounds b
  ),
  counted_back as (
    -- Walking back from the anchor, the streak lasts while the Nth trained week is
    -- exactly N weeks back (no gap yet).
    select
      (a.week_start - w.week_start) / 7 as weeks_back,
      row_number() over (order by w.week_start desc) - 1 as position
    from trained_weeks w, anchor a
    where w.week_start <= a.week_start
  )
  select
    (select count(*)::integer from mine m, bounds b where m.trained_on >= b.week_start),
    (select count(*)::integer from counted_back c where c.weeks_back = c.position),
    (select coalesce(sum(m.duration_minutes), 0)::integer from mine m, bounds b
      where m.trained_on >= b.month_start),
    case
      when p.promotion_date is null then null
      else (select count(*)::integer from mine m where m.trained_on >= p.promotion_date)
    end,
    (select count(*)::integer from mine)
  from (select 1) as one_row
  left join public.profiles p on p.id = (select auth.jwt() ->> 'sub');
$$;

revoke execute on function public.training_stats(date) from public, anon;
grant execute on function public.training_stats(date) to authenticated;
