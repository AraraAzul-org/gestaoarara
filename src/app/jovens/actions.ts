"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { gerirAcesso } from "@/lib/acesso";
import { chavesPadraoJovem, gravarAcessos } from "@/lib/acesso-padrao";
import { tituloInteligente } from "@/lib/nome";

function ler(f: FormData) {
  const data = (k: string) => (f.get(k) ? String(f.get(k)) : null);
  const num = (k: string) => (f.get(k) ? Number(f.get(k)) : null);
  const cpfDig = String(f.get("cpf") ?? "").replace(/\D/g, "");
  return {
    registro: String(f.get("registro") ?? "").trim(),
    nome: tituloInteligente(String(f.get("nome") ?? "")),
    cpf: cpfDig || null,
    email: String(f.get("email") ?? "").trim().toLowerCase() || null,
    idsecao: num("idsecao"),
    idpessoa: num("idpessoa"),
    idpessoa_responsavel2: num("idpessoa_responsavel2"),
    dataregistro: data("dataregistro"),
    datanascimento: data("datanascimento"),
    dataacolhida: data("dataacolhida"),
    datapassagemlobinho: data("datapassagemlobinho"),
    datapromessalobinho: data("datapromessalobinho"),
    deducaolobinho: num("deducaolobinho"),
    datapassagemescoteiro: data("datapassagemescoteiro"),
    datapromessaescoteiro: data("datapromessaescoteiro"),
    deducaoescoteiro: num("deducaoescoteiro"),
    datapassagemsenior: data("datapassagemsenior"),
    datapromessasenior: data("datapromessasenior"),
    deducaosenior: num("deducaosenior"),
    datapassagempioneiro: data("datapassagempioneiro"),
    datapromessapioneiro: data("datapromessapioneiro"),
    deducaopioneiro: num("deducaopioneiro"),
    ativo: f.get("ativo") === "on",
    datamedalhabonservicos: data("datamedalhabonservicos"),
  };
}

async function exigirCadastro() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu?.acessos.has("jovens")) redirect("/");
  return { supabase, eu };
}

type ErroBanco = { code?: string; message?: string; details?: string } | null;

const msgErro = (error?: ErroBanco) => {
  if (error?.code === "23505") {
    const texto = `${error.message ?? ""} ${error.details ?? ""}`.toLowerCase();
    if (texto.includes("cpf")) return "Este CPF já está cadastrado para outro jovem.";
    return "Este registro já está cadastrado para outro jovem.";
  }
  return "Não foi possível salvar. Confira os dados.";
};

function validar(d: ReturnType<typeof ler>): string | null {
  if (!d.registro) return "Informe o registro.";
  if (!d.nome) return "Informe o nome.";
  if (d.cpf && d.cpf.length !== 11) return "CPF deve ter 11 dígitos.";
  if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) return "E-mail inválido.";
  if (!d.idsecao) return "Informe a seção.";
  if (!d.datanascimento) return "Informe a data de nascimento.";
  if (d.idpessoa && d.idpessoa_responsavel2 && d.idpessoa === d.idpessoa_responsavel2) {
    return "O segundo responsável deve ser diferente do primeiro.";
  }
  const deducoes = [d.deducaolobinho, d.deducaoescoteiro, d.deducaosenior, d.deducaopioneiro];
  if (deducoes.some((v) => v !== null && (!Number.isInteger(v) || v < 0))) {
    return "As deduções devem ser números inteiros de anos, sem valor negativo.";
  }
  return null;
}

export async function criarJovem(formData: FormData) {
  const { supabase, eu } = await exigirCadastro();
  const d = ler(formData);
  const volta = (m: string): never => redirect(`/jovens?erro=${encodeURIComponent(m)}`);

  const invalido = validar(d);
  if (invalido) volta(invalido);

  const dados = { ...d, datainativacao: d.ativo ? null : new Date().toISOString(), idusuarioinativacao: d.ativo ? null : eu.idusuario };
  const { data: novo, error } = await supabase.from("jovem").insert(dados).select("idjovem").single();
  if (error || !novo) return volta(msgErro(error));

  revalidatePath("/jovens");
  redirect("/jovens?ok=criado");
}

export async function atualizarJovem(id: number, formData: FormData) {
  const { supabase, eu } = await exigirCadastro();
  const d = ler(formData);
  // Filtro da listagem para voltar à mesma consulta depois de salvar.
  const retornoBruto = String(formData.get("retorno") ?? "");
  const retorno = /^[\w%=&.+-]*$/.test(retornoBruto) ? retornoBruto : "";
  const volta = (m: string): never =>
    redirect(
      `/jovens/${id}?erro=${encodeURIComponent(m)}${retorno ? `&retorno=${encodeURIComponent(retorno)}` : ""}`,
    );

  const invalido = validar(d);
  if (invalido) volta(invalido);

  const { data: atual } = await supabase.from("jovem").select("ativo").eq("idjovem", id).maybeSingle();
  if (!atual) volta("Jovem não encontrado.");

  const ativoAtual = Boolean(atual?.ativo);

  const registroStatus =
    d.ativo === ativoAtual
      ? {}
      : d.ativo
        ? { datainativacao: null, idusuarioinativacao: null }
        : { datainativacao: new Date().toISOString(), idusuarioinativacao: eu.idusuario };

  const { data, error } = await supabase
    .from("jovem")
    .update({ ...d, ...registroStatus })
    .eq("idjovem", id)
    .select("idjovem");
  if (error || !data?.length) volta(msgErro(error));
  revalidatePath("/jovens");
  redirect(`/jovens?${retorno ? `${retorno}&` : ""}ok=salvo`);
}


const SENHA_PADRAO = "arara12345";

export async function criarUsuarioParaJovem(formData: FormData) {
  const { supabase } = await exigirCadastro();
  const idjovem = Number(formData.get("idjovem") ?? 0);
  if (!Number.isInteger(idjovem) || idjovem <= 0) redirect("/jovens?erro=" + encodeURIComponent("Jovem inválido."));

  const { data: jovem, error } = await supabase
    .from("jovem")
    .select("idjovem, nome, email, idusuario")
    .eq("idjovem", idjovem)
    .maybeSingle();
  const volta = (tipo: "ok" | "erro", msg: string): never => {
    revalidatePath("/jovens");
    revalidatePath(`/jovens/${idjovem}`);
    redirect(`/jovens/${idjovem}?${tipo}=${encodeURIComponent(msg)}`);
  };
  if (error || !jovem) redirect("/jovens?erro=" + encodeURIComponent("Jovem não encontrado."));
  if (jovem.idusuario) volta("erro", "Este jovem já tem usuário vinculado.");

  const nome = String(jovem.nome ?? "").trim();
  const email = String(jovem.email ?? "").trim().toLowerCase();
  if (!nome) volta("erro", "Preencha o nome do jovem antes de criar o usuário.");
  if (!email) volta("erro", "Preencha o e-mail do jovem antes de criar o usuário.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) volta("erro", "E-mail do jovem é inválido.");

  const { data: outroUsuario } = await supabase.from("usuario").select("idusuario").ilike("email", email).maybeSingle();
  if (outroUsuario) volta("erro", "Este e-mail já está em uso por outro usuário.");
  const { data: outraPessoa } = await supabase.from("assinatura_pessoa").select("id").ilike("email", email).limit(1).maybeSingle();
  if (outraPessoa) volta("erro", "Este e-mail já está em uso por uma pessoa.");
  const { data: outroJovem } = await supabase.from("jovem").select("idjovem").ilike("email", email).neq("idjovem", idjovem).limit(1).maybeSingle();
  if (outroJovem) volta("erro", "Este e-mail já está em uso por outro jovem.");

  const { data: novo, error: errIns } = await supabase.from("usuario").insert({ nome, email, ativo: true }).select("idusuario").single();
  if (errIns || !novo) return volta("erro", errIns?.code === "23505" ? "Já existe usuário com este e-mail." : "Não foi possível criar o usuário.");

  const acesso = await gerirAcesso(supabase, { acao: "definir_senha", idusuario: novo.idusuario, senha: SENHA_PADRAO });
  if (!acesso.ok) {
    await supabase.from("usuario").delete().eq("idusuario", novo.idusuario);
    return volta("erro", acesso.erro ?? "Não foi possível criar o acesso do usuário.");
  }

  const chaves = await chavesPadraoJovem(supabase);
  await gravarAcessos(supabase, novo.idusuario, chaves);

  const { error: errLink } = await supabase.from("jovem").update({ idusuario: novo.idusuario }).eq("idjovem", idjovem);
  if (errLink) return volta("erro", "Usuário criado, mas não foi possível vincular ao jovem. Vincule manualmente.");

  volta("ok", "Usuário criado e vinculado. Senha provisória: arara12345 (troca obrigatória no primeiro acesso). A liberação de menus é feita no cadastro de Usuários.");
}
