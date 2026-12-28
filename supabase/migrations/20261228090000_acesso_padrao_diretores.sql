-- Pré-cadastra o padrão de acesso completo (todos os menus liberados)
-- para todas as funções de Diretor (cargos cujo nome começa com "Diretor").
do $$
declare
  chaves text[] := array[
    'inicio','jovens','promessas','lencos','campanhas',
    'fichaespera','fichaespera_mensagens','fichaespera_config',
    'assinatura_pessoas','assinatura_tipos_pessoa','assinatura_templates','assinatura_lotes','assinatura_documentos',
    'loja_categorias','loja_produtos','loja_pedidos','loja_consulta','loja_compras','loja_faltantes','estoque',
    'entregablocos','fornecedoresconsulta','acessospadrao','usuarios','ramos','secoes','funcoes','situacoes',
    'fornecedores','campanha','avaliacoes','perguntas','lencoscadastro','minhas-avaliacoes','meu-ppf',
    'meus-assessorados','parecer','resultados','acessolog','logbackup'
  ];
  c record;
begin
  for c in select idcargo from public.cargo where descricao ilike 'Diretor%' order by idcargo loop
    delete from public.acesso_padrao where perfil = 'funcao' and idcargo = c.idcargo;
    insert into public.acesso_padrao (perfil, idcargo, chave, permitido)
    select 'funcao', c.idcargo, ch, true
    from unnest(chaves) as ch
    on conflict do nothing;
  end loop;
end $$;
