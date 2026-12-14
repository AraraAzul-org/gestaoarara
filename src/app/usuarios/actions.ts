"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { gerirAcesso } from "@/lib/acesso";
import { carregarEu } from "@/lib/eu";
import { tituloInteligente } from "@/lib/nome";
import { acessosIniciais, CHAVES_MENU } from "@/lib/menu";

function ler(f: FormData) {
  const num = (k: string) => (f.get(k) ? Number(f.get(k)) : null);
  return {
    nome: tituloInteligente(String(f.get("nome") ?? "")),
    email: String(f.get("email") ?? "").trim().toLowerCase(),
    registro: String(f.get("registro") ?? "").trim() || null,
    linha: String(f.get("linha") ?? ""),
    idsecao: num("idsecao"),
    // O ramo Ã© derivado da seÃ§Ã£o em completarRamo (a tela nÃ£o edita o ramo).
    idramo: null as number | null,
    idcargo: num("idcargo"),
    idsituacao: num("idsituacao"),
    idapf: num("idapf"),
    datasituacao: (f.get("datasituacao") as string) || null,
    datapromessa: (f.get("datapromessa") as string) || null,
    deducaopromessa: num("deducaopromessa"),
    membrogrupo: f.get("membrogrupo") === "on",
    ativo: f.get("ativo") === "on",
    acessocadastros: f.get("acessocadastros") === "on",
  };
}

type SupabaseSrv = Awaited<ReturnType<typeof createClient>>;

// O ramo do associado acompanha a seÃ§Ã£o escolhida.
async function completarRamo(supabase: SupabaseSrv, d: ReturnType<typeof ler>) {
  if (!d.idsecao) return d;
  const { data } = await supabase.from("secao").select("idramo").eq("idsecao", d.idsecao).maybeSingle();
  return { ...d, idramo: data?.idramo ?? null };
}

async function exigirDiretor() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu?.acessos.has("usuarios")) redirect("/");
  return { supabase, eu };
}

type ErroBanco = { code?: string; message?: string } | null;

const msgErro = (error?: ErroBanco) => {
  if (error?.code !== "23505") return "NÃ£o foi possÃ­vel salvar. Confira os dados.";
  return /registro/i.test(error.message ?? "")
    ? "Este registro jÃ¡ estÃ¡ cadastrado."
    : "Este e-mail jÃ¡ estÃ¡ cadastrado.";
};

function validar(d: ReturnType<typeof ler>): string | null {
  if (!d.nome) return "Informe o nome.";
  if (!d.email) return "Informe o e-mail.";
  if (!d.registro) return "Informe o registro.";
  if (d.deducaopromessa !== null && (!Number.isInteger(d.deducaopromessa) || d.deducaopromessa < 0)) {
    return "A deduÃ§Ã£o deve ser um nÃºmero inteiro de anos, sem valor negativo.";
  }
  return null;
}

const SENHA_CURTA = "A senha deve ter pelo menos 8 caracteres.";

export async function criarUsuario(formData: FormData) {
  const { supabase } = await exigirDiretor();
  const d = await completarRamo(supabase, ler(formData));
  const senha = String(formData.get("senha") ?? "");
  const volta = (m: string): never => redirect(`/usuarios?erro=${encodeURIComponent(m)}`);

  const invalido = validar(d);
  if (invalido) volta(invalido);
  if (senha.length < 8) volta(SENHA_CURTA);
  if (d.idapf) {
    const { data: apf } = await supabase.from("usuario").select("email").eq("idusuario", d.idapf).maybeSingle();
    if (apf?.email?.toLowerCase() === d.email) volta("O APF nÃ£o pode ser o prÃ³prio associado.");
  }

  const { data: novo, error } = await supabase.from("usuario").insert(d).select("idusuario").single();
  if (error || !novo) return volta(msgErro(error));

  const acesso = await gerirAcesso(supabase, { acao: "definir_senha", idusuario: novo.idusuario, senha });
  if (!acesso.ok) {
    await supabase.from("usuario").delete().eq("idusuario", novo.idusuario);
    return volta(acesso.erro ?? "NÃ£o foi possÃ­vel criar o acesso.");
  }

  // Semeadura equivalente Ã s regras antigas; a tela de acessos abre em seguida.
  const { data: cargo } = d.idcargo
    ? await supabase.from("cargo").select("avalia").eq("idcargo", d.idcargo).maybeSingle()
    : { data: null };
  const iniciais = acessosIniciais({
    membrogrupo: d.membrogrupo,
    cargoAvalia: !!cargo?.avalia,
    linha: d.linha,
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
    return volta("Associado criado, mas nÃ£o foi possÃ­vel salvar as liberaÃ§Ãµes de menu.");
  }

  revalidatePath("/usuarios");
  redirect(
    `/usuarios/${novo.idusuario}/acessos?ok=${encodeURIComponent("Associado cadastrado. Confira as liberaÃ§Ãµes de menu.")}`,
  );
}

export async function atualizarUsuario(id: number, formData: FormData) {
  const { supabase, eu } = await exigirDiretor();
  const d = await completarRamo(supabase, ler(formData));
  const volta = (m: string): never => redirect(`/usuarios/${id}?erro=${encodeURIComponent(m)}`);

  const invalido = validar(d);
  if (invalido) volta(invalido);
  if (d.idapf === id) volta("O APF nÃ£o pode ser o prÃ³prio associado.");
  if (id === eu.idusuario && !d.ativo) volta("VocÃª nÃ£o pode inativar o seu prÃ³prio cadastro.");

  if (id === eu.idusuario) {
    const { data: cargo } = d.idcargo
      ? await supabase.from("cargo").select("avalia").eq("idcargo", d.idcargo).maybeSingle()
      : { data: null };
    if (!cargo?.avalia) volta("VocÃª nÃ£o pode retirar a sua prÃ³pria permissÃ£o de diretor.");
  }

  const { data: atual } = await supabase
    .from("usuario")
    .select("email, auth_user_id, ativo")
    .eq("idusuario", id)
    .maybeSingle();
  const emailAntigo = String(atual?.email ?? "").trim().toLowerCase();
  const temAcesso = !!atual?.auth_user_id;
  const ativoAtual = !!atual?.ativo;
  if (!atual) volta("Associado nÃ£o encontrado.");

  if (d.email !== emailAntigo && temAcesso) {
    const acesso = await gerirAcesso(supabase, { acao: "alterar_email", idusuario: id, email: d.email });
    if (!acesso.ok) volta(acesso.erro ?? "NÃ£o foi possÃ­vel alterar o e-mail de acesso.");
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
  if (!acesso.ok) return volta(acesso.erro ?? "NÃ£o foi possÃ­vel definir a senha.");
  redirect(`/usuarios/${id}?ok=${encodeURIComponent("Senha definida. A pessoa deverÃ¡ trocÃ¡-la no primeiro acesso.")}`);
}

