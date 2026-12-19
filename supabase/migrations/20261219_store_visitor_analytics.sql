create table if not exists public.store_visitor_events (
  id bigint generated always as identity primary key,
  visitor_id uuid not null,
  event_type text not null check (event_type in ('page_view','product_view','add_to_cart','checkout_start','purchase')),
  page_path text not null default '/',
  product_id text,
  product_name text,
  source text not null default 'direct',
  device text not null default 'unknown',
  country text,
  city text,
  created_at timestamptz not null default now()
);
create index if not exists store_visitor_events_created_at_idx on public.store_visitor_events (created_at desc);
create index if not exists store_visitor_events_type_created_idx on public.store_visitor_events (event_type, created_at desc);
create index if not exists store_visitor_events_visitor_created_idx on public.store_visitor_events (visitor_id, created_at desc);
alter table public.store_visitor_events enable row level security;
drop policy if exists "Admins read visitor events" on public.store_visitor_events;
create policy "Admins read visitor events" on public.store_visitor_events
for select to authenticated using ((select public.is_admin()));
create table if not exists public.store_live_visitors (
  visitor_id uuid primary key,
  page_path text not null default '/',
  page_title text,
  source text not null default 'direct',
  device text not null default 'unknown',
  country text,
  city text,
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '90 seconds')
);
create index if not exists store_live_visitors_expires_idx on public.store_live_visitors (expires_at desc);
alter table public.store_live_visitors enable row level security;
drop policy if exists "Admins read live visitors" on public.store_live_visitors;
create policy "Admins read live visitors" on public.store_live_visitors
for select to authenticated using ((select public.is_admin()));
revoke all on public.store_visitor_events from anon, authenticated;
revoke all on public.store_live_visitors from anon, authenticated;
grant select on public.store_visitor_events to authenticated;
grant select on public.store_live_visitors to authenticated;
