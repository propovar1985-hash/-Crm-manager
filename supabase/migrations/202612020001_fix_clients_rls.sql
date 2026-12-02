-- Исправление доступа к карточкам клиентов CRM.
-- Выполнять в Supabase SQL Editor проекта zxgkodaeynzcprhnymee.
-- Политика безопасно пересоздаётся при повторном запуске.
alter table public.clients enable row level security;

drop policy if exists "crm_clients_authenticated_all" on public.clients;
create policy "crm_clients_authenticated_all"
on public.clients
for all
to authenticated
using (true)
with check (true);

grant select, insert, update, delete on table public.clients to authenticated;
