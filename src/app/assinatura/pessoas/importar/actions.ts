"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { entrarPaxtu, listarCategoria, carregarPerfil } from "@/lib/paxtu";
import { tituloInteligente } from "@/lib/nome";

// Categorias de adultos no Paxtu (1 = Beneficiário, que não entra).
const CATEGORIAS_ADULTAS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const LIMITE_DETALHES = 15;

export type Candidato = { id: number; nome: string; ramo: string; registro: string };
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

// Passo 1: lista os adultos do Paxtu que ainda não estão em Pessoas.
export async function buscarCandidatos(_anterior: EstadoCandidatos, f: FormData): Promise<EstadoCandidatos> {
  const { supabase } = await exigir();
  const usuario = String(f.get("usuario") ?? "").trim();
  const senha = String(f.get("senha") ?? "");
  if (!usuario || !senha) return { erro: "Informe usuário e senha do Paxtu." };

  try {
    const sessao = await entrarPaxtu(usuario, senha);
    const porId = new Map<number, Candidato>();
    for (const categoria of CATEGORIAS_ADULTAS) {
      const lista = await listarCategoria(sessao, categoria);
      for (const a of lista) porId.set(a.id, { id: a.id, nome: a.nome, ramo: a.ramo, registro: a.registro });
    }
    const { data: pessoas } = await supabase.from("assinatura_pessoa").select("nome");
    const existentes = new Set(((pessoas ?? []) as { nome: string }[]).map((p) => normalizar(p.nome)));
    const candidatos = [...porId.values()]
      .filter((a) => !existentes.has(normalizar(a.nome)))
      .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" }));
    if (!candidatos.length) {
      return { erro: "Nenhum associado novo encontrado (todos os adultos do Paxtu já estão cadastrados em Pessoas)." };
    }
    return { candidatos };
  } catch (e) {
    return { erro: mensagem(e) };
  }
}

// Passo 2: busca os dados completos (até a profissão) dos selecionados.
export async function buscarDetalhes(_anterior: EstadoDetalhes, f: FormData): Promise<EstadoDetalhes> {
  await exigir();
  const usuario = String(f.get("usuario") ?? "").trim();
  const senha = String(f.get("senha") ?? "");
  const ids = f.getAll("ids").map(Number).filter((n) => Number.isInteger(n) && n > 0);
  if (!usuario || !senha) return { erro: "Informe usuário e senha do Paxtu." };
  if (!ids.length) return { erro: "Selecione pelo menos um associado." };
  if (ids.length > LIMITE_DETALHES) return { erro: `Selecione no máximo ${LIMITE_DETALHES} associados por vez.` };

  try {
    const sessao = await entrarPaxtu(usuario, senha);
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
