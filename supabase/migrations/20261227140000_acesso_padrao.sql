create table if not exists public.acesso_padrao (
  id bigserial primary key,
  perfil text not null check (perfil in ('jovem','responsavel','funcao')),
  idcargo bigint null references public.cargo(idcargo) on delete cascade,
  chave text not null,
  permitido boolean not null default false,
  constraint acesso_padrao_funcao_ck check (
    (perfil = 'funcao' and idcargo is not null) or
    (perfil in ('jovem','responsavel') and idcargo is null)
  )
);

create unique index if not exists acesso_padrao_jr_uidx
  on public.acesso_padrao (perfil, chave) where idcargo is null;
create unique index if not exists acesso_padrao_funcao_uidx
  on public.acesso_padrao (perfil, idcargo, chave) where idcargo is not null;
create index if not exists acesso_padrao_perfil_idx on public.acesso_padrao (perfil, idcargo);

alter table public.acesso_padrao enable row level security;

drop policy if exists acesso_padrao_diretor on public.acesso_padrao;
create policy acesso_padrao_diretor on public.acesso_padrao
  for all to authenticated using (private.pode_cadastrar()) with check (private.pode_cadastrar());

drop policy if exists acesso_padrao_leitura on public.acesso_padrao;
create policy acesso_padrao_leitura on public.acesso_padrao
  for select to authenticated using (private.tem_cadastro());

grant select, insert, update, delete on public.acesso_padrao to authenticated;
grant usage, select on sequence public.acesso_padrao_id_seq to authenticated;
