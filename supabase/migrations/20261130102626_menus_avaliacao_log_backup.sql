-- Novos grupos de menu (Avaliação e Log) e log de execução do backup.
-- A chave "logbackup" comanda a visibilidade da tela e da tabela no banco.
-- A RPC registra sucesso/erro e remove, na mesma transação, tudo que passou
-- dos 30 dias.

create table if not exists public.log_backup (
  idlogbackup bigint generated always as identity primary key,
  datahora timestamptz not null default now(),
  status text not null check (status in ('sucesso', 'erro')),
  erro text
);

create index if not exists log_backup_datahora_idx on public.log_backup (datahora desc);

alter table public.log_backup enable row level security;

grant select on public.log_backup to authenticated;

drop policy if exists log_backup_leitura on public.log_backup;
create policy log_backup_leitura on public.log_backup
  for select to authenticated
  using (private.pode_acesso('logbackup'));

create or replace function public.registrar_log_backup(p_status text, p_erro text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_status not in ('sucesso', 'erro') then
    raise exception 'Status de backup inválido.' using errcode = '22023';
  end if;

  insert into public.log_backup (datahora, status, erro)
  values (
    now(),
    p_status,
    case
      when p_status = 'erro' then left(nullif(btrim(coalesce(p_erro, '')), ''), 8000)
      else null
    end
  );

  delete from public.log_backup where datahora < now() - interval '30 days';
end;
$$;

-- O Supabase concede EXECUTE a authenticated por privilégio padrão; revogar
-- também essa concessão deixa a gravação exclusiva do workflow.
revoke all on function public.registrar_log_backup(text, text) from public, anon, authenticated;
grant execute on function public.registrar_log_backup(text, text) to service_role;

-- Quem já pode ver o Log de Acesso passa a ver o Log de Backup. Os demais
-- associados recebem a linha desmarcada para ajustar na tela de acessos.
insert into public.usuario_menu (idusuario, chave, liberado)
select idusuario, 'logbackup', liberado
from public.usuario_menu
where chave = 'acessolog'
on conflict (idusuario, chave) do nothing;

insert into public.usuario_menu (idusuario, chave, liberado)
select u.idusuario, 'logbackup', false
from public.usuario u
where not exists (
  select 1
  from public.usuario_menu m
  where m.idusuario = u.idusuario and m.chave = 'logbackup'
)
on conflict (idusuario, chave) do nothing;
