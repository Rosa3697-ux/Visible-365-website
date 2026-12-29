-- Run after all migrations, on a disposable database or the sandbox. Everything rolls back.
begin;
insert into auth.users(id) values('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002');
set local role service_role;
select public.waas_signup('00000000-0000-4000-8000-000000000001','Fixture A','en','Painting','','','essential');
insert into public.waas_delivery(user_id,revision,actor,stage,next_stage,note,task,due)
 values('00000000-0000-4000-8000-000000000001',1,'00000000-0000-4000-8000-000000000002','scope','baseline','Fixture note','Task','2027-01-01');
do $$ begin
 begin
  insert into public.waas_delivery(user_id,revision,actor,stage,next_stage,note,task,due)
   values('00000000-0000-4000-8000-000000000001',1,'00000000-0000-4000-8000-000000000002','scope','baseline','Second writer','Task','2027-01-01');
  raise exception 'duplicate revision accepted';
 exception when unique_violation then null; end;
 begin update public.waas_delivery set note='changed'; raise exception 'history can be edited'; exception when insufficient_privilege then null; end;
 begin delete from public.waas_delivery; raise exception 'history can be deleted'; exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ declare r text; x text; begin
 foreach r in array array['anon','authenticated'] loop
  foreach x in array array['waas_accounts','waas_orders','waas_projects','waas_requests','waas_audit','waas_webhook_events','waas_project_activity','waas_delivery'] loop
   if has_table_privilege(r,'public.'||x,'select') or has_table_privilege(r,'public.'||x,'insert') or has_table_privilege(r,'public.'||x,'update') or has_table_privilege(r,'public.'||x,'delete') then raise exception '% can reach %',r,x; end if;
   if not (select relrowsecurity from pg_class where oid=('public.'||x)::regclass) then raise exception 'RLS off on %',x; end if;
  end loop;
  if has_function_privilege(r,'public.waas_signup(uuid,text,text,text,text,text,text)','execute') or has_function_privilege(r,'public.waas_record_activity(uuid,uuid,text,text,text)','execute') then raise exception '% can run staff functions',r; end if;
 end loop;
end $$;
rollback;
