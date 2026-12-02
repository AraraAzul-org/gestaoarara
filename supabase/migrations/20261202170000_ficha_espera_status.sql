-- Catálogo de status da Ficha de Espera + parâmetro de status inicial.
-- Códigos internos (codigo) permanecem estáveis; só `nome` é editável, pra renomear sem tocar em código.
-- Tipos: 'inscricao' (ficha_espera_inscricao.status) e 'chamada' (ficha_espera_chamada.status).

create table if not exists public.ficha_espera_status (
  codigo text not null,
  tipo text not null check (tipo in ('inscricao', 'chamada')),
  nome text not null,
  ordem int not null default 0,
  ativo boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key (codigo, tipo)
);

alter table public.ficha_espera_status enable row level security;

drop policy if exists ficha_espera_status_leitura on public.ficha_espera_status;
create policy ficha_espera_status_leitura on public.ficha_espera_status
  for select to authenticated using (true);

drop policy if exists ficha_espera_status_gestao on public.ficha_espera_status;
create policy ficha_espera_status_gestao on public.ficha_espera_status
  for all to authenticated
  using (private.pode_acesso('fichaespera_config'::text))
  with check (private.pode_acesso('fichaespera_config'::text));

-- Seed: todos os status, com nomes corretos.
insert into public.ficha_espera_status (codigo, tipo, nome, ordem) values
  -- inscrição (ficha_espera_inscricao.status)
  ('lista_espera',     'inscricao', 'Aguardando',      10),
  ('chamado',          'inscricao', 'Chamado',         20),
  ('convite_enviado',  'inscricao', 'Convite enviado', 30),
  ('confirmou',        'inscricao', 'Confirmado',      40),
  ('compareceu',       'inscricao', 'Compareceu',      50),
  ('nao_compareceu',   'inscricao', 'Não compareceu',  60),
  ('remarcado',        'inscricao', 'Remarcado',       70),
  ('cancelado',        'inscricao', 'Cancelado',       80),
  ('desistente',       'inscricao', 'Desistente',      90),
  ('matriculado',      'inscricao', 'Registrado',     100),
  -- chamada (ficha_espera_chamada.status)
  ('agendado',         'chamada',   'Agendado',        10),
  ('convite_enviado',  'chamada',   'Convite enviado', 30),
  ('confirmou',        'chamada',   'Confirmado',      40),
  ('compareceu',       'chamada',   'Compareceu',      50),
  ('nao_compareceu',   'chamada',   'Não compareceu',  60),
  ('remarcado',        'chamada',   'Remarcado',       70),
  ('cancelado',        'chamada',   'Cancelado',       80)
on conflict (codigo, tipo) do update set nome = excluded.nome;

-- Parâmetro: código do status inicial usado quando insere uma nova Ficha de Espera.
insert into public.ficha_espera_parametro (chave, valor, descricao)
values ('status_inicial', 'lista_espera', 'Código do status inicial usado ao inserir uma nova Ficha de Espera')
on conflict (chave) do nothing;

-- RPC: usar o status inicial parametrizado (com fallback + validação no catálogo).
create or replace function public.ficha_espera_criar_inscricao(p_payload jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_formulario_id bigint;
  v_numero text;
  v_id bigint;
  v_email text;
  v_nome text;
  v_nasc date;
  v_status_inicial text;
begin
  v_formulario_id := (p_payload->>'formulario_id')::bigint;
  if not exists (select 1 from public.formulario where id = v_formulario_id and ativo = true) then
    raise exception 'Formulário inválido ou inativo';
  end if;
  v_email := lower(btrim(coalesce(p_payload->>'email','')));
  v_nome := btrim(coalesce(p_payload->>'nome_candidato',''));
  v_nasc := (p_payload->>'data_nascimento')::date;
  if v_email = '' or v_nome = '' or v_nasc is null then
    raise exception 'Dados obrigatórios ausentes';
  end if;

  -- Status inicial parametrizado; fallback 'lista_espera' + validação no catálogo + CHECK.
  select btrim(valor) into v_status_inicial
    from public.ficha_espera_parametro where chave = 'status_inicial';
  if v_status_inicial is null or v_status_inicial = '' then
    v_status_inicial := 'lista_espera';
  end if;
  if not exists (
    select 1 from public.ficha_espera_status s
    where s.tipo = 'inscricao' and s.codigo = v_status_inicial and s.ativo = true
  ) then
    v_status_inicial := 'lista_espera';
  end if;

  v_numero := public.ficha_espera_proximo_numero(v_formulario_id, now());
  insert into public.ficha_espera_inscricao (
    formulario_id, numero_inscricao, status, email, nome_candidato, data_nascimento,
    nome_contato, nome_mae, nome_pai, cep, endereco, telefone, secao_ingresso,
    possui_familiar, familiar_nome, familiar_secao,
    possui_amigo, amigo_nome, amigo_secao,
    uso_medicacao, medicacao_info, autismo, autismo_suporte,
    diagnosticos, outra_condicao, observacoes,
    consentimento_lgpd, consentimento_em, origem, ip_hash, user_agent,
    confirmacao_email_status
  ) values (
    v_formulario_id, v_numero, v_status_inicial, v_email, v_nome, v_nasc,
    nullif(btrim(coalesce(p_payload->>'nome_contato','')), ''),
    nullif(btrim(coalesce(p_payload->>'nome_mae','')), ''),
    nullif(btrim(coalesce(p_payload->>'nome_pai','')), ''),
    btrim(coalesce(p_payload->>'cep','')),
    btrim(coalesce(p_payload->>'endereco','')),
    btrim(coalesce(p_payload->>'telefone','')),
    btrim(coalesce(p_payload->>'secao_ingresso','')),
    coalesce((p_payload->>'possui_familiar')::boolean, false),
    nullif(btrim(coalesce(p_payload->>'familiar_nome','')), ''),
    nullif(btrim(coalesce(p_payload->>'familiar_secao','')), ''),
    coalesce((p_payload->>'possui_amigo')::boolean, false),
    nullif(btrim(coalesce(p_payload->>'amigo_nome','')), ''),
    nullif(btrim(coalesce(p_payload->>'amigo_secao','')), ''),
    coalesce((p_payload->>'uso_medicacao')::boolean, false),
    nullif(btrim(coalesce(p_payload->>'medicacao_info','')), ''),
    coalesce((p_payload->>'autismo')::boolean, false),
    nullif(btrim(coalesce(p_payload->>'autismo_suporte','')), ''),
    coalesce(p_payload->'diagnosticos', '[]'::jsonb),
    nullif(btrim(coalesce(p_payload->>'outra_condicao','')), ''),
    nullif(btrim(coalesce(p_payload->>'observacoes','')), ''),
    coalesce((p_payload->>'consentimento_lgpd')::boolean, false),
    case when coalesce((p_payload->>'consentimento_lgpd')::boolean, false) then now() else null end,
    coalesce(nullif(btrim(coalesce(p_payload->>'origem','')), ''), 'site_publico'),
    nullif(btrim(coalesce(p_payload->>'ip_hash','')), ''),
    nullif(left(btrim(coalesce(p_payload->>'user_agent','')), 500), ''),
    'pendente'
  ) returning id into v_id;
  insert into public.ficha_espera_auditoria (inscricao_id, acao, detalhes)
  values (v_id, 'criada', jsonb_build_object('origem', coalesce(p_payload->>'origem','site_publico'), 'numero', v_numero, 'status_inicial', v_status_inicial));
  return jsonb_build_object('id', v_id, 'numero_inscricao', v_numero);
end;
$function$;
