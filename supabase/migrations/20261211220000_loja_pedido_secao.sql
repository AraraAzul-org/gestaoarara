-- Loja: pedido com seção. O dirigente pode escolher a seção do pedido;
-- para os demais, a seção é a do próprio cadastro (somente leitura na tela).

create or replace function private.loja_pedido_cab_bi()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_secao bigint;
begin
  new.id_usuario := private.meu_idusuario();
  v_secao := new.id_secao;
  if v_secao is null or not private.eh_dirigente() then
    select u.idsecao into v_secao from public.usuario u where u.idusuario = private.meu_idusuario();
  end if;
  new.id_secao := v_secao;
  if v_secao is not null then
    select s.idramo into new.id_ramo from public.secao s where s.idsecao = v_secao;
  else
    new.id_ramo := null;
  end if;
  new.data := coalesce(new.data, current_date);
  new.status := 'A';
  new.valor_total := 0;
  return new;
end;
$$;
revoke all on function private.loja_pedido_cab_bi() from public;

drop function if exists public.loja_criar_pedido(jsonb);

create or replace function public.loja_criar_pedido(p_itens jsonb, p_id_secao bigint default null)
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

  insert into public.pedido_cab (id_secao) values (p_id_secao) returning id_pedido into v_id;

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
revoke all on function public.loja_criar_pedido(jsonb, bigint) from public;
grant execute on function public.loja_criar_pedido(jsonb, bigint) to authenticated;
