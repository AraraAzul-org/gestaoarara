"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { normalizarCpf, normalizarTexto } from "@/lib/assinatura";

const ROTA = "/assinatura/pessoas";

async function autorizado() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("assinatura_pessoas")) redirect("/");
  return supabase;
}

function voltar(tipo: "ok" | "erro", msg: string): never {
  revalidatePath(ROTA);
  redirect(`${ROTA}?${tipo}=${encodeURIComponent(msg)}`);
}

function ids(formData: FormData, campo: string) {
  return [...new Set(formData.getAll(campo).map((v) => Number(v)).filter((n) => Number.isInteger(n) && n > 0))];
}

export async function salvarPessoa(formData: FormData) {
  const supabase = await autorizado();
  const nome = normalizarTexto(formData.get("nome"));
  const id = Number(formData.get("id") ?? 0);
  if (!nome) voltar("erro", "Informe o nome.");

  const cpf = normalizarCpf(formData.get("cpf"));
  if (cpf && cpf.length !== 11) voltar("erro", "CPF deve ter 11 dígitos.");

  const idusuarioRaw = String(formData.get("idusuario") ?? "").trim();
  const idusuario = idusuarioRaw ? Number(idusuarioRaw) : null;
  if (idusuarioRaw && (!Number.isInteger(idusuario) || (idusuario ?? 0) <= 0)) {
    voltar("erro", "Usuário vinculado inválido.");
  }

  const dados = {
    nome,
    cpf,
    parentesco: normalizarTexto(formData.get("parentesco")),
    data_nascimento: normalizarTexto(formData.get("data_nascimento")),
    sexo: normalizarTexto(formData.get("sexo")),
    naturalidade: normalizarTexto(formData.get("naturalidade")),
    estado_civil: normalizarTexto(formData.get("estado_civil")),
    contato: normalizarTexto(formData.get("contato")),
    endereco_completo: normalizarTexto(formData.get("endereco_completo")),
    escolaridade: normalizarTexto(formData.get("escolaridade")),
    profissao: normalizarTexto(formData.get("profissao")),
    local_trabalho: normalizarTexto(formData.get("local_trabalho")),
    numero_registro: normalizarTexto(formData.get("numero_registro")),
    idusuario,
    ativo: formData.get("ativo") === "on",
  };

  const tipoIds = ids(formData, "tipos");
  const funcaoIds = ids(formData, "funcoes");

  let pessoaId = id;
  if (Number.isInteger(id) && id > 0) {
    const { error } = await supabase.from("assinatura_pessoa").update(dados).eq("id", id);
    if (error) return voltar("erro", erroPessoa(error));
  } else {
    const { data, error } = await supabase.from("assinatura_pessoa").insert(dados).select("id").single();
    if (error || !data) return voltar("erro", erroPessoa(error));
    pessoaId = Number(data.id);
  }

  const { error: delTipos } = await supabase.from("assinatura_pessoa_tipo").delete().eq("pessoa_id", pessoaId);
  if (delTipos) return voltar("erro", "Pessoa salva, mas não foi possível atualizar os tipos.");
  if (tipoIds.length) {
    const { error } = await supabase.from("assinatura_pessoa_tipo").insert(
      tipoIds.map((tipo_pessoa_id) => ({ pessoa_id: pessoaId, tipo_pessoa_id })),
    );
    if (error) return voltar("erro", "Pessoa salva, mas não foi possível salvar os tipos.");
  }

  const { error: delFuncoes } = await supabase.from("assinatura_pessoa_funcao").delete().eq("pessoa_id", pessoaId);
  if (delFuncoes) return voltar("erro", "Pessoa salva, mas não foi possível atualizar as funções.");
  if (funcaoIds.length) {
    const { error } = await supabase.from("assinatura_pessoa_funcao").insert(
      funcaoIds.map((funcao_id) => ({ pessoa_id: pessoaId, funcao_id })),
    );
    if (error) return voltar("erro", "Pessoa salva, mas não foi possível salvar as funções.");
  }

  voltar("ok", "Pessoa salva.");
}

function erroPessoa(error: { code?: string; message?: string } | null) {
  if (error?.code === "23505") return "Já existe uma pessoa com este CPF.";
  if (error?.code === "23503") return "Usuário vinculado inválido.";
  return "Não foi possível salvar a pessoa. Confira os dados.";
}

export async function excluirPessoa(formData: FormData) {
  const supabase = await autorizado();
  const id = Number(formData.get("id") ?? 0);
  if (!Number.isInteger(id) || id <= 0) voltar("erro", "Pedido inválido.");
  const { error } = await supabase.from("assinatura_pessoa").delete().eq("id", id);
  if (error) {
    const msg = error.code === "23503"
      ? "Não é possível excluir: há registros vinculados a esta pessoa."
      : "Não foi possível excluir a pessoa.";
    voltar("erro", msg);
  }
  voltar("ok", "Pessoa excluída.");
}
