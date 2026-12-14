-- Adiciona campo logo em ramo e secao (texto: caminho/URL da imagem).
alter table public.ramo add column if not exists logo text;
alter table public.secao add column if not exists logo text;

create index if not exists ramo_logo_idx on public.ramo(logo);
create index if not exists secao_logo_idx on public.secao(logo);
