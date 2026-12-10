-- Etapa 4 assinatura: permite que usuários com a permissão assinatura_lotes
-- leiam os PDFs assinados do bucket privado (para "Ver / PDF" no detalhe do lote).
drop policy if exists assinatura_documentos_storage_select on storage.objects;
create policy assinatura_documentos_storage_select on storage.objects
  for select to authenticated
  using (bucket_id = 'assinatura-documentos' and private.pode_acesso('assinatura_lotes'));
