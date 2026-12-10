-- Seção no cadastro de associados (usuário), espelhando o cadastro de jovens.
-- O ramo continua na tabela (é usado por permissões e relatórios), mas passa a
-- ser derivado da seção na tela.
alter table public.usuario
  add column if not exists idsecao bigint references public.secao(idsecao) on delete restrict;

update public.usuario u
set idsecao = s.idsecao
from public.secao s
where s.idramo = u.idramo and u.idsecao is null and u.idramo is not null;

create index if not exists usuario_idsecao_idx on public.usuario (idsecao);
