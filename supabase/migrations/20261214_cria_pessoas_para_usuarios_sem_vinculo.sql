-- Cria pessoa para usuarios que ainda não possuem vinculo em assinatura_pessoa.
-- Mantém dados existentes em pessoa; copia campos do usuario.
insert into public.assinatura_pessoa (
  nome, email, numero_registro, idusuario, ativo,
  linha, idsecao, idramo, idsituacao, idapf, datasituacao, datapromessa, deducaopromessa, membrogrupo
)
select
  u.nome,
  nullif(trim(u.email), ''),
  u.registro,
  u.idusuario,
  coalesce(u.ativo, true),
  u.linha,
  u.idsecao,
  u.idramo,
  u.idsituacao,
  null,
  u.datasituacao,
  u.datapromessa,
  u.deducaopromessa,
  coalesce(u.membrogrupo, true)
from public.usuario u
where not exists (select 1 from public.assinatura_pessoa p where p.idusuario = u.idusuario)
  and not exists (
    select 1 from public.assinatura_pessoa p
    where u.registro is not null and btrim(u.registro) <> '' and p.numero_registro = u.registro
  );

-- Converte APF (usuario.idapf -> pessoa.id da pessoa vinculada ao usuario APF)
update public.assinatura_pessoa p
set idapf = apf_pessoa.id
from public.usuario u
join public.assinatura_pessoa apf_pessoa on apf_pessoa.idusuario = u.idapf
where p.idusuario = u.idusuario
  and p.idapf is null
  and u.idapf is not null;
