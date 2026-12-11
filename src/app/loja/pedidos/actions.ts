"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";

const ROTA = "/loja/pedidos";

async function autorizado() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("loja_pedidos")) redirect("/");
  return supabase;
}

function voltar(tipo: "ok" | "erro", msg: string): never {
  revalidatePath(ROTA);
  redirect(`${ROTA}?${tipo}=${encodeURIComponent(msg)}`);
}

function itens(f: FormData) {
  const produtos = f.getAll("item_produto").map(String);
  const quantidades = f.getAll("item_quantidade").map(String);
  return produtos.map((id_produto, i) => ({ id_produto, quant_sol: quantidades[i] ?? "" }));
}

export async function salvarPedido(f: FormData) {
  const supabase = await autorizado();
  const id = Number(f.get("id_pedido") ?? 0);
  const idSecao = Number(f.get("id_secao") ?? 0);
  const lista = itens(f);
  if (!lista.length) voltar("erro", "Adicione pelo menos um item ao pedido.");

  revalidatePath("/loja/consulta");

  if (Number.isInteger(id) && id > 0) {
    const { error } = await supabase.rpc("loja_salvar_pedido", { p_id_pedido: id, p_itens: lista });
    if (error) voltar("erro", error.message || "Não foi possível salvar o pedido.");
    voltar("ok", "Pedido salvo.");
  }

  const { data, error } = await supabase.rpc("loja_criar_pedido", {
    p_itens: lista,
    p_id_secao: Number.isInteger(idSecao) && idSecao > 0 ? idSecao : null,
  });
  if (error) voltar("erro", error.message || "Não foi possível criar o pedido.");
  voltar("ok", `Pedido ${data} criado.`);
}
