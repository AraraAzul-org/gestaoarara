alter table public.secao
  add column if not exists idresponsavel bigint references public.assinatura_pessoa(id) on delete set null;

create index if not exists secao_idresponsavel_idx on public.secao(idresponsavel);

create or replace view public.v_assinatura_pessoa_voluntaria as
select distinct p.id as idpessoa, p.nome
from public.assinatura_pessoa p
join public.assinatura_pessoa_tipo pt on pt.pessoa_id = p.id
join public.assinatura_tipo_pessoa t on t.id = pt.tipo_pessoa_id
where p.ativo = true and lower(t.nome) = 'volunt?rio'
order by p.nome;

grant select on public.v_assinatura_pessoa_voluntaria to authenticated;
