-- Readers have no grant. Keep kvk_editors compatible with the deployed v1 client.
alter table public.kvk_editors add column role text not null default 'editor'
  check (role in ('editor','admin'));

create schema kvk_private;
revoke all on schema kvk_private from public, anon, authenticated;
grant usage on schema kvk_private to authenticated;

create function kvk_private.require_admin() returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if not exists (
    select 1 from public.kvk_editors e join auth.users u on u.id=e.user_id
    where e.kingdom=284 and e.role='admin' and e.user_id=auth.uid()
      and u.email_confirmed_at is not null and u.deleted_at is null and not u.is_anonymous
  ) then
    raise exception 'Access denied' using errcode='42501';
  end if;
end;
$$;

create function kvk_private.accounts_284()
returns table(user_id uuid, email text, confirmed boolean, role text)
language plpgsql security definer set search_path = '' as $$
begin
  perform kvk_private.require_admin();
  return query
    select u.id, u.email::text, u.email_confirmed_at is not null, coalesce(e.role,'viewer')
    from auth.users u left join public.kvk_editors e on e.user_id=u.id and e.kingdom=284
    where u.deleted_at is null and not u.is_anonymous and u.email is not null
    order by lower(u.email), u.id;
end;
$$;

create function kvk_private.set_role_284(target uuid, expected_role text, new_role text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  -- Serialize grants before checking authority, including concurrent demotions.
  perform pg_catalog.pg_advisory_xact_lock(284, 1);
  perform kvk_private.require_admin();
  if target = auth.uid() or new_role is null or new_role not in ('viewer','editor','admin') then
    raise exception 'Invalid role change' using errcode='42501';
  end if;
  if not exists (select 1 from auth.users u where u.id=target and u.email_confirmed_at is not null
       and u.deleted_at is null and not u.is_anonymous) then
    raise exception 'Confirmed account required' using errcode='22023';
  end if;
  if expected_role is distinct from coalesce((select role from public.kvk_editors where user_id=target),'viewer') then
    raise exception 'Role changed' using errcode='40001';
  end if;
  if new_role='viewer' then
    delete from public.kvk_editors where user_id=target;
  else
    insert into public.kvk_editors(user_id,role) values(target,new_role)
      on conflict (user_id) do update set role=excluded.role;
  end if;
end;
$$;

create function public.kvk_accounts_284()
returns table(user_id uuid, email text, confirmed boolean, role text)
language sql security invoker set search_path = '' as $$
  select * from kvk_private.accounts_284();
$$;
create function public.kvk_set_role_284(target uuid, expected_role text, new_role text)
returns void language sql security invoker set search_path = '' as $$
  select kvk_private.set_role_284(target,expected_role,new_role);
$$;

revoke execute on all functions in schema kvk_private from public, anon, authenticated;
revoke execute on function public.kvk_accounts_284(), public.kvk_set_role_284(uuid,text,text) from public, anon, authenticated;
grant execute on function kvk_private.accounts_284(), kvk_private.set_role_284(uuid,text,text),
  public.kvk_accounts_284(), public.kvk_set_role_284(uuid,text,text) to authenticated;
