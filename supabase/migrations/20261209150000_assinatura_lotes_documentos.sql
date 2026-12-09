-- Etapa 3 assinatura: lotes e documentos gerados (isolado).
create table if not exists public.assinatura_lote (
  id bigserial primary key,
  template_id bigint not null references public.assinatura_template(id) on delete restrict,
  descricao text,
  data_documento date not null,
  data_final date,
  created_by bigint references public.usuario(idusuario) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.assinatura_lote_pessoa (
  lote_id bigint not null references public.assinatura_lote(id) on delete cascade,
  pessoa_id bigint not null references public.assinatura_pessoa(id) on delete restrict,
  primary key (lote_id, pessoa_id)
);

create table if not exists public.assinatura_documento (
  id bigserial primary key,
  lote_id bigint not null references public.assinatura_lote(id) on delete cascade,
  template_id bigint not null references public.assinatura_template(id) on delete restrict,
  pessoa_id bigint not null references public.assinatura_pessoa(id) on delete restrict,
  jovem_id bigint references public.jovem(idjovem) on delete set null,
  nome_snapshot text not null,
  cabecalho_html text,
  conteudo_html text not null default '',
  status text not null default 'pendente' check (status in ('pendente','parcial','assinado','recusado','expirado','cancelado')),
  created_at timestamptz not null default now()
);

create index if not exists assinatura_documento_lote_idx on public.assinatura_documento (lote_id);
create index if not exists assinatura_documento_pessoa_idx on public.assinatura_documento (pessoa_id);
create index if not exists assinatura_documento_jovem_idx on public.assinatura_documento (jovem_id);

create table if not exists public.assinatura_documento_signatario (
  id bigserial primary key,
  documento_id bigint not null references public.assinatura_documento(id) on delete cascade,
  ordem int not null default 1,
  tipo_origem text not null check (tipo_origem in ('pessoa','tipo_pessoa')),
  pessoa_id bigint references public.assinatura_pessoa(id) on delete restrict,
  tipo_pessoa_id bigint references public.assinatura_tipo_pessoa(id) on delete restrict,
  rotulo text,
  obrigatorio boolean not null default true,
  status text not null default 'pendente' check (status in ('pendente','assinado','recusado','expirado')),
  token text,
  created_at timestamptz not null default now(),
  constraint assinatura_documento_signatario_ordem_ck check (ordem > 0)
);

create index if not exists assinatura_documento_signatario_doc_idx on public.assinatura_documento_signatario (documento_id, ordem, id);
create index if not exists assinatura_documento_signatario_pessoa_idx on public.assinatura_documento_signatario (pessoa_id);
create unique index if not exists assinatura_documento_signatario_token_uidx on public.assinatura_documento_signatario (token) where token is not null;

alter table public.assinatura_lote enable row level security;
alter table public.assinatura_lote_pessoa enable row level security;
alter table public.assinatura_documento enable row level security;
alter table public.assinatura_documento_signatario enable row level security;

drop policy if exists assinatura_lote_select on public.assinatura_lote;
create policy assinatura_lote_select on public.assinatura_lote for select to authenticated using (private.pode_acesso('assinatura_lotes'));
drop policy if exists assinatura_lote_write on public.assinatura_lote;
create policy assinatura_lote_write on public.assinatura_lote for all to authenticated using (private.pode_acesso('assinatura_lotes')) with check (private.pode_acesso('assinatura_lotes'));

drop policy if exists assinatura_lote_pessoa_select on public.assinatura_lote_pessoa;
create policy assinatura_lote_pessoa_select on public.assinatura_lote_pessoa for select to authenticated using (private.pode_acesso('assinatura_lotes'));
drop policy if exists assinatura_lote_pessoa_write on public.assinatura_lote_pessoa;
create policy assinatura_lote_pessoa_write on public.assinatura_lote_pessoa for all to authenticated using (private.pode_acesso('assinatura_lotes')) with check (private.pode_acesso('assinatura_lotes'));

drop policy if exists assinatura_documento_select on public.assinatura_documento;
create policy assinatura_documento_select on public.assinatura_documento for select to authenticated using (private.pode_acesso('assinatura_lotes'));
drop policy if exists assinatura_documento_write on public.assinatura_documento;
create policy assinatura_documento_write on public.assinatura_documento for all to authenticated using (private.pode_acesso('assinatura_lotes')) with check (private.pode_acesso('assinatura_lotes'));

drop policy if exists assinatura_documento_signatario_select on public.assinatura_documento_signatario;
create policy assinatura_documento_signatario_select on public.assinatura_documento_signatario for select to authenticated using (private.pode_acesso('assinatura_lotes'));
drop policy if exists assinatura_documento_signatario_write on public.assinatura_documento_signatario;
create policy assinatura_documento_signatario_write on public.assinatura_documento_signatario for all to authenticated using (private.pode_acesso('assinatura_lotes')) with check (private.pode_acesso('assinatura_lotes'));

grant select, insert, update, delete on public.assinatura_lote to authenticated;
grant select, insert, update, delete on public.assinatura_lote_pessoa to authenticated;
grant select, insert, update, delete on public.assinatura_documento to authenticated;
grant select, insert, update, delete on public.assinatura_documento_signatario to authenticated;
grant usage, select on sequence public.assinatura_lote_id_seq to authenticated;
grant usage, select on sequence public.assinatura_documento_id_seq to authenticated;
grant usage, select on sequence public.assinatura_documento_signatario_id_seq to authenticated;

insert into public.usuario_menu (idusuario, chave, liberado)
select u.idusuario, 'assinatura_lotes', false
from public.usuario u
on conflict (idusuario, chave) do nothing;
