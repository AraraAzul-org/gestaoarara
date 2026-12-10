-- Numeração dos lotes no formato ano-sequência (ex.: 2026-001).
alter table public.assinatura_lote add column if not exists numero text;

with base as (
  select id,
         to_char(created_at at time zone 'America/Sao_Paulo', 'YYYY') as ano,
         row_number() over (
           partition by to_char(created_at at time zone 'America/Sao_Paulo', 'YYYY')
           order by created_at, id
         ) as seq
  from public.assinatura_lote
  where numero is null
)
update public.assinatura_lote l
set numero = base.ano || '-' || lpad(base.seq::text, 3, '0')
from base
where base.id = l.id;

create unique index if not exists assinatura_lote_numero_uidx
  on public.assinatura_lote (numero)
  where numero is not null;

-- Consulta de documentos: permissão própria e leitura das tabelas envolvidas.
create policy assinatura_documento_select_consulta on public.assinatura_documento
  for select to authenticated using (private.pode_acesso('assinatura_documentos'));
create policy assinatura_lote_select_consulta on public.assinatura_lote
  for select to authenticated using (private.pode_acesso('assinatura_documentos'));
create policy assinatura_template_select_consulta on public.assinatura_template
  for select to authenticated using (private.pode_acesso('assinatura_documentos'));
create policy assinatura_pessoa_select_consulta on public.assinatura_pessoa
  for select to authenticated using (private.pode_acesso('assinatura_documentos'));

insert into public.usuario_menu (idusuario, chave, liberado)
select u.idusuario, 'assinatura_documentos', false
from public.usuario u
on conflict (idusuario, chave) do nothing;

-- O PDF da consulta também pode ser aberto por quem só tem a permissão de documentos.
drop policy if exists assinatura_documentos_storage_select on storage.objects;
create policy assinatura_documentos_storage_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'assinatura-documentos'
    and (private.pode_acesso('assinatura_lotes') or private.pode_acesso('assinatura_documentos'))
  );
