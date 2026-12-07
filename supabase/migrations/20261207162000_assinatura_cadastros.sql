-- M?dulo Assinatura de Documentos (isolado): cadastros base.
-- Tabelas pr?prias (prefixo assinatura_*), sem FK/refer?ncia a m?dulos existentes.
-- ?nico v?nculo permitido: idusuario (controle de acesso do sistema), opcional.

create table if not exists public.assinatura_tipo_pessoa (
  id bigserial primary key,
  nome text not null,
  ativo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint assinatura_tipo_pessoa_nome_ck check (char_length(btrim(nome)) > 0)
);

create unique index if not exists assinatura_tipo_pessoa_nome_uidx
  on public.assinatura_tipo_pessoa (lower(btrim(nome)));

create table if not exists public.assinatura_funcao (
  id bigserial primary key,
  nome text not null,
  ativo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint assinatura_funcao_nome_ck check (char_length(btrim(nome)) > 0)
);

create unique index if not exists assinatura_funcao_nome_uidx
  on public.assinatura_funcao (lower(btrim(nome)));

create table if not exists public.assinatura_pessoa (
  id bigserial primary key,
  cpf text,
  nome text not null,
  parentesco text,
  data_nascimento date,
  sexo text,
  naturalidade text,
  estado_civil text,
  contato text,
  endereco_completo text,
  escolaridade text,
  profissao text,
  local_trabalho text,
  numero_registro text,
  idusuario bigint references public.usuario(idusuario) on delete set null,
  ativo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint assinatura_pessoa_nome_ck check (char_length(btrim(nome)) > 0),
  constraint assinatura_pessoa_cpf_ck check (cpf is null or char_length(regexp_replace(cpf, '\D', '', 'g')) in (0, 11))
);

create index if not exists assinatura_pessoa_nome_idx on public.assinatura_pessoa (lower(nome));
create index if not exists assinatura_pessoa_idusuario_idx on public.assinatura_pessoa (idusuario);
create unique index if not exists assinatura_pessoa_cpf_uidx
  on public.assinatura_pessoa ((regexp_replace(cpf, '\D', '', 'g')))
  where cpf is not null and char_length(regexp_replace(cpf, '\D', '', 'g')) = 11;

create table if not exists public.assinatura_pessoa_tipo (
  pessoa_id bigint not null references public.assinatura_pessoa(id) on delete cascade,
  tipo_pessoa_id bigint not null references public.assinatura_tipo_pessoa(id) on delete restrict,
  created_at timestamptz not null default now(),
  primary key (pessoa_id, tipo_pessoa_id)
);

create index if not exists assinatura_pessoa_tipo_tipo_idx on public.assinatura_pessoa_tipo (tipo_pessoa_id);

create table if not exists public.assinatura_pessoa_funcao (
  pessoa_id bigint not null references public.assinatura_pessoa(id) on delete cascade,
  funcao_id bigint not null references public.assinatura_funcao(id) on delete restrict,
  created_at timestamptz not null default now(),
  primary key (pessoa_id, funcao_id)
);

create index if not exists assinatura_pessoa_funcao_funcao_idx on public.assinatura_pessoa_funcao (funcao_id);

-- RLS
alter table public.assinatura_tipo_pessoa enable row level security;
alter table public.assinatura_funcao enable row level security;
alter table public.assinatura_pessoa enable row level security;
alter table public.assinatura_pessoa_tipo enable row level security;
alter table public.assinatura_pessoa_funcao enable row level security;

-- Tipos de pessoa
drop policy if exists assinatura_tipo_pessoa_select on public.assinatura_tipo_pessoa;
create policy assinatura_tipo_pessoa_select on public.assinatura_tipo_pessoa
  for select to authenticated
  using (private.pode_acesso('assinatura_tipos_pessoa') or private.pode_acesso('assinatura_pessoas'));

drop policy if exists assinatura_tipo_pessoa_write on public.assinatura_tipo_pessoa;
create policy assinatura_tipo_pessoa_write on public.assinatura_tipo_pessoa
  for all to authenticated
  using (private.pode_acesso('assinatura_tipos_pessoa'))
  with check (private.pode_acesso('assinatura_tipos_pessoa'));

-- Fun??es
drop policy if exists assinatura_funcao_select on public.assinatura_funcao;
create policy assinatura_funcao_select on public.assinatura_funcao
  for select to authenticated
  using (private.pode_acesso('assinatura_funcoes') or private.pode_acesso('assinatura_pessoas'));

drop policy if exists assinatura_funcao_write on public.assinatura_funcao;
create policy assinatura_funcao_write on public.assinatura_funcao
  for all to authenticated
  using (private.pode_acesso('assinatura_funcoes'))
  with check (private.pode_acesso('assinatura_funcoes'));

-- Pessoas
drop policy if exists assinatura_pessoa_select on public.assinatura_pessoa;
create policy assinatura_pessoa_select on public.assinatura_pessoa
  for select to authenticated
  using (private.pode_acesso('assinatura_pessoas'));

drop policy if exists assinatura_pessoa_write on public.assinatura_pessoa;
create policy assinatura_pessoa_write on public.assinatura_pessoa
  for all to authenticated
  using (private.pode_acesso('assinatura_pessoas'))
  with check (private.pode_acesso('assinatura_pessoas'));

-- V?nculos pessoa <-> tipo
drop policy if exists assinatura_pessoa_tipo_select on public.assinatura_pessoa_tipo;
create policy assinatura_pessoa_tipo_select on public.assinatura_pessoa_tipo
  for select to authenticated
  using (private.pode_acesso('assinatura_pessoas') or private.pode_acesso('assinatura_tipos_pessoa'));

drop policy if exists assinatura_pessoa_tipo_write on public.assinatura_pessoa_tipo;
create policy assinatura_pessoa_tipo_write on public.assinatura_pessoa_tipo
  for all to authenticated
  using (private.pode_acesso('assinatura_pessoas'))
  with check (private.pode_acesso('assinatura_pessoas'));

-- V?nculos pessoa <-> fun??o
drop policy if exists assinatura_pessoa_funcao_select on public.assinatura_pessoa_funcao;
create policy assinatura_pessoa_funcao_select on public.assinatura_pessoa_funcao
  for select to authenticated
  using (private.pode_acesso('assinatura_pessoas') or private.pode_acesso('assinatura_funcoes'));

drop policy if exists assinatura_pessoa_funcao_write on public.assinatura_pessoa_funcao;
create policy assinatura_pessoa_funcao_write on public.assinatura_pessoa_funcao
  for all to authenticated
  using (private.pode_acesso('assinatura_pessoas'))
  with check (private.pode_acesso('assinatura_pessoas'));

-- Grants
grant select, insert, update, delete on public.assinatura_tipo_pessoa to authenticated;
grant select, insert, update, delete on public.assinatura_funcao to authenticated;
grant select, insert, update, delete on public.assinatura_pessoa to authenticated;
grant select, insert, update, delete on public.assinatura_pessoa_tipo to authenticated;
grant select, insert, update, delete on public.assinatura_pessoa_funcao to authenticated;
grant usage, select on sequence public.assinatura_tipo_pessoa_id_seq to authenticated;
grant usage, select on sequence public.assinatura_funcao_id_seq to authenticated;
grant usage, select on sequence public.assinatura_pessoa_id_seq to authenticated;

-- Semeia chaves de menu para usu?rios existentes (desmarcadas); admin libera na tela de acessos.
insert into public.usuario_menu (idusuario, chave, liberado)
select u.idusuario, c.chave, false
from public.usuario u
cross join (values ('assinatura_pessoas'), ('assinatura_funcoes'), ('assinatura_tipos_pessoa')) as c(chave)
on conflict (idusuario, chave) do nothing;
