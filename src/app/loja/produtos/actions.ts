"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";

const ROTA = "/loja/produtos";
const TAMANHO_MAX_IMAGEM = 1024 * 1024; // 1 MB

async function autorizado() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("loja_produtos")) redirect("/");
  return supabase;
}

function voltar(tipo: "ok" | "erro", msg: string): never {
  revalidatePath(ROTA);
  redirect(`${ROTA}?${tipo}=${encodeURIComponent(msg)}`);
}

// Confere o tipo real da imagem pelos bytes (não confia na extensão).
function tipoImagem(bytes: Uint8Array): "image/jpeg" | "image/png" | null {
  if (bytes.length > 2 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (
    bytes.length > 7 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
  ) {
    return "image/png";
  }
  return null;
}

export async function salvarProduto(f: FormData) {
  const supabase = await autorizado();
  const id = Number(f.get("id") ?? 0);
  const descricao = String(f.get("descricao") ?? "").trim();
  const idCategoria = String(f.get("id_categoria") ?? "").trim();
  if (!idCategoria) voltar("erro", "Selecione a categoria.");
  const preco = Number(String(f.get("preco") ?? "0").replace(",", "."));
  const status = f.get("status") === "I" ? "I" : "A";
  const removerImagem = f.get("remover_imagem") === "on";

  if (!descricao) voltar("erro", "Informe a descrição do produto.");
  if (!Number.isFinite(preco) || preco < 0) voltar("erro", "Preço inválido.");

  const dados = { descricao, id_categoria: idCategoria, preco, status };
  let produtoId = id;
  if (Number.isInteger(id) && id > 0) {
    const { error } = await supabase.from("produto").update(dados).eq("id_produto", id);
    if (error) voltar("erro", "Não foi possível salvar o produto.");
  } else {
    const { data, error } = await supabase.from("produto").insert(dados).select("id_produto").single();
    if (error || !data) voltar("erro", "Não foi possível salvar o produto.");
    produtoId = Number(data.id_produto);
  }

  const imagem = f.get("imagem");
  if (imagem instanceof File && imagem.size > 0) {
    if (imagem.size > TAMANHO_MAX_IMAGEM) voltar("erro", "A imagem deve ter no máximo 1 MB.");
    const bytes = new Uint8Array(await imagem.arrayBuffer());
    if (!tipoImagem(bytes)) voltar("erro", "Envie uma imagem JPG ou PNG.");
    const { error } = await supabase.rpc("loja_definir_imagem_produto", {
      p_id_produto: produtoId,
      p_base64: Buffer.from(bytes).toString("base64"),
    });
    if (error) voltar("erro", "Produto salvo, mas não foi possível gravar a imagem.");
  } else if (removerImagem) {
    const { error } = await supabase.rpc("loja_definir_imagem_produto", {
      p_id_produto: produtoId,
      p_base64: null,
    });
    if (error) voltar("erro", "Produto salvo, mas não foi possível remover a imagem.");
  }

  voltar("ok", "Produto salvo.");
}

export async function desativarProduto(f: FormData) {
  const supabase = await autorizado();
  const id = Number(f.get("id") ?? 0);
  if (!Number.isInteger(id) || id <= 0) voltar("erro", "Produto inv?lido.");

  const { data: produto, error: erroBusca } = await supabase
    .from("produto")
    .select("id_produto, quant_estoque, status")
    .eq("id_produto", id)
    .maybeSingle();
  if (erroBusca || !produto) voltar("erro", "Produto n?o encontrado.");
  if (produto.status !== "A") voltar("erro", "Este produto j? est? inativo.");
  if (Number(produto.quant_estoque ?? 0) > 0) {
    voltar("erro", "S? ? poss?vel desativar produto sem estoque.");
  }

  const { error } = await supabase.from("produto").update({ status: "I" }).eq("id_produto", id);
  if (error) voltar("erro", "N?o foi poss?vel desativar o produto.");
  voltar("ok", "Produto desativado.");
}
