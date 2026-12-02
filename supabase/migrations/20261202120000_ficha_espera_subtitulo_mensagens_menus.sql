-- Ficha de Espera: subtítulo de seção (5A dentro da seção 5), cadastro de
-- mensagens configuráveis e novas chaves de menu da área "Lista de Espera".

-- 1) Subtítulo opcional por seção, exibido abaixo do título/descrição e acima
--    dos campos. Permite manter "5A. Medicação" dentro da mesma etapa.
alter table public.formulario_secao add column if not exists subtitulo text;

update public.formulario_secao s
set subtitulo = '5A. Medicação'
from public.formulario f
where f.id = s.formulario_id
  and f.slug = 'ficha-espera-arara-azul'
  and s.chave = 'saude_intro'
  and s.subtitulo is null;

-- 2) Cadastro de mensagens (descrição + corpo), usado no WhatsApp manual.
create table if not exists public.ficha_espera_mensagem (
  id bigserial primary key,
  nome text not null,
  corpo text not null,
  ativo boolean not null default true,
  updated_by bigint references public.usuario(idusuario),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.ficha_espera_mensagem enable row level security;

-- Quem administra as mensagens pode criar/editar/excluir.
drop policy if exists ficha_espera_mensagem_gestao on public.ficha_espera_mensagem;
create policy ficha_espera_mensagem_gestao on public.ficha_espera_mensagem for all to authenticated
  using (private.pode_acesso('fichaespera_mensagens'))
  with check (private.pode_acesso('fichaespera_mensagens'));

-- Quem atende a ficha precisa ler os modelos ao registrar chamadas.
drop policy if exists ficha_espera_mensagem_leitura on public.ficha_espera_mensagem;
create policy ficha_espera_mensagem_leitura on public.ficha_espera_mensagem for select to authenticated
  using (private.pode_acesso('fichaespera'));

create or replace function public.ficha_espera_mensagem_touch()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists ficha_espera_mensagem_touch on public.ficha_espera_mensagem;
create trigger ficha_espera_mensagem_touch
before update on public.ficha_espera_mensagem
for each row execute function public.ficha_espera_mensagem_touch();

-- 3) O modelo único de WhatsApp passa a ser o primeiro registro do cadastro.
insert into public.ficha_espera_mensagem (nome, corpo)
select 'Convite para reunião', valor
from public.ficha_espera_parametro p
where p.chave = 'whatsapp_convite_modelo'
  and not exists (select 1 from public.ficha_espera_mensagem);

delete from public.ficha_espera_parametro where chave = 'whatsapp_convite_modelo';

-- 4) Novas chaves de menu, espelhando a liberação atual de "fichaespera".
insert into public.usuario_menu (idusuario, chave, liberado)
select idusuario, 'fichaespera_mensagens', liberado
from public.usuario_menu
where chave = 'fichaespera'
on conflict (idusuario, chave) do nothing;

insert into public.usuario_menu (idusuario, chave, liberado)
select idusuario, 'fichaespera_config', liberado
from public.usuario_menu
where chave = 'fichaespera'
on conflict (idusuario, chave) do nothing;

insert into public.usuario_menu (idusuario, chave, liberado)
select u.idusuario, 'fichaespera_mensagens', false
from public.usuario u
where not exists (
  select 1 from public.usuario_menu m
  where m.idusuario = u.idusuario and m.chave = 'fichaespera_mensagens'
)
on conflict (idusuario, chave) do nothing;

insert into public.usuario_menu (idusuario, chave, liberado)
select u.idusuario, 'fichaespera_config', false
from public.usuario u
where not exists (
  select 1 from public.usuario_menu m
  where m.idusuario = u.idusuario and m.chave = 'fichaespera_config'
)
on conflict (idusuario, chave) do nothing;
