-- Fabzora premium store: stock tracking and private order lookup.
-- Run this file once in Supabase SQL Editor.
alter table public.products
  add column if not exists stock_quantity integer not null default 0;

create or replace function public.track_order(p_order_no text, p_phone text)
returns table(order_no text, status text, created_at timestamptz, total numeric)
language sql
security definer
set search_path = public
stable
as $$
  select o.order_no::text, o.status::text, o.created_at, o.total::numeric
  from public.orders o
  where upper(trim(o.order_no::text)) = upper(trim(p_order_no))
    and regexp_replace(coalesce(o.phone, ''), '[^0-9]', '', 'g')
        = regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g')
  limit 1;
$$;

revoke all on function public.track_order(text, text) from public;
grant execute on function public.track_order(text, text) to anon, authenticated;
