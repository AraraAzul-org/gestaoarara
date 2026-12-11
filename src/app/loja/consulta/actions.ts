"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";

async function autorizado() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("loja_consulta") && !eu.acessos.has("loja_pedidos")) redirect("/");
  return supabase;
}

function voltar(pedidoId: number, tipo: "ok" | "erro", msg: string): never {
  revalidatePath("/loja/consulta");
  revalidatePath(`/loja/consulta/${pedidoId}`);
  redirect(`/loja/consulta/${pedidoId}?${tipo}=${encodeURIComponent(msg)}`);
}

const FUNCOES: Record<string, string> = {
  atender: "loja_atender_item",
  cancelar: "loja_cancelar_item",
  estornar: "loja_estornar_item",
};

export async function acaoItem(f: FormData) {
  const supabase = await autorizado();
  const pedidoId = Number(f.get("id_pedido") ?? 0);
  const idItem = Number(f.get("id_item") ?? 0);
  const quantidade = Number(f.get("quantidade") ?? 0);
  const acao = String(f.get("acao") ?? "");

  if (!Number.isInteger(pedidoId) || pedidoId <= 0) voltar(0, "erro", "Pedido inválido.");
  const funcao = FUNCOES[acao];
  if (!funcao) voltar(pedidoId, "erro", "Ação inválida.");
  if (!Number.isInteger(idItem) || idItem <= 0) voltar(pedidoId, "erro", "Item inválido.");
  if (!Number.isInteger(quantidade) || quantidade <= 0) voltar(pedidoId, "erro", "Informe uma quantidade válida.");

  const { error } = await supabase.rpc(funcao, { p_id_item: idItem, p_quantidade: quantidade });
  if (error) voltar(pedidoId, "erro", error.message || "Não foi possível concluir a ação.");

  const rotulo = acao === "atender" ? "Atendimento registrado." : acao === "cancelar" ? "Quantidade cancelada." : "Estorno registrado.";
  voltar(pedidoId, "ok", rotulo);
}
