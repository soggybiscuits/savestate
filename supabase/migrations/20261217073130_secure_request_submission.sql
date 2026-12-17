-- Requests must pass the rate-limited function. Direct client writes are denied.
begin;
revoke insert (release_id, title, description) on public.requests from authenticated;
drop policy requests_insert on public.requests;

create function savestate_private.create_request(
  p_title text, p_description text, p_release_id uuid
) returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_id uuid;
begin
  if v_user is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_title is null or char_length(btrim(p_title)) not between 1 and 160
     or (p_description is not null and char_length(p_description) > 4000) then
    raise exception 'Invalid request' using errcode = '22023';
  end if;
  -- Serialize submissions per user to prevent concurrent limit bypass.
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));
  if (select count(*) from public.requests
      where requester_id = v_user and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Request rate limit exceeded' using errcode = 'P0001';
  end if;
  insert into public.requests (requester_id, title, description, release_id)
    values (v_user, btrim(p_title), p_description, p_release_id)
    returning id into v_id;
  return v_id;
end;
$$;
revoke all on function savestate_private.create_request(text, text, uuid) from public, anon, authenticated;
grant usage on schema savestate_private to authenticated;
grant execute on function savestate_private.create_request(text, text, uuid) to authenticated;

create function public.create_request(p_title text, p_description text, p_release_id uuid default null)
returns uuid language sql security invoker set search_path = ''
as $$ select savestate_private.create_request(p_title, p_description, p_release_id) $$;
revoke all on function public.create_request(text, text, uuid) from public, anon, authenticated;
grant execute on function public.create_request(text, text, uuid) to authenticated;
commit;
