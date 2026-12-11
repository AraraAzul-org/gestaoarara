-- Loja (Etapa 2): apoio ao cadastro de Categoria e Produto.
-- A imagem fica no banco (bytea) e só é lida/exibida sob demanda.

alter table public.produto
  add column if not exists tem_imagem boolean generated always as (imagem is not null) stored;

create or replace function public.loja_definir_imagem_produto(p_id_produto bigint, p_base64 text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.pode_acesso('loja_produtos') then
    raise exception 'Sem permissão.';
  end if;
  if p_base64 is null then
    update public.produto set imagem = null, updated_at = now() where id_produto = p_id_produto;
  else
    update public.produto set imagem = decode(p_base64, 'base64'), updated_at = now() where id_produto = p_id_produto;
  end if;
end;
$$;

create or replace function public.loja_imagem_produto(p_id_produto bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_imagem bytea;
  v_mime text;
begin
  if not (private.pode_acesso('loja_produtos') or private.pode_acesso('loja_pedidos') or private.pode_acesso('loja_consulta')) then
    raise exception 'Sem permissão.';
  end if;
  select imagem into v_imagem from public.produto where id_produto = p_id_produto;
  if v_imagem is null then
    return null;
  end if;
  if substring(v_imagem from 1 for 3) = '\xffd8ff'::bytea then
    v_mime := 'image/jpeg';
  elsif substring(v_imagem from 1 for 8) = '\x89504e470d0a1a0a'::bytea then
    v_mime := 'image/png';
  else
    return null;
  end if;
  return jsonb_build_object('mime', v_mime, 'base64', encode(v_imagem, 'base64'));
end;
$$;

revoke all on function public.loja_definir_imagem_produto(bigint, text) from public;
revoke all on function public.loja_imagem_produto(bigint) from public;
grant execute on function public.loja_definir_imagem_produto(bigint, text) to authenticated;
grant execute on function public.loja_imagem_produto(bigint) to authenticated;
