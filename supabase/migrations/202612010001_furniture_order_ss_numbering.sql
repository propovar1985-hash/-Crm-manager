-- Автонумерация проектов/заказов в формате «СС 25», «СС 26» и т.д.
-- Старые названия не меняются. Ручное имя сохраняется.
-- Advisory lock защищает от одинаковых номеров при одновременном создании.

create or replace function public.assign_furniture_order_number()
returns trigger
language plpgsql
as $$
declare
  v_next bigint;
begin
  if new.order_no is null or btrim(new.order_no) = '' then
    perform pg_advisory_xact_lock(741852, 1);

    select coalesce(
      max(substring(order_no from '^СС ([0-9]+)$')::bigint),
      0
    ) + 1
    into v_next
    from public.furniture_orders;

    new.order_no := 'СС ' || v_next::text;
  end if;

  return new;
end;
$$;

drop trigger if exists furniture_order_number_trigger on public.furniture_orders;
create trigger furniture_order_number_trigger
before insert on public.furniture_orders
for each row execute function public.assign_furniture_order_number();
