create table public.waas_delivery (
 user_id uuid references public.waas_accounts(user_id) not null,
 revision integer check (revision > 0),
 actor uuid not null references auth.users(id),
 created_at timestamptz not null default now(),
 stage text not null, next_stage text not null,
 note text not null, task text not null, due date not null,
 digest text check(digest ~ '^[0-9a-f]{64}$'),
 pqi numeric check(pqi between 90 and 100),
 summary text check(summary is null or stage in ('approval','monthly_report')),
 primary key(user_id,revision)
);
alter table public.waas_delivery enable row level security;
revoke all on public.waas_delivery from public,anon,authenticated,service_role;
grant select,insert on public.waas_delivery to service_role;

