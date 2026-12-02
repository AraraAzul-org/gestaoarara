-- Ficha de Espera: alinha as opções de seção com os ramos do sistema
-- (remove "Mista" dos nomes) e cria a permissão do dashboard por ramo.

update public.formulario_campo
set opcoes = (
  select jsonb_agg(
    case t.valor
      when 'Alcateia Mista (6,5 – 10 anos)' then 'Alcateia (6,5 – 10 anos)'
      when 'Tropa Escoteira Mista (11 – 14 anos)' then 'Tropa Escoteira (11 – 14 anos)'
      when 'Tropa Sênior Mista (15 – 17 anos)' then 'Tropa Sênior (15 – 17 anos)'
      else t.valor
    end
    order by t.ordinalidade
  )
  from jsonb_array_elements_text(opcoes) with ordinality as t(valor, ordinalidade)
)
where formulario_id = (select id from public.formulario where slug = 'ficha-espera-arara-azul')
  and chave in ('secao_ingresso', 'familiar_secao', 'amigo_secao');

-- Inscrições já gravadas passam a usar os novos nomes.
update public.ficha_espera_inscricao
set
  secao_ingresso = replace(replace(replace(secao_ingresso, 'Alcateia Mista', 'Alcateia'), 'Tropa Escoteira Mista', 'Tropa Escoteira'), 'Tropa Sênior Mista', 'Tropa Sênior'),
  familiar_secao = replace(replace(replace(familiar_secao, 'Alcateia Mista', 'Alcateia'), 'Tropa Escoteira Mista', 'Tropa Escoteira'), 'Tropa Sênior Mista', 'Tropa Sênior'),
  amigo_secao = replace(replace(replace(amigo_secao, 'Alcateia Mista', 'Alcateia'), 'Tropa Escoteira Mista', 'Tropa Escoteira'), 'Tropa Sênior Mista', 'Tropa Sênior')
where secao_ingresso like '%Mista%'
   or familiar_secao like '%Mista%'
   or amigo_secao like '%Mista%';

-- Dashboard restrito a quem já dirige a Ficha de Espera.
insert into public.usuario_menu (idusuario, chave, liberado)
select
  u.idusuario,
  'fichaespera_dashboard',
  coalesce((
    select m.liberado
    from public.usuario_menu m
    where m.idusuario = u.idusuario and m.chave = 'fichaespera'
  ), false)
from public.usuario u
on conflict (idusuario, chave) do nothing;
