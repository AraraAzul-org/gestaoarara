-- Armazenar logo de ramo e secao como dados binarios (bytea) no banco,
-- em vez de URL/caminho (text). Mantem a coluna antiga como logo_url para
-- nao perder registros ja existentes.

-- Tabela ramo
alter table public.ramo rename column logo to logo_url;
alter table public.ramo add column logo bytea;
alter table public.ramo add column logo_tipo text;

-- Tabela secao
alter table public.secao rename column logo to logo_url;
alter table public.secao add column logo bytea;
alter table public.secao add column logo_tipo text;
