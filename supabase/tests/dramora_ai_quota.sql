-- Run against a non-production database or with a disposable UUID.
-- The test only touches its generated quota bucket rows and removes them afterward.
do $$
declare
  v_test_user uuid := gen_random_uuid();
  v_index integer;
  v_allowed boolean;
begin
  for v_index in 1..5 loop
    select public.consume_dramora_ai_quota(v_test_user) into v_allowed;
    if v_allowed is distinct from true then
      raise exception 'Quota test failed: request % should be allowed', v_index;
    end if;
  end loop;

  select public.consume_dramora_ai_quota(v_test_user) into v_allowed;
  if v_allowed is distinct from false then
    raise exception 'Quota test failed: sixth request in one minute should be rejected';
  end if;

  delete from private.dramora_ai_usage_windows
  where bucket_key in ('user:' || v_test_user::text, 'global');

  raise notice 'Dramora quota test passed: 5 requests allowed, 6th rejected.';
end;
$$;
