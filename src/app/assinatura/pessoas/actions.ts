"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { normalizarCpf, normalizarTexto } from "@/lib/assinatura";
import { tituloInteligente } from "@/lib/nome";

const ROTA = "/assinatura/pessoas";

async function autorizado() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("assinatura_pessoas")) redirect("/");
  return supabase;
}

function voltar(tipo: "ok" | "erro", msg: string, extra?: { tipoFiltro?: number; q?: string }): never {
  revalidatePath(ROTA);
  const qs = new URLSearchParams();
  qs.set(tipo, msg);
  if (extra?.tipoFiltro && extra.tipoFiltro > 0) qs.set("tipo", String(extra.tipoFiltro));
  if (extra?.q) qs.set("q", extra.q);
  redirect(`${ROTA}?${qs.toString()}`);
}

function ids(formData: FormData, campo: string) {
  return [...new Set(formData.getAll(campo).map((v) => Number(v)).filter((n) => Number.isInteger(n) && n > 0))];
}

function numOuNull(formData: FormData, campo: string) {
  const raw = String(formData.get(campo) ?? "").trim();
  if (!raw) return null;
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function salvarPessoa(formData: FormData) {
  const filtroTipo = Number(formData.get("filtro_tipo") ?? 0);
  const filtroQ = String(formData.get("filtro_q") ?? "").trim();
  const extra = { tipoFiltro: filtroTipo > 0 ? filtroTipo : undefined, q: filtroQ || undefined };
  const supabase = await autorizado();
  const nome = tituloInteligente(String(formData.get("nome") ?? ""));
  const id = Number(formData.get("id") ?? 0);
  if (!nome) voltar("erro", "Informe o nome.");

  const email = normalizarTexto(formData.get("email"));
  if (!email) voltar("erro", "Informe o e-mail.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) voltar("erro", "E-mail inválido.");

  const cpf = normalizarCpf(formData.get("cpf"));
  if (cpf && cpf.length !== 11) voltar("erro", "CPF deve ter 11 dígitos.");

  const idusuarioRaw = String(formData.get("idusuario") ?? "").trim();
  const idusuario = idusuarioRaw ? Number(idusuarioRaw) : null;
  if (idusuarioRaw && (!Number.isInteger(idusuario) || (idusuario ?? 0) <= 0)) {
    voltar("erro", "Usuário vinculado inválido.");
  }

  const idsecao = numOuNull(formData, "idsecao");
  let idramo: number | null = null;
  if (idsecao) {
    const { data: secao } = await supabase.from("secao").select("idramo").eq("idsecao", idsecao).maybeSingle();
    idramo = (secao?.idramo as number | null) ?? null;
  }

  const idsituacao = numOuNull(formData, "idsituacao");
  const idapf = numOuNull(formData, "idapf");
  if (idapf && id > 0 && idapf === id) voltar("erro", "O APF não pode ser a própria pessoa.");

  const deducaoRaw = String(formData.get("deducaopromessa") ?? "").trim();
  const deducaopromessa = deducaoRaw === "" ? null : Number(deducaoRaw);
  if (deducaopromessa !== null && (!Number.isInteger(deducaopromessa) || deducaopromessa < 0)) {
    voltar("erro", "A dedução deve ser um número inteiro de anos, sem valor negativo.");
  }

  const dados = {
    nome,
    email,
    cpf,
    data_nascimento: normalizarTexto(formData.get("data_nascimento")),
    sexo: normalizarTexto(formData.get("sexo")),
    naturalidade: normalizarTexto(formData.get("naturalidade")),
    fone: normalizarTexto(formData.get("fone")),
    endereco_completo: normalizarTexto(formData.get("endereco_completo")),
    profissao: normalizarTexto(formData.get("profissao")),
    numero_registro: normalizarTexto(formData.get("numero_registro")),
    idusuario,
    ativo: formData.get("ativo") === "true",
    linha: normalizarTexto(formData.get("linha")),
    idsecao,
    idramo,
    idsituacao,
    idapf,
    datasituacao: normalizarTexto(formData.get("datasituacao")),
    datapromessa: normalizarTexto(formData.get("datapromessa")),
    deducaopromessa,
    membrogrupo: formData.get("membrogrupo") !== "false",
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

  // Garante que ninguém aponte APF para si mesma (caso de novo registro).
  if (dados.idapf && pessoaId === dados.idapf) {
    await supabase.from("assinatura_pessoa").update({ idapf: null }).eq("id", pessoaId);
  }

  const { error: delTipos } = await supabase.from("assinatura_pessoa_tipo").delete().eq("pessoa_id", pessoaId);
  if (delTipos) return voltar("erro", "Pessoa salva, mas não foi possível atualizar os tipos.");
  if (tipoIds.length) {
    const { error } = await supabase.from("assinatura_pessoa_tipo").insert(
      tipoIds.map((tipo_pessoa_id) => ({ pessoa_id: pessoaId, tipo_pessoa_id })),
    );
    if (error) return voltar("erro", "Pessoa salva, mas não foi possível salvar os tipos.");
  }

  const { error: delFuncoes } = await supabase.from("assinatura_pessoa_cargo").delete().eq("pessoa_id", pessoaId);
  if (delFuncoes) return voltar("erro", "Pessoa salva, mas não foi possível atualizar as funções.");
  if (funcaoIds.length) {
    const { error } = await supabase.from("assinatura_pessoa_cargo").insert(
      funcaoIds.map((funcao_id) => ({ pessoa_id: pessoaId, idcargo: funcao_id })),
    );
    if (error) return voltar("erro", "Pessoa salva, mas não foi possível salvar as funções.");
  }

  voltar("ok", "Pessoa salva.", extra);
}

function erroPessoa(error: { code?: string; message?: string } | null) {
  if (error?.code === "23505") return "Já existe uma pessoa com este CPF.";
  if (error?.code === "23503") return "Usuário ou vínculo inválido.";
  return "Não foi possível salvar a pessoa. Confira os dados.";
}

export async function excluirPessoa(formData: FormData) {
  const supabase = await autorizado();
  const id = Number(formData.get("id") ?? 0);
  if (!Number.isInteger(id) || id <= 0) voltar("erro", "Pedido inválido.");
  const { error } = await supabase.from("assinatura_pessoa").update({ ativo: false }).eq("id", id);
  if (error) {
    const msg = error.code === "23503"
      ? "Não é possível desativar: há registros vinculados a esta pessoa."
      : "Não foi possível desativar a pessoa.";
    voltar("erro", msg);
  }
  voltar("ok", "Pessoa desativada.");
}
