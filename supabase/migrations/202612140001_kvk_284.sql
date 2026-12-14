-- Only a project administrator can grant or revoke editor access.
create table public.kvk_editors (
 user_id uuid primary key references auth.users(id) on delete cascade,
 kingdom integer not null default 284 check (kingdom = 284)
);
create table public.kvk_plans (
 kingdom integer primary key check (kingdom = 284),
 revision integer not null default 0,
 plan jsonb,
 constraint kvk_valid_plan check (plan is null or (
   plan #> '{agreement,home}' = '284'::jsonb
   and plan -> 'version' = '1'::jsonb
   and jsonb_array_length(plan -> 'cells') = 1225
   and octet_length(plan::text) <= 2000000
 ) is true)
);
insert into public.kvk_plans(kingdom) values (284);
alter table public.kvk_editors enable row level security;
alter table public.kvk_plans enable row level security;
revoke all on public.kvk_editors, public.kvk_plans from public, anon, authenticated;
grant select on public.kvk_editors, public.kvk_plans to authenticated;
grant update(plan, revision) on public.kvk_plans to authenticated;
create policy own_grant on public.kvk_editors for select to authenticated
 using (user_id = (select auth.uid()));
create policy read_284 on public.kvk_plans for select to authenticated
 using (kingdom = 284 and (select auth.jwt() ->> 'is_anonymous') is distinct from 'true');
create policy edit_284 on public.kvk_plans for update to authenticated
 using (kingdom = 284 and exists (select 1 from public.kvk_editors where user_id = (select auth.uid())))
 with check (kingdom = 284 and plan is not null and exists (select 1 from public.kvk_editors where user_id = (select auth.uid())));
