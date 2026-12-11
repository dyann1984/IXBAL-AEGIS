-- IXBAL AEGIS - M006: persistence for normal (non-demo) users. Additive; apply AFTER 0001-0005.
-- One row per analysed document (analysis + review state snapshots as JSONB), original bytes in the private bucket
-- under "<owner_uuid>/<analysis_id>/original.bin". Accessed ONLY with the caller's own session (RLS); no service role.
create table public.user_analyses (
  id uuid primary key,
  owner_id uuid not null default (select auth.uid()) references auth.users(id) on delete cascade,
  document_name text not null check (char_length(document_name) between 1 and 200),
  sha256 char(64) not null check (sha256 ~ '^[0-9a-f]{64}$'),
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 26214400),
  storage_path text not null,
  analysis jsonb not null check (pg_column_size(analysis) < 3000000),
  state jsonb not null default '{"decisions":{},"versions":[]}'::jsonb check (pg_column_size(state) < 500000),
  created_at timestamptz not null default now(),
  unique (owner_id, sha256),
  check (storage_path like owner_id::text || '/%')
);
create index on public.user_analyses(owner_id, created_at desc);
alter table public.user_analyses enable row level security;
create policy user_analyses_owner on public.user_analyses for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy user_analyses_no_demo on public.user_analyses as restrictive for all to authenticated
  using (not public.is_demo_user()) with check (not public.is_demo_user());
grant select, insert, update, delete on public.user_analyses to authenticated;