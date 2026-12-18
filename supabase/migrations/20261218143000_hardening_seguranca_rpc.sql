-- Hardening de segurança (revisão 2026-12-18)
-- 1) Restringe execução de RPCs internas (revoga PUBLIC/anon; mantém authenticated/service_role/postgres).
--    Mantém públicas apenas: site_contato_registrar e site_registrar_evento.
-- 2) Defesa em profundidade: distribuição de campanha só com status 'iniciada'.
-- 3) Fixa search_path mutável em funções sinalizadas pelo linter.

-- 1) Revogar EXECUTE de anon/PUBLIC nas RPCs internas expostas
revoke all on function public.cancelar_avaliacao(bigint) from public, anon;
revoke all on function public.concluir_nivel(bigint, bigint, text) from public, anon;
revoke all on function public.gerar_avaliacao_selecionados(bigint, bigint[]) from public, anon;
revoke all on function public.gerar_ppf(bigint, bigint) from public, anon;
revoke all on function public.loja_atender_item(bigint, integer) from public, anon;
revoke all on function public.loja_atualizar_compra(bigint) from public, anon;
revoke all on function public.loja_cancelar_item(bigint, integer) from public, anon;
revoke all on function public.loja_criar_pedido(jsonb, bigint) from public, anon;
revoke all on function public.loja_definir_imagem_produto(bigint, text) from public, anon;
revoke all on function public.loja_estornar_item(bigint, integer) from public, anon;
revoke all on function public.loja_excluir_compra(bigint) from public, anon;
revoke all on function public.loja_faltantes() from public, anon;
revoke all on function public.loja_imagem_produto(bigint) from public, anon;
revoke all on function public.loja_reabrir_compra(bigint) from public, anon;
revoke all on function public.loja_salvar_pedido(bigint, jsonb) from public, anon;
revoke all on function public.registrar_acerto_avulso(bigint, integer, date) from public, anon;
revoke all on function public.registrar_acesso(text) from public, anon;
revoke all on function public.registrar_entrega_avulsa(bigint, text, bigint, text, date, integer) from public, anon;
revoke all on function public.site_analytics_resumo(integer) from public, anon;
revoke all on function public.site_audit_registrar(text, text, text, jsonb, jsonb) from public, anon;
revoke all on function public.site_contato_marcar_envio(bigint, boolean, text) from public, anon;
revoke all on function public.site_definir_papeis_usuario(bigint, text[], text[]) from public, anon;
revoke all on function public.site_listar_usuarios_busca(text) from public, anon;
revoke all on function public.site_modulos_do_usuario_atual() from public, anon;

-- Garante EXECUTE para authenticated onde já era esperado (idempotente)
grant execute on function public.cancelar_avaliacao(bigint) to authenticated;
grant execute on function public.concluir_nivel(bigint, bigint, text) to authenticated;
grant execute on function public.gerar_avaliacao_selecionados(bigint, bigint[]) to authenticated;
grant execute on function public.gerar_ppf(bigint, bigint) to authenticated;
grant execute on function public.loja_atender_item(bigint, integer) to authenticated;
grant execute on function public.loja_atualizar_compra(bigint) to authenticated;
grant execute on function public.loja_cancelar_item(bigint, integer) to authenticated;
grant execute on function public.loja_criar_pedido(jsonb, bigint) to authenticated;
grant execute on function public.loja_definir_imagem_produto(bigint, text) to authenticated;
grant execute on function public.loja_estornar_item(bigint, integer) to authenticated;
grant execute on function public.loja_excluir_compra(bigint) to authenticated;
grant execute on function public.loja_faltantes() to authenticated;
grant execute on function public.loja_imagem_produto(bigint) to authenticated;
grant execute on function public.loja_reabrir_compra(bigint) to authenticated;
grant execute on function public.loja_salvar_pedido(bigint, jsonb) to authenticated;
grant execute on function public.registrar_acerto_avulso(bigint, integer, date) to authenticated;
grant execute on function public.registrar_acesso(text) to authenticated;
grant execute on function public.registrar_entrega_avulsa(bigint, text, bigint, text, date, integer) to authenticated;
grant execute on function public.site_analytics_resumo(integer) to authenticated;
grant execute on function public.site_audit_registrar(text, text, text, jsonb, jsonb) to authenticated;
grant execute on function public.site_contato_marcar_envio(bigint, boolean, text) to authenticated;
grant execute on function public.site_definir_papeis_usuario(bigint, text[], text[]) to authenticated;
grant execute on function public.site_listar_usuarios_busca(text) to authenticated;
grant execute on function public.site_modulos_do_usuario_atual() to authenticated;

-- 2) Guarda de status da campanha nas RPCs de distribuição
create or replace function public.registrar_retirada(
  p_idbloco bigint,
  p_tipo text,
  p_idpessoa bigint,
  p_descricao text,
  p_dataretirada date
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_idcampanha bigint;
  v_quant integer;
  v_situacao text;
  v_nome text;
  v_status text;
begin
  if not (private.pode_acesso('campanha') or private.pode_acesso('entregablocos')) then
    raise exception 'Sem permissão para entregar blocos.' using errcode = '42501';
  end if;
  if p_tipo not in ('Associado', 'Jovem') then
    raise exception 'Escolha um associado ou jovem da lista.';
  end if;
  if p_idpessoa is null or p_dataretirada is null then
    raise exception 'Informe a pessoa e a data da retirada.';
  end if;

  select b.idcampanha, b.quantbilhetes, c.status
    into v_idcampanha, v_quant, v_status
  from public.campanha_bloco b
  join public.campanha c on c.idcampanha = b.idcampanha
  where b.idbloco = p_idbloco;
  if v_idcampanha is null then
    raise exception 'Bloco não encontrado.';
  end if;
  if v_status is distinct from 'iniciada' then
    if v_status = 'rascunho' then
      raise exception 'Inicie a campanha antes de distribuir blocos ou bilhetes.';
    elsif v_status = 'finalizada' then
      raise exception 'Campanha finalizada: não é possível distribuir blocos ou bilhetes.';
    else
      raise exception 'Só é possível distribuir blocos ou bilhetes com a campanha iniciada.';
    end if;
  end if;

  select situacao into v_situacao
  from public.campanha_distribuicao where idbloco = p_idbloco;
  if v_situacao is distinct from 'disponivel' then
    raise exception 'Este bloco não está disponível para retirada.';
  end if;

  if p_tipo = 'Associado' then
    select nome into v_nome from public.usuario
    where idusuario = p_idpessoa and ativo;
  else
    select nome into v_nome from public.jovem
    where idjovem = p_idpessoa and ativo;
  end if;
  if v_nome is null then
    raise exception 'Pessoa não encontrada ou inativa.';
  end if;

  update public.campanha_distribuicao
     set tipo = p_tipo,
         idassociado = case when p_tipo = 'Associado' then p_idpessoa end,
         idjovem = case when p_tipo = 'Jovem' then p_idpessoa end,
         nome = v_nome,
         descricao = nullif(btrim(coalesce(p_descricao, '')), ''),
         dataretirada = p_dataretirada,
         quantrifas = v_quant,
         dataacerto = null,
         quantvendida = 0,
         valoracerto = 0,
         situacao = 'retirado'
   where idbloco = p_idbloco;
end;
$$;

create or replace function public.registrar_acerto(
  p_idbloco bigint,
  p_quantvendida integer,
  p_dataacerto date
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_quantrifas integer;
  v_situacao text;
  v_valorbilhete numeric;
  v_status text;
begin
  if not (private.pode_acesso('campanha') or private.pode_acesso('entregablocos')) then
    raise exception 'Sem permissão para acertar blocos.' using errcode = '42501';
  end if;
  if p_quantvendida is null or p_quantvendida < 0 then
    raise exception 'Informe uma quantidade válida de rifas vendidas.';
  end if;

  select d.quantrifas, d.situacao, c.valorbilhete, c.status
    into v_quantrifas, v_situacao, v_valorbilhete, v_status
  from public.campanha_distribuicao d
  join public.campanha_bloco b on b.idbloco = d.idbloco
  join public.campanha c on c.idcampanha = d.idcampanha
  where d.idbloco = p_idbloco;

  if v_quantrifas is null then
    raise exception 'Bloco não encontrado.';
  end if;
  if v_status is distinct from 'iniciada' then
    if v_status = 'rascunho' then
      raise exception 'Inicie a campanha antes de distribuir blocos ou bilhetes.';
    elsif v_status = 'finalizada' then
      raise exception 'Campanha finalizada: não é possível distribuir blocos ou bilhetes.';
    else
      raise exception 'Só é possível distribuir blocos ou bilhetes com a campanha iniciada.';
    end if;
  end if;
  if v_situacao <> 'retirado' then
    raise exception 'O bloco precisa estar retirado antes do acerto.';
  end if;
  if p_quantvendida > v_quantrifas then
    raise exception 'A quantidade vendida não pode passar das rifas retiradas.';
  end if;

  update public.campanha_distribuicao
     set quantvendida = p_quantvendida,
         valoracerto = round(p_quantvendida * v_valorbilhete, 2),
         dataacerto = coalesce(p_dataacerto, current_date),
         situacao = 'acertado'
   where idbloco = p_idbloco;
end;
$$;

create or replace function public.registrar_entrega_avulsa(
  p_idcampanha bigint,
  p_tipo text,
  p_idpessoa bigint,
  p_descricao text,
  p_dataretirada date,
  p_quantrifas integer
)
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_nome text;
  v_status text;
begin
  if not (private.pode_acesso('campanha') or private.pode_acesso('entregablocos')) then
    raise exception 'Sem permissão para entregar ingressos.' using errcode = '42501';
  end if;
  if p_tipo not in ('Associado', 'Jovem') then
    raise exception 'Escolha um associado ou jovem da lista.';
  end if;
  if p_idpessoa is null or p_dataretirada is null then
    raise exception 'Informe a pessoa e a data da entrega.';
  end if;
  if p_quantrifas is null or p_quantrifas <= 0 then
    raise exception 'Informe uma quantidade válida de ingressos entregues.';
  end if;

  select c.status into v_status
  from public.campanha c
  where c.idcampanha = p_idcampanha and c.tipo = 'ingresso';
  if v_status is null then
    raise exception 'Campanha não encontrada ou não está no modo Ingresso.';
  end if;
  if v_status is distinct from 'iniciada' then
    if v_status = 'rascunho' then
      raise exception 'Inicie a campanha antes de distribuir blocos ou bilhetes.';
    elsif v_status = 'finalizada' then
      raise exception 'Campanha finalizada: não é possível distribuir blocos ou bilhetes.';
    else
      raise exception 'Só é possível distribuir blocos ou bilhetes com a campanha iniciada.';
    end if;
  end if;

  if p_tipo = 'Associado' then
    select nome into v_nome from public.usuario
    where idusuario = p_idpessoa and ativo;
  else
    select nome into v_nome from public.jovem
    where idjovem = p_idpessoa and ativo;
  end if;
  if v_nome is null then
    raise exception 'Pessoa não encontrada ou inativa.';
  end if;

  insert into public.campanha_distribuicao
    (idcampanha, idbloco, tipo, idassociado, idjovem, nome, descricao,
     dataretirada, quantrifas, situacao)
  values
    (p_idcampanha, null, p_tipo,
     case when p_tipo = 'Associado' then p_idpessoa end,
     case when p_tipo = 'Jovem' then p_idpessoa end,
     v_nome,
     nullif(btrim(coalesce(p_descricao, '')), ''),
     p_dataretirada,
     p_quantrifas,
     'retirado');
end;
$$;

create or replace function public.registrar_acerto_avulso(
  p_iddistribuicao bigint,
  p_quantvendida integer,
  p_dataacerto date
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_quantrifas integer;
  v_situacao text;
  v_valorbilhete numeric;
  v_status text;
begin
  if not (private.pode_acesso('campanha') or private.pode_acesso('entregablocos')) then
    raise exception 'Sem permissão para acertar entregas.' using errcode = '42501';
  end if;
  if p_quantvendida is null or p_quantvendida < 0 then
    raise exception 'Informe uma quantidade válida de ingressos vendidos.';
  end if;

  select d.quantrifas, d.situacao, c.valorbilhete, c.status
    into v_quantrifas, v_situacao, v_valorbilhete, v_status
  from public.campanha_distribuicao d
  join public.campanha c on c.idcampanha = d.idcampanha
  where d.iddistribuicao = p_iddistribuicao
    and d.idbloco is null;

  if v_quantrifas is null then
    raise exception 'Entrega não encontrada.';
  end if;
  if v_status is distinct from 'iniciada' then
    if v_status = 'rascunho' then
      raise exception 'Inicie a campanha antes de distribuir blocos ou bilhetes.';
    elsif v_status = 'finalizada' then
      raise exception 'Campanha finalizada: não é possível distribuir blocos ou bilhetes.';
    else
      raise exception 'Só é possível distribuir blocos ou bilhetes com a campanha iniciada.';
    end if;
  end if;
  if v_situacao <> 'retirado' then
    raise exception 'A entrega precisa estar retirada antes do acerto.';
  end if;
  if p_quantvendida > v_quantrifas then
    raise exception 'A quantidade vendida não pode passar dos ingressos entregues.';
  end if;

  update public.campanha_distribuicao
     set quantvendida = p_quantvendida,
         valoracerto = round(p_quantvendida * v_valorbilhete, 2),
         dataacerto = coalesce(p_dataacerto, current_date),
         situacao = 'acertado'
   where iddistribuicao = p_iddistribuicao;
end;
$$;

-- 3) search_path fixo nas funções sinalizadas
create or replace function public.ficha_espera_mensagem_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function private.normalizar_nome(txt text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  palavras text[];
  resultado text[] := '{}';
  i int;
  p text;
  particulas text[] := array['de','da','do','dos','das','e','em','no','na','nos','nas','a','o','os','as','di','du','del','della','van','von','y'];
begin
  if txt is null then return null; end if;
  palavras := regexp_split_to_array(btrim(txt), '\s+');
  if array_length(palavras, 1) is null then return txt; end if;
  for i in 1..array_length(palavras, 1) loop
    p := lower(palavras[i]);
    if i > 1 and p = any(particulas) then
      resultado := array_append(resultado, p);
    else
      resultado := array_append(resultado, initcap(p));
    end if;
  end loop;
  return array_to_string(resultado, ' ');
end;
$$;

create or replace function private.loja_rpc_ligada()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(current_setting('loja.rpc', true), '') = 'on';
$$;
