-- Unificação de Funções: mantém apenas a tabela `cargo` (menu Cadastro)
-- e elimina `assinatura_funcao` + `assinatura_pessoa_funcao` (menu Assinatura).

-- 1. Garante que a tabela cargo exista (já existe via cadastros, mas assegura estrutura)
create table if not exists public.cargo (
  idcargo bigserial primary key,
  descricao text not null,
  avalia boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Cria índice único para evitar duplicatas (expressão funcional)
create unique index if not exists cargo_descricao_uc
  on public.cargo (lower(btrim(descricao)));

-- 3. Copia funções da assinatura para cargo (não duplica se já existir)
insert into public.cargo (descricao, avalia)
  select nome, false
  from public.assinatura_funcao
  on conflict (lower(btrim(descricao))) do nothing;

-- 4. Cria tabela de vinculação pessoa <-> cargo (mantém N:N)
create table if not exists public.assinatura_pessoa_cargo (
  pessoa_id bigint not null references public.assinatura_pessoa(id) on delete cascade,
  idcargo bigint not null references public.cargo(idcargo) on delete restrict,
  created_at timestamptz not null default now(),
  primary key (pessoa_id, idcargo)
);

-- 5. Migra vínculos existentes de assinatura_pessoa_funcao para assinatura_pessoa_cargo
--    Mapeia assinatura_funcao.id -> cargo.idcargo via descricao
insert into public.assinatura_pessoa_cargo (pessoa_id, idcargo)
  select pf.pessoa_id, c.idcargo
  from public.assinatura_pessoa_funcao pf
  join public.assinatura_funcao af on af.id = pf.funcao_id
  join public.cargo c on lower(btrim(c.descricao)) = lower(btrim(af.nome))
  on conflict (pessoa_id, idcargo) do nothing;

-- 6. Remove tabelas antigas do módulo Assinatura
drop table if exists public.assinatura_pessoa_funcao cascade;
drop table if exists public.assinatura_funcao cascade;

-- 7. RLS na nova tabela
alter table public.assinatura_pessoa_cargo enable row level security;
drop policy if exists assinatura_pessoa_cargo_select on public.assinatura_pessoa_cargo;
create policy assinatura_pessoa_cargo_select on public.assinatura_pessoa_cargo
  for select to authenticated
  using (private.pode_acesso('assinatura_pessoas'));
drop policy if exists assinatura_pessoa_cargo_write on public.assinatura_pessoa_cargo;
create policy assinatura_pessoa_cargo_write on public.assinatura_pessoa_cargo
  for all to authenticated
  using (private.pode_acesso('assinatura_pessoas'))
  with check (private.pode_acesso('assinatura_pessoas'));
grant select, insert, update, delete on public.assinatura_pessoa_cargo to authenticated;

-- 8. Atualiza chave de menu: remove 'assinatura_funcoes' (será gerenciado pelo menu Cadastro)
delete from public.usuario_menu where chave = 'assinatura_funcoes';
