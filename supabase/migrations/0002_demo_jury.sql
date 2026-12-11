-- IXBAL AEGIS - P7 Jury experience. Demo account safeguards. No real data; the demo cases are synthetic and live in code.
alter table public.profiles add column is_demo boolean not null default false;

create function public.is_demo_user() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select is_demo from public.profiles where id = (select auth.uid())), false)
$$;
revoke all on function public.is_demo_user() from public, anon;
grant execute on function public.is_demo_user() to authenticated;

-- A user can never promote/demote itself or delete its own profile (is_demo is only set by the service role / migrations).
create function public.profiles_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    if old.is_demo then raise exception 'demo profile is protected'; end if;
    return old;
  end if;
  if new.is_demo is distinct from old.is_demo and (select auth.uid()) is not null then
    raise exception 'is_demo is read-only';
  end if;
  return new;
end $$;
create trigger profiles_guard_trg before update or delete on public.profiles
  for each row execute function public.profiles_guard();

-- Demo users cannot persist anything in the document tables (base demo data is immutable; uploads are disabled).
do $$
declare t text;
begin
  foreach t in array array['documents','document_versions','document_pages','analyses','agent_runs',
    'findings','evidence','corrections','legal_deadlines','conversations','messages']
  loop
    execute format('create policy "%1$s_no_demo_write" on public.%1$I as restrictive for all to authenticated
                    using (not public.is_demo_user()) with check (not public.is_demo_user())', t);
  end loop;
end $$;
-- ...and cannot touch storage.
create policy documents_bucket_no_demo on storage.objects as restrictive for all to authenticated
  using (not public.is_demo_user()) with check (not public.is_demo_user());

-- Mutable per-user layer of the demo: review decisions only (small, resettable).
create table public.demo_review_state (
  owner_id uuid not null references auth.users(id) on delete cascade,
  case_id text not null check (case_id ~ '^[a-z0-9-]{3,40}$'),
  state jsonb not null default '{}'::jsonb check (pg_column_size(state) < 30000),
  updated_at timestamptz not null default now(),
  primary key (owner_id, case_id)
);
alter table public.demo_review_state enable row level security;
create policy demo_state_owner on public.demo_review_state for all to authenticated
  using (owner_id = (select auth.uid()) and public.is_demo_user())
  with check (owner_id = (select auth.uid()) and public.is_demo_user());

-- Persistent, multi-instance AI quota. Only the SECURITY DEFINER function writes.
create table public.ai_usage (
  owner_id uuid not null references auth.users(id) on delete cascade,
  day date not null default (now() at time zone 'utc')::date,
  calls int not null default 0,
  primary key (owner_id, day)
);
alter table public.ai_usage enable row level security;
create policy ai_usage_owner_read on public.ai_usage for select to authenticated
  using (owner_id = (select auth.uid()));

-- Returns remaining calls after consuming one, or -1 when the daily limit is exhausted. The limit is decided here, never by the caller.
create function public.consume_ai_quota() returns int
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  lim int;
  n int;
begin
  if uid is null then return -1; end if;
  lim := case when public.is_demo_user() then 20 else 200 end;
  insert into public.ai_usage (owner_id, day, calls) values (uid, (now() at time zone 'utc')::date, 1)
    on conflict (owner_id, day) do update set calls = public.ai_usage.calls + 1
    where public.ai_usage.calls < lim
    returning calls into n;
  if n is null then return -1; end if;
  return lim - n;
end $$;
revoke all on function public.consume_ai_quota() from public, anon;
grant execute on function public.consume_ai_quota() to authenticated;