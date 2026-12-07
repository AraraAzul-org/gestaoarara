"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { normalizarTexto } from "@/lib/assinatura";

const ROTA = "/assinatura/tipos-pessoa";

async function autorizado() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("assinatura_tipos_pessoa")) redirect("/");
  return supabase;
}

function voltar(tipo: "ok" | "erro", msg: string): never {
  revalidatePath(ROTA);
  redirect(`${ROTA}?${tipo}=${encodeURIComponent(msg)}`);
}

export async function salvarTipoPessoa(formData: FormData) {
  const supabase = await autorizado();
  const nome = normalizarTexto(formData.get("nome"));
  const ativo = formData.get("ativo") === "on";
  const id = Number(formData.get("id") ?? 0);
  if (!nome) voltar("erro", "Informe o nome do tipo de pessoa.");

  const { error } = Number.isInteger(id) && id > 0
    ? await supabase.from("assinatura_tipo_pessoa").update({ nome, ativo }).eq("id", id)
    : await supabase.from("assinatura_tipo_pessoa").insert({ nome, ativo });

  if (error) {
    const msg = error.code === "23505" ? "J? existe um tipo de pessoa com esse nome." : "N?o foi poss?vel salvar o tipo de pessoa.";
    voltar("erro", msg);
  }
  voltar("ok", "Tipo de pessoa salvo.");
}

export async function excluirTipoPessoa(formData: FormData) {
  const supabase = await autorizado();
  const id = Number(formData.get("id") ?? 0);
  if (!Number.isInteger(id) || id <= 0) voltar("erro", "Pedido inv?lido.");
  const { error } = await supabase.from("assinatura_tipo_pessoa").delete().eq("id", id);
  if (error) {
    const msg = error.code === "23503"
      ? "N?o ? poss?vel excluir: h? pessoas vinculadas a este tipo."
      : "N?o foi poss?vel excluir o tipo de pessoa.";
    voltar("erro", msg);
  }
  voltar("ok", "Tipo de pessoa exclu?do.");
}
