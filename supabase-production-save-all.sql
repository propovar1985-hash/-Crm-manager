-- Atomic save of all visible production account edits and an optional overall paid total.
create or replace function public.production_save_visible_accounts(
  p_changes jsonb,
  p_expected_orders jsonb,
  p_expected_credit numeric,
  p_target numeric default null
) returns jsonb
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  snapshot jsonb;
  entry record;
  changed_active boolean := false;
  protected_paid numeric;
  assigned_paid numeric;
  current_credit numeric;
  active_total numeric;
begin
  -- Serialize batch saves; the existing payment routines separately lock the payment pool.
  perform pg_catalog.pg_advisory_xact_lock(691337241005::bigint);
  snapshot := public.production_portal_v2();
  if not coalesce((snapshot->>'admin')::boolean,false) then
    raise exception 'Нет доступа к расчётам с производством' using errcode='42501';
  end if;
  if p_expected_orders is distinct from snapshot->'account_orders'
     or p_expected_credit is distinct from (snapshot->>'credit')::numeric then
    raise exception 'Суммы изменились. Обновите таблицу перед сохранением.' using errcode='40001';
  end if;
  if jsonb_typeof(p_changes) is distinct from 'array' then
    raise exception 'Некорректный список изменений';
  end if;
  if p_target is not null and (p_target<0 or p_target>999999999999 or p_target<>round(p_target,2)) then
    raise exception 'Некорректная общая сумма';
  end if;
  if (select count(*) from pg_catalog.jsonb_to_recordset(p_changes) as x(order_id uuid))
     <> (select count(distinct order_id) from pg_catalog.jsonb_to_recordset(p_changes) as x(order_id uuid)) then
    raise exception 'Повторяющийся или отсутствующий номер заказа';
  end if;
  for entry in select * from pg_catalog.jsonb_to_recordset(p_changes)
    as x(order_id uuid,materials numeric,labor numeric,paid numeric)
  loop
    if not exists(select 1 from pg_catalog.jsonb_array_elements(snapshot->'account_orders') j
                  where j->>'id'=entry.order_id::text) then
      raise exception 'Заказ не входит в видимую таблицу';
    end if;
    if exists(select 1 from unnest(array[entry.materials,entry.labor,entry.paid]) as v(value)
              where value<0 or value>999999999999.99 or value<>round(value,2)) then
      raise exception 'Некорректные суммы в заказе';
    end if;
    if exists(select 1 from pg_catalog.jsonb_array_elements(snapshot->'account_orders') j
              where j->>'id'=entry.order_id::text and coalesce((j->>'active')::boolean,false)) then
      changed_active := true;
    end if;
  end loop;
  insert into public.production_settlements(order_id,materials,labor,paid)
    select order_id,materials,labor,paid
    from pg_catalog.jsonb_to_recordset(p_changes) as x(order_id uuid,materials numeric,labor numeric,paid numeric)
  on conflict(order_id) do update set materials=excluded.materials,labor=excluded.labor,paid=excluded.paid;
  snapshot := public.production_portal_v2();
  select coalesce(sum(coalesce((j->>'paid')::numeric,0)),0),
         coalesce(sum(coalesce((j->>'paid')::numeric,0)) filter(where not coalesce((j->>'active')::boolean,false)),0)
    into assigned_paid,protected_paid
    from pg_catalog.jsonb_array_elements(snapshot->'account_orders') j;
  current_credit := coalesce((snapshot->>'credit')::numeric,0);
  if p_target is not null then
    active_total := p_target-protected_paid;
    if active_total<0 then
      raise exception 'Общая оплата меньше уже оплаченной суммы завершённых и других неактивных заказов';
    end if;
    if p_target<>assigned_paid+current_credit then
      perform public.production_replace_total_paid(active_total);
    elsif changed_active and current_credit>0 then
      perform public.production_allocate_payment(0);
    end if;
  elsif changed_active and current_credit>0 then
    perform public.production_allocate_payment(0);
  end if;
  snapshot := public.production_portal_v2();
  if p_target is not null and p_target is distinct from (
     coalesce((snapshot->>'credit')::numeric,0)+
     (select coalesce(sum(coalesce((j->>'paid')::numeric,0)),0) from pg_catalog.jsonb_array_elements(snapshot->'account_orders') j)
  ) then raise exception 'Проверка общей оплаты не прошла; изменения отменены'; end if;
  return snapshot;
end
$function$;
revoke all on function public.production_save_visible_accounts(jsonb,jsonb,numeric,numeric) from public, anon;
grant execute on function public.production_save_visible_accounts(jsonb,jsonb,numeric,numeric) to authenticated;
