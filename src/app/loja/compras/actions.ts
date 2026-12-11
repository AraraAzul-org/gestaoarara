"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";

const ROTA = "/loja/compras";

async function autorizado() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("loja_compras")) redirect("/");
  return supabase;
}

function voltar(msg: string): never {
  revalidatePath(ROTA);
  redirect(`${ROTA}?erro=${encodeURIComponent(msg)}`);
}

function voltarDetalhe(id: number, tipo: "ok" | "erro", msg: string): never {
  revalidatePath(ROTA);
  revalidatePath(`${ROTA}/${id}`);
  redirect(`${ROTA}/${id}?${tipo}=${encodeURIComponent(msg)}`);
}

function numero(f: FormData, campo: string): number {
  return Number(String(f.get(campo) ?? "").replace(",", "."));
}

export async function criarCompra(f: FormData) {
  const supabase = await autorizado();
  const nota = String(f.get("nota") ?? "").trim();
  const idFornecedor = Number(f.get("id_fornecedor") ?? 0);
  const data = String(f.get("data") ?? "").trim();
  const totalNota = numero(f, "total_nota");

  if (!nota) voltar("Informe a nota fiscal.");
  if (!Number.isInteger(idFornecedor) || idFornecedor <= 0) voltar("Selecione o fornecedor.");
  if (!data) voltar("Informe a data da compra.");
  if (!Number.isFinite(totalNota) || totalNota < 0) voltar("Total da nota inválido.");

  const { data: nova, error } = await supabase
    .from("compra_cab")
    .insert({ nota, id_fornecedor: idFornecedor, data, total_nota: totalNota, status: "R" })
    .select("id_compra")
    .single();
  if (error || !nova) voltar("Não foi possível criar a compra.");

  revalidatePath(ROTA);
  redirect(`${ROTA}/${nova.id_compra}`);
}

export async function salvarCabecalho(f: FormData) {
  const supabase = await autorizado();
  const id = Number(f.get("id_compra") ?? 0);
  if (!Number.isInteger(id) || id <= 0) voltar("Compra inválida.");

  const nota = String(f.get("nota") ?? "").trim();
  const idFornecedor = Number(f.get("id_fornecedor") ?? 0);
  const data = String(f.get("data") ?? "").trim();
  const totalNota = numero(f, "total_nota");

  if (!nota) voltarDetalhe(id, "erro", "Informe a nota fiscal.");
  if (!Number.isInteger(idFornecedor) || idFornecedor <= 0) voltarDetalhe(id, "erro", "Selecione o fornecedor.");
  if (!data) voltarDetalhe(id, "erro", "Informe a data da compra.");
  if (!Number.isFinite(totalNota) || totalNota < 0) voltarDetalhe(id, "erro", "Total da nota inválido.");

  const { error } = await supabase
    .from("compra_cab")
    .update({ nota, id_fornecedor: idFornecedor, data, total_nota: totalNota })
    .eq("id_compra", id);
  if (error) voltarDetalhe(id, "erro", "Não foi possível salvar o cabeçalho.");
  voltarDetalhe(id, "ok", "Cabeçalho salvo.");
}

export async function adicionarItem(f: FormData) {
  const supabase = await autorizado();
  const idCompra = Number(f.get("id_compra") ?? 0);
  const idProduto = Number(f.get("id_produto") ?? 0);
  const quantidade = Number(f.get("quantidade") ?? 0);
  const valorUnitario = numero(f, "valor_unitario");

  if (!Number.isInteger(idCompra) || idCompra <= 0) voltar("Compra inválida.");
  if (!Number.isInteger(idProduto) || idProduto <= 0) voltarDetalhe(idCompra, "erro", "Selecione o produto.");
  if (!Number.isInteger(quantidade) || quantidade <= 0) voltarDetalhe(idCompra, "erro", "Quantidade inválida.");
  if (!Number.isFinite(valorUnitario) || valorUnitario < 0) voltarDetalhe(idCompra, "erro", "Valor unitário inválido.");

  const { error } = await supabase.from("compra_item").insert({
    id_compra: idCompra,
    id_produto: idProduto,
    quantidade,
    valor_unitario: valorUnitario,
  });
  if (error) voltarDetalhe(idCompra, "erro", error.message || "Não foi possível adicionar o item.");
  voltarDetalhe(idCompra, "ok", "Item adicionado.");
}

export async function excluirItem(f: FormData) {
  const supabase = await autorizado();
  const idCompra = Number(f.get("id_compra") ?? 0);
  const idItem = Number(f.get("id_compra_item") ?? 0);
  if (!Number.isInteger(idCompra) || idCompra <= 0 || !Number.isInteger(idItem) || idItem <= 0) {
    voltar("Compra inválida.");
  }

  const { error } = await supabase.from("compra_item").delete().eq("id_compra_item", idItem);
  if (error) voltarDetalhe(idCompra, "erro", error.message || "Não foi possível excluir o item.");
  voltarDetalhe(idCompra, "ok", "Item excluído.");
}

export async function atualizarCompra(f: FormData) {
  const supabase = await autorizado();
  const id = Number(f.get("id_compra") ?? 0);
  const { error } = await supabase.rpc("loja_atualizar_compra", { p_id_compra: id });
  if (error) voltarDetalhe(id, "erro", error.message || "Não foi possível atualizar a compra.");
  // Volta para a tela inicial de compras depois de atualizar a nota.
  revalidatePath(ROTA);
  redirect(`${ROTA}?ok=${encodeURIComponent("Compra atualizada: estoque somado.")}`);
}

export async function reabrirCompra(f: FormData) {
  const supabase = await autorizado();
  const id = Number(f.get("id_compra") ?? 0);
  const { error } = await supabase.rpc("loja_reabrir_compra", { p_id_compra: id });
  if (error) voltarDetalhe(id, "erro", error.message || "Não foi possível reabrir a compra.");
  voltarDetalhe(id, "ok", "Compra voltou para rascunho: estoque recomposto.");
}

export async function excluirCompra(f: FormData) {
  const supabase = await autorizado();
  const id = Number(f.get("id_compra") ?? 0);
  const { error } = await supabase.rpc("loja_excluir_compra", { p_id_compra: id });
  if (error) voltarDetalhe(id, "erro", error.message || "Não foi possível excluir a compra.");
  revalidatePath(ROTA);
  redirect(`${ROTA}?ok=${encodeURIComponent("Compra excluída.")}`);
}
