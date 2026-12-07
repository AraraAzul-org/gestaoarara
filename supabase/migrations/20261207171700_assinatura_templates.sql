-- Módulo Assinatura de Documentos (isolado): templates.
-- Tabelas próprias (prefixo assinatura_*), sem FK/referência a módulos existentes.
-- Único vínculo permitido: idusuario (controle de acesso do sistema).

create table if not exists public.assinatura_template (
  id bigserial primary key,
  nome text not null,
  conteudo text not null default '',
  ativo boolean not null default true,
  created_by bigint references public.usuario(idusuario) on delete set null,
  updated_by bigint references public.usuario(idusuario) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint assinatura_template_nome_ck check (char_length(btrim(nome)) > 0)
);

create unique index if not exists assinatura_template_nome_uidx
  on public.assinatura_template (lower(btrim(nome)));

create table if not exists public.assinatura_template_signatario (
  id bigserial primary key,
  template_id bigint not null references public.assinatura_template(id) on delete cascade,
  ordem int not null default 1,
  tipo text not null check (tipo in ('pessoa', 'tipo_pessoa')),
  pessoa_id bigint references public.assinatura_pessoa(id) on delete restrict,
  tipo_pessoa_id bigint references public.assinatura_tipo_pessoa(id) on delete restrict,
  quantidade int not null default 1,
  rotulo text,
  obrigatorio boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint assinatura_template_signatario_ordem_ck check (ordem > 0),
  constraint assinatura_template_signatario_quantidade_ck check (quantidade > 0),
  constraint assinatura_template_signatario_tipo_ck check (
    (tipo = 'pessoa' and pessoa_id is not null and tipo_pessoa_id is null)
    or (tipo = 'tipo_pessoa' and tipo_pessoa_id is not null and pessoa_id is null)
  )
);

create index if not exists assinatura_template_signatario_template_idx
  on public.assinatura_template_signatario (template_id, ordem, id);
create index if not exists assinatura_template_signatario_pessoa_idx
  on public.assinatura_template_signatario (pessoa_id);
create index if not exists assinatura_template_signatario_tipo_pessoa_idx
  on public.assinatura_template_signatario (tipo_pessoa_id);

-- RLS
alter table public.assinatura_template enable row level security;
alter table public.assinatura_template_signatario enable row level security;

drop policy if exists assinatura_template_select on public.assinatura_template;
create policy assinatura_template_select on public.assinatura_template
  for select to authenticated
  using (private.pode_acesso('assinatura_templates'));

drop policy if exists assinatura_template_write on public.assinatura_template;
create policy assinatura_template_write on public.assinatura_template
  for all to authenticated
  using (private.pode_acesso('assinatura_templates'))
  with check (private.pode_acesso('assinatura_templates'));

drop policy if exists assinatura_template_signatario_select on public.assinatura_template_signatario;
create policy assinatura_template_signatario_select on public.assinatura_template_signatario
  for select to authenticated
  using (private.pode_acesso('assinatura_templates'));

drop policy if exists assinatura_template_signatario_write on public.assinatura_template_signatario;
create policy assinatura_template_signatario_write on public.assinatura_template_signatario
  for all to authenticated
  using (private.pode_acesso('assinatura_templates'))
  with check (private.pode_acesso('assinatura_templates'));

-- Grants
grant select, insert, update, delete on public.assinatura_template to authenticated;
grant select, insert, update, delete on public.assinatura_template_signatario to authenticated;
grant usage, select on sequence public.assinatura_template_id_seq to authenticated;
grant usage, select on sequence public.assinatura_template_signatario_id_seq to authenticated;

-- Semeia chave de menu para usuários existentes (desmarcada); admin libera na tela de acessos.
insert into public.usuario_menu (idusuario, chave, liberado)
select u.idusuario, 'assinatura_templates', false
from public.usuario u
on conflict (idusuario, chave) do nothing;
