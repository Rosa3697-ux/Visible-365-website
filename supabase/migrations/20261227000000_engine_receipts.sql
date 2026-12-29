alter table public.waas_delivery add column event_id text check(event_id ~ '^[0-9a-f]{64}$');
