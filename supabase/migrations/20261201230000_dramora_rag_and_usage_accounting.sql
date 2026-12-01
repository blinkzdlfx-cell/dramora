-- Dramora's multi-provider usage accounting and hybrid RAG foundation.
-- Explicit, auditable consent before private content is sent to Google Free-tier APIs.
create table if not exists public.dramora_ai_provider_consents (
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('google_gemini')),
  purpose text not null check (purpose in ('generation', 'embeddings')),
  policy_version text not null,
  consented_at timestamptz not null default now(),
  withdrawn_at timestamptz,
  primary key (user_id, provider, purpose, policy_version),
  check (withdrawn_at is null or withdrawn_at >= consented_at)
);

alter table public.dramora_ai_provider_consents enable row level security;
revoke all on table public.dramora_ai_provider_consents from public, anon;
grant select, insert, update on table public.dramora_ai_provider_consents to authenticated;
drop policy if exists dramora_ai_provider_consents_select_own on public.dramora_ai_provider_consents;
create policy dramora_ai_provider_consents_select_own
  on public.dramora_ai_provider_consents for select to authenticated
  using (auth.uid() = user_id);
drop policy if exists dramora_ai_provider_consents_insert_own on public.dramora_ai_provider_consents;
create policy dramora_ai_provider_consents_insert_own
  on public.dramora_ai_provider_consents for insert to authenticated
  with check (auth.uid() = user_id and withdrawn_at is null);
drop policy if exists dramora_ai_provider_consents_update_own on public.dramora_ai_provider_consents;
create policy dramora_ai_provider_consents_update_own
  on public.dramora_ai_provider_consents for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Provider budgets are configurable; provider quotas remain authoritative.
create schema if not exists extensions;
create extension if not exists vector with schema extensions;

create table if not exists private.dramora_ai_provider_budgets (
  provider text primary key check (provider in ('cloudflare_workers_ai', 'google_gemini', 'groqcloud')),
  budget_unit text not null check (budget_unit in ('neurons', 'tokens')),
  daily_budget_units numeric(20,4),
  safety_reserve_units numeric(20,4) not null default 0 check (safety_reserve_units >= 0),
  per_user_daily_budget_units numeric(20,4),
  provider_rpm_limit integer,
  per_user_rpm_limit integer,
  enabled boolean not null default false,
  notes text not null default '',
  updated_at timestamptz not null default now(),
  check (daily_budget_units is null or daily_budget_units >= 0),
  check (per_user_daily_budget_units is null or per_user_daily_budget_units >= 0),
  check (provider_rpm_limit is null or provider_rpm_limit > 0),
  check (per_user_rpm_limit is null or per_user_rpm_limit > 0),
  check (not enabled or daily_budget_units is not null),
  check (daily_budget_units is null or safety_reserve_units <= daily_budget_units)
);

insert into private.dramora_ai_provider_budgets
  (provider, budget_unit, daily_budget_units, safety_reserve_units, per_user_daily_budget_units,
   provider_rpm_limit, per_user_rpm_limit, enabled, notes)
values
  ('cloudflare_workers_ai', 'neurons', 10000, 1000, null, null, 10, true,
   'Workers AI Free published allowance; Dramora reserves 1,000 Neurons. Reconfirm account-level usage and plan before enabling AI.'),
  ('google_gemini', 'tokens', null, 0, null, null, null, false,
   'Disabled until the exact Gemini model quota is confirmed in the Google AI Studio project and the user accepts Google Free-tier data handling.'),
  ('groqcloud', 'tokens', null, 0, null, null, null, false,
   'Disabled until the exact organisation-level free limits are confirmed in the Groq dashboard.')
on conflict (provider) do nothing;

create table if not exists private.dramora_ai_usage_reservations (
  request_id uuid primary key,
  user_id uuid not null,
  provider text not null references private.dramora_ai_provider_budgets(provider),
  model text not null,
  estimated_units numeric(20,4) not null check (estimated_units > 0),
  budget_unit text not null check (budget_unit in ('neurons', 'tokens')),
  status text not null default 'reserved'
    check (status in ('reserved', 'completed', 'released', 'unknown')),
  created_at timestamptz not null default now(),
  finalized_at timestamptz
);

create index if not exists dramora_ai_usage_reservations_provider_created_idx
  on private.dramora_ai_usage_reservations (provider, created_at desc);
create index if not exists dramora_ai_usage_reservations_user_created_idx
  on private.dramora_ai_usage_reservations (user_id, provider, created_at desc);

create table if not exists private.dramora_ai_usage_events (
  id bigint generated always as identity primary key,
  request_id uuid not null unique references private.dramora_ai_usage_reservations(request_id),
  user_id uuid not null,
  provider text not null,
  model text not null,
  task_type text not null,
  input_tokens bigint,
  output_tokens bigint,
  total_tokens bigint,
  neurons numeric(20,4),
  budget_units numeric(20,4) not null check (budget_units >= 0),
  budget_unit text not null check (budget_unit in ('neurons', 'tokens')),
  usage_is_estimated boolean not null default false,
  request_status text not null check (request_status in ('complete', 'failed', 'interrupted', 'unknown')),
  created_at timestamptz not null default now()
);

create index if not exists dramora_ai_usage_events_provider_created_idx
  on private.dramora_ai_usage_events (provider, created_at desc);
create index if not exists dramora_ai_usage_events_user_provider_created_idx
  on private.dramora_ai_usage_events (user_id, provider, created_at desc);

alter table private.dramora_ai_provider_budgets enable row level security;
alter table private.dramora_ai_usage_reservations enable row level security;
alter table private.dramora_ai_usage_events enable row level security;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role;
revoke all on table private.dramora_ai_provider_budgets,
  private.dramora_ai_usage_reservations, private.dramora_ai_usage_events
  from public, anon, authenticated;
grant all on table private.dramora_ai_provider_budgets,
  private.dramora_ai_usage_reservations, private.dramora_ai_usage_events
  to service_role;
grant usage, select on sequence private.dramora_ai_usage_events_id_seq to service_role;

create or replace function public.reserve_dramora_ai_usage(
  p_user_id uuid,
  p_provider text,
  p_model text,
  p_request_id uuid,
  p_estimated_units numeric
)
returns boolean
language plpgsql
security definer
set search_path = public, private, extensions, pg_catalog, auth
as $$
declare
  v_budget private.dramora_ai_provider_budgets%rowtype;
  v_now timestamptz := pg_catalog.clock_timestamp();
  v_day_start timestamptz;
  v_provider_used numeric := 0;
  v_user_used numeric := 0;
  v_provider_reserved numeric := 0;
  v_user_reserved numeric := 0;
  v_provider_minute_count integer := 0;
  v_user_minute_count integer := 0;
begin
  if auth.role() <> 'service_role' then
    raise exception 'service role required' using errcode = '42501';
  end if;
  if p_user_id is null or p_request_id is null or p_estimated_units is null or p_estimated_units <= 0 then
    return false;
  end if;

  v_day_start := pg_catalog.date_trunc('day', v_now at time zone 'UTC') at time zone 'UTC';
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('dramora-ai-provider:' || p_provider || ':' || v_day_start::text, 0)
  );
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('dramora-ai-user:' || p_provider || ':' || p_user_id::text, 0)
  );

  select * into v_budget
  from private.dramora_ai_provider_budgets
  where provider = p_provider
  for update;
  if not found or not v_budget.enabled or v_budget.daily_budget_units is null then
    return false;
  end if;
  if exists (select 1 from private.dramora_ai_usage_reservations where request_id = p_request_id) then
    return false;
  end if;
  if v_budget.budget_unit = 'neurons' and p_provider <> 'cloudflare_workers_ai' then
    raise exception 'invalid provider budget unit';
  end if;

  if v_budget.provider_rpm_limit is not null then
    select count(*) into v_provider_minute_count
    from private.dramora_ai_usage_reservations
    where provider = p_provider and created_at >= v_now - interval '1 minute'
      and status <> 'released';
    if v_provider_minute_count >= v_budget.provider_rpm_limit then return false; end if;
  end if;
  if v_budget.per_user_rpm_limit is not null then
    select count(*) into v_user_minute_count
    from private.dramora_ai_usage_reservations
    where provider = p_provider and user_id = p_user_id
      and created_at >= v_now - interval '1 minute' and status <> 'released';
    if v_user_minute_count >= v_budget.per_user_rpm_limit then return false; end if;
  end if;

  select coalesce(sum(budget_units), 0) into v_provider_used
  from private.dramora_ai_usage_events
  where provider = p_provider and created_at >= v_day_start;
  select coalesce(sum(estimated_units), 0) into v_provider_reserved
  from private.dramora_ai_usage_reservations
  where provider = p_provider and created_at >= v_day_start and status = 'reserved';

  select coalesce(sum(budget_units), 0) into v_user_used
  from private.dramora_ai_usage_events
  where provider = p_provider and user_id = p_user_id and created_at >= v_day_start;
  select coalesce(sum(estimated_units), 0) into v_user_reserved
  from private.dramora_ai_usage_reservations
  where provider = p_provider and user_id = p_user_id
    and created_at >= v_day_start and status = 'reserved';

  if v_provider_used + v_provider_reserved + p_estimated_units >
      v_budget.daily_budget_units - v_budget.safety_reserve_units then
    return false;
  end if;
  if v_budget.per_user_daily_budget_units is not null and
     v_user_used + v_user_reserved + p_estimated_units > v_budget.per_user_daily_budget_units then
    return false;
  end if;

  insert into private.dramora_ai_usage_reservations
    (request_id, user_id, provider, model, estimated_units, budget_unit)
  values
    (p_request_id, p_user_id, p_provider, p_model, p_estimated_units, v_budget.budget_unit);
  return true;
end;
$$;

create or replace function public.finalize_dramora_ai_usage(
  p_request_id uuid,
  p_task_type text,
  p_input_tokens bigint,
  p_output_tokens bigint,
  p_budget_units numeric,
  p_neurons numeric,
  p_usage_is_estimated boolean,
  p_request_status text
)
returns void
language plpgsql
security definer
set search_path = public, private, extensions, pg_catalog, auth
as $$
declare
  v_reservation private.dramora_ai_usage_reservations%rowtype;
  v_units numeric(20,4);
begin
  if auth.role() <> 'service_role' then
    raise exception 'service role required' using errcode = '42501';
  end if;
  select * into v_reservation
  from private.dramora_ai_usage_reservations
  where request_id = p_request_id
  for update;
  if not found or v_reservation.status <> 'reserved' then
    raise exception 'usage reservation not found or already finalized';
  end if;
  if p_request_status not in ('complete', 'failed', 'interrupted', 'unknown') then
    raise exception 'invalid request status';
  end if;

  -- If the provider omits usage metadata, conservatively account the reserved estimate.
  v_units := greatest(0, coalesce(p_budget_units, v_reservation.estimated_units));
  update private.dramora_ai_usage_reservations
  set status = case when p_request_status = 'unknown' then 'unknown' else 'completed' end,
      finalized_at = now()
  where request_id = p_request_id;

  insert into private.dramora_ai_usage_events
    (request_id, user_id, provider, model, task_type, input_tokens, output_tokens,
     total_tokens, neurons, budget_units, budget_unit, usage_is_estimated, request_status)
  values
    (p_request_id, v_reservation.user_id, v_reservation.provider, v_reservation.model,
     coalesce(nullif(p_task_type, ''), 'unspecified'), p_input_tokens, p_output_tokens,
     case when p_input_tokens is null and p_output_tokens is null then null
          else coalesce(p_input_tokens, 0) + coalesce(p_output_tokens, 0) end,
     p_neurons, v_units, v_reservation.budget_unit,
     coalesce(p_usage_is_estimated, true), p_request_status);
end;
$$;

create or replace function public.release_dramora_ai_usage(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = public, private, extensions, pg_catalog, auth
as $$
begin
  if auth.role() <> 'service_role' then
    raise exception 'service role required' using errcode = '42501';
  end if;
  update private.dramora_ai_usage_reservations
  set status = 'released', finalized_at = now()
  where request_id = p_request_id and status = 'reserved';
end;
$$;

revoke all on function public.reserve_dramora_ai_usage(uuid, text, text, uuid, numeric)
  from public, anon, authenticated;
revoke all on function public.finalize_dramora_ai_usage(uuid, text, bigint, bigint, numeric, numeric, boolean, text)
  from public, anon, authenticated;
revoke all on function public.release_dramora_ai_usage(uuid)
  from public, anon, authenticated;
grant execute on function public.reserve_dramora_ai_usage(uuid, text, text, uuid, numeric) to service_role;
grant execute on function public.finalize_dramora_ai_usage(uuid, text, bigint, bigint, numeric, numeric, boolean, text) to service_role;
grant execute on function public.release_dramora_ai_usage(uuid) to service_role;

-- Transitional compatibility guard: retain a small per-user burst limit,
-- but remove arbitrary per-user/day and global/day request ceilings.
create or replace function public.consume_dramora_ai_quota(p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := pg_catalog.clock_timestamp();
  v_minute_start timestamptz;
  v_user_minute_count integer := 0;
begin
  if p_user_id is null then return false; end if;
  v_minute_start := pg_catalog.to_timestamp(
    pg_catalog.floor(extract(epoch from v_now) / 60) * 60
  );
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('dramora-ai-user:' || p_user_id::text, 0)
  );
  select request_count into v_user_minute_count
  from private.dramora_ai_usage_windows
  where bucket_key = 'user:' || p_user_id::text
    and window_kind = 'minute' and window_start = v_minute_start;
  if coalesce(v_user_minute_count, 0) >= 10 then return false; end if;
  insert into private.dramora_ai_usage_windows (bucket_key, window_kind, window_start, request_count)
  values ('user:' || p_user_id::text, 'minute', v_minute_start, 1)
  on conflict (bucket_key, window_kind, window_start)
  do update set request_count = private.dramora_ai_usage_windows.request_count + 1;
  delete from private.dramora_ai_usage_windows where window_start < v_now - interval '2 days';
  return true;
end;
$$;
revoke all on function public.consume_dramora_ai_quota(uuid) from public, anon, authenticated;
grant execute on function public.consume_dramora_ai_quota(uuid) to service_role;

-- Private project-scoped retrieval chunks. The canonical source remains the
-- project/document/memory record; chunks are derived and safely regenerable.
create table if not exists public.dramora_knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  source_type text not null check (source_type in (
    'conversation_summary', 'project_memory', 'document',
    'screenplay_scene', 'prompt_reference', 'approved_decision'
  )),
  source_id uuid not null,
  source_version text not null default '1',
  chunk_index integer not null check (chunk_index >= 0),
  title text not null default '',
  content text not null check (length(content) > 0),
  content_hash text not null,
  embedding extensions.vector(768),
  embedding_provider text not null default 'google',
  embedding_model text not null default 'gemini-embedding-2',
  search_vector tsvector generated always as (
    to_tsvector('english'::regconfig, coalesce(title, '') || ' ' || content)
  ) stored,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, source_type, source_id, source_version, chunk_index)
);

create index if not exists dramora_knowledge_chunks_project_source_idx
  on public.dramora_knowledge_chunks (owner_id, project_id, source_type);
create index if not exists dramora_knowledge_chunks_search_vector_idx
  on public.dramora_knowledge_chunks using gin (search_vector);
create index if not exists dramora_knowledge_chunks_embedding_hnsw_idx
  on public.dramora_knowledge_chunks using hnsw (embedding extensions.vector_cosine_ops)
  where embedding is not null;

alter table public.dramora_knowledge_chunks enable row level security;
revoke all on table public.dramora_knowledge_chunks from public, anon, authenticated;
grant all on table public.dramora_knowledge_chunks to service_role;

create or replace function public.search_dramora_knowledge(
  p_owner_id uuid,
  p_project_id uuid,
  p_query_text text,
  p_query_embedding extensions.vector(768),
  p_match_count integer default 8
)
returns table (
  chunk_id uuid,
  source_type text,
  source_id uuid,
  source_version text,
  title text,
  content text,
  metadata jsonb,
  relevance_score double precision
)
language plpgsql
security definer
set search_path = public, extensions, pg_catalog, auth
as $$
begin
  if auth.role() <> 'service_role' then
    raise exception 'service role required' using errcode = '42501';
  end if;
  if p_owner_id is null or p_project_id is null or
     (nullif(btrim(coalesce(p_query_text, '')), '') is null and p_query_embedding is null) then
    return;
  end if;

  return query
  with semantic as (
    select c.id, row_number() over (order by c.embedding <=> p_query_embedding) as rank_position
    from public.dramora_knowledge_chunks c
    where c.owner_id = p_owner_id and c.project_id = p_project_id
      and c.embedding is not null and p_query_embedding is not null
    order by c.embedding <=> p_query_embedding
    limit 40
  ),
  lexical as (
    select c.id, row_number() over (
      order by ts_rank_cd(c.search_vector, websearch_to_tsquery('english', p_query_text)) desc
    ) as rank_position
    from public.dramora_knowledge_chunks c
    where c.owner_id = p_owner_id and c.project_id = p_project_id
      and nullif(btrim(coalesce(p_query_text, '')), '') is not null
      and c.search_vector @@ websearch_to_tsquery('english', p_query_text)
    order by ts_rank_cd(c.search_vector, websearch_to_tsquery('english', p_query_text)) desc
    limit 40
  ),
  ranked as (
    select id, sum(1.0 / (60 + rank_position)) as score
    from (
      select id, rank_position from semantic
      union all
      select id, rank_position from lexical
    ) candidates
    group by id
  )
  select c.id, c.source_type, c.source_id, c.source_version, c.title, c.content,
         c.metadata, ranked.score
  from ranked
  join public.dramora_knowledge_chunks c on c.id = ranked.id
  order by ranked.score desc
  limit greatest(1, least(coalesce(p_match_count, 8), 12));
end;
$$;
revoke all on function public.search_dramora_knowledge(uuid, uuid, text, extensions.vector, integer)
  from public, anon, authenticated;
grant execute on function public.search_dramora_knowledge(uuid, uuid, text, extensions.vector, integer)
  to service_role;
