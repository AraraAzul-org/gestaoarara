"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { gerirAcesso } from "@/lib/acesso";
import { chavesPadraoPessoa, gravarAcessos } from "@/lib/acesso-padrao";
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
  let usuarioAntigo: number | null = null;
  if (Number.isInteger(id) && id > 0) {
    const { data: antes } = await supabase
      .from("assinatura_pessoa")
      .select("idusuario")
      .eq("id", id)
      .maybeSingle();
    usuarioAntigo = (antes?.idusuario as number | null) ?? null;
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

  // Ao vincular um usuário à pessoa, aplica o padrão de acesso do perfil/função.
  if (idusuario && idusuario !== usuarioAntigo) {
    const chaves = await chavesPadraoPessoa(supabase, pessoaId);
    await gravarAcessos(supabase, idusuario, chaves);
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


const SENHA_PADRAO = "arara12345";

function voltarEditarPessoa(tipo: "ok" | "erro", msg: string, pessoaId: number, extra?: { tipoFiltro?: number; q?: string }): never {
  revalidatePath(ROTA);
  const qs = new URLSearchParams();
  qs.set(tipo, msg);
  if (extra?.tipoFiltro && extra.tipoFiltro > 0) qs.set("tipo", String(extra.tipoFiltro));
  if (extra?.q) qs.set("q", extra.q);
  qs.set("editar", String(pessoaId));
  redirect(`${ROTA}?${qs.toString()}`);
}

export async function criarUsuarioParaPessoa(formData: FormData) {
  const supabase = await autorizado();
  const pessoaId = Number(formData.get("pessoa_id") ?? 0);
  const filtroTipo = Number(formData.get("filtro_tipo") ?? 0);
  const filtroQ = String(formData.get("filtro_q") ?? "").trim();
  const extra = { tipoFiltro: filtroTipo > 0 ? filtroTipo : undefined, q: filtroQ || undefined };

  if (!Number.isInteger(pessoaId) || pessoaId <= 0) voltar("erro", "Pessoa inv?lida.");

  const { data: pessoa, error } = await supabase
    .from("assinatura_pessoa")
    .select("id, nome, email, idusuario")
    .eq("id", pessoaId)
    .maybeSingle();
  if (error || !pessoa) voltar("erro", "Pessoa n?o encontrada.");
  if (pessoa.idusuario) voltarEditarPessoa("erro", "Esta pessoa j? tem usu?rio vinculado.", pessoaId, extra);

  const nome = String(pessoa.nome ?? "").trim();
  const email = String(pessoa.email ?? "").trim().toLowerCase();
  if (!nome) voltarEditarPessoa("erro", "Preencha o nome da pessoa antes de criar o usu?rio.", pessoaId, extra);
  if (!email) voltarEditarPessoa("erro", "Preencha o e-mail da pessoa antes de criar o usu?rio.", pessoaId, extra);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) voltarEditarPessoa("erro", "E-mail da pessoa ? inv?lido.", pessoaId, extra);

  // Valida??o de e-mail ?nico (no clique)
  const { data: outroUsuario } = await supabase.from("usuario").select("idusuario").ilike("email", email).maybeSingle();
  if (outroUsuario) voltarEditarPessoa("erro", "Este e-mail j? est? em uso por outro usu?rio.", pessoaId, extra);

  const { data: outraPessoa } = await supabase
    .from("assinatura_pessoa")
    .select("id")
    .ilike("email", email)
    .neq("id", pessoaId)
    .limit(1)
    .maybeSingle();
  if (outraPessoa) voltarEditarPessoa("erro", "Este e-mail j? est? em uso por outra pessoa.", pessoaId, extra);

  const { data: outroJovem } = await supabase
    .from("jovem")
    .select("idjovem")
    .ilike("email", email)
    .limit(1)
    .maybeSingle();
  if (outroJovem) voltarEditarPessoa("erro", "Este e-mail j? est? em uso por um jovem.", pessoaId, extra);

  const { data: novo, error: errIns } = await supabase
    .from("usuario")
    .insert({ nome, email, ativo: true })
    .select("idusuario")
    .single();
  if (errIns || !novo) return voltarEditarPessoa("erro", errIns?.code === "23505" ? "J? existe usu?rio com este e-mail." : "N?o foi poss?vel criar o usu?rio.", pessoaId, extra);

  const acesso = await gerirAcesso(supabase, { acao: "definir_senha", idusuario: novo.idusuario, senha: SENHA_PADRAO });
  if (!acesso.ok) {
    await supabase.from("usuario").delete().eq("idusuario", novo.idusuario);
    return voltarEditarPessoa("erro", acesso.erro ?? "N?o foi poss?vel criar o acesso do usu?rio.", pessoaId, extra);
  }

  const chaves = await chavesPadraoPessoa(supabase, pessoaId);
  await gravarAcessos(supabase, novo.idusuario, chaves);

  const { error: errLink } = await supabase.from("assinatura_pessoa").update({ idusuario: novo.idusuario }).eq("id", pessoaId);
  if (errLink) {
    return voltarEditarPessoa("erro", "Usu?rio criado, mas n?o foi poss?vel vincular ? pessoa. Vincule manualmente no cadastro.", pessoaId, extra);
  }

  voltarEditarPessoa("ok", "Usu?rio criado e vinculado. Senha provis?ria: arara12345 (troca obrigat?ria no primeiro acesso). A libera??o de menus ? feita no cadastro de Usu?rios.", pessoaId, extra);
}
