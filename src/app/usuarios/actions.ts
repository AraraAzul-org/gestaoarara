"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { gerirAcesso } from "@/lib/acesso";
import { carregarEu } from "@/lib/eu";
import { tituloInteligente } from "@/lib/nome";
import { acessosIniciais, CHAVES_MENU } from "@/lib/menu";

function ler(f: FormData) {
  return {
    nome: tituloInteligente(String(f.get("nome") ?? "")),
    email: String(f.get("email") ?? "").trim().toLowerCase(),
    registro: String(f.get("registro") ?? "").trim() || null,
    ativo: f.get("ativo") === "on",
    acessocadastros: f.get("acessocadastros") === "on",
  };
}

async function exigirDiretor() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu?.acessos.has("usuarios")) redirect("/");
  return { supabase, eu };
}

type ErroBanco = { code?: string; message?: string } | null;

const msgErro = (error?: ErroBanco) => {
  if (error?.code !== "23505") return "Não foi possível salvar. Confira os dados.";
  return /registro/i.test(error.message ?? "")
    ? "Este registro já está cadastrado."
    : "Este e-mail já está cadastrado.";
};

function validar(d: ReturnType<typeof ler>): string | null {
  if (!d.nome) return "Informe o nome.";
  if (!d.email) return "Informe o e-mail.";
  if (!d.registro) return "Informe o registro.";
  return null;
}

const SENHA_CURTA = "A senha deve ter pelo menos 8 caracteres.";

export async function criarUsuario(formData: FormData) {
  const { supabase } = await exigirDiretor();
  const d = ler(formData);
  const senha = String(formData.get("senha") ?? "");
  const volta = (m: string): never => redirect(`/usuarios?erro=${encodeURIComponent(m)}`);

  const invalido = validar(d);
  if (invalido) volta(invalido);
  if (senha.length < 8) volta(SENHA_CURTA);

  const { data: novo, error } = await supabase.from("usuario").insert(d).select("idusuario").single();
  if (error || !novo) return volta(msgErro(error));

  const acesso = await gerirAcesso(supabase, { acao: "definir_senha", idusuario: novo.idusuario, senha });
  if (!acesso.ok) {
    await supabase.from("usuario").delete().eq("idusuario", novo.idusuario);
    return volta(acesso.erro ?? "Não foi possível criar o acesso.");
  }

  // Semeadura inicial de acessos. Perfil/função ficam no cadastro de Pessoas.
  const iniciais = acessosIniciais({
    membrogrupo: false,
    cargoAvalia: false,
    linha: "",
    acessocadastros: d.acessocadastros,
  });
  const { error: erroAcessos } = await supabase.from("usuario_menu").upsert(
    CHAVES_MENU.map((chave) => ({
      idusuario: novo.idusuario,
      chave,
      liberado: iniciais.includes(chave),
    })),
    { onConflict: "idusuario,chave" },
  );
  if (erroAcessos) {
    return volta("Usuário criado, mas não foi possível salvar as liberações de menu.");
  }

  revalidatePath("/usuarios");
  redirect(
    `/usuarios/${novo.idusuario}/acessos?ok=${encodeURIComponent("Usuário cadastrado. Confira as liberações de menu.")}`,
  );
}

export async function atualizarUsuario(id: number, formData: FormData) {
  const { supabase, eu } = await exigirDiretor();
  const d = ler(formData);
  const volta = (m: string): never => redirect(`/usuarios/${id}?erro=${encodeURIComponent(m)}`);

  const invalido = validar(d);
  if (invalido) volta(invalido);
  if (id === eu.idusuario && !d.ativo) volta("Você não pode inativar o seu próprio cadastro.");

  const { data: atual } = await supabase
    .from("usuario")
    .select("email, auth_user_id, ativo")
    .eq("idusuario", id)
    .maybeSingle();
  const emailAntigo = String(atual?.email ?? "").trim().toLowerCase();
  const temAcesso = !!atual?.auth_user_id;
  const ativoAtual = !!atual?.ativo;
  if (!atual) volta("Usuário não encontrado.");

  if (d.email !== emailAntigo && temAcesso) {
    const acesso = await gerirAcesso(supabase, { acao: "alterar_email", idusuario: id, email: d.email });
    if (!acesso.ok) volta(acesso.erro ?? "Não foi possível alterar o e-mail de acesso.");
  }

  // Registra quem inativou e quando; ao reativar, limpa o registro.
  const registroStatus =
    d.ativo === ativoAtual
      ? {}
      : d.ativo
        ? { datainativacao: null, idusuarioinativacao: null }
        : { datainativacao: new Date().toISOString(), idusuarioinativacao: eu.idusuario };

  const { data, error } = await supabase
    .from("usuario")
    .update({ ...d, ...registroStatus })
    .eq("idusuario", id)
    .select("idusuario");
  if (error || !data?.length) volta(msgErro(error));
  revalidatePath("/usuarios");
  redirect("/usuarios?ok=salvo");
}

export async function redefinirSenha(id: number, formData: FormData) {
  const { supabase } = await exigirDiretor();
  const senha = String(formData.get("senha") ?? "");
  const volta = (m: string): never => redirect(`/usuarios/${id}?erro=${encodeURIComponent(m)}`);

  if (senha.length < 8) volta(SENHA_CURTA);

  const acesso = await gerirAcesso(supabase, { acao: "definir_senha", idusuario: id, senha });
  if (!acesso.ok) return volta(acesso.erro ?? "Não foi possível definir a senha.");
  redirect(`/usuarios/${id}?ok=${encodeURIComponent("Senha definida. A pessoa deverá trocá-la no primeiro acesso.")}`);
}
