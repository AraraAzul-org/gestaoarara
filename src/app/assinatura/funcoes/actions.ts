"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { normalizarTexto } from "@/lib/assinatura";

const ROTA = "/assinatura/funcoes";

async function autorizado() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("assinatura_funcoes")) redirect("/");
  return supabase;
}

function voltar(tipo: "ok" | "erro", msg: string): never {
  revalidatePath(ROTA);
  redirect(`${ROTA}?${tipo}=${encodeURIComponent(msg)}`);
}

export async function salvarFuncao(formData: FormData) {
  const supabase = await autorizado();
  const nome = normalizarTexto(formData.get("nome"));
  const ativo = formData.get("ativo") === "on";
  const id = Number(formData.get("id") ?? 0);
  if (!nome) voltar("erro", "Informe o nome da fun??o.");

  const { error } = Number.isInteger(id) && id > 0
    ? await supabase.from("assinatura_funcao").update({ nome, ativo }).eq("id", id)
    : await supabase.from("assinatura_funcao").insert({ nome, ativo });

  if (error) {
    const msg = error.code === "23505" ? "J? existe uma fun??o com esse nome." : "N?o foi poss?vel salvar a fun??o.";
    voltar("erro", msg);
  }
  voltar("ok", "Fun??o salva.");
}

export async function excluirFuncao(formData: FormData) {
  const supabase = await autorizado();
  const id = Number(formData.get("id") ?? 0);
  if (!Number.isInteger(id) || id <= 0) voltar("erro", "Pedido inv?lido.");
  const { error } = await supabase.from("assinatura_funcao").delete().eq("id", id);
  if (error) {
    const msg = error.code === "23503"
      ? "N?o ? poss?vel excluir: h? pessoas vinculadas a esta fun??o."
      : "N?o foi poss?vel excluir a fun??o.";
    voltar("erro", msg);
  }
  voltar("ok", "Fun??o exclu?da.");
}
