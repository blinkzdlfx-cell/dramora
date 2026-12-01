-- Server-side request budgets for the first Dramora AI provider.
-- Private storage is not exposed through the Supabase Data API.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role;

create table if not exists private.dramora_ai_usage_windows (
  bucket_key text not null,
  window_kind text not null check (window_kind in ('minute', 'day')),
  window_start timestamptz not null,
  request_count integer not null default 0 check (request_count > 0),
  primary key (bucket_key, window_kind, window_start)
);

alter table private.dramora_ai_usage_windows enable row level security;
revoke all on table private.dramora_ai_usage_windows from public, anon, authenticated, service_role;

create or replace function public.consume_dramora_ai_quota(p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := pg_catalog.clock_timestamp();
  v_minute_start timestamptz;
  v_day_start timestamptz;
  v_user_minute_count integer := 0;
  v_user_day_count integer := 0;
  v_global_day_count integer := 0;
begin
  if p_user_id is null then
    return false;
  end if;

  v_minute_start := pg_catalog.to_timestamp(
    pg_catalog.floor(pg_catalog.extract(epoch from v_now) / 60) * 60
  );
  v_day_start := pg_catalog.date_trunc('day', v_now at time zone 'UTC') at time zone 'UTC';

  -- Serialize quota decisions for the global account budget and this user.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('dramora-ai-global-daily', 0)
  );
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('dramora-ai-user:' || p_user_id::text, 0)
  );

  select request_count into v_user_minute_count
  from private.dramora_ai_usage_windows
  where bucket_key = 'user:' || p_user_id::text
    and window_kind = 'minute'
    and window_start = v_minute_start;

  select request_count into v_user_day_count
  from private.dramora_ai_usage_windows
  where bucket_key = 'user:' || p_user_id::text
    and window_kind = 'day'
    and window_start = v_day_start;

  select request_count into v_global_day_count
  from private.dramora_ai_usage_windows
  where bucket_key = 'global'
    and window_kind = 'day'
    and window_start = v_day_start;

  if coalesce(v_user_minute_count, 0) >= 5
     or coalesce(v_user_day_count, 0) >= 20
     or coalesce(v_global_day_count, 0) >= 100 then
    return false;
  end if;

  insert into private.dramora_ai_usage_windows (bucket_key, window_kind, window_start, request_count)
  values
    ('user:' || p_user_id::text, 'minute', v_minute_start, 1),
    ('user:' || p_user_id::text, 'day', v_day_start, 1),
    ('global', 'day', v_day_start, 1)
  on conflict (bucket_key, window_kind, window_start)
  do update set request_count = private.dramora_ai_usage_windows.request_count + 1;

  delete from private.dramora_ai_usage_windows
  where window_start < v_now - interval '2 days';

  return true;
end;
$$;

revoke all on function public.consume_dramora_ai_quota(uuid) from public, anon, authenticated;
grant execute on function public.consume_dramora_ai_quota(uuid) to service_role;
