-- IXBAL AEGIS — 0005 hardening (renumbered from the infra branch's 0002; apply AFTER 0001-0004). Additive, non-destructive.
-- Findings addressed: missing explicit grants, TRUNCATE/etc. default grants, cross-owner FK injection,
-- executable SECURITY DEFINER functions, unrestricted bucket, unindexed FKs / RLS owner columns.

-- 1) Explicit privileges (default ACLs for postgres-created tables do NOT grant DML to API roles).
revoke all on all tables in schema public from anon, authenticated;
grant select, insert, update, delete on
  public.profiles, public.documents, public.document_versions, public.document_pages, public.analyses,
  public.agent_runs, public.findings, public.evidence, public.corrections, public.legal_deadlines,
  public.conversations, public.messages
  to authenticated;
grant select on public.audit_events, public.security_events to authenticated;
-- Re-apply the grants from 0002_demo_jury / 0003 that the blanket REVOKE above removes (merge fix, M005):
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.demo_review_state to authenticated;
grant select on public.ai_usage to authenticated;
grant select on public.profiles to authenticated;
revoke insert, delete on public.profiles from authenticated;
revoke update on public.profiles from authenticated;
grant update (display_name, lang) on public.profiles to authenticated; -- is_demo can never be changed by a user
grant all on all tables in schema public to service_role;

-- 2) SECURITY DEFINER functions must not be callable through /rest/v1/rpc.
--    handle_new_user() is invoked only by the auth.users trigger; rls_auto_enable() only by event trigger ensure_rls.
--    Both return trigger/event_trigger, so direct calls are impossible anyway; revoking is safe.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.profiles_guard() from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_proc where proname='rls_auto_enable' and pronamespace='public'::regnamespace) then
    execute 'revoke execute on function public.rls_auto_enable() from public, anon, authenticated';
  end if;
end $$;

-- 3) Cross-owner integrity: a child row may only reference a parent with the SAME owner_id
--    (FK checks bypass RLS, so without this a user could attach rows to / collide with another user's records).
alter table public.documents          add constraint documents_id_owner_uq          unique (id, owner_id);
alter table public.document_versions  add constraint document_versions_id_owner_uq  unique (id, owner_id);
alter table public.analyses           add constraint analyses_id_owner_uq           unique (id, owner_id);
alter table public.findings           add constraint findings_id_owner_uq           unique (id, owner_id);
alter table public.conversations      add constraint conversations_id_owner_uq      unique (id, owner_id);

alter table public.document_versions add constraint document_versions_doc_owner_fk
  foreign key (document_id, owner_id) references public.documents(id, owner_id) on delete cascade;
alter table public.document_pages add constraint document_pages_ver_owner_fk
  foreign key (version_id, owner_id) references public.document_versions(id, owner_id) on delete cascade;
alter table public.analyses add constraint analyses_ver_owner_fk
  foreign key (version_id, owner_id) references public.document_versions(id, owner_id) on delete cascade;
alter table public.agent_runs add constraint agent_runs_analysis_owner_fk
  foreign key (analysis_id, owner_id) references public.analyses(id, owner_id) on delete cascade;
alter table public.findings add constraint findings_analysis_owner_fk
  foreign key (analysis_id, owner_id) references public.analyses(id, owner_id) on delete cascade;
alter table public.evidence add constraint evidence_finding_owner_fk
  foreign key (finding_id, owner_id) references public.findings(id, owner_id) on delete cascade;
alter table public.corrections add constraint corrections_finding_owner_fk
  foreign key (finding_id, owner_id) references public.findings(id, owner_id) on delete cascade;
alter table public.messages add constraint messages_conv_owner_fk
  foreign key (conversation_id, owner_id) references public.conversations(id, owner_id) on delete cascade;

-- 4) Private bucket limits (mirrors documents.mime_type check).
update storage.buckets set
  public = false,
  file_size_limit = 26214400,  -- 25 MiB
  allowed_mime_types = array['application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain','image/jpeg','image/png']
where id = 'documents';

-- 5) Indexes for RLS owner predicates and unindexed foreign keys.
create index on public.document_versions(owner_id);
create index on public.document_pages(owner_id);
create index on public.analyses(owner_id);
create index on public.agent_runs(owner_id);
create index on public.agent_runs(analysis_id);
create index on public.findings(owner_id);
create index on public.findings(agent_run_id);
create index on public.evidence(owner_id);
create index on public.corrections(owner_id);
create index on public.legal_deadlines(owner_id);
create index on public.legal_deadlines(analysis_id);
create index on public.conversations(owner_id);
create index on public.conversations(document_id);
create index on public.messages(owner_id);
create index on public.audit_events(owner_id);
create index on public.security_events(owner_id);
