-- Loja: o id da categoria passa a ser texto, pois os ids vêm do sistema de origem
-- (ex.: '88969edc'). As tabelas estavam vazias, então a troca é direta.
alter table public.produto drop constraint if exists produto_id_categoria_fkey;

drop table if exists public.categoria;

create table public.categoria (
  id_categoria text primary key,
  descricao text not null,
  constraint categoria_descricao_ck check (char_length(btrim(descricao)) > 0)
);

create unique index if not exists categoria_descricao_uidx on public.categoria (lower(btrim(descricao)));

alter table public.produto alter column id_categoria type text using id_categoria::text;

alter table public.produto
  add constraint produto_id_categoria_fkey
  foreign key (id_categoria) references public.categoria(id_categoria) on delete restrict;

alter table public.categoria enable row level security;

drop policy if exists loja_categoria_leitura on public.categoria;
create policy loja_categoria_leitura on public.categoria for select to authenticated
  using (private.pode_acesso('loja_categorias') or private.pode_acesso('loja_produtos'));
drop policy if exists loja_categoria_escrita on public.categoria;
create policy loja_categoria_escrita on public.categoria for all to authenticated
  using (private.pode_acesso('loja_categorias')) with check (private.pode_acesso('loja_categorias'));

grant select, insert, update, delete on public.categoria to authenticated;
