-- Loja (Etapa 5): tela de faltantes.
-- Para cada produto: pendente somado dos pedidos abertos, estoque atual e faltante.
-- Retorna somente faltante > 0. Função security definer para agregar todos os
-- pedidos abertos sem expor pedidos de outros ramos ao usuário.

create or replace function public.loja_faltantes()
returns table (
  id_produto bigint,
  descricao text,
  status char(1),
  quant_estoque integer,
  pendente bigint,
  faltante bigint
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.pode_acesso('loja_faltantes') then
    raise exception 'Sem permissão.';
  end if;

  return query
    select x.id_produto, x.descricao, x.status, x.quant_estoque, x.pendente, x.faltante
    from (
      select
        p.id_produto,
        p.descricao,
        p.status,
        p.quant_estoque,
        coalesce(sum(
          case when c.id_pedido is not null
            then i.quant_sol - i.quant_atend - i.quant_cancela
            else 0
          end
        ), 0)::bigint as pendente,
        (coalesce(sum(
          case when c.id_pedido is not null
            then i.quant_sol - i.quant_atend - i.quant_cancela
            else 0
          end
        ), 0) - p.quant_estoque)::bigint as faltante
      from public.produto p
      left join public.pedido_item i on i.id_produto = p.id_produto
      left join public.pedido_cab c on c.id_pedido = i.id_pedido and c.status = 'A'
      group by p.id_produto, p.descricao, p.status, p.quant_estoque
    ) x
    where x.faltante > 0
    order by x.descricao;
end;
$$;

revoke all on function public.loja_faltantes() from public;
grant execute on function public.loja_faltantes() to authenticated;
