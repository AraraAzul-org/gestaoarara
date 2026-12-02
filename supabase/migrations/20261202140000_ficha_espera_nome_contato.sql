-- Ficha de Espera: campo "Nome do contato" como primeira opção da seção de
-- contato, persistido na inscrição e aceito pela RPC pública.

alter table public.ficha_espera_inscricao add column if not exists nome_contato text;

do $$
declare
  v_form bigint;
  v_contato bigint;
begin
  select id into v_form from public.formulario where slug = 'ficha-espera-arara-azul';
  if v_form is null then return; end if;

  select id into v_contato from public.formulario_secao
  where formulario_id = v_form and chave = 'contato';
  if v_contato is null then return; end if;

  if not exists (
    select 1 from public.formulario_campo
    where formulario_id = v_form and chave = 'nome_contato'
  ) then
    update public.formulario_campo
    set ordem = ordem + 1
    where formulario_id = v_form and secao_id = v_contato and ativo;

    insert into public.formulario_campo
      (formulario_id, secao_id, ordem, chave, rotulo, tipo, obrigatorio, opcoes, ajuda, ativo)
    values
      (v_form, v_contato, 1, 'nome_contato', 'Nome do contato', 'text', true, '[]'::jsonb,
       'Pessoa responsável pelo contato com o Grupo.', true);
  end if;
end $$;

-- RPC pública: grava o nome do contato informado no formulário.
create or replace function public.ficha_espera_criar_inscricao(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_formulario_id bigint;
  v_numero text;
  v_id bigint;
  v_email text;
  v_nome text;
  v_nasc date;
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
    v_formulario_id, v_numero, 'lista_espera', v_email, v_nome, v_nasc,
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
  values (v_id, 'criada', jsonb_build_object('origem', coalesce(p_payload->>'origem','site_publico'), 'numero', v_numero));

  return jsonb_build_object('id', v_id, 'numero_inscricao', v_numero);
end;
$$;

revoke all on function public.ficha_espera_criar_inscricao(jsonb) from public, anon, authenticated;
grant execute on function public.ficha_espera_criar_inscricao(jsonb) to service_role;

-- Inscrições já existentes passam a ter um contato padrão (mãe, pai ou candidato).
update public.ficha_espera_inscricao
set nome_contato = coalesce(nullif(btrim(nome_contato), ''), nome_mae, nome_pai, nome_candidato)
where nome_contato is null;
