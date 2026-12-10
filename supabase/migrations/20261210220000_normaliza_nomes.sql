-- Padroniza nomes de pessoas: cada palavra com inicial maiúscula,
-- exceto partículas (de, da, do, das, dos, e, ...).
create or replace function private.normalizar_nome(txt text)
returns text
language plpgsql
immutable
as $$
declare
  palavras text[];
  resultado text[] := '{}';
  i int;
  p text;
  particulas text[] := array['de','da','do','dos','das','e','em','no','na','nos','nas','a','o','os','as','di','du','del','della','van','von','y'];
begin
  if txt is null then return null; end if;
  palavras := regexp_split_to_array(btrim(txt), '\s+');
  if array_length(palavras, 1) is null then return txt; end if;
  for i in 1..array_length(palavras, 1) loop
    p := lower(palavras[i]);
    if i > 1 and p = any(particulas) then
      resultado := array_append(resultado, p);
    else
      resultado := array_append(resultado, initcap(p));
    end if;
  end loop;
  return array_to_string(resultado, ' ');
end;
$$;

update public.usuario
set nome = private.normalizar_nome(nome)
where nome is distinct from private.normalizar_nome(nome);

update public.assinatura_pessoa
set nome = private.normalizar_nome(nome)
where nome is distinct from private.normalizar_nome(nome);

update public.jovem
set nome = private.normalizar_nome(nome)
where nome is distinct from private.normalizar_nome(nome);
