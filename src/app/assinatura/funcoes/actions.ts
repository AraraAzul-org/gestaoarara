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
  if (!nome) voltar("erro", "Informe o nome da função.");

  const { error } = Number.isInteger(id) && id > 0
    ? await supabase.from("assinatura_funcao").update({ nome, ativo }).eq("id", id)
    : await supabase.from("assinatura_funcao").insert({ nome, ativo });

  if (error) {
    const msg = error.code === "23505" ? "Já existe uma função com esse nome." : "Não foi possível salvar a função.";
    voltar("erro", msg);
  }
  voltar("ok", "Função salva.");
}

export async function excluirFuncao(formData: FormData) {
  const supabase = await autorizado();
  const id = Number(formData.get("id") ?? 0);
  if (!Number.isInteger(id) || id <= 0) voltar("erro", "Pedido inválido.");
  const { error } = await supabase.from("assinatura_funcao").delete().eq("id", id);
  if (error) {
    const msg = error.code === "23503"
      ? "Não é possível excluir: há pessoas vinculadas a esta função."
      : "Não foi possível excluir a função.";
    voltar("erro", msg);
  }
  voltar("ok", "Função excluída.");
}
