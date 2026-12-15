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

// Categoria 1 = Beneficiário (jovens) no Paxtu.
const CATEGORIA_BENEFICIARIO = 1;

export type CandidatoJovemPaxtu = {
  id: number;
  nome: string;
  cpf: string | null;
  data_nascimento: string | null;
  sexo: string | null;
  fone: string | null;
  endereco_completo: string | null;
  profissao: string | null;
  numero_registro: string | null;
  ramo: string | null;
  ativo: boolean;
  jaCadastrado: boolean;
};

export type DetalheJovemImportacao = {
  id: number;
  nome: string;
  cpf: string | null;
  data_nascimento: string | null;
  sexo: string | null;
  fone: string | null;
  endereco_completo: string | null;
  profissao: string | null;
  numero_registro: string | null;
  ramo: string | null;
  ativo: boolean;
  jaCadastrado: boolean;
  temDiferenca: boolean;
  dadosSistema?: {
    nome: string | null;
    registro: string | null;
    cpf: string | null;
    data_nascimento: string | null;
    sexo: string | null;
    idsecao: number | null;
    idramo: number | null;
  };
};

export type EstadoCandidatos = { erro?: string; candidatos?: CandidatoJovemPaxtu[] } | null;
export type EstadoDetalhes = { erro?: string; detalhes?: DetalheJovemImportacao[] } | null;

async function autorizado() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("jovens")) redirect("/");
  return { supabase, eu };
}

function cpfDigitos(cpf: string | null) {
  if (!cpf) return null;
  return cpf.replace(/\D/g, "") || null;
}

type JovemExistente = {
  idjovem: number;
  nome: string;
  registro: string;
  cpf: string | null;
  datanascimento: string | null;
  sexo: string | null;
  idsecao: number | null;
  idramo: number | null;
};

async function jaCadastradosMap(supabase: Awaited<ReturnType<typeof autorizado>>["supabase"]) {
  const { data } = await supabase
    .from("jovem")
    .select("idjovem, nome, registro, cpf, datanascimento, sexo, idsecao, idramo");
  const porRegistro = new Map<string, JovemExistente>();
  const porCpf = new Map<string, JovemExistente>();
  const porNome = new Map<string, JovemExistente>();
  for (const j of data ?? []) {
    const row = j as JovemExistente;
    if (row.registro) porRegistro.set(String(row.registro), row);
    const c = cpfDigitos(row.cpf);
    if (c) porCpf.set(c, row);
    if (row.nome) porNome.set(String(row.nome).trim().toLowerCase(), row);
  }
  return { porRegistro, porCpf, porNome };
}

function temDiferenca(p: JovemExistente, d: DetalheJovemImportacao): boolean {
  const cmp = (a: string | null, b: string | null) => {
    const A = (a ?? "").trim();
    const B = (b ?? "").trim();
    return A === B;
  };
  return (
    !cmp(p.nome, d.nome) ||
    !cmp(p.registro, d.numero_registro) ||
    !cmp(p.cpf, d.cpf) ||
    !cmp(p.datanascimento, d.data_nascimento) ||
    !cmp(p.sexo, d.sexo)
  );
}

export async function buscarCandidatos(formData: FormData): Promise<EstadoCandidatos> {
  const usuario = String(formData.get("usuario") ?? "").trim();
  const senha = String(formData.get("senha") ?? "").trim();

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
  const { porRegistro, porCpf, porNome } = await jaCadastradosMap(supabase);

  const candidatos: CandidatoJovemPaxtu[] = [];

  let lista: Awaited<ReturnType<typeof listarCategoria>>;
  try {
    lista = await listarCategoria(s, CATEGORIA_BENEFICIARIO);
  } catch {
    return { erro: "Não foi possível listar beneficiários do Paxtu." };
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
      data_nascimento: perfil.nascimento,
      sexo: perfil.sexo,
      fone: perfil.fone,
      endereco_completo: perfil.endereco,
      profissao: perfil.profissao,
      numero_registro: perfil.registro || a.registro,
      ramo: a.ramo || null,
      ativo: true,
      jaCadastrado: Boolean(
        (a.registro && porRegistro.has(String(a.registro))) ||
        (c && porCpf.has(c)) ||
        (perfil.nome && porNome.has(String(perfil.nome).trim().toLowerCase())) ||
        (a.nome && porNome.has(String(a.nome).trim().toLowerCase()))
      ),
    });
  }

  // Limpa sessão do Paxtu (cookies curtos).
  s.cookies.clear();

  return { candidatos };
}

export async function buscarDetalhes(formData: FormData): Promise<EstadoDetalhes> {
  const ids = formData.getAll("ids").map(Number);
  if (!ids.length) return { detalhes: [] };

  const { supabase } = await autorizado();
  const { porRegistro, porCpf, porNome } = await jaCadastradosMap(supabase);

  const detalhesRaw = formData.get("detalhes") as string;
  let entrada: DetalheJovemImportacao[];
  try {
    entrada = JSON.parse(detalhesRaw || "[]");
  } catch {
    entrada = [];
  }

  const porId = new Map<number, DetalheJovemImportacao>();
  for (const d of entrada) porId.set(d.id, d);

  const detalhes: DetalheJovemImportacao[] = [];
  for (const id of ids) {
    const d = porId.get(id);
    if (!d) continue;

    let existente: JovemExistente | undefined | null = null;
    if (d.numero_registro) existente = porRegistro.get(String(d.numero_registro)) ?? null;
    if (!existente) {
      const c = cpfDigitos(d.cpf);
      if (c) existente = porCpf.get(c) ?? null;
    }
    if (!existente && d.nome) existente = porNome.get(String(d.nome).trim().toLowerCase()) ?? null;

    const jaCadastrado = !!existente;
    const temDiferencaFlag = jaCadastrado && existente ? temDiferenca(existente, d) : false;

    const item: DetalheJovemImportacao = { ...d, jaCadastrado, temDiferenca: temDiferencaFlag };
    if (jaCadastrado && existente) {
      item.dadosSistema = {
        nome: existente.nome,
        registro: existente.registro,
        cpf: existente.cpf,
        data_nascimento: existente.datanascimento,
        sexo: existente.sexo,
        idsecao: existente.idsecao,
        idramo: existente.idramo,
      };
    }
    detalhes.push(item);
  }

  return { detalhes };
}

export async function importarJovens(formData: FormData) {
  const { supabase } = await autorizado();
  const idStr = String(formData.get("ids") ?? "");
  const ids = idStr ? JSON.parse(idStr) : [];
  if (!ids.length) {
    redirect("/jovens/importar-paxtu?erro=Nenhum jovem selecionado.");
  }

  const detalhesRaw = formData.get("detalhes") as string;
  let entrada: DetalheJovemImportacao[];
  try {
    entrada = JSON.parse(detalhesRaw || "[]");
  } catch {
    entrada = [];
  }

  const paraImportar = entrada.filter((d) => ids.includes(d.id));
  if (!paraImportar.length) {
    redirect("/jovens/importar-paxtu?erro=Nenhum jovem selecionado.");
  }

  let criados = 0;
  let atualizados = 0;
  const ignorados = 0;
  for (const d of paraImportar) {
    let existente: { idjovem: number } | null = null;
    if (d.numero_registro) {
      existente = (
        await supabase.from("jovem").select("idjovem").eq("registro", d.numero_registro).maybeSingle()
      ).data;
    }
    if (!existente && d.cpf) {
      existente = (
        await supabase.from("jovem").select("idjovem").eq("cpf", d.cpf).maybeSingle()
      ).data;
    }

    const dados = {
      nome: d.nome,
      registro: d.numero_registro ?? null,
      cpf: d.cpf ?? null,
      datanascimento: d.data_nascimento ?? null,
      sexo: d.sexo ?? null,
      idsecao: null, // Precisa ser mapeado da seção/ramo do Paxtu
      idramo: null, // Precisa ser mapeado do ramo do Paxtu
      ativo: d.ativo ?? true,
    };

    if (existente) {
      await supabase.from("jovem").update(dados).eq("idjovem", existente.idjovem);
      atualizados += 1;
    } else {
      await supabase.from("jovem").insert(dados);
      criados += 1;
    }
  }

  revalidatePath("/jovens");
  redirect(
    `/jovens/importar-paxtu?ok=${encodeURIComponent(
      `${criados} criada(s), ${atualizados} atualizada(s), ${ignorados} já cadastrada(s) mantida(s).`
    )}`,
  );
}
