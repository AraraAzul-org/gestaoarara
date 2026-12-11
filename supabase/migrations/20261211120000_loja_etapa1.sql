-- Loja (Etapa 1): modelo de dados, restrições, funções transacionais e RLS.
-- Nomes de tabelas/colunas seguem a especificação funcional do módulo.

-- ============================================================
-- Cadastros
-- ============================================================
create table if not exists public.categoria (
  id_categoria bigserial primary key,
  descricao text not null,
  constraint categoria_descricao_ck check (char_length(btrim(descricao)) > 0)
);
create unique index if not exists categoria_descricao_uidx on public.categoria (lower(btrim(descricao)));

create table if not exists public.produto (
  id_produto bigserial primary key,
  descricao text not null,
  id_categoria bigint not null references public.categoria(id_categoria) on delete restrict,
  quant_estoque integer not null default 0,
  imagem bytea,
  preco numeric(12,2) not null default 0,
  status char(1) not null default 'A',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint produto_status_ck check (status in ('A','I')),
  constraint produto_estoque_ck check (quant_estoque >= 0),
  constraint produto_preco_ck check (preco >= 0),
  constraint produto_descricao_ck check (char_length(btrim(descricao)) > 0)
);
create index if not exists produto_categoria_idx on public.produto (id_categoria);
create index if not exists produto_descricao_idx on public.produto (lower(descricao));

-- ============================================================
-- Compras (entrada de estoque)
-- ============================================================
create table if not exists public.compra_cab (
  id_compra bigserial primary key,
  nota text not null,
  id_fornecedor bigint not null references public.fornecedor(idfornecedor) on delete restrict,
  data date not null default current_date,
  status char(1) not null default 'R',
  total_nota numeric(12,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint compra_cab_status_ck check (status in ('A','R')),
  constraint compra_cab_total_ck check (total_nota >= 0),
  constraint compra_cab_nota_ck check (char_length(btrim(nota)) > 0)
);
create index if not exists compra_cab_fornecedor_idx on public.compra_cab (id_fornecedor);
create index if not exists compra_cab_data_idx on public.compra_cab (data);

create table if not exists public.compra_item (
  id_compra_item bigserial primary key,
  id_compra bigint not null references public.compra_cab(id_compra) on delete cascade,
  id_produto bigint not null references public.produto(id_produto) on delete restrict,
  quantidade integer not null,
  valor_unitario numeric(12,2) not null,
  valor_total numeric(12,2) generated always as ((quantidade::numeric) * valor_unitario) stored,
  constraint compra_item_quantidade_ck check (quantidade > 0),
  constraint compra_item_valor_ck check (valor_unitario >= 0)
);
create index if not exists compra_item_compra_idx on public.compra_item (id_compra);
create index if not exists compra_item_produto_idx on public.compra_item (id_produto);

-- ============================================================
-- Pedidos
-- ============================================================
create table if not exists public.pedido_cab (
  id_pedido bigserial primary key,
  id_usuario bigint not null references public.usuario(idusuario) on delete restrict,
  id_ramo bigint references public.ramo(idramo) on delete restrict,
  id_secao bigint references public.secao(idsecao) on delete restrict,
  data date not null default current_date,
  valor_total numeric(12,2) not null default 0,
  status char(1) not null default 'A',
  created_at timestamptz not null default now(),
  constraint pedido_cab_status_ck check (status in ('A','E')),
  constraint pedido_cab_valor_ck check (valor_total >= 0)
);
create index if not exists pedido_cab_ramo_idx on public.pedido_cab (id_ramo);
create index if not exists pedido_cab_usuario_idx on public.pedido_cab (id_usuario);
create index if not exists pedido_cab_data_idx on public.pedido_cab (data);

create table if not exists public.pedido_item (
  id_pedido_item bigserial primary key,
  id_pedido bigint not null references public.pedido_cab(id_pedido) on delete cascade,
  id_produto bigint not null references public.produto(id_produto) on delete restrict,
  quant_sol integer not null,
  valor numeric(12,2) not null,
  quant_atend integer not null default 0,
  quant_cancela integer not null default 0,
  constraint pedido_item_pedido_produto_uk unique (id_pedido, id_produto),
  constraint pedido_item_quant_sol_ck check (quant_sol > 0),
  constraint pedido_item_atend_ck check (quant_atend >= 0),
  constraint pedido_item_cancela_ck check (quant_cancela >= 0),
  constraint pedido_item_soma_ck check (quant_atend + quant_cancela <= quant_sol)
);
create index if not exists pedido_item_pedido_idx on public.pedido_item (id_pedido);
create index if not exists pedido_item_produto_idx on public.pedido_item (id_produto);

-- ============================================================
-- Funções auxiliares
-- ============================================================

-- Marca o pedido como encerrado quando não há mais pendência em nenhum item.
create or replace function private.loja_status_pedido(p_id_pedido bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.pedido_item i
    where i.id_pedido = p_id_pedido
      and i.quant_atend + i.quant_cancela < i.quant_sol
  ) then
    update public.pedido_cab set status = 'A' where id_pedido = p_id_pedido and status <> 'A';
  else
    update public.pedido_cab set status = 'E' where id_pedido = p_id_pedido and status <> 'E';
  end if;
end;
$$;
revoke all on function private.loja_status_pedido(bigint) from public;

-- Sinaliza que a alteração vem de uma função controlada (RPC).
create or replace function private.loja_rpc_ligada()
returns boolean
language sql
stable
as $$
  select coalesce(current_setting('loja.rpc', true), '') = 'on';
$$;

-- Pedido: preenche autor/ramo/seção na criação e protege campos de controle.
create or replace function private.loja_pedido_cab_bi()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.id_usuario := private.meu_idusuario();
  select u.idramo, u.idsecao into new.id_ramo, new.id_secao
  from public.usuario u where u.idusuario = private.meu_idusuario();
  new.data := coalesce(new.data, current_date);
  new.status := 'A';
  new.valor_total := 0;
  return new;
end;
$$;
revoke all on function private.loja_pedido_cab_bi() from public;

create or replace function private.loja_pedido_cab_bu()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.loja_rpc_ligada() then
    new.id_usuario := old.id_usuario;
    new.id_ramo := old.id_ramo;
    new.id_secao := old.id_secao;
    new.status := old.status;
    new.valor_total := old.valor_total;
  end if;
  return new;
end;
$$;
revoke all on function private.loja_pedido_cab_bu() from public;

drop trigger if exists loja_pedido_cab_bi on public.pedido_cab;
create trigger loja_pedido_cab_bi before insert on public.pedido_cab
  for each row execute function private.loja_pedido_cab_bi();
drop trigger if exists loja_pedido_cab_bu on public.pedido_cab;
create trigger loja_pedido_cab_bu before update on public.pedido_cab
  for each row execute function private.loja_pedido_cab_bu();

-- Pedido com atendimento não pode ser excluído.
create or replace function private.loja_pedido_cab_bd()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.pedido_item i where i.id_pedido = old.id_pedido and i.quant_atend > 0) then
    raise exception 'Pedido com entrega registrada não pode ser excluído.';
  end if;
  return old;
end;
$$;
revoke all on function private.loja_pedido_cab_bd() from public;
drop trigger if exists loja_pedido_cab_bd on public.pedido_cab;
create trigger loja_pedido_cab_bd before delete on public.pedido_cab
  for each row execute function private.loja_pedido_cab_bd();

-- Item com atendimento não pode ser removido.
create or replace function private.loja_pedido_item_bd()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.quant_atend > 0 then
    raise exception 'Item com entrega registrada não pode ser removido.';
  end if;
  return old;
end;
$$;
revoke all on function private.loja_pedido_item_bd() from public;
drop trigger if exists loja_pedido_item_bd on public.pedido_item;
create trigger loja_pedido_item_bd before delete on public.pedido_item
  for each row execute function private.loja_pedido_item_bd();

-- Pedido não pode existir sem itens (verificação adiada para o fim da transação).
create or replace function private.loja_pedido_tem_itens()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pedido bigint;
begin
  v_pedido := case when tg_table_name = 'pedido_cab' then new.id_pedido else old.id_pedido end;
  if exists (select 1 from public.pedido_cab p where p.id_pedido = v_pedido)
     and not exists (select 1 from public.pedido_item i where i.id_pedido = v_pedido) then
    raise exception 'Pedido não pode existir sem itens.';
  end if;
  return null;
end;
$$;
revoke all on function private.loja_pedido_tem_itens() from public;
drop trigger if exists loja_pedido_tem_itens_cab on public.pedido_cab;
create constraint trigger loja_pedido_tem_itens_cab after insert on public.pedido_cab
  deferrable initially deferred for each row execute function private.loja_pedido_tem_itens();
drop trigger if exists loja_pedido_tem_itens_item on public.pedido_item;
create constraint trigger loja_pedido_tem_itens_item after delete on public.pedido_item
  deferrable initially deferred for each row execute function private.loja_pedido_tem_itens();

-- Compra: o estoque acompanha qualquer alteração de item enquanto a compra está atualizada (A).
create or replace function private.loja_compra_item_estoque()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status char(1);
  v_delta integer;
begin
  if tg_op = 'INSERT' then
    select c.status into v_status from public.compra_cab c where c.id_compra = new.id_compra;
    if v_status = 'A' then
      update public.produto set quant_estoque = quant_estoque + new.quantidade where id_produto = new.id_produto;
    end if;
    return new;
  end if;

  if tg_op = 'DELETE' then
    select c.status into v_status from public.compra_cab c where c.id_compra = old.id_compra;
    if v_status = 'A' then
      if (select quant_estoque from public.produto where id_produto = old.id_produto) < old.quantidade then
        raise exception 'Estoque insuficiente para excluir o item da compra.';
      end if;
      update public.produto set quant_estoque = quant_estoque - old.quantidade where id_produto = old.id_produto;
    end if;
    return old;
  end if;

  -- UPDATE: reverte o item antigo e aplica o novo quando a compra está A.
  select c.status into v_status from public.compra_cab c where c.id_compra = old.id_compra;
  if v_status = 'A' then
    v_delta := new.quantidade - old.quantidade;
    if old.id_produto <> new.id_produto then
      if (select quant_estoque from public.produto where id_produto = old.id_produto) < old.quantidade then
        raise exception 'Estoque insuficiente para alterar o item da compra.';
      end if;
      update public.produto set quant_estoque = quant_estoque - old.quantidade where id_produto = old.id_produto;
      update public.produto set quant_estoque = quant_estoque + new.quantidade where id_produto = new.id_produto;
    elsif v_delta <> 0 then
      if v_delta < 0 and (select quant_estoque from public.produto where id_produto = new.id_produto) < -v_delta then
        raise exception 'Estoque insuficiente para reduzir o item da compra.';
      end if;
      update public.produto set quant_estoque = quant_estoque + v_delta where id_produto = new.id_produto;
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.loja_compra_item_estoque() from public;
drop trigger if exists loja_compra_item_estoque on public.compra_item;
create trigger loja_compra_item_estoque
  after insert or update or delete on public.compra_item
  for each row execute function private.loja_compra_item_estoque();

-- Compra atualizada (A) só volta para rascunho (R) pela função controlada.
create or replace function private.loja_compra_cab_bu()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.status = 'A' and new.status = 'R' and not private.loja_rpc_ligada() then
    raise exception 'Use a ação de reabrir compra para voltar ao rascunho.';
  end if;
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function private.loja_compra_cab_bu() from public;
drop trigger if exists loja_compra_cab_bu on public.compra_cab;
create trigger loja_compra_cab_bu before update on public.compra_cab
  for each row execute function private.loja_compra_cab_bu();

-- ============================================================
-- Funções transacionais (RPC)
-- ============================================================

create or replace function public.loja_atender_item(p_id_item bigint, p_quantidade integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pedido bigint;
  v_produto bigint;
  v_pendente integer;
  v_estoque integer;
  v_status char(1);
begin
  if not private.eh_dirigente() then
    raise exception 'Somente dirigente pode atender itens.';
  end if;
  if p_quantidade is null or p_quantidade <= 0 then
    raise exception 'Informe uma quantidade válida.';
  end if;

  select i.id_pedido, i.id_produto, i.quant_sol - i.quant_atend - i.quant_cancela
    into v_pedido, v_produto, v_pendente
  from public.pedido_item i where i.id_pedido_item = p_id_item
  for update;
  if not found then raise exception 'Item não encontrado.'; end if;

  select p.status into v_status from public.pedido_cab p where p.id_pedido = v_pedido for update;
  if v_status <> 'A' then raise exception 'O pedido não está aberto.'; end if;
  if p_quantidade > v_pendente then
    raise exception 'Quantidade maior que o pendente do item (%).', v_pendente;
  end if;

  select pr.quant_estoque into v_estoque from public.produto pr where pr.id_produto = v_produto for update;
  if p_quantidade > v_estoque then
    raise exception 'Estoque insuficiente (disponível: %).', v_estoque;
  end if;

  update public.produto set quant_estoque = quant_estoque - p_quantidade, updated_at = now()
  where id_produto = v_produto;
  update public.pedido_item set quant_atend = quant_atend + p_quantidade
  where id_pedido_item = p_id_item;

  perform set_config('loja.rpc', 'on', true);
  update public.pedido_cab p
  set valor_total = coalesce((select sum(i.quant_atend * i.valor) from public.pedido_item i where i.id_pedido = v_pedido), 0)
  where p.id_pedido = v_pedido;
  perform private.loja_status_pedido(v_pedido);
end;
$$;

create or replace function public.loja_cancelar_item(p_id_item bigint, p_quantidade integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pedido bigint;
  v_pendente integer;
  v_status char(1);
begin
  if not private.eh_dirigente() then
    raise exception 'Somente dirigente pode cancelar itens.';
  end if;
  if p_quantidade is null or p_quantidade <= 0 then
    raise exception 'Informe uma quantidade válida.';
  end if;

  select i.id_pedido, i.quant_sol - i.quant_atend - i.quant_cancela into v_pedido, v_pendente
  from public.pedido_item i where i.id_pedido_item = p_id_item for update;
  if not found then raise exception 'Item não encontrado.'; end if;

  select p.status into v_status from public.pedido_cab p where p.id_pedido = v_pedido for update;
  if v_status <> 'A' then raise exception 'O pedido não está aberto.'; end if;
  if p_quantidade > v_pendente then
    raise exception 'Quantidade maior que o pendente do item (%).', v_pendente;
  end if;

  update public.pedido_item set quant_cancela = quant_cancela + p_quantidade
  where id_pedido_item = p_id_item;
  perform private.loja_status_pedido(v_pedido);
end;
$$;

create or replace function public.loja_estornar_item(p_id_item bigint, p_quantidade integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pedido bigint;
  v_produto bigint;
  v_atendido integer;
begin
  if not private.eh_dirigente() then
    raise exception 'Somente dirigente pode estornar entregas.';
  end if;
  if p_quantidade is null or p_quantidade <= 0 then
    raise exception 'Informe uma quantidade válida.';
  end if;

  select i.id_pedido, i.id_produto, i.quant_atend into v_pedido, v_produto, v_atendido
  from public.pedido_item i where i.id_pedido_item = p_id_item for update;
  if not found then raise exception 'Item não encontrado.'; end if;
  if p_quantidade > v_atendido then
    raise exception 'A quantidade a estornar não pode ser maior que a atendida (%).', v_atendido;
  end if;

  update public.produto set quant_estoque = quant_estoque + p_quantidade, updated_at = now()
  where id_produto = v_produto;
  update public.pedido_item set quant_atend = quant_atend - p_quantidade
  where id_pedido_item = p_id_item;

  perform set_config('loja.rpc', 'on', true);
  update public.pedido_cab p
  set valor_total = coalesce((select sum(i.quant_atend * i.valor) from public.pedido_item i where i.id_pedido = v_pedido), 0)
  where p.id_pedido = v_pedido;
  perform private.loja_status_pedido(v_pedido);
end;
$$;

create or replace function public.loja_atualizar_compra(p_id_compra bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status char(1);
begin
  if not private.pode_acesso('loja_compras') then
    raise exception 'Sem permissão para compras.';
  end if;

  select c.status into v_status from public.compra_cab c where c.id_compra = p_id_compra for update;
  if not found then raise exception 'Compra não encontrada.'; end if;
  if v_status <> 'R' then raise exception 'A compra já está atualizada.'; end if;
  if not exists (select 1 from public.compra_item i where i.id_compra = p_id_compra) then
    raise exception 'A compra não tem itens.';
  end if;

  update public.produto pr
  set quant_estoque = pr.quant_estoque + agg.total, updated_at = now()
  from (
    select i.id_produto, sum(i.quantidade)::integer as total
    from public.compra_item i where i.id_compra = p_id_compra
    group by i.id_produto
  ) agg
  where pr.id_produto = agg.id_produto;

  update public.compra_cab set status = 'A', updated_at = now() where id_compra = p_id_compra;
end;
$$;

create or replace function public.loja_reabrir_compra(p_id_compra bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status char(1);
begin
  if not private.eh_dirigente() then
    raise exception 'Somente dirigente pode reabrir compras.';
  end if;

  select c.status into v_status from public.compra_cab c where c.id_compra = p_id_compra for update;
  if not found then raise exception 'Compra não encontrada.'; end if;
  if v_status <> 'A' then raise exception 'A compra já está em rascunho.'; end if;

  if exists (
    select 1 from public.compra_item i
    join public.produto pr on pr.id_produto = i.id_produto
    where i.id_compra = p_id_compra and pr.quant_estoque < i.quantidade
  ) then
    raise exception 'Estoque insuficiente para reabrir esta compra.';
  end if;

  update public.produto pr
  set quant_estoque = pr.quant_estoque - agg.total, updated_at = now()
  from (
    select i.id_produto, sum(i.quantidade)::integer as total
    from public.compra_item i where i.id_compra = p_id_compra
    group by i.id_produto
  ) agg
  where pr.id_produto = agg.id_produto;

  perform set_config('loja.rpc', 'on', true);
  update public.compra_cab set status = 'R', updated_at = now() where id_compra = p_id_compra;
end;
$$;

create or replace function public.loja_excluir_compra(p_id_compra bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status char(1);
begin
  if not private.eh_dirigente() then
    raise exception 'Somente dirigente pode excluir compras.';
  end if;

  select c.status into v_status from public.compra_cab c where c.id_compra = p_id_compra for update;
  if not found then raise exception 'Compra não encontrada.'; end if;

  if v_status = 'A' then
    if exists (
      select 1 from public.compra_item i
      join public.produto pr on pr.id_produto = i.id_produto
      where i.id_compra = p_id_compra and pr.quant_estoque < i.quantidade
    ) then
      raise exception 'Estoque insuficiente para excluir esta compra.';
    end if;
    update public.produto pr
    set quant_estoque = pr.quant_estoque - agg.total, updated_at = now()
    from (
      select i.id_produto, sum(i.quantidade)::integer as total
      from public.compra_item i where i.id_compra = p_id_compra
      group by i.id_produto
    ) agg
    where pr.id_produto = agg.id_produto;
  end if;

  delete from public.compra_cab where id_compra = p_id_compra;
end;
$$;

revoke all on function public.loja_atender_item(bigint, integer) from public;
revoke all on function public.loja_cancelar_item(bigint, integer) from public;
revoke all on function public.loja_estornar_item(bigint, integer) from public;
revoke all on function public.loja_atualizar_compra(bigint) from public;
revoke all on function public.loja_reabrir_compra(bigint) from public;
revoke all on function public.loja_excluir_compra(bigint) from public;
grant execute on function public.loja_atender_item(bigint, integer) to authenticated;
grant execute on function public.loja_cancelar_item(bigint, integer) to authenticated;
grant execute on function public.loja_estornar_item(bigint, integer) to authenticated;
grant execute on function public.loja_atualizar_compra(bigint) to authenticated;
grant execute on function public.loja_reabrir_compra(bigint) to authenticated;
grant execute on function public.loja_excluir_compra(bigint) to authenticated;

-- ============================================================
-- Segurança por linha (RLS)
-- ============================================================
alter table public.categoria enable row level security;
alter table public.produto enable row level security;
alter table public.compra_cab enable row level security;
alter table public.compra_item enable row level security;
alter table public.pedido_cab enable row level security;
alter table public.pedido_item enable row level security;

drop policy if exists loja_categoria_leitura on public.categoria;
create policy loja_categoria_leitura on public.categoria for select to authenticated
  using (private.pode_acesso('loja_categorias') or private.pode_acesso('loja_produtos'));
drop policy if exists loja_categoria_escrita on public.categoria;
create policy loja_categoria_escrita on public.categoria for all to authenticated
  using (private.pode_acesso('loja_categorias')) with check (private.pode_acesso('loja_categorias'));

drop policy if exists loja_produto_leitura on public.produto;
create policy loja_produto_leitura on public.produto for select to authenticated
  using (
    private.pode_acesso('loja_produtos') or private.pode_acesso('loja_pedidos')
    or private.pode_acesso('loja_consulta') or private.pode_acesso('loja_compras')
    or private.pode_acesso('loja_faltantes')
  );
drop policy if exists loja_produto_escrita on public.produto;
create policy loja_produto_escrita on public.produto for all to authenticated
  using (private.pode_acesso('loja_produtos')) with check (private.pode_acesso('loja_produtos'));

drop policy if exists loja_compra_leitura on public.compra_cab;
create policy loja_compra_leitura on public.compra_cab for select to authenticated
  using (private.pode_acesso('loja_compras'));
drop policy if exists loja_compra_escrita on public.compra_cab;
create policy loja_compra_escrita on public.compra_cab for all to authenticated
  using (private.pode_acesso('loja_compras')) with check (private.pode_acesso('loja_compras'));

drop policy if exists loja_compra_item_leitura on public.compra_item;
create policy loja_compra_item_leitura on public.compra_item for select to authenticated
  using (private.pode_acesso('loja_compras'));
drop policy if exists loja_compra_item_escrita on public.compra_item;
create policy loja_compra_item_escrita on public.compra_item for all to authenticated
  using (private.pode_acesso('loja_compras')) with check (private.pode_acesso('loja_compras'));

drop policy if exists loja_pedido_leitura on public.pedido_cab;
create policy loja_pedido_leitura on public.pedido_cab for select to authenticated
  using (
    private.eh_dirigente()
    or id_ramo = private.meu_idramo()
    or id_usuario = private.meu_idusuario()
  );
drop policy if exists loja_pedido_criacao on public.pedido_cab;
create policy loja_pedido_criacao on public.pedido_cab for insert to authenticated
  with check (private.pode_acesso('loja_pedidos') and id_usuario = private.meu_idusuario());
drop policy if exists loja_pedido_edicao on public.pedido_cab;
create policy loja_pedido_edicao on public.pedido_cab for update to authenticated
  using (
    status = 'A'
    and (private.eh_dirigente() or id_ramo = private.meu_idramo())
    and (private.pode_acesso('loja_pedidos') or private.pode_acesso('loja_consulta'))
  )
  with check (
    private.eh_dirigente() or id_ramo = private.meu_idramo()
  );
drop policy if exists loja_pedido_exclusao on public.pedido_cab;
create policy loja_pedido_exclusao on public.pedido_cab for delete to authenticated
  using (
    (private.eh_dirigente() or id_usuario = private.meu_idusuario())
    and private.pode_acesso('loja_pedidos')
  );

drop policy if exists loja_pedido_item_leitura on public.pedido_item;
create policy loja_pedido_item_leitura on public.pedido_item for select to authenticated
  using (exists (select 1 from public.pedido_cab p where p.id_pedido = pedido_item.id_pedido));
drop policy if exists loja_pedido_item_escrita on public.pedido_item;
create policy loja_pedido_item_escrita on public.pedido_item for all to authenticated
  using (
    exists (
      select 1 from public.pedido_cab p
      where p.id_pedido = pedido_item.id_pedido and p.status = 'A'
        and (private.eh_dirigente() or p.id_ramo = private.meu_idramo())
    )
  )
  with check (
    exists (
      select 1 from public.pedido_cab p
      where p.id_pedido = pedido_item.id_pedido and p.status = 'A'
        and (private.eh_dirigente() or p.id_ramo = private.meu_idramo())
    )
  );

grant select, insert, update, delete on public.categoria to authenticated;
grant select, insert, update, delete on public.produto to authenticated;
grant select, insert, update, delete on public.compra_cab to authenticated;
grant select, insert, update, delete on public.compra_item to authenticated;
grant select, insert, update, delete on public.pedido_cab to authenticated;
grant select, insert, update, delete on public.pedido_item to authenticated;
grant usage, select on sequence public.categoria_id_categoria_seq to authenticated;
grant usage, select on sequence public.produto_id_produto_seq to authenticated;
grant usage, select on sequence public.compra_cab_id_compra_seq to authenticated;
grant usage, select on sequence public.compra_item_id_compra_item_seq to authenticated;
grant usage, select on sequence public.pedido_cab_id_pedido_seq to authenticated;
grant usage, select on sequence public.pedido_item_id_pedido_item_seq to authenticated;

-- ============================================================
-- Menu Loja (permissões por usuário)
-- ============================================================
insert into public.usuario_menu (idusuario, chave, liberado)
select u.idusuario, c.chave, false
from public.usuario u
cross join (values
  ('loja_categorias'), ('loja_produtos'), ('loja_pedidos'),
  ('loja_consulta'), ('loja_compras'), ('loja_faltantes')
) as c(chave)
on conflict (idusuario, chave) do nothing;
