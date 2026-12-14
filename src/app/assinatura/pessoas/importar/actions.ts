"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { entrarPaxtu, listarCategoria, carregarPerfil, type SessaoPaxtu } from "@/lib/paxtu";
import { tituloInteligente } from "@/lib/nome";

// Categorias de adultos no Paxtu (1 = Beneficiário, que não entra).
const CATEGORIAS_ADULTAS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const LIMITE_DETALHES = 15;
// Sessão do Paxtu guardada em cookie httpOnly por 10 minutos: a senha não é
// reutilizada e os campos de credencial ficam sempre limpos.
const COOKIE_SESSAO = "paxtu_sessao";

export type Candidato = { id: number; nome: string; ramo: string; registro: string; cadastrado: boolean };
export type EstadoCandidatos = { erro?: string; candidatos?: Candidato[] } | null;

export type DetalheImportacao = {
  id: number;
  nome: string;
  cpf: string | null;
  email: string | null;
  nascimento: string | null;
  sexo: string | null;
  naturalidade: string | null;
  fone: string | null;
  registro: string | null;
  endereco: string | null;
  profissao: string | null;
};
export type EstadoDetalhes = { erro?: string; detalhes?: DetalheImportacao[] } | null;

async function exigir() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("assinatura_pessoas")) redirect("/");
  return { supabase, eu };
}

const normalizar = (v: string) =>
  v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/\s+/g, " ");

const mensagem = (e: unknown) => (e instanceof Error ? e.message : "Falha ao consultar o Paxtu.");

function codificarSessao(s: SessaoPaxtu) {
  return Buffer.from(JSON.stringify([...s.cookies])).toString("base64");
}

function decodificarSessao(valor: string | undefined): SessaoPaxtu | null {
  if (!valor) return null;
  try {
    return { cookies: new Map(JSON.parse(Buffer.from(valor, "base64").toString("utf8"))) };
  } catch {
    return null;
  }
}

// Passo 1: lista os adultos do Paxtu (todos) e marca quem já está em Pessoas.
export async function buscarCandidatos(_anterior: EstadoCandidatos, f: FormData): Promise<EstadoCandidatos> {
  const { supabase } = await exigir();
  const usuario = String(f.get("usuario") ?? "").trim();
  const senha = String(f.get("senha") ?? "");
  if (!usuario || !senha) return { erro: "Informe usuário e senha do Paxtu." };

  try {
    const sessao = await entrarPaxtu(usuario, senha);
    const porId = new Map<number, Omit<Candidato, "cadastrado">>();
    for (const categoria of CATEGORIAS_ADULTAS) {
      const lista = await listarCategoria(sessao, categoria);
      for (const a of lista) porId.set(a.id, { id: a.id, nome: a.nome, ramo: a.ramo, registro: a.registro });
    }
    if (!porId.size) return { erro: "Nenhum associado ativo encontrado no Paxtu." };

    const { data: pessoas } = await supabase.from("assinatura_pessoa").select("nome");
    const existentes = new Set(((pessoas ?? []) as { nome: string }[]).map((p) => normalizar(p.nome)));
    const candidatos: Candidato[] = [...porId.values()]
      .map((a) => ({ ...a, cadastrado: existentes.has(normalizar(a.nome)) }))
      .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" }));

    // Guarda só a sessão (nunca a senha) para o próximo passo.
    const jar = await cookies();
    jar.set(COOKIE_SESSAO, codificarSessao(sessao), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 600,
    });

    return { candidatos };
  } catch (e) {
    return { erro: mensagem(e) };
  }
}

// Passo 2: busca os dados completos (até a profissão) dos selecionados.
export async function buscarDetalhes(_anterior: EstadoDetalhes, f: FormData): Promise<EstadoDetalhes> {
  await exigir();
  const ids = f.getAll("ids").map(Number).filter((n) => Number.isInteger(n) && n > 0);
  if (!ids.length) return { erro: "Selecione pelo menos um associado." };
  if (ids.length > LIMITE_DETALHES) return { erro: `Selecione no máximo ${LIMITE_DETALHES} associados por vez.` };

  const jar = await cookies();
  const sessao = decodificarSessao(jar.get(COOKIE_SESSAO)?.value);
  if (!sessao) return { erro: "Sessão do Paxtu expirada. Informe as credenciais novamente." };

  try {
    const detalhes: DetalheImportacao[] = [];
    for (const id of ids) {
      const p = await carregarPerfil(sessao, id);
      detalhes.push({
        id,
        nome: tituloInteligente(p.nome),
        cpf: p.cpf ? p.cpf.replace(/\D/g, "") : null,
        email: p.email,
        nascimento: p.nascimento,
        sexo: p.sexo,
        naturalidade: p.naturalidade,
        fone: p.fone,
        registro: p.registro,
        endereco: p.endereco,
        profissao: p.profissao,
      });
    }
    if (!detalhes.length) return { erro: "Não foi possível ler os dados dos associados selecionados." };
    return { detalhes };
  } catch (e) {
    return { erro: mensagem(e) };
  } finally {
    jar.delete(COOKIE_SESSAO);
  }
}

// Passo 3: grava as pessoas conferidas (todas ativas).
export async function importarPessoas(f: FormData) {
  const { supabase } = await exigir();
  let lista: DetalheImportacao[];
  try {
    lista = JSON.parse(String(f.get("detalhes") ?? "[]")) as DetalheImportacao[];
  } catch {
    redirect(`/assinatura/pessoas/importar?erro=${encodeURIComponent("Dados da importação inválidos. Refazer a consulta.")}`);
  }
  if (!Array.isArray(lista) || !lista.length) {
    redirect(`/assinatura/pessoas/importar?erro=${encodeURIComponent("Nada para importar.")}`);
  }

  const dados = lista
    .map((d) => ({
      nome: tituloInteligente(String(d.nome ?? "")),
      cpf: d.cpf ? String(d.cpf).replace(/\D/g, "") : null,
      email: d.email ? String(d.email).trim() : null,
      data_nascimento: d.nascimento || null,
      sexo: d.sexo || null,
      naturalidade: d.naturalidade || null,
      fone: d.fone || null,
      numero_registro: d.registro || null,
      endereco_completo: d.endereco || null,
      profissao: d.profissao || null,
      ativo: true,
    }))
    .filter((d) => d.nome);

  const { error } = await supabase.from("assinatura_pessoa").insert(dados);
  if (error) {
    redirect(`/assinatura/pessoas/importar?erro=${encodeURIComponent(error.message || "Não foi possível importar.")}`);
  }
  revalidatePath("/assinatura/pessoas");
  redirect(`/assinatura/pessoas?ok=${encodeURIComponent(`${dados.length} pessoa(s) importada(s) do Paxtu.`)}`);
}
