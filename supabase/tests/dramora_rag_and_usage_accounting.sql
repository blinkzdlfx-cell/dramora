-- Rollback-only verification for provider budgets and hybrid RAG schema.
begin;

do $$
declare
  v_request_id uuid := gen_random_uuid();
  v_user_id uuid := gen_random_uuid();
  v_allowed boolean;
  v_events integer;
begin
  if not exists (select 1 from pg_extension where extname = 'vector') then
    raise exception 'pgvector extension is not installed';
  end if;
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'dramora_knowledge_chunks'
      and column_name = 'embedding'
  ) then
    raise exception 'knowledge embedding column is missing';
  end if;
  if has_table_privilege('authenticated', 'public.dramora_knowledge_chunks', 'SELECT')
     or has_table_privilege('anon', 'public.dramora_knowledge_chunks', 'SELECT') then
    raise exception 'knowledge chunks must not be exposed to browser roles';
  end if;
  if not exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname = 'dramora_ai_provider_consents' and c.relrowsecurity
  ) then
    raise exception 'Google provider consent table must have RLS enabled';
  end if;
  if not exists (
    select 1 from private.dramora_ai_provider_budgets
    where provider = 'cloudflare_workers_ai'
      and daily_budget_units = 10000 and safety_reserve_units = 1000 and enabled
  ) then
    raise exception 'Cloudflare free-tier budget and reserve are not configured';
  end if;

  perform set_config('request.jwt.claim.role', 'service_role', true);
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  select public.reserve_dramora_ai_usage(
    v_user_id, 'cloudflare_workers_ai', '@cf/google/gemma-4-26b-a4b-it',
    v_request_id, 100
  ) into v_allowed;
  if v_allowed is distinct from true then
    raise exception 'Cloudflare usage reservation should be accepted';
  end if;

  perform public.finalize_dramora_ai_usage(
    v_request_id, 'test', 100, 25, 60, 60, false, 'complete'
  );
  select count(*) into v_events
  from private.dramora_ai_usage_events where request_id = v_request_id;
  if v_events <> 1 then raise exception 'Usage event was not recorded exactly once'; end if;
end;
$$;

rollback;
