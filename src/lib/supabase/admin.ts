import { createClient } from "@supabase/supabase-js";

function limparSegredo(v: string | undefined) {
  return String(v ?? "").trim().replace(/^["']|["']$/g, "").replace(/\s+/g, "");
}

// Uso exclusivo em Server Actions: a chave de serviço nunca vai para o navegador.
export function createAdminClient() {
  const chave = limparSegredo(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!chave) throw new Error("SUPABASE_SERVICE_ROLE_KEY não configurada");
  const url = String(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
  if (!url) throw new Error("NEXT_PUBLIC_SUPABASE_URL não configurada");
  return createClient(url, chave, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export const temChaveDeServico = () => !!limparSegredo(process.env.SUPABASE_SERVICE_ROLE_KEY);
