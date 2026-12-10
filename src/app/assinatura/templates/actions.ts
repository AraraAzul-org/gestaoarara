"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { normalizarTexto, validarMarcadoresAssinatura } from "@/lib/assinatura-templates";

const ROTA = "/assinatura/templates";

async function autorizado() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("assinatura_templates")) redirect("/");
  return { supabase, eu };
}

function voltar(tipo: "ok" | "erro", msg: string): never {
  revalidatePath(ROTA);
  redirect(`${ROTA}?${tipo}=${encodeURIComponent(msg)}`);
}

function erro(msgPadrao: string, error: { code?: string; message?: string } | null) {
  if (error?.code === "23505") return "Já existe um template com esse nome.";
  if (error?.code === "23503") return "Não foi possível salvar: há referência inválida.";
  return msgPadrao;
}

type SignatarioInput = {
  ordem: number;
  tipo: "pessoa" | "tipo_pessoa";
  pessoa_id: number | null;
  tipo_pessoa_id: number | null;
  quantidade: number;
  rotulo: string | null;
  obrigatorio: boolean;
};

function lerSignatarios(formData: FormData): SignatarioInput[] | string {
  const ordens = formData.getAll("sig_ordem");
  const tipos = formData.getAll("sig_tipo");
  const pessoas = formData.getAll("sig_pessoa_id");
  const tiposPessoa = formData.getAll("sig_tipo_pessoa_id");
  const quantidades = formData.getAll("sig_quantidade");
  const rotulos = formData.getAll("sig_rotulo");
  const obrigatorios = formData.getAll("sig_obrigatorio");

  const total = Math.max(ordens.length, tipos.length, pessoas.length, tiposPessoa.length, quantidades.length, rotulos.length, obrigatorios.length);
  const itens: SignatarioInput[] = [];

  for (let i = 0; i < total; i++) {
    const tipoRaw = String(tipos[i] ?? "").trim();
    const pessoaRaw = String(pessoas[i] ?? "").trim();
    const tipoPessoaRaw = String(tiposPessoa[i] ?? "").trim();
    const rotulo = normalizarTexto(rotulos[i] ?? null);
    const qtdRaw = String(quantidades[i] ?? "1").trim();
    const ordemRaw = String(ordens[i] ?? String(i + 1)).trim();
    const obrigatorio = String(obrigatorios[i] ?? "false") === "true";

    // Linha vazia (usuário não preencheu) -> ignora.
    if (!tipoRaw && !pessoaRaw && !tipoPessoaRaw && !rotulo && !qtdRaw) continue;
    if (tipoRaw !== "pessoa" && tipoRaw !== "tipo_pessoa") {
      return `Signatário ${i + 1}: selecione o tipo.`;
    }

    const ordem = Number(ordemRaw);
    const quantidade = Number(qtdRaw || "1");
    if (!Number.isInteger(ordem) || ordem <= 0) return `Signatário ${i + 1}: ordem inválida.`;
    if (!Number.isInteger(quantidade) || quantidade <= 0) return `Signatário ${i + 1}: quantidade inválida.`;

    if (tipoRaw === "pessoa") {
      const pessoaId = Number(pessoaRaw);
      if (!Number.isInteger(pessoaId) || pessoaId <= 0) return `Signatário ${i + 1}: selecione a pessoa.`;
      itens.push({ ordem, tipo: "pessoa", pessoa_id: pessoaId, tipo_pessoa_id: null, quantidade, rotulo, obrigatorio });
    } else {
      const tipoPessoaId = Number(tipoPessoaRaw);
      if (!Number.isInteger(tipoPessoaId) || tipoPessoaId <= 0) return `Signatário ${i + 1}: selecione o tipo de pessoa.`;
      itens.push({ ordem, tipo: "tipo_pessoa", pessoa_id: null, tipo_pessoa_id: tipoPessoaId, quantidade, rotulo, obrigatorio });
    }
  }

  return itens.sort((a, b) => a.ordem - b.ordem);
}

async function upsertTemplate(formData: FormData) {
  const { supabase, eu } = await autorizado();
  const id = Number(formData.get("id") ?? 0);
  const nome = normalizarTexto(formData.get("nome"));
  const conteudo = String(formData.get("conteudo") ?? "").trim();
  const cabecalhoBruto = String(formData.get("cabecalho") ?? "").trim();
  const cabecalhoTexto = cabecalhoBruto.replace(/<[^>]*>/g, " ").replace(/&nbsp;|\u00a0/gi, " ").replace(/\s+/g, " ").trim();
  const cabecalho = cabecalhoTexto ? cabecalhoBruto : null;
  const ativo = formData.get("ativo") === "on";

  if (!nome) return { erro: "Informe o nome do template." as const };
  const conteudoTexto = conteudo
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;|\u00a0/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!conteudoTexto) return { erro: "Informe o conteúdo do template." as const };

  const signatarios = lerSignatarios(formData);
  if (typeof signatarios === "string") return { erro: signatarios as string };

  // Cada signatário precisa do marcador de local de assinatura no documento.
  const erroMarcadores = validarMarcadoresAssinatura(signatarios.length, cabecalho, conteudo);
  if (erroMarcadores) return { erro: erroMarcadores };

  let templateId = id;
  if (Number.isInteger(id) && id > 0) {
    const { error } = await supabase
      .from("assinatura_template")
      .update({ nome, conteudo, cabecalho, ativo, updated_by: eu.idusuario })
      .eq("id", id);
    if (error) return { erro: erro("Não foi possível salvar o template.", error) };
  } else {
    const { data, error } = await supabase
      .from("assinatura_template")
      .insert({ nome, conteudo, cabecalho, ativo, created_by: eu.idusuario, updated_by: eu.idusuario })
      .select("id")
      .single();
    if (error || !data) return { erro: erro("Não foi possível salvar o template.", error) };
    templateId = Number(data.id);
  }

  const { error: delErr } = await supabase
    .from("assinatura_template_signatario")
    .delete()
    .eq("template_id", templateId);
  if (delErr) return { erro: "Template salvo, mas não foi possível atualizar os signatários." as const };

  if (signatarios.length) {
    // Normaliza a ordem para 1..N (mantendo a sequência definida), para que
    // ela corresponda sempre à numeração dos marcadores de local de assinatura.
    const payload = signatarios.map((s, i) => ({ ...s, template_id: templateId, ordem: i + 1 }));
    const { error: insErr } = await supabase.from("assinatura_template_signatario").insert(payload);
    if (insErr) return { erro: "Template salvo, mas não foi possível salvar os signatários." as const };
  }

  revalidatePath(ROTA);
  revalidatePath(`${ROTA}/${templateId}`);
  return { ok: true as const, id: templateId };
}

export async function criarTemplate(formData: FormData) {
  const res = await upsertTemplate(formData);
  if ("erro" in res) redirect(`${ROTA}/novo?erro=${encodeURIComponent(res.erro ?? "Erro")}`);
  redirect(`${ROTA}?ok=${encodeURIComponent("Template criado.")}`);
}

export async function salvarTemplate(formData: FormData) {
  const id = Number(formData.get("id") ?? 0);
  const res = await upsertTemplate(formData);
  if ("erro" in res) {
    const destino = Number.isInteger(id) && id > 0 ? `${ROTA}/${id}` : `${ROTA}/novo`;
    redirect(`${destino}?erro=${encodeURIComponent(res.erro ?? "Erro")}`);
  }
  redirect(`${ROTA}/${res.id}?ok=${encodeURIComponent("Template salvo.")}`);
}

export async function excluirTemplate(formData: FormData) {
  const { supabase } = await autorizado();
  const id = Number(formData.get("id") ?? 0);
  if (!Number.isInteger(id) || id <= 0) voltar("erro", "Pedido inválido.");
  const { error } = await supabase.from("assinatura_template").delete().eq("id", id);
  if (error) {
    const msg = error.code === "23503"
      ? "Não é possível excluir: há registros vinculados a este template."
      : "Não foi possível excluir o template.";
    voltar("erro", msg);
  }
  voltar("ok", "Template excluído.");
}
