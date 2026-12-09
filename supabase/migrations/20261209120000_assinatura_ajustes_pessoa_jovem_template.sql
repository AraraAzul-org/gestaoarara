-- Ajustes solicitados (assinatura/jovem): limpeza campos pessoa, vinculo jovem->pessoa, template sem rodape.
alter table public.assinatura_pessoa
  drop column if exists parentesco,
  drop column if exists estado_civil,
  drop column if exists escolaridade,
  drop column if exists local_trabalho;

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='assinatura_pessoa' and column_name='contato'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='assinatura_pessoa' and column_name='fone'
  ) then
    alter table public.assinatura_pessoa rename column contato to fone;
  end if;
end $$;

alter table public.jovem
  add column if not exists idpessoa bigint null references public.assinatura_pessoa(id) on delete set null;
create index if not exists jovem_idpessoa_idx on public.jovem (idpessoa);

alter table public.assinatura_template
  drop column if exists rodape;
