-- Apply to the dedicated sandbox only after review. No client data seeded.
begin;
create table public.waas_project_activity (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.waas_accounts(user_id),
 actor uuid not null references auth.users(id),
 category text not null check(category in ('setup','website','visibility','care','support')),
 details text not null check(char_length(btrim(details)) between 1 and 1500),
 created_at timestamptz not null default now()
);
create index waas_project_activity_user_created on public.waas_project_activity(user_id, created_at desc, id desc);
alter table public.waas_project_activity enable row level security;
revoke all on public.waas_project_activity from public, anon, authenticated;
grant select, insert on public.waas_project_activity to service_role;

create function public.waas_record_activity(p_user uuid,p_actor uuid,p_category text,p_details text,p_stage text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare current_stage text; activity_id uuid;
begin
 select stage into current_stage from public.waas_projects where user_id=p_user for update;
 if not found then raise exception 'Project not found'; end if;
 if p_stage is not null then
   if p_stage not in ('onboarding','design','review') or current_stage not in ('onboarding','design','review') then
     raise exception 'Stage transition requires separate release workflow';
   end if;
   update public.waas_projects set stage=p_stage,updated_at=now() where user_id=p_user;
 end if;
 insert into public.waas_project_activity(user_id,actor,category,details) values(p_user,p_actor,p_category,p_details) returning id into activity_id;
 insert into public.waas_audit(actor,action,subject) values(p_actor,'admin_activity',p_user);
 return activity_id;
end;$$;
revoke all on function public.waas_record_activity(uuid,uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.waas_record_activity(uuid,uuid,text,text,text) to service_role;
commit;
