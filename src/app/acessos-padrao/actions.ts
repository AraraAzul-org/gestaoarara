"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { CHAVES_MENU } from "@/lib/menu";

const ROTA = "/acessos-padrao";
const PERFIS = ["jovem", "responsavel", "funcao"];

async function autorizado() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("acessospadrao") && !eu.acessos.has("usuarios")) redirect("/");
  return supabase;
}

export async function salvarAcessoPadrao(formData: FormData) {
  const supabase = await autorizado();
  const perfil = String(formData.get("perfil") ?? "").trim();
  const idcargoRaw = String(formData.get("idcargo") ?? "").trim();
  const idcargo = idcargoRaw ? Number(idcargoRaw) : null;

  // Mantém o usuário na mesma aba (e na mesma função) depois de salvar ou em caso de erro.
  const volta = (tipo: "ok" | "erro", msg: string): never => {
    const qs = new URLSearchParams();
    qs.set(tipo, msg);
    if (PERFIS.includes(perfil)) qs.set("perfil", perfil);
    if (perfil === "funcao" && Number.isInteger(idcargo) && (idcargo ?? 0) > 0) {
      qs.set("idcargo", String(idcargo));
    }
    redirect(`${ROTA}?${qs.toString()}`);
  };

  if (!PERFIS.includes(perfil)) {
    volta("erro", "Perfil inválido.");
  }
  if (perfil === "funcao" && (!Number.isInteger(idcargo) || (idcargo ?? 0) <= 0)) {
    volta("erro", "Selecione uma função.");
  }

  const chaves = new Set(
    formData
      .getAll("acessos")
      .map((v) => String(v))
      .filter((v) => CHAVES_MENU.includes(v)),
  );

  let del = supabase.from("acesso_padrao").delete().eq("perfil", perfil);
  del = idcargo ? del.eq("idcargo", idcargo) : del.is("idcargo", null);
  const { error: errDel } = await del;
  if (errDel) return volta("erro", "Não foi possível substituir o padrão atual.");

  if (chaves.size) {
    const { error: errIns } = await supabase.from("acesso_padrao").insert(
      [...chaves].map((chave) => ({
        perfil,
        idcargo: perfil === "funcao" ? idcargo : null,
        chave,
        permitido: true,
      })),
    );
    if (errIns) return volta("erro", "Não foi possível salvar o padrão de acessos.");
  }

  revalidatePath(ROTA);
  volta("ok", "Padrão de acessos salvo.");
}
