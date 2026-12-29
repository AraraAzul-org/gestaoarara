"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";

const ROTA = "/calendarios";

async function autorizado() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("calendarios")) redirect("/");
  return { supabase, eu };
}

function voltar(tipo: "ok" | "erro", msg: string): never {
  revalidatePath(ROTA);
  redirect(`${ROTA}?${tipo}=${encodeURIComponent(msg)}`);
}

export async function salvarCalendario(formData: FormData) {
  const { supabase } = await autorizado();
  const id = Number(formData.get("id") ?? 0);
  const descricao = String(formData.get("descricao") ?? "").trim();
  const idsecaoBruto = String(formData.get("idsecao") ?? "").trim();
  const idsecao = idsecaoBruto ? Number(idsecaoBruto) : null;
  const cor = String(formData.get("cor") ?? "").trim();

  if (!descricao) voltar("erro", "Informe a descrição do calendário.");
  if (cor && !/^#[0-9a-fA-F]{6}$/.test(cor)) voltar("erro", "Cor inválida. Use o seletor de cores.");

  const dados = { descricao, idsecao, cor: cor || "#304090" };
  const { error } = id
    ? await supabase.from("calendario").update(dados).eq("idcalendario", id)
    : await supabase.from("calendario").insert(dados);
  if (error) voltar("erro", "Não foi possível salvar o calendário.");
  voltar("ok", id ? "Calendário atualizado." : "Calendário cadastrado.");
}

export async function excluirCalendario(formData: FormData) {
  const { supabase } = await autorizado();
  const id = Number(formData.get("id") ?? 0);
  if (!Number.isInteger(id) || id <= 0) voltar("erro", "Calendário inválido.");

  const { error } = await supabase.from("calendario").delete().eq("idcalendario", id);
  if (error) {
    // 23503 = foreign_key_violation: existem eventos neste calendário.
    if (error.code === "23503") {
      voltar("erro", "Este calendário tem eventos cadastrados e não pode ser excluído.");
    }
    voltar("erro", "Não foi possível excluir o calendário.");
  }
  voltar("ok", "Calendário excluído.");
}
