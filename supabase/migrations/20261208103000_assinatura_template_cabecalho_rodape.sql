-- Cabecalho e rodape configuraveis por template (modulo assinatura, isolado).
alter table public.assinatura_template
  add column if not exists cabecalho text,
  add column if not exists rodape text;
