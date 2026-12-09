-- Adiciona CPF ao cadastro de jovem (opcional, unico quando informado).
alter table public.jovem
  add column if not exists cpf text;

create unique index if not exists jovem_cpf_uidx
  on public.jovem (regexp_replace(cpf, '\D', '', 'g'))
  where cpf is not null and char_length(regexp_replace(cpf, '\D', '', 'g')) = 11;
