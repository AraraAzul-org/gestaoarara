-- Ficha de Espera — formulário público, inscrições, chamadas e parâmetros.
-- Padrão do sistema: RLS via private.pode_acesso, gravação administrativa por usuário autenticado,
-- gravação pública via RPC security definer chamada apenas pelo service_role.

-- Sequência atômica por formulário/ano para número AAAA-NNNNN
create table if not exists public.formulario_sequencia (
  formulario_id bigint not null,
  ano int not null,
  ultimo_valor int not null default 0,
  primary key (formulario_id, ano)
);

create table if not exists public.formulario (
  id bigserial primary key,
  slug text not null unique,
  nome text not null,
  descricao text,
  ativo boolean not null default true,
  coleta_email boolean not null default true,
  prefixo_numero text not null default '',
  consentimento_lgpd_texto text not null default 'Concordo com o uso dos dados para atendimento e organização da lista de espera, conforme a LGPD.',
  pagina_sucesso_texto text not null default 'Inscrição recebida com sucesso. Guarde o número da inscrição para referência.',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.formulario_secao (
  id bigserial primary key,
  formulario_id bigint not null references public.formulario(id) on delete cascade,
  ordem int not null,
  chave text not null,
  titulo text not null,
  descricao text,
  informativa boolean not null default false,
  unique (formulario_id, chave)
);

create table if not exists public.formulario_campo (
  id bigserial primary key,
  formulario_id bigint not null references public.formulario(id) on delete cascade,
  secao_id bigint not null references public.formulario_secao(id) on delete cascade,
  ordem int not null,
  chave text not null,
  rotulo text not null,
  tipo text not null check (tipo in ('email','text','date','textarea','tel','radio','checkbox')),
  obrigatorio boolean not null default false,
  opcoes jsonb not null default '[]'::jsonb,
  ajuda text,
  ativo boolean not null default true,
  config jsonb not null default '{}'::jsonb,
  unique (formulario_id, chave)
);

create table if not exists public.formulario_regra (
  id bigserial primary key,
  formulario_id bigint not null references public.formulario(id) on delete cascade,
  campo_origem_chave text not null,
  operador text not null check (operador in ('equals','contains')),
  valor text not null,
  acao text not null check (acao in ('show_section','show_field','require_field')),
  alvo_secao_id bigint references public.formulario_secao(id) on delete cascade,
  alvo_campo_chave text
);

create table if not exists public.ficha_espera_inscricao (
  id bigserial primary key,
  formulario_id bigint not null references public.formulario(id),
  numero_inscricao text not null unique,
  status text not null default 'lista_espera' check (status in (
    'lista_espera','chamado','convite_enviado','confirmou','compareceu','nao_compareceu','remarcado','cancelado','desistente','matriculado'
  )),
  email text not null,
  nome_candidato text not null,
  data_nascimento date not null,
  nome_mae text,
  nome_pai text,
  cep text not null,
  endereco text not null,
  telefone text not null,
  secao_ingresso text not null,
  possui_familiar boolean not null default false,
  familiar_nome text,
  familiar_secao text,
  possui_amigo boolean not null default false,
  amigo_nome text,
  amigo_secao text,
  uso_medicacao boolean not null default false,
  medicacao_info text,
  autismo boolean not null default false,
  autismo_suporte text,
  diagnosticos jsonb not null default '[]'::jsonb,
  outra_condicao text,
  observacoes text,
  consentimento_lgpd boolean not null default false,
  consentimento_em timestamptz,
  origem text not null default 'site_publico',
  ip_hash text,
  user_agent text,
  confirmacao_email_enviada_em timestamptz,
  confirmacao_email_status text check (confirmacao_email_status in ('pendente','enviado','erro')),
  confirmacao_email_erro text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ficha_espera_inscricao_form_created_idx on public.ficha_espera_inscricao(formulario_id, created_at desc);
create index if not exists ficha_espera_inscricao_status_idx on public.ficha_espera_inscricao(status);
create index if not exists ficha_espera_inscricao_email_idx on public.ficha_espera_inscricao(lower(email));
create index if not exists ficha_espera_inscricao_nome_idx on public.ficha_espera_inscricao(nome_candidato);

create table if not exists public.ficha_espera_chamada (
  id bigserial primary key,
  inscricao_id bigint not null references public.ficha_espera_inscricao(id) on delete cascade,
  data_chamada timestamptz,
  status text not null default 'agendado' check (status in (
    'agendado','convite_enviado','confirmou','compareceu','nao_compareceu','remarcado','cancelado'
  )),
  responsavel_usuario_id bigint references public.usuario(idusuario),
  observacoes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ficha_espera_chamada_inscricao_idx on public.ficha_espera_chamada(inscricao_id, data_chamada desc);

create table if not exists public.ficha_espera_parametro (
  id bigserial primary key,
  chave text not null unique,
  valor text not null,
  descricao text,
  updated_by bigint references public.usuario(idusuario),
  updated_at timestamptz not null default now()
);

create table if not exists public.ficha_espera_email_log (
  id bigserial primary key,
  inscricao_id bigint not null references public.ficha_espera_inscricao(id) on delete cascade,
  tipo text not null check (tipo in ('confirmacao_inscricao')),
  destinatario text not null,
  assunto text not null,
  corpo_texto text not null,
  corpo_html text,
  status text not null check (status in ('enviado','erro')),
  erro text,
  provider_id text,
  copia_interna boolean not null default true,
  payload_resumo jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists ficha_espera_email_log_inscricao_idx on public.ficha_espera_email_log(inscricao_id, created_at desc);

create table if not exists public.ficha_espera_auditoria (
  id bigserial primary key,
  inscricao_id bigint not null references public.ficha_espera_inscricao(id) on delete cascade,
  acao text not null,
  usuario_id bigint references public.usuario(idusuario),
  detalhes jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists ficha_espera_auditoria_inscricao_idx on public.ficha_espera_auditoria(inscricao_id, created_at desc);

-- RLS
alter table public.formulario enable row level security;
alter table public.formulario_secao enable row level security;
alter table public.formulario_campo enable row level security;
alter table public.formulario_regra enable row level security;
alter table public.formulario_sequencia enable row level security;
alter table public.ficha_espera_inscricao enable row level security;
alter table public.ficha_espera_chamada enable row level security;
alter table public.ficha_espera_parametro enable row level security;
alter table public.ficha_espera_email_log enable row level security;
alter table public.ficha_espera_auditoria enable row level security;

-- Leitura pública do schema ativo do formulário (apenas estrutura, sem respostas).
drop policy if exists formulario_publico_read on public.formulario;
create policy formulario_publico_read on public.formulario for select to anon, authenticated
  using (ativo = true);

drop policy if exists formulario_secao_publico_read on public.formulario_secao;
create policy formulario_secao_publico_read on public.formulario_secao for select to anon, authenticated
  using (exists (select 1 from public.formulario f where f.id = formulario_id and f.ativo = true));

drop policy if exists formulario_campo_publico_read on public.formulario_campo;
create policy formulario_campo_publico_read on public.formulario_campo for select to anon, authenticated
  using (ativo = true and exists (select 1 from public.formulario f where f.id = formulario_id and f.ativo = true));

drop policy if exists formulario_regra_publico_read on public.formulario_regra;
create policy formulario_regra_publico_read on public.formulario_regra for select to anon, authenticated
  using (exists (select 1 from public.formulario f where f.id = formulario_id and f.ativo = true));

-- Gestão: leitura/escrita por permissão.
drop policy if exists ficha_espera_inscricao_gestao on public.ficha_espera_inscricao;
create policy ficha_espera_inscricao_gestao on public.ficha_espera_inscricao for all to authenticated
  using (private.pode_acesso('fichaespera')) with check (private.pode_acesso('fichaespera'));

drop policy if exists ficha_espera_chamada_gestao on public.ficha_espera_chamada;
create policy ficha_espera_chamada_gestao on public.ficha_espera_chamada for all to authenticated
  using (private.pode_acesso('fichaespera')) with check (private.pode_acesso('fichaespera'));

drop policy if exists ficha_espera_parametro_gestao on public.ficha_espera_parametro;
create policy ficha_espera_parametro_gestao on public.ficha_espera_parametro for all to authenticated
  using (private.pode_acesso('fichaespera')) with check (private.pode_acesso('fichaespera'));

drop policy if exists ficha_espera_email_log_gestao on public.ficha_espera_email_log;
create policy ficha_espera_email_log_gestao on public.ficha_espera_email_log for select to authenticated
  using (private.pode_acesso('fichaespera'));
drop policy if exists ficha_espera_email_log_gestao_ins on public.ficha_espera_email_log;
create policy ficha_espera_email_log_gestao_ins on public.ficha_espera_email_log for insert to authenticated
  with check (private.pode_acesso('fichaespera'));

drop policy if exists ficha_espera_auditoria_gestao on public.ficha_espera_auditoria;
create policy ficha_espera_auditoria_gestao on public.ficha_espera_auditoria for select to authenticated
  using (private.pode_acesso('fichaespera'));
drop policy if exists ficha_espera_auditoria_gestao_ins on public.ficha_espera_auditoria;
create policy ficha_espera_auditoria_gestao_ins on public.ficha_espera_auditoria for insert to authenticated
  with check (private.pode_acesso('fichaespera'));

-- Configuração de estrutura do formulário restrita (mesma chave por simplicidade inicial).
drop policy if exists formulario_gestao on public.formulario;
create policy formulario_gestao on public.formulario for all to authenticated
  using (private.pode_acesso('fichaespera')) with check (private.pode_acesso('fichaespera'));
drop policy if exists formulario_secao_gestao on public.formulario_secao;
create policy formulario_secao_gestao on public.formulario_secao for all to authenticated
  using (private.pode_acesso('fichaespera')) with check (private.pode_acesso('fichaespera'));
drop policy if exists formulario_campo_gestao on public.formulario_campo;
create policy formulario_campo_gestao on public.formulario_campo for all to authenticated
  using (private.pode_acesso('fichaespera')) with check (private.pode_acesso('fichaespera'));
drop policy if exists formulario_regra_gestao on public.formulario_regra;
create policy formulario_regra_gestao on public.formulario_regra for all to authenticated
  using (private.pode_acesso('fichaespera')) with check (private.pode_acesso('fichaespera'));

-- Número atômico AAAA-NNNNN
create or replace function public.ficha_espera_proximo_numero(p_formulario_id bigint, p_data timestamptz default now())
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ano int;
  v_seq int;
begin
  v_ano := extract(year from p_data at time zone 'America/Sao_Paulo')::int;
  insert into public.formulario_sequencia (formulario_id, ano, ultimo_valor)
  values (p_formulario_id, v_ano, 1)
  on conflict (formulario_id, ano)
  do update set ultimo_valor = public.formulario_sequencia.ultimo_valor + 1
  returning ultimo_valor into v_seq;
  return v_ano::text || '-' || lpad(v_seq::text, 5, '0');
end;
$$;

-- Criação pública: só service_role (chamada pelo backend do site).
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
  v_status_email text;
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
    nome_mae, nome_pai, cep, endereco, telefone, secao_ingresso,
    possui_familiar, familiar_nome, familiar_secao,
    possui_amigo, amigo_nome, amigo_secao,
    uso_medicacao, medicacao_info, autismo, autismo_suporte,
    diagnosticos, outra_condicao, observacoes,
    consentimento_lgpd, consentimento_em, origem, ip_hash, user_agent,
    confirmacao_email_status
  ) values (
    v_formulario_id, v_numero, 'lista_espera', v_email, v_nome, v_nasc,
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

revoke all on function public.ficha_espera_proximo_numero(bigint, timestamptz) from public, anon, authenticated;
revoke all on function public.ficha_espera_criar_inscricao(jsonb) from public, anon, authenticated;
grant execute on function public.ficha_espera_criar_inscricao(jsonb) to service_role;

-- Marcar envio de e-mail (service_role)
create or replace function public.ficha_espera_marcar_email(p_inscricao_id bigint, p_ok boolean, p_erro text, p_provider_id text, p_assunto text, p_corpo_texto text, p_corpo_html text, p_destinatario text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.ficha_espera_inscricao
  set confirmacao_email_status = case when p_ok then 'enviado' else 'erro' end,
      confirmacao_email_enviada_em = case when p_ok then now() else confirmacao_email_enviada_em end,
      confirmacao_email_erro = case when p_ok then null else left(coalesce(p_erro,''), 1000) end,
      updated_at = now()
  where id = p_inscricao_id;

  insert into public.ficha_espera_email_log (inscricao_id, tipo, destinatario, assunto, corpo_texto, corpo_html, status, erro, provider_id, copia_interna, payload_resumo)
  values (p_inscricao_id, 'confirmacao_inscricao', p_destinatario, p_assunto, p_corpo_texto, p_corpo_html, case when p_ok then 'enviado' else 'erro' end, left(p_erro,1000), p_provider_id, true, jsonb_build_object('provider_id', p_provider_id));

  insert into public.ficha_espera_auditoria (inscricao_id, acao, detalhes)
  values (p_inscricao_id, case when p_ok then 'confirmacao_enviada' else 'confirmacao_erro' end, jsonb_build_object('erro', left(coalesce(p_erro,''),500)));
end;
$$;
revoke all on function public.ficha_espera_marcar_email(bigint, boolean, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.ficha_espera_marcar_email(bigint, boolean, text, text, text, text, text, text) to service_role;

-- Seed formulário e estrutura v1
insert into public.formulario (slug, nome, descricao, ativo)
values (
  'ficha-espera-arara-azul',
  'Ficha de Espera — Grupo Escoteiro Arara Azul',
  'Preencha esta ficha para solicitar ingresso na lista de espera do Grupo Escoteiro Arara Azul — 15º GO.

As informações fornecidas serão utilizadas para o atendimento e organização da lista de espera.',
  true
)
on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ativo = true;

do $$
declare
  v_form bigint;
  v_s1 bigint; v_s2 bigint; v_s3 bigint; v_s4 bigint; v_s4a bigint; v_s4b bigint; v_s4c bigint; v_s5 bigint; v_s5a bigint; v_s5a_info bigint; v_s5b bigint; v_s5b_info bigint; v_s5c bigint;
begin
  select id into v_form from public.formulario where slug = 'ficha-espera-arara-azul';

  insert into public.formulario_secao (formulario_id, ordem, chave, titulo, descricao, informativa) values
    (v_form, 1, 'dados_candidato', '1. Dados do candidato', 'Informe os dados básicos da inscrição.', false),
    (v_form, 2, 'contato', '3. Dados de contato', null, false),
    (v_form, 3, 'secao_ingresso', '2. Seção que vai ingressar', 'Selecione apenas uma opção.', false),
    (v_form, 4, 'relacionamento', '4. Relacionamento com o Grupo', null, false),
    (v_form, 5, 'familiar_associado', '4A. Familiar associado', null, false),
    (v_form, 6, 'amigos_grupo', '4B. Amigos no Grupo', null, false),
    (v_form, 7, 'amigo_associado', '4C. Amigo associado', null, false),
    (v_form, 8, 'saude_intro', '5. Informações de saúde e necessidades específicas', 'Informe somente as informações necessárias para que o Grupo possa proporcionar atendimento e acompanhamento adequado ao jovem.', true),
    (v_form, 9, 'medicacao', '5A. Medicação', null, false),
    (v_form, 10, 'medicacao_info', '5A. Informações sobre medicação', null, false),
    (v_form, 11, 'autismo', '5B. Autismo', null, false),
    (v_form, 12, 'autismo_info', '5B. Informações sobre autismo', null, false),
    (v_form, 13, 'diagnosticos', '5C. Diagnósticos e condições', 'Pode selecionar mais de uma opção.', false)
  on conflict (formulario_id, chave) do update set ordem=excluded.ordem, titulo=excluded.titulo, descricao=excluded.descricao, informativa=excluded.informativa;

  select id into v_s1 from public.formulario_secao where formulario_id=v_form and chave='dados_candidato';
  select id into v_s2 from public.formulario_secao where formulario_id=v_form and chave='contato';
  select id into v_s3 from public.formulario_secao where formulario_id=v_form and chave='secao_ingresso';
  select id into v_s4 from public.formulario_secao where formulario_id=v_form and chave='relacionamento';
  select id into v_s4a from public.formulario_secao where formulario_id=v_form and chave='familiar_associado';
  select id into v_s4b from public.formulario_secao where formulario_id=v_form and chave='amigos_grupo';
  select id into v_s4c from public.formulario_secao where formulario_id=v_form and chave='amigo_associado';
  select id into v_s5 from public.formulario_secao where formulario_id=v_form and chave='saude_intro';
  select id into v_s5a from public.formulario_secao where formulario_id=v_form and chave='medicacao';
  select id into v_s5a_info from public.formulario_secao where formulario_id=v_form and chave='medicacao_info';
  select id into v_s5b from public.formulario_secao where formulario_id=v_form and chave='autismo';
  select id into v_s5b_info from public.formulario_secao where formulario_id=v_form and chave='autismo_info';
  select id into v_s5c from public.formulario_secao where formulario_id=v_form and chave='diagnosticos';

  insert into public.formulario_campo (formulario_id, secao_id, ordem, chave, rotulo, tipo, obrigatorio, opcoes, ajuda, ativo) values
    (v_form,v_s1,1,'email','E-mail','email',true,'[]'::jsonb,'Usado para enviar a confirmação da inscrição.',true),
    (v_form,v_s1,2,'nome_candidato','Nome completo do candidato','text',true,'[]'::jsonb,null,true),
    (v_form,v_s1,3,'data_nascimento','Data de nascimento do candidato','date',true,'[]'::jsonb,null,true),
    (v_form,v_s1,4,'nome_mae','Nome da mãe','text',false,'[]'::jsonb,null,true),
    (v_form,v_s1,5,'nome_pai','Nome do pai','text',false,'[]'::jsonb,null,true),
    (v_form,v_s2,1,'cep','CEP','text',true,'[]'::jsonb,null,true),
    (v_form,v_s2,2,'endereco','Endereço completo','text',true,'[]'::jsonb,null,true),
    (v_form,v_s2,3,'telefone','Telefone','tel',true,'[]'::jsonb,null,true),
    (v_form,v_s3,1,'secao_ingresso','Seção que vai ingressar','radio',true,'["Filhotes (5 – 6 anos)","Alcateia Mista (6,5 – 10 anos)","Tropa Escoteira Mista (11 – 14 anos)","Tropa Sênior Mista (15 – 17 anos)","Pioneiros (18 – 22 anos)"]'::jsonb,null,true),
    (v_form,v_s4,1,'possui_familiar','Possui familiares no Grupo Escoteiro Arara Azul?','radio',true,'["Sim","Não"]'::jsonb,null,true),
    (v_form,v_s4a,1,'familiar_nome','Nome do familiar associado','text',true,'[]'::jsonb,null,true),
    (v_form,v_s4a,2,'familiar_secao','Seção do familiar associado','radio',true,'["Filhotes (5 – 6 anos)","Alcateia Mista (6,5 – 10 anos)","Tropa Escoteira Mista (11 – 14 anos)","Tropa Sênior Mista (15 – 17 anos)","Pioneiros (18 – 22 anos)"]'::jsonb,null,true),
    (v_form,v_s4b,1,'possui_amigo','Possui amigos no Grupo Escoteiro Arara Azul?','radio',true,'["Sim","Não"]'::jsonb,null,true),
    (v_form,v_s4c,1,'amigo_nome','Nome do amigo associado','text',true,'[]'::jsonb,null,true),
    (v_form,v_s4c,2,'amigo_secao','Seção do amigo associado','radio',true,'["Filhotes (5 – 6 anos)","Alcateia Mista (6,5 – 10 anos)","Tropa Escoteira Mista (11 – 14 anos)","Tropa Sênior Mista (15 – 17 anos)","Pioneiros (18 – 22 anos)"]'::jsonb,null,true),
    (v_form,v_s5a,1,'uso_medicacao','A criança/jovem faz uso regular de medicação?','radio',true,'["Sim","Não"]'::jsonb,null,true),
    (v_form,v_s5a_info,1,'medicacao_info','Informe a medicação e as orientações relevantes','textarea',true,'[]'::jsonb,null,true),
    (v_form,v_s5b,1,'autismo','A criança/jovem apresenta autismo?','radio',true,'["Sim","Não"]'::jsonb,null,true),
    (v_form,v_s5b_info,1,'autismo_suporte','Qual suporte necessita?','textarea',true,'[]'::jsonb,null,true),
    (v_form,v_s5c,1,'diagnosticos','A criança/jovem possui algum dos seguintes diagnósticos/condições?','checkbox',false,'["TOD","TDAH","Dislexia","Transtorno do processamento sensorial","Outra condição/síndrome"]'::jsonb,null,true),
    (v_form,v_s5c,2,'outra_condicao','Se marcou “Outra condição/síndrome”, descreva','text',false,'[]'::jsonb,'Obrigatório quando “Outra condição/síndrome” estiver marcada.',true),
    (v_form,v_s5c,3,'observacoes','Observações gerais','textarea',false,'[]'::jsonb,null,true)
  on conflict (formulario_id, chave) do update set secao_id=excluded.secao_id, ordem=excluded.ordem, rotulo=excluded.rotulo, tipo=excluded.tipo, obrigatorio=excluded.obrigatorio, opcoes=excluded.opcoes, ajuda=excluded.ajuda, ativo=excluded.ativo;

  delete from public.formulario_regra where formulario_id = v_form;
  insert into public.formulario_regra (formulario_id, campo_origem_chave, operador, valor, acao, alvo_secao_id, alvo_campo_chave) values
    (v_form,'possui_familiar','equals','Sim','show_section',v_s4a,null),
    (v_form,'possui_amigo','equals','Sim','show_section',v_s4c,null),
    (v_form,'uso_medicacao','equals','Sim','show_section',v_s5a_info,null),
    (v_form,'autismo','equals','Sim','show_section',v_s5b_info,null),
    (v_form,'diagnosticos','contains','Outra condição/síndrome','require_field',null,'outra_condicao');

  insert into public.ficha_espera_parametro (chave, valor, descricao) values
    ('whatsapp_convite_modelo', 'Olá, {{nome_contato}}! Aqui é do Grupo Escoteiro Arara Azul — 15º GO.

Estamos entrando em contato sobre a inscrição nº {{numero_inscricao}} de {{nome_candidato}} ({{secao}}) na ficha de espera.

Gostaríamos de convidá-lo(a) para uma reunião no dia {{data_chamada}} às {{hora_chamada}}, em {{local_reuniao}}.

Por favor, confirme se poderá comparecer respondendo esta mensagem.

Atenciosamente,
{{nome_gestor}}', 'Modelo de mensagem WhatsApp para convite de chamada'),
    ('email_confirmacao_assunto', 'Confirmação de inscrição na Ficha de Espera — nº {{numero_inscricao}}', 'Assunto do e-mail de confirmação'),
    ('email_confirmacao_remetente', 'Grupo Escoteiro Arara Azul <contato@araraazul.org.br>', 'Remetente do e-mail de confirmação')
  on conflict (chave) do nothing;
end $$;

-- Permissão de menu: quem pode ver campanhas/cadastros críticos recebe fichaespera; ajuste fino depois na tela de acessos.
insert into public.usuario_menu (idusuario, chave, liberado)
select idusuario, 'fichaespera', liberado
from public.usuario_menu
where chave = 'campanhas'
on conflict (idusuario, chave) do nothing;

insert into public.usuario_menu (idusuario, chave, liberado)
select u.idusuario, 'fichaespera', false
from public.usuario u
where not exists (select 1 from public.usuario_menu m where m.idusuario=u.idusuario and m.chave='fichaespera')
on conflict (idusuario, chave) do nothing;