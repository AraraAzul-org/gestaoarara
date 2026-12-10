-- Etapa 4 assinatura: e-mail obrigatório na pessoa (necessário para o envio dos links de assinatura).
alter table public.assinatura_pessoa
  add column if not exists email text;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conrelid = 'public.assinatura_pessoa'::regclass and conname = 'assinatura_pessoa_email_ck'
  ) then
    alter table public.assinatura_pessoa
      add constraint assinatura_pessoa_email_ck
      check (email is null or email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$');
  end if;
end $$;
