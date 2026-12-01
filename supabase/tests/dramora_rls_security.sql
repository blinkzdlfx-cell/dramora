-- Transactional live-schema security regression test.
-- Creates disposable auth users and owned records, impersonates authenticated
-- JWT subjects, verifies RLS and write policies, then rolls everything back.
begin;
do $$
declare
  u1 uuid := gen_random_uuid();
  u2 uuid := gen_random_uuid();
  p1 uuid := gen_random_uuid();
  p2 uuid := gen_random_uuid();
  c1 uuid := gen_random_uuid();
  c2 uuid := gen_random_uuid();
  assistant_denied boolean := false;
  cross_owner_denied boolean := false;
begin
  insert into auth.users(id,aud,role,email,encrypted_password,email_confirmed_at,created_at,updated_at)
  values
    (u1,'authenticated','authenticated',u1::text || '@dramora-rls.invalid','',now(),now(),now()),
    (u2,'authenticated','authenticated',u2::text || '@dramora-rls.invalid','',now(),now(),now());

  insert into public.projects(id,owner_id,title,studio) values
    (p1,u1,'dramora-rls-probe-one','film'),
    (p2,u2,'dramora-rls-probe-two','film');

  insert into public.conversations(id,project_id,owner_id,title) values
    (c1,p1,u1,'dramora-rls-probe-one'),
    (c2,p2,u2,'dramora-rls-probe-two');

  insert into public.messages(conversation_id,owner_id,role,content) values
    (c1,u1,'user','[{"type":"text","text":"dramora-rls-probe-one"}]'::jsonb),
    (c2,u2,'user','[{"type":"text","text":"dramora-rls-probe-two"}]'::jsonb);

  create temporary table dramora_rls_probe_results(
    actor text,
    projects_seen integer,
    conversations_seen integer,
    messages_seen integer
  ) on commit drop;
  grant insert on dramora_rls_probe_results to authenticated;

  perform set_config('request.jwt.claim.sub',u1::text,true);
  execute 'set local role authenticated';
  insert into dramora_rls_probe_results
  select 'user-one',
    (select count(*) from public.projects where title like 'dramora-rls-probe-%'),
    (select count(*) from public.conversations where title like 'dramora-rls-probe-%'),
    (select count(*) from public.messages where content @> '[{"type":"text","text":"dramora-rls-probe-one"}]'::jsonb);
  execute 'reset role';

  perform set_config('request.jwt.claim.sub',u2::text,true);
  execute 'set local role authenticated';
  insert into dramora_rls_probe_results
  select 'user-two',
    (select count(*) from public.projects where title like 'dramora-rls-probe-%'),
    (select count(*) from public.conversations where title like 'dramora-rls-probe-%'),
    (select count(*) from public.messages where content @> '[{"type":"text","text":"dramora-rls-probe-two"}]'::jsonb);
  execute 'reset role';

  if exists (
    select 1 from dramora_rls_probe_results
    where projects_seen <> 1 or conversations_seen <> 1 or messages_seen <> 1
  ) then
    raise exception 'RLS isolation failed: each user must see only their own records';
  end if;

  perform set_config('request.jwt.claim.sub',u1::text,true);
  execute 'set local role authenticated';
  execute 'insert into public.messages(conversation_id,owner_id,role,content) values ($1,$2,$3,$4)'
    using c1,u1,'user','[{"type":"text","text":"own insert allowed"}]'::jsonb;

  begin
    execute 'insert into public.messages(conversation_id,owner_id,role,content) values ($1,$2,$3,$4)'
      using c1,u1,'assistant','[{"type":"text","text":"assistant insert denied"}]'::jsonb;
  exception when insufficient_privilege then
    assistant_denied := true;
  end;

  begin
    execute 'insert into public.messages(conversation_id,owner_id,role,content) values ($1,$2,$3,$4)'
      using c2,u2,'user','[{"type":"text","text":"cross-owner insert denied"}]'::jsonb;
  exception when insufficient_privilege then
    cross_owner_denied := true;
  end;
  execute 'reset role';

  if not assistant_denied then
    raise exception 'Authenticated users must not insert assistant messages';
  end if;
  if not cross_owner_denied then
    raise exception 'Authenticated users must not insert another owner’s messages';
  end if;
  if has_table_privilege('authenticated','public.messages','UPDATE')
     or has_table_privilege('authenticated','public.messages','DELETE') then
    raise exception 'Authenticated users unexpectedly have message update/delete grants';
  end if;
  if has_schema_privilege('anon','private','USAGE')
     or has_schema_privilege('authenticated','private','USAGE') then
    raise exception 'The private schema is accessible to client roles';
  end if;
  if has_function_privilege('authenticated','public.consume_dramora_ai_quota(uuid)','EXECUTE')
     or not has_function_privilege('service_role','public.consume_dramora_ai_quota(uuid)','EXECUTE') then
    raise exception 'Quota function execute grants are not restricted to service_role';
  end if;

  raise notice 'Dramora RLS and message-write security checks passed.';
end;
$$;
rollback;
