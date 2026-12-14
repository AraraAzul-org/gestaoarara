-- Parte 1: move campos de atuação/perfil do usuario para assinatura_pessoa.
-- Migra apenas quando já existe vínculo (assinatura_pessoa.idusuario preenchido).
-- Não migra função (cargo) do associado para pessoa. Não remove colunas de usuario.

alter table public.assinatura_pessoa
  add column if not exists linha text,
  add column if not exists idsecao bigint references public.secao(idsecao),
  add column if not exists idramo bigint references public.ramo(idramo),
  add column if not exists idsituacao bigint references public.situacao(idsituacao),
  add column if not exists idapf bigint references public.assinatura_pessoa(id),
  add column if not exists datasituacao date,
  add column if not exists datapromessa date,
  add column if not exists deducaopromessa integer,
  add column if not exists membrogrupo boolean not null default true;

-- Copia dados do usuario para a pessoa vinculada (sem criar pessoa nova).
update public.assinatura_pessoa p
set
  linha = coalesce(p.linha, u.linha),
  idsecao = coalesce(p.idsecao, u.idsecao),
  idramo = coalesce(p.idramo, u.idramo),
  idsituacao = coalesce(p.idsituacao, u.idsituacao),
  datasituacao = coalesce(p.datasituacao, u.datasituacao),
  datapromessa = coalesce(p.datapromessa, u.datapromessa),
  deducaopromessa = coalesce(p.deducaopromessa, u.deducaopromessa),
  membrogrupo = coalesce(p.membrogrupo, u.membrogrupo)
from public.usuario u
where p.idusuario = u.idusuario;

-- Converte APF: usuario.idapf (idusuario) -> assinatura_pessoa.id da pessoa vinculada a esse usuario.
update public.assinatura_pessoa p
set idapf = apf_pessoa.id
from public.usuario u
join public.assinatura_pessoa apf_pessoa on apf_pessoa.idusuario = u.idapf
where p.idusuario = u.idusuario
  and p.idapf is null
  and u.idapf is not null;

create index if not exists assinatura_pessoa_idusuario_idx on public.assinatura_pessoa(idusuario);
create index if not exists assinatura_pessoa_idsecao_idx on public.assinatura_pessoa(idsecao);
create index if not exists assinatura_pessoa_idapf_idx on public.assinatura_pessoa(idapf);
