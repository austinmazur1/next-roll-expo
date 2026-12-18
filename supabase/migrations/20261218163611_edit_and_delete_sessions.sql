-- Edit and delete a session together with its focus items, each in ONE transaction.
-- Both run as the caller (SECURITY INVOKER), so RLS checks every row they touch.

-- ─── update_session ──────────────────────────────────────────────────────────

-- p_focus_items is the COMPLETE list of the session's focus items after the edit:
--   [{ "id": uuid | null, "body": text, "completed": boolean }, ...]
-- - an item with an id that's in the list  -> kept: text updated; completed_at kept
--   if still done (original date), cleared if restored
-- - the session's items missing from the list -> deleted
-- - an item without an id -> inserted as a new, open item (in list order)
create function public.update_session(
  p_session_id uuid,
  p_trained_on date,
  p_duration_minutes integer,
  p_type public.session_type,
  p_notes text default null,
  p_focus_items jsonb default '[]'
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.sessions
  set trained_on = p_trained_on,
      duration_minutes = p_duration_minutes,
      type = p_type,
      notes = nullif(btrim(p_notes), '')
  where id = p_session_id;

  -- Not found also covers "someone else's session": RLS makes it invisible.
  if not found then
    raise exception 'Session not found' using errcode = 'P0002';
  end if;

  -- Every id sent must already be one of THIS session's items. Otherwise the call
  -- could rewrite (and pull into this session) items from a different session.
  if exists (
    select 1
    from jsonb_array_elements(coalesce(p_focus_items, '[]'::jsonb)) as e (value)
    where e.value ->> 'id' is not null
      and not exists (
        select 1 from public.follow_ups f
        where f.id = (e.value ->> 'id')::uuid and f.session_id = p_session_id
      )
  ) then
    raise exception 'Focus item does not belong to this session' using errcode = '22023';
  end if;

  -- One statement with data-modifying CTEs: delete, update and insert all apply to
  -- the same snapshot of the session's items. They never touch the same row.
  with items as (
    select
      (e.value ->> 'id')::uuid as id,
      btrim(e.value ->> 'body') as body,
      coalesce((e.value ->> 'completed')::boolean, false) as completed,
      e.position
    from jsonb_array_elements(coalesce(p_focus_items, '[]'::jsonb))
      with ordinality as e (value, position)
  ),
  removed as (
    delete from public.follow_ups f
    where f.session_id = p_session_id
      and not exists (select 1 from items i where i.id = f.id)
  ),
  kept as (
    update public.follow_ups f
    set body = i.body,
        completed_at = case when i.completed then coalesce(f.completed_at, now()) else null end
    from items i
    where f.id = i.id and f.session_id = p_session_id
  )
  insert into public.follow_ups (session_id, body)
  select p_session_id, i.body
  from items i
  where i.id is null
  order by i.position;
end;
$$;

revoke execute on function public.update_session from public, anon;
grant execute on function public.update_session to authenticated;

-- ─── delete_session ──────────────────────────────────────────────────────────

-- p_delete_focus_items = false: only the session is deleted; its focus items stay
--   as quick adds (follow_ups.session_id is ON DELETE SET NULL).
-- p_delete_focus_items = true: the session's focus items are deleted too.
create function public.delete_session(
  p_session_id uuid,
  p_delete_focus_items boolean default false
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if p_delete_focus_items then
    delete from public.follow_ups where session_id = p_session_id;
  end if;

  delete from public.sessions where id = p_session_id;

  -- Raising rolls back the focus item delete above as well.
  if not found then
    raise exception 'Session not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke execute on function public.delete_session from public, anon;
grant execute on function public.delete_session to authenticated;
