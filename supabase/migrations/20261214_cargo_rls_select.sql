-- Garante acesso à tabela cargo (fonte única de funções).
-- Corrige caso onde cargo exista com RLS sem policies, o que fazia a lista
-- de funções não aparecer no cadastro de Pessoas / quebrava o cadastro.

alter table public.cargo enable row level security;

drop policy if exists cargo_select on public.cargo;
create policy cargo_select on public.cargo
  for select to authenticated
  using (true);

drop policy if exists cargo_insert on public.cargo;
create policy cargo_insert on public.cargo
  for insert to authenticated
  with check (private.pode_acesso('funcoes'));

drop policy if exists cargo_update on public.cargo;
create policy cargo_update on public.cargo
  for update to authenticated
  using (private.pode_acesso('funcoes'))
  with check (private.pode_acesso('funcoes'));

drop policy if exists cargo_delete on public.cargo;
create policy cargo_delete on public.cargo
  for delete to authenticated
  using (private.pode_acesso('funcoes'));

grant select, insert, update, delete on public.cargo to authenticated;
