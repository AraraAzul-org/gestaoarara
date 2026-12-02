-- Une a seção informativa "5. Informações de saúde..." com a primeira pergunta
-- (uso de medicação), reduzindo uma etapa do formulário público.

do $$
declare
  v_formulario bigint;
  v_intro bigint;
  v_medicacao bigint;
begin
  select id into v_formulario from public.formulario where slug = 'ficha-espera-arara-azul';
  if v_formulario is null then
    return;
  end if;

  select id into v_intro from public.formulario_secao
   where formulario_id = v_formulario and chave = 'saude_intro';
  select id into v_medicacao from public.formulario_secao
   where formulario_id = v_formulario and chave = 'medicacao';

  if v_intro is null or v_medicacao is null then
    return;
  end if;

  update public.formulario_campo
     set secao_id = v_intro, ordem = 1, updated_at = now()
   where secao_id = v_medicacao and ativo;

  update public.formulario_secao
     set informativa = false,
         titulo = '5. Informações de saúde e necessidades específicas',
         updated_at = now()
   where id = v_intro;

  delete from public.formulario_secao where id = v_medicacao;
end $$;
