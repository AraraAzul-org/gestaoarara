-- Campanha: modo Bloco (atual) e Ingresso (quantidade total planejada, sem blocos/numeração).
-- Entregas avulsas (sem bloco pré-gerado) passam a ser suportadas na distribuição.

-- 1. Coluna tipo e quantidadetotal na campanha
alter table public.campanha
  add column if not exists tipo text not null default 'bloco';

alter table public.campanha
  add constraint if not exists campanha_tipo_check
    check (tipo in ('bloco', 'ingresso'));

alter table public.campanha
  add column if not exists quantidadetotal integer not null default 0 check (quantidadetotal >= 0);

-- 2. Distribuição: permitir entregas avulsas sem bloco (modo Ingresso)
alter table public.campanha_distribuicao
  alter column idbloco drop not null;

alter table public.campanha_distribuicao
  drop constraint if exists campanha_distribuicao_idbloco_key;

alter table public.campanha_distribuicao
  drop constraint if exists campanha_distribuicao_idbloco_fkey;

alter table public.campanha_distribuicao
  add constraint campanha_distribuicao_idbloco_fkey
    foreign key (idbloco) references public.campanha_bloco (idbloco) on delete set null;

-- 3. RPC: registrar entrega avulsa (modo Ingresso) -- quantidade digitada + pessoa + data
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

  if not exists (
    select 1 from public.campanha
    where idcampanha = p_idcampanha and tipo = 'ingresso'
  ) then
    raise exception 'Campanha não encontrada ou não está no modo Ingresso.';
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

-- 4. Ajustar recalcular_valortotal_campanha para modo Ingresso
create or replace function private.recalcular_valortotal_campanha(p_idcampanha bigint)
returns void
language plpgsql
security definer
set search_path to ''
as $$
begin
  update public.campanha c
     set valortotal = coalesce((
       case c.tipo
         when 'ingresso' then round(c.valorbilhete * c.quantidadetotal, 2)
         else round(c.valorbilhete * coalesce((
           select sum(b.quantbilhetes)
           from public.campanha_bloco b
           where b.idcampanha = c.idcampanha
         ), 0), 2)
       end
     ), 0)
   where c.idcampanha = p_idcampanha;

  update public.campanha_distribuicao d
     set valoracerto = round(d.quantvendida * c.valorbilhete, 2)
    from public.campanha c
   where c.idcampanha = p_idcampanha
     and d.idcampanha = p_idcampanha
     and d.situacao = 'acertado';
end;
$$;

-- 5. Atualizar criar_campanha para gravar tipo e quantidadetotal (sem exigir blocos no Ingresso)
create or replace function public.criar_campanha(p_dados jsonb)
returns bigint
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_id bigint;
  v_status text;
  v_blocos jsonb;
  v_tipo text;
  v_quantidadetotal integer;
begin
  if not private.pode_acesso('campanha') then
    raise exception 'Sem permissão para cadastrar campanhas.' using errcode = '42501';
  end if;

  v_status := p_dados->>'status';
  v_blocos := coalesce(p_dados->'blocos', '[]'::jsonb);
  v_tipo := coalesce(p_dados->>'tipo', 'bloco');
  v_quantidadetotal := coalesce((p_dados->>'quantidadetotal')::integer, 0);

  -- No modo Ingresso não exige blocos; no modo Bloco exige ao menos um se não for rascunho.
  if v_tipo = 'bloco' and v_status <> 'rascunho' and jsonb_array_length(v_blocos) = 0 then
    raise exception 'Cadastre ao menos um bloco na lista de blocos.';
  end if;

  insert into public.campanha (
    titulo, datainicial, datafinal, premios, datasorteio,
    valorbilhete, valorpremios, descritivo, status, ganhadores,
    quantblocos, quantidades, numeracaoinicial, tipo, quantidadetotal
  ) values (
    btrim(p_dados->>'titulo'),
    (p_dados->>'datainicial')::date,
    (p_dados->>'datafinal')::date,
    nullif(btrim(coalesce(p_dados->>'premios', '')), ''),
    nullif(p_dados->>'datasorteio', '')::date,
    (p_dados->>'valorbilhete')::numeric,
    nullif(p_dados->>'valorpremios', '')::numeric,
    nullif(btrim(coalesce(p_dados->>'descritivo', '')), ''),
    v_status,
    nullif(btrim(coalesce(p_dados->>'ganhadores', '')), ''),
    case when v_tipo = 'bloco' then jsonb_array_length(v_blocos) else 0 end,
    case when v_tipo = 'bloco' then v_blocos else '[]'::jsonb end,
    coalesce((p_dados->>'numeracaoinicial')::integer, 1),
    v_tipo,
    v_quantidadetotal
  )
  returning idcampanha into v_id;

  if v_tipo = 'bloco' and v_status <> 'rascunho' then
    perform private.inserir_blocos(v_id, v_blocos);
  end if;

  return v_id;
end;
$$;

-- 6. Atualizar atualizar_campanha para gravar tipo e quantidadetotal
create or replace function public.atualizar_campanha(p_idcampanha bigint, p_dados jsonb)
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_status text;
  v_blocos jsonb;
  v_tipo text;
  v_quantidadetotal integer;
  v_ja_gerou boolean;
begin
  if not private.pode_acesso('campanha') then
    raise exception 'Sem permissão para alterar campanhas.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.campanha where idcampanha = p_idcampanha) then
    raise exception 'Campanha não encontrada.';
  end if;

  v_status := p_dados->>'status';
  v_blocos := coalesce(p_dados->'blocos', '[]'::jsonb);
  v_tipo := coalesce(p_dados->>'tipo', 'bloco');
  v_quantidadetotal := coalesce((p_dados->>'quantidadetotal')::integer, 0);

  select exists(
    select 1 from public.campanha_bloco where idcampanha = p_idcampanha
  ) into v_ja_gerou;

  if v_tipo = 'bloco' and not v_ja_gerou and v_status <> 'rascunho' and jsonb_array_length(v_blocos) = 0 then
    raise exception 'Cadastre ao menos um bloco na lista de blocos.';
  end if;

  update public.campanha c
     set titulo = btrim(p_dados->>'titulo'),
         datainicial = (p_dados->>'datainicial')::date,
         datafinal = (p_dados->>'datafinal')::date,
         premios = nullif(btrim(coalesce(p_dados->>'premios', '')), ''),
         datasorteio = nullif(p_dados->>'datasorteio', '')::date,
         valorbilhete = (p_dados->>'valorbilhete')::numeric,
         valorpremios = nullif(p_dados->>'valorpremios', '')::numeric,
         descritivo = nullif(btrim(coalesce(p_dados->>'descritivo', '')), ''),
         status = v_status,
         ganhadores = nullif(btrim(coalesce(p_dados->>'ganhadores', '')), ''),
         quantblocos = case when v_tipo = 'bloco' and v_ja_gerou then c.quantblocos
                            when v_tipo = 'bloco' then jsonb_array_length(v_blocos)
                            else 0 end,
         quantidades = case when v_tipo = 'bloco' and v_ja_gerou then c.quantidades
                            when v_tipo = 'bloco' then v_blocos
                            else '[]'::jsonb end,
         numeracaoinicial = coalesce((p_dados->>'numeracaoinicial')::integer, c.numeracaoinicial),
         tipo = v_tipo,
         quantidadetotal = v_quantidadetotal
   where c.idcampanha = p_idcampanha;

  if v_tipo = 'bloco' and not v_ja_gerou and v_status <> 'rascunho' then
    perform private.inserir_blocos(p_idcampanha, v_blocos);
  end if;
end;
$$;
