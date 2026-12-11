-- Loja (Etapas 3 e 4): criação/edição transacional de pedidos e leitura de
-- fornecedores por quem opera compras.

drop policy if exists loja_fornecedor_consulta on public.fornecedor;
create policy loja_fornecedor_consulta on public.fornecedor
  for select to authenticated
  using (private.pode_acesso('loja_compras'));

create or replace function public.loja_criar_pedido(p_itens jsonb)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id bigint;
  v_item jsonb;
  v_produto bigint;
  v_qtd integer;
  v_preco numeric(12,2);
  v_status char(1);
begin
  if not private.pode_acesso('loja_pedidos') then
    raise exception 'Sem permissão.';
  end if;
  if jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) = 0 then
    raise exception 'Informe pelo menos um item.';
  end if;

  insert into public.pedido_cab default values returning id_pedido into v_id;

  for v_item in select * from jsonb_array_elements(p_itens) loop
    v_produto := nullif(v_item->>'id_produto', '')::bigint;
    v_qtd := nullif(v_item->>'quant_sol', '')::integer;
    if v_produto is null or v_qtd is null or v_qtd <= 0 then
      raise exception 'Item inválido.';
    end if;
    if exists (select 1 from public.pedido_item i where i.id_pedido = v_id and i.id_produto = v_produto) then
      raise exception 'O mesmo produto não pode aparecer duas vezes no pedido.';
    end if;
    select p.preco, p.status into v_preco, v_status from public.produto p where p.id_produto = v_produto;
    if not found then raise exception 'Produto não encontrado.'; end if;
    if v_status <> 'A' then raise exception 'Produto inativo não pode entrar em um novo pedido.'; end if;
    insert into public.pedido_item (id_pedido, id_produto, quant_sol, valor)
    values (v_id, v_produto, v_qtd, v_preco);
  end loop;

  return v_id;
end;
$$;

create or replace function public.loja_salvar_pedido(p_id_pedido bigint, p_itens jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status char(1);
  v_ramo bigint;
  v_item jsonb;
  v_produto bigint;
  v_qtd integer;
  v_preco numeric(12,2);
  v_prodstatus char(1);
  v_atend integer;
  v_canc integer;
  v_ids bigint[] := '{}';
begin
  if not (private.pode_acesso('loja_pedidos') or private.pode_acesso('loja_consulta')) then
    raise exception 'Sem permissão.';
  end if;

  select p.status, p.id_ramo into v_status, v_ramo
  from public.pedido_cab p where p.id_pedido = p_id_pedido
  for update;
  if not found then raise exception 'Pedido não encontrado.'; end if;
  if v_status <> 'A' then raise exception 'Somente pedido aberto pode ser editado.'; end if;
  if not (private.eh_dirigente() or v_ramo = private.meu_idramo()) then
    raise exception 'Sem permissão para este pedido.';
  end if;
  if jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) = 0 then
    raise exception 'Informe pelo menos um item.';
  end if;

  for v_item in select * from jsonb_array_elements(p_itens) loop
    v_produto := nullif(v_item->>'id_produto', '')::bigint;
    v_qtd := nullif(v_item->>'quant_sol', '')::integer;
    if v_produto is null or v_qtd is null or v_qtd <= 0 then
      raise exception 'Item inválido.';
    end if;
    if v_produto = any(v_ids) then
      raise exception 'O mesmo produto não pode aparecer duas vezes no pedido.';
    end if;
    v_ids := array_append(v_ids, v_produto);

    select i.quant_atend, i.quant_cancela into v_atend, v_canc
    from public.pedido_item i where i.id_pedido = p_id_pedido and i.id_produto = v_produto;

    if found then
      if v_qtd < v_atend + v_canc then
        raise exception 'A quantidade não pode ser menor que o atendido + cancelado (%).', v_atend + v_canc;
      end if;
      update public.pedido_item set quant_sol = v_qtd
      where id_pedido = p_id_pedido and id_produto = v_produto;
    else
      select p.preco, p.status into v_preco, v_prodstatus from public.produto p where p.id_produto = v_produto;
      if not found then raise exception 'Produto não encontrado.'; end if;
      if v_prodstatus <> 'A' then raise exception 'Produto inativo não pode entrar em um novo pedido.'; end if;
      insert into public.pedido_item (id_pedido, id_produto, quant_sol, valor)
      values (p_id_pedido, v_produto, v_qtd, v_preco);
    end if;
  end loop;

  -- Remove os itens que saíram da lista (o trigger bloqueia os que têm entrega).
  delete from public.pedido_item i
  where i.id_pedido = p_id_pedido and not (i.id_produto = any(v_ids));
end;
$$;

revoke all on function public.loja_criar_pedido(jsonb) from public;
revoke all on function public.loja_salvar_pedido(bigint, jsonb) from public;
grant execute on function public.loja_criar_pedido(jsonb) to authenticated;
grant execute on function public.loja_salvar_pedido(bigint, jsonb) to authenticated;
