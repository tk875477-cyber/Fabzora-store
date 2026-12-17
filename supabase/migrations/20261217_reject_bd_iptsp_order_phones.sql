-- Reject known Bangladesh IPTSP / IP-telephony number ranges for all order inserts.
-- This database trigger protects orders even when a request bypasses the browser checkout.
create or replace function public.reject_bd_iptsp_order_phone()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  phone_digits text;
begin
  phone_digits := regexp_replace(coalesce(new.phone, ''), '[^0-9]', '', 'g');

  if left(phone_digits, 5) = '00880' then
    phone_digits := substr(phone_digits, 6);
  elsif left(phone_digits, 3) = '880' then
    phone_digits := substr(phone_digits, 4);
  elsif left(phone_digits, 1) = '0' then
    phone_digits := substr(phone_digits, 2);
  end if;

  if phone_digits ~ '^96(01|02|03|04|06|09|10|11|12|13|14|17|19|36|38|39|40|42|43|44|45|47|48|49|54|66|69|77|78|96|97)[0-9]{6}$' then
    raise exception 'IP telephony numbers are not accepted for Fabzora orders. Please use a regular mobile SIM number.'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_reject_bd_iptsp_order_phone on public.orders;

create trigger trg_reject_bd_iptsp_order_phone
before insert or update of phone on public.orders
for each row
execute function public.reject_bd_iptsp_order_phone();
