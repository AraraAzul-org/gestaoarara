-- Etapa 4 assinatura: fluxo por upload do PDF assinado (gov.br / certificado digital).
-- O sistema não assina nada juridicamente: apenas controla o fluxo e guarda as versões.

alter table public.assinatura_documento_signatario
  add column if not exists arquivo_path text,
  add column if not exists assinado_em timestamptz;

alter table public.assinatura_documento
  add column if not exists arquivo_atual_path text,
  add column if not exists arquivo_atual_nome text,
  add column if not exists concluido_em timestamptz;

-- Histórico de versões assinadas enviadas por cada signatário.
create table if not exists public.assinatura_documento_arquivo (
  id bigserial primary key,
  documento_id bigint not null references public.assinatura_documento(id) on delete cascade,
  signatario_id bigint references public.assinatura_documento_signatario(id) on delete set null,
  arquivo_path text not null,
  nome_arquivo text,
  tamanho bigint,
  hash text,
  created_at timestamptz not null default now()
);

create index if not exists assinatura_documento_arquivo_doc_idx
  on public.assinatura_documento_arquivo (documento_id, created_at);

alter table public.assinatura_documento_arquivo enable row level security;

drop policy if exists assinatura_documento_arquivo_select on public.assinatura_documento_arquivo;
create policy assinatura_documento_arquivo_select on public.assinatura_documento_arquivo
  for select to authenticated using (private.pode_acesso('assinatura_lotes'));

drop policy if exists assinatura_documento_arquivo_write on public.assinatura_documento_arquivo;
create policy assinatura_documento_arquivo_write on public.assinatura_documento_arquivo
  for all to authenticated using (private.pode_acesso('assinatura_lotes'))
  with check (private.pode_acesso('assinatura_lotes'));

-- Bucket privado para os PDFs assinados.
insert into storage.buckets (id, name, public)
values ('assinatura-documentos', 'assinatura-documentos', false)
on conflict (id) do nothing;
