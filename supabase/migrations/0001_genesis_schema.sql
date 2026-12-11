-- IXBAL AEGIS — MISSION 001 schema. Every user-owned table has RLS enabled and owner-scoped policies.
create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  lang text not null default 'es' check (lang in ('es','en')),
  created_at timestamptz not null default now()
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 300),
  mime_type text not null check (mime_type in ('application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','text/plain','image/jpeg','image/png')),
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index on public.documents(owner_id, created_at desc);

create table public.document_versions (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  version int not null check (version >= 1),
  kind text not null check (kind in ('original','corrected')),
  storage_path text not null,           -- private bucket 'documents'
  sha256 char(64) not null check (sha256 ~ '^[0-9a-f]{64}$'),
  size_bytes bigint not null check (size_bytes > 0),
  created_at timestamptz not null default now(),
  unique (document_id, version)
);

create table public.document_pages (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.document_versions(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  page_number int not null check (page_number >= 1),
  text_content text not null default '',
  ocr_used boolean not null default false,
  unique (version_id, page_number)
);

create table public.analyses (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.document_versions(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'queued' check (status in ('queued','running','completed','failed')),
  risk_index int check (risk_index between 0 and 100),
  methodology_version text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table public.agent_runs (
  id uuid primary key default gen_random_uuid(),
  analysis_id uuid not null references public.analyses(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  agent_id text not null,
  status text not null check (status in ('queued','running','completed','failed','skipped')),
  duration_ms int,
  confidence numeric(4,3) check (confidence between 0 and 1),
  error text,
  provider text,
  tokens_in int, tokens_out int
);

create table public.findings (
  id uuid primary key default gen_random_uuid(),
  analysis_id uuid not null references public.analyses(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  agent_run_id uuid references public.agent_runs(id) on delete set null,
  page_number int, char_start int, char_end int,
  original_excerpt text not null,
  explanation text not null,
  severity text not null check (severity in ('low','medium','high','critical')),
  confidence numeric(4,3) check (confidence between 0 and 1),
  verification_status text not null default 'NEEDS_REVIEW'
    check (verification_status in ('VERIFIED','NEEDS_REVIEW','UNSUPPORTED','CONFLICT','REJECTED')),
  requires_human_review boolean not null default true
);

create table public.evidence (
  id uuid primary key default gen_random_uuid(),
  finding_id uuid not null references public.findings(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  url text, title text, issuing_authority text, published_on date,
  excerpt text, location_in_source text,
  retrieved_at timestamptz not null default now(),
  verification_status text not null default 'NEEDS_REVIEW'
    check (verification_status in ('VERIFIED','NEEDS_REVIEW','UNSUPPORTED','CONFLICT','REJECTED'))
);

create table public.corrections (
  id uuid primary key default gen_random_uuid(),
  finding_id uuid not null references public.findings(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  proposed_text text not null,
  rationale text not null,
  substantive boolean not null default true,
  decision text not null default 'pending' check (decision in ('pending','accepted','rejected')),
  decided_at timestamptz
);

create table public.legal_deadlines (
  id uuid primary key default gen_random_uuid(),
  analysis_id uuid references public.analyses(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  label text not null,
  due_on date,
  provisional boolean not null default true,
  basis text
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  document_id uuid references public.documents(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

-- Audit/security trails: owners may read, only the service role writes (no client insert/update/delete).
create table public.audit_events (
  id bigint generated always as identity primary key,
  owner_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity text, entity_id uuid,
  meta jsonb not null default '{}'::jsonb,   -- must be redacted before insert
  created_at timestamptz not null default now()
);
create table public.security_events (
  id bigint generated always as identity primary key,
  owner_id uuid references auth.users(id) on delete set null,
  kind text not null,
  severity text not null check (severity in ('info','warning','critical')),
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index on public.document_versions(document_id);
create index on public.analyses(version_id);
create index on public.findings(analysis_id);
create index on public.evidence(finding_id);
create index on public.corrections(finding_id);
create index on public.messages(conversation_id);

-- ===== RLS =====
do $$
declare t text;
begin
  foreach t in array array['documents','document_versions','document_pages','analyses','agent_runs',
    'findings','evidence','corrections','legal_deadlines','conversations','messages']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "%1$s_owner_all" on public.%1$I for all to authenticated
                    using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()))', t);
  end loop;
end $$;

alter table public.profiles enable row level security;
create policy profiles_self on public.profiles for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

alter table public.audit_events enable row level security;
create policy audit_owner_read on public.audit_events for select to authenticated
  using (owner_id = (select auth.uid()));
alter table public.security_events enable row level security;
create policy security_owner_read on public.security_events for select to authenticated
  using (owner_id = (select auth.uid()));

-- Private storage bucket; objects live under "<owner_uuid>/...".
insert into storage.buckets (id, name, public) values ('documents','documents', false)
  on conflict (id) do update set public = false;
create policy documents_bucket_owner on storage.objects for all to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Auto-create profile on signup.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
