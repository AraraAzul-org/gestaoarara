alter table public.jovem
  add column if not exists email text,
  add column if not exists idusuario bigint references public.usuario(idusuario) on delete set null;

create index if not exists jovem_idusuario_idx on public.jovem(idusuario);
create index if not exists jovem_email_idx on public.jovem (lower(btrim(email))) where email is not null and btrim(email) <> '';
