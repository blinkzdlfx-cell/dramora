-- Safe, rollback-only verification of all request windows.
-- Run with psql or the project's SQL test runner; no counters persist.
begin;
do $$
declare
  v_user uuid := gen_random_uuid();
  v_other_user uuid := gen_random_uuid();
  v_day_start timestamptz := pg_catalog.date_trunc('day', pg_catalog.clock_timestamp() at time zone 'UTC') at time zone 'UTC';
  i integer;
  allowed boolean;
begin
  -- Five per-minute requests pass; the sixth is rejected.
  for i in 1..5 loop
    select public.consume_dramora_ai_quota(v_user) into allowed;
    if allowed is distinct from true then raise exception 'Minute quota rejected request %', i; end if;
  end loop;
  select public.consume_dramora_ai_quota(v_user) into allowed;
  if allowed is distinct from false then raise exception 'Minute quota did not reject request six'; end if;

  -- Remove only this test user's minute bucket to simulate elapsed minutes.
  -- The daily bucket remains, allowing a direct test of the ten/day ceiling.
  for i in 6..10 loop
    delete from private.dramora_ai_usage_windows
      where bucket_key = 'user:' || v_user::text and window_kind = 'minute';
    select public.consume_dramora_ai_quota(v_user) into allowed;
    if allowed is distinct from true then raise exception 'Daily quota rejected request %', i; end if;
  end loop;
  delete from private.dramora_ai_usage_windows
    where bucket_key = 'user:' || v_user::text and window_kind = 'minute';
  select public.consume_dramora_ai_quota(v_user) into allowed;
  if allowed is distinct from false then raise exception 'Daily quota did not reject request eleven'; end if;

  -- Simulate a full global daily bucket and ensure a different user is denied.
  insert into private.dramora_ai_usage_windows (bucket_key, window_kind, window_start, request_count)
  values ('global', 'day', v_day_start, 20)
  on conflict (bucket_key, window_kind, window_start)
  do update set request_count = 20;
  select public.consume_dramora_ai_quota(v_other_user) into allowed;
  if allowed is distinct from false then raise exception 'Global daily quota did not reject a request'; end if;

  raise notice 'Dramora quota checks passed: minute, per-user daily, and global daily limits.';
end;
$$;
rollback;
