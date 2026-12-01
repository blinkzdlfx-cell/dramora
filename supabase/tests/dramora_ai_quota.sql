-- This test is wrapped in a transaction and rolled back, including its
-- temporary global counter increments. It is safe to run on a live project.
begin;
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

  raise notice 'Dramora quota test passed: 5 requests allowed, 6th rejected.';
end;
$$;
rollback;
