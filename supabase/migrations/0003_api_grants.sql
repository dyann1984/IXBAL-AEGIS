-- This project does not auto-grant table privileges to API roles: grant explicitly (RLS still filters every row).
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.documents, public.document_versions, public.document_pages, public.analyses,
  public.agent_runs, public.findings, public.evidence, public.corrections, public.legal_deadlines,
  public.conversations, public.messages, public.demo_review_state to authenticated;
grant select on public.profiles, public.ai_usage, public.audit_events, public.security_events to authenticated;
grant update (display_name, lang) on public.profiles to authenticated; -- is_demo can never be changed by a user