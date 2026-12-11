-- Código de validação do documento: vai no PDF gerado e é conferido no upload,
-- garantindo que o arquivo assinado devolvido é o mesmo que foi enviado.
alter table public.assinatura_documento
  add column if not exists codigo_validacao text not null
  default upper(substr(md5(random()::text), 1, 12));
