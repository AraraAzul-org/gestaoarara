"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import {
  entrarPaxtu,
  listarCategoria,
  carregarPerfil,
  type PerfilPaxtu,
} from "@/lib/paxtu";

// Categorias 2..11 = adultos (categoria 1 = Beneficiário, excluída).
const CATEGORIAS_ADULTOS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

export type CandidatoPaxtu = {
  id: number;
  nome: string;
  cpf: string | null;
  email: string | null;
  data_nascimento: string | null;
  sexo: string | null;
  naturalidade: string | null;
  fone: string | null;
  endereco_completo: string | null;
  profissao: string | null;
  numero_registro: string | null;
  ramo: string | null;
  ativo: boolean;
  jaCadastrado: boolean;
};

export type DetalheImportacao = {
  id: number;
  nome: string;
  email: string | null;
  cpf: string | null;
  data_nascimento: string | null;
  sexo: string | null;
  naturalidade: string | null;
  fone: string | null;
  endereco_completo: string | null;
  profissao: string | null;
  numero_registro: string | null;
  ramo: string | null;
  ativo: boolean;
  jaCadastrado: boolean;
  temDiferenca: boolean;
  // Dados existentes no sistema de gestão (para exibição lado a lado com o Paxtu)
  dadosSistema?: {
    nome: string | null;
    email: string | null;
    cpf: string | null;
    data_nascimento: string | null;
    sexo: string | null;
    naturalidade: string | null;
    fone: string | null;
    endereco_completo: string | null;
    profissao: string | null;
    numero_registro: string | null;
  };
};

export type EstadoCandidatos = { erro?: string; candidatos?: CandidatoPaxtu[] } | null;

export type Modo = "importar" | "atualizar";

export type EstadoDetalhes = { erro?: string; detalhes?: DetalheImportacao[] } | null;

async function autorizado() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("assinatura_pessoas")) redirect("/");
  return { supabase, eu };
}

function cpfDigitos(cpf: string | null) {
  if (!cpf) return null;
  return cpf.replace(/\D/g, "") || null;
}

type PessoaExistente = {
  id: number;
  nome: string;
  cpf: string | null;
  email: string | null;
  data_nascimento: string | null;
  sexo: string | null;
  naturalidade: string | null;
  fone: string | null;
  endereco_completo: string | null;
  profissao: string | null;
  numero_registro: string | null;
};

async function jaCadastradosMap(supabase: Awaited<ReturnType<typeof autorizado>>["supabase"]) {
  const { data } = await supabase
    .from("assinatura_pessoa")
    .select("id, cpf, email, numero_registro, nome, data_nascimento, sexo, naturalidade, fone, endereco_completo, profissao");
  const porCpf = new Map<string, PessoaExistente>();
  const porRegistro = new Map<string, PessoaExistente>();
  const porNome = new Map<string, PessoaExistente>();
  for (const p of data ?? []) {
    const row = p as PessoaExistente;
    const c = cpfDigitos(row.cpf);
    if (c) porCpf.set(c, row);
    if (row.numero_registro) porRegistro.set(String(row.numero_registro), row);
    if (row.nome) porNome.set(String(row.nome).trim().toLowerCase(), row);
  }
  return { porCpf, porRegistro, porNome };
}

function temDiferenca(p: PessoaExistente, d: DetalheImportacao): boolean {
  const cmp = (a: string | null, b: string | null) => {
    const A = (a ?? "").trim();
    const B = (b ?? "").trim();
    return A === B;
  };
  return (
    !cmp(p.nome, d.nome) ||
    !cmp(p.email, d.email) ||
    !cmp(p.data_nascimento, d.data_nascimento) ||
    !cmp(p.sexo, d.sexo) ||
    !cmp(p.naturalidade, d.naturalidade) ||
    !cmp(p.fone, d.fone) ||
    !cmp(p.endereco_completo, d.endereco_completo) ||
    !cmp(p.profissao, d.profissao) ||
    !cmp(p.numero_registro, d.numero_registro)
  );
}

export async function buscarCandidatos(
  formData: FormData,
): Promise<EstadoCandidatos> {
  const usuario = String(formData.get("usuario") ?? "").trim();
  const senha = String(formData.get("senha") ?? "").trim();
  const modo = (String(formData.get("modo") ?? "importar") as Modo) ?? "importar";

  if (!usuario || !senha) {
    return { erro: "Informe usuário e senha do Paxtu." };
  }

  let s: Awaited<ReturnType<typeof entrarPaxtu>>;
  try {
    s = await entrarPaxtu(usuario, senha);
  } catch (e) {
    return { erro: e instanceof Error ? e.message : "Não foi possível entrar no Paxtu." };
  }

  const { supabase } = await autorizado();
  const { porCpf, porRegistro, porNome } = await jaCadastradosMap(supabase);

  const candidatos: CandidatoPaxtu[] = [];

  for (const categoria of CATEGORIAS_ADULTOS) {
    let lista: Awaited<ReturnType<typeof listarCategoria>>;
    try {
      lista = await listarCategoria(s, categoria);
    } catch {
      continue;
    }

    for (const a of lista) {
      let perfil: PerfilPaxtu;
      try {
        perfil = await carregarPerfil(s, a.id);
      } catch {
        continue;
      }

      const c = cpfDigitos(perfil.cpf);

      candidatos.push({
        id: a.id,
        nome: perfil.nome || a.nome,
        cpf: perfil.cpf,
        email: perfil.email,
        data_nascimento: perfil.nascimento,
        sexo: perfil.sexo,
        naturalidade: perfil.naturalidade,
        fone: perfil.fone,
        endereco_completo: perfil.endereco,
        profissao: perfil.profissao,
        numero_registro: perfil.registro || a.registro,
        ramo: a.ramo || null,
        ativo: true,
        jaCadastrado: Boolean(
          (c && porCpf.has(c)) ||
          (perfil.registro && porRegistro.has(perfil.registro)) ||
          (perfil.nome && porNome.has(String(perfil.nome).trim().toLowerCase())) ||
          (a.nome && porNome.has(String(a.nome).trim().toLowerCase()))
        ),
      });
    }
  }

  // Limpa sessão do Paxtu (cookies curtos).
  s.cookies.clear();

  // Filtro por modo de operação.
  if (modo === "atualizar") {
    return { candidatos: candidatos.filter((c) => c.jaCadastrado) };
  }
  return { candidatos };
}

export async function buscarDetalhes(formData: FormData): Promise<EstadoDetalhes> {
  const ids = formData.getAll("ids").map(Number);
  if (!ids.length) return { detalhes: [] };

  const { supabase } = await autorizado();
  const { porCpf, porRegistro, porNome } = await jaCadastradosMap(supabase);

  // Reconsulta o Paxtu para obter os perfis dos IDs selecionados.
  // As credenciais não estão disponíveis aqui (foram limpas), então
  // os detalhes vêm do cliente. Apenas calculamos temDiferenca comparando
  // com o banco.
  const detalhesRaw = formData.get("detalhes") as string;
  let entrada: DetalheImportacao[];
  try {
    entrada = JSON.parse(detalhesRaw || "[]");
  } catch {
    entrada = [];
  }

  const porId = new Map<number, DetalheImportacao>();
  for (const d of entrada) porId.set(d.id, d);

  const detalhes: DetalheImportacao[] = [];
  for (const id of ids) {
    const d = porId.get(id);
    if (!d) continue;

    const c = cpfDigitos(d.cpf);
    let existente = c ? porCpf.get(c) : null;
    if (!existente && d.numero_registro) existente = porRegistro.get(d.numero_registro);
    if (!existente && d.nome) existente = porNome.get(String(d.nome).trim().toLowerCase());
    if (!existente) continue;
    const jaCadastrado = !!existente;
    const temDiferencaFlag = jaCadastrado ? temDiferenca(existente, d) : false;

    const item: DetalheImportacao = { ...d, jaCadastrado, temDiferenca: temDiferencaFlag };
    if (jaCadastrado && existente) {
      item.dadosSistema = {
        nome: existente.nome,
        email: existente.email ?? null,
        cpf: existente.cpf,
        data_nascimento: existente.data_nascimento,
        sexo: existente.sexo,
        naturalidade: existente.naturalidade,
        fone: existente.fone,
        endereco_completo: existente.endereco_completo,
        profissao: existente.profissao,
        numero_registro: existente.numero_registro,
      };
    }
    detalhes.push(item);
  }

  return { detalhes };
}

export async function importarPessoas(formData: FormData) {
  const { supabase } = await autorizado();
  const idStr = String(formData.get("ids") ?? "");
  const ids = idStr ? JSON.parse(idStr) : [];
  if (!ids.length) {
    redirect("/assinatura/pessoas/importar?erro=Nenhum associado selecionado.");
  }

  const modo = String(formData.get("modo") ?? "importar");
  const idsParaAtualizarStr = String(formData.get("idsParaAtualizar") ?? "[]");
  let idsParaAtualizar: number[];
  try {
    idsParaAtualizar = JSON.parse(idsParaAtualizarStr);
  } catch {
    idsParaAtualizar = [];
  }
  // No modo "atualizar", todos os já cadastrados selecionados são atualizados automaticamente.
  const atualizarTodos = modo === "atualizar";
  const setParaAtualizar = new Set(atualizarTodos ? ids : idsParaAtualizar);

  const detalhesRaw = formData.get("detalhes") as string;
  let entrada: DetalheImportacao[];
  try {
    entrada = JSON.parse(detalhesRaw || "[]");
  } catch {
    entrada = [];
  }

  const paraImportar = entrada.filter((d) => ids.includes(d.id));
  if (!paraImportar.length) {
    redirect("/assinatura/pessoas/importar?erro=Nenhum associado selecionado.");
  }

  let criados = 0;
  let atualizados = 0;
  let ignorados = 0;
  for (const d of paraImportar) {
    const c = cpfDigitos(d.cpf);
    let existente: { id: number } | null = null;
    if (c) {
      existente = (await supabase.from("assinatura_pessoa").select("id").eq("cpf", c).maybeSingle()).data;
    }
    if (!existente && d.numero_registro) {
      existente = (
        await supabase.from("assinatura_pessoa").select("id").eq("numero_registro", d.numero_registro).maybeSingle()
      ).data;
    }

    const dados = {
      nome: d.nome,
      email: d.email ?? null,
      cpf: c,
      data_nascimento: d.data_nascimento ?? null,
      sexo: d.sexo ?? null,
      naturalidade: d.naturalidade ?? null,
      fone: d.fone ?? null,
      endereco_completo: d.endereco_completo ?? null,
      profissao: d.profissao ?? null,
      numero_registro: d.numero_registro ?? null,
      ativo: d.ativo ?? true,
    };

    if (existente) {
      if (setParaAtualizar.has(d.id)) {
        await supabase.from("assinatura_pessoa").update(dados).eq("id", existente.id);
        atualizados += 1;
      } else {
        ignorados += 1;
      }
    } else {
      await supabase.from("assinatura_pessoa").insert(dados);
      criados += 1;
    }
  }

  revalidatePath("/assinatura/pessoas");
  redirect(
    `/assinatura/pessoas/importar?ok=${encodeURIComponent(
      `${criados} criada(s), ${atualizados} atualizada(s), ${ignorados} já cadastrada(s) mantida(s).`
    )}`,
  );
}
