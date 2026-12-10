-- Cadastro de seções: cada seção pertence a um ramo.
create table if not exists public.secao (
  idsecao bigserial primary key,
  nome text not null,
  idramo bigint not null references public.ramo(idramo) on delete restrict,
  created_at timestamptz not null default now(),
  constraint secao_nome_ck check (char_length(btrim(nome)) > 0)
);

create unique index if not exists secao_nome_uidx on public.secao (lower(btrim(nome)));
create index if not exists secao_ramo_idx on public.secao (idramo);

alter table public.secao enable row level security;

drop policy if exists secao_diretor on public.secao;
create policy secao_diretor on public.secao
  for all to authenticated using (private.pode_cadastrar()) with check (private.pode_cadastrar());

drop policy if exists secao_leitura on public.secao;
create policy secao_leitura on public.secao
  for select to authenticated using (private.tem_cadastro());

grant select, insert, update, delete on public.secao to authenticated;
grant usage, select on sequence public.secao_idsecao_seq to authenticated;

-- Copia os ramos para as seções: mesmo nome, vinculada ao próprio ramo.
insert into public.secao (nome, idramo)
select r.nome, r.idramo
from public.ramo r
where not exists (
  select 1 from public.secao s where lower(btrim(s.nome)) = lower(btrim(r.nome))
);

-- O jovem passa a se vincular à seção (o ramo vem da seção).
alter table public.jovem
  add column if not exists idsecao bigint references public.secao(idsecao) on delete restrict;

update public.jovem j
set idsecao = s.idsecao
from public.secao s
where s.idramo = j.idramo and j.idsecao is null;

alter table public.jovem alter column idsecao set not null;

drop policy if exists jovem_mesmo_ramo_leitura on public.jovem;
create policy jovem_mesmo_ramo_leitura on public.jovem
  for select to authenticated
  using (
    idsecao in (select s.idsecao from public.secao s where s.idramo = private.meu_idramo())
  );

alter table public.jovem drop column idramo;

-- Permissão do novo cadastro: quem já acessa Ramos também acessa Seções.
insert into public.usuario_menu (idusuario, chave, liberado)
select um.idusuario, 'secoes', um.liberado
from public.usuario_menu um
where um.chave = 'ramos'
on conflict (idusuario, chave) do nothing;

insert into public.usuario_menu (idusuario, chave, liberado)
select u.idusuario, 'secoes', false
from public.usuario u
where not exists (
  select 1 from public.usuario_menu m where m.idusuario = u.idusuario and m.chave = 'secoes'
)
on conflict (idusuario, chave) do nothing;
