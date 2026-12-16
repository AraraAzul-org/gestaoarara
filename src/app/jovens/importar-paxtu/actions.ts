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
  responsavelNome: string | null;
  responsavelCpf: string | null;
  responsavelDados: {
    nome: string;
    cpf: string | null;
    registro: string | null;
    nascimento: string | null;
    sexo: string | null;
    email: string | null;
    fone: string | null;
    endereco: string | null;
    profissao: string | null;
  } | null;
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
  responsavelNome: string | null;
  responsavelCpf: string | null;
  responsavelDados: CandidatoJovemPaxtu["responsavelDados"];
  ativo: boolean;
  jaCadastrado: boolean;
  temDiferenca: boolean;
  dadosSistema?: {
    nome: string | null;
    registro: string | null;
    cpf: string | null;
    data_nascimento: string | null;
    responsavelNome: string | null;
    responsavelCpf: string | null;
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

// Registro no sistema não usa hífen/dígito verificador; compara só a base numérica.
function registroBase(registro: string | null) {
  const raw = (registro ?? "").trim();
  if (!raw) return null;
  const base = raw.split("-")[0].replace(/\D/g, "");
  return base || null;
}

type JovemExistente = {
  idjovem: number;
  nome: string;
  registro: string;
  cpf: string | null;
  datanascimento: string | null;
  idpessoa: number | null;
  responsavelNome: string | null;
  responsavelCpf: string | null;
};

async function jaCadastradosMap(supabase: Awaited<ReturnType<typeof autorizado>>["supabase"]) {
  const { data } = await supabase
    .from("jovem")
    .select("idjovem, nome, registro, cpf, datanascimento, idpessoa");
  const jovens = (data ?? []) as JovemExistente[];

  const pessoaIds = [...new Set(jovens.map((j) => j.idpessoa).filter((id): id is number => !!id))];
  const pessoasPorId = new Map<number, { nome: string; cpf: string | null }>();
  if (pessoaIds.length) {
    const { data: pessoas } = await supabase
      .from("assinatura_pessoa")
      .select("id, nome, cpf")
      .in("id", pessoaIds);
    for (const p of (pessoas ?? []) as Array<{ id: number; nome: string; cpf: string | null }>) {
      pessoasPorId.set(Number(p.id), { nome: p.nome, cpf: p.cpf });
    }
  }
  for (const j of jovens) {
    const responsavel = j.idpessoa ? pessoasPorId.get(Number(j.idpessoa)) : null;
    j.responsavelNome = responsavel?.nome ?? null;
    j.responsavelCpf = responsavel?.cpf ?? null;
  }

  const porRegistro = new Map<string, JovemExistente>();
  const porCpf = new Map<string, JovemExistente>();
  const porNome = new Map<string, JovemExistente>();
  for (const j of jovens) {
    if (j.registro) porRegistro.set(String(j.registro), j);
    const regBase = registroBase(j.registro);
    if (regBase) porRegistro.set(regBase, j);
    const c = cpfDigitos(j.cpf);
    if (c) porCpf.set(c, j);
    if (j.nome) porNome.set(String(j.nome).trim().toLowerCase(), j);
  }
  return { porRegistro, porCpf, porNome };
}

function temDiferenca(p: JovemExistente, d: DetalheJovemImportacao): boolean {
  const cmp = (a: string | null, b: string | null) => {
    const A = (a ?? "").trim();
    const B = (b ?? "").trim();
    return A === B;
  };
  const pCpf = cpfDigitos(p.cpf);
  const dCpf = cpfDigitos(d.cpf);
  const pReg = registroBase(p.registro);
  const dReg = registroBase(d.numero_registro);
  const pCpfResp = cpfDigitos(p.responsavelCpf);
  const dCpfResp = cpfDigitos(d.responsavelCpf);
  return (
    !cmp(p.nome, d.nome) ||
    !cmp(pReg, dReg) ||
    !cmp(pCpf, dCpf) ||
    !cmp(p.datanascimento, d.data_nascimento) ||
    !cmp(p.responsavelNome, d.responsavelNome) ||
    !cmp(pCpfResp, dCpfResp)
  );
}

export async function buscarCandidatos(formData: FormData): Promise<EstadoCandidatos> {
  const usuario = String(formData.get("usuario") ?? "").trim();
  const senha = String(formData.get("senha") ?? "").trim();
  const registroFiltro = registroBase(String(formData.get("registro") ?? "").trim());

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
    const regBaseLista = registroBase(a.registro);
    if (registroFiltro && regBaseLista && regBaseLista !== registroFiltro) continue;
    let perfil: PerfilPaxtu;
    try {
      perfil = await carregarPerfil(s, a.id);
    } catch {
      continue;
    }

    const c = cpfDigitos(perfil.cpf);
    const registro = perfil.registro || a.registro;
    const regBase = registroBase(registro);
    if (registroFiltro && regBase !== registroFiltro) continue;

    candidatos.push({
      id: a.id,
      nome: perfil.nome || a.nome,
      cpf: perfil.cpf,
      data_nascimento: perfil.nascimento,
      sexo: perfil.sexo,
      fone: perfil.fone,
      endereco_completo: perfil.endereco,
      profissao: perfil.profissao,
      numero_registro: registro,
      ramo: a.ramo || null,
      responsavelNome: perfil.responsavel?.nome ?? null,
      responsavelCpf: perfil.responsavel?.cpf ?? null,
      responsavelDados: perfil.responsavel?.nome
        ? {
            nome: perfil.responsavel.nome,
            cpf: perfil.responsavel.cpf,
            registro: perfil.responsavel.registro,
            nascimento: perfil.responsavel.nascimento,
            sexo: perfil.responsavel.sexo,
            email: perfil.responsavel.email,
            fone: perfil.responsavel.fone,
            endereco: perfil.responsavel.endereco,
            profissao: perfil.responsavel.profissao,
          }
        : null,
      ativo: true,
      jaCadastrado: Boolean(
        (registro && porRegistro.has(String(registro))) ||
        (regBase && porRegistro.has(regBase)) ||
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
      const regBase = registroBase(d.numero_registro);
      if (regBase) existente = porRegistro.get(regBase) ?? null;
    }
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
        responsavelNome: existente.responsavelNome,
        responsavelCpf: existente.responsavelCpf,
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
  let ignorados = 0;
  const pessoasCriadas: string[] = [];

  for (const d of paraImportar) {
    if (!d.numero_registro) {
      ignorados += 1;
      continue;
    }

    let idjovem: number | null = null;
    const cpfJovem = cpfDigitos(d.cpf);
    const registro = d.numero_registro;
    const regBase = registroBase(registro);
    const { data: porRegistro } = await supabase
      .from("jovem")
      .select("idjovem")
      .eq("registro", registro)
      .maybeSingle();
    if (porRegistro) idjovem = Number(porRegistro.idjovem);
    if (!idjovem && regBase && regBase !== registro) {
      const { data: porRegistroBase } = await supabase
        .from("jovem")
        .select("idjovem")
        .eq("registro", regBase)
        .maybeSingle();
      if (porRegistroBase) idjovem = Number(porRegistroBase.idjovem);
    }
    if (!idjovem && cpfJovem) {
      const { data: porCpf } = await supabase
        .from("jovem")
        .select("idjovem")
        .eq("cpf", cpfJovem)
        .maybeSingle();
      if (porCpf) idjovem = Number(porCpf.idjovem);
    }
    if (!idjovem && d.nome) {
      const { data: porNome } = await supabase
        .from("jovem")
        .select("idjovem")
        .eq("nome", d.nome)
        .maybeSingle();
      if (porNome) idjovem = Number(porNome.idjovem);
    }

    // Responsável: procura em Pessoas pelo CPF; se não existir, cria com o que o Paxtu trouxe.
    let idpessoa: number | null = null;
    const cpfResponsavel = cpfDigitos(d.responsavelCpf);
    if (cpfResponsavel) {
      const { data: pessoa } = await supabase
        .from("assinatura_pessoa")
        .select("id")
        .eq("cpf", cpfResponsavel)
        .maybeSingle();
      if (pessoa) idpessoa = Number(pessoa.id);
    }
    if (!idpessoa && d.responsavelDados?.nome) {
      const r = d.responsavelDados;
      const { data: nova, error: erroPessoa } = await supabase
        .from("assinatura_pessoa")
        .insert({
          nome: r.nome,
          cpf: cpfResponsavel,
          email: r.email ?? null,
          data_nascimento: r.nascimento ?? null,
          sexo: r.sexo ?? null,
          fone: r.fone ?? null,
          endereco_completo: r.endereco ?? null,
          profissao: r.profissao ?? null,
          numero_registro: r.registro ?? null,
          ativo: true,
          linha: null,
          membrogrupo: false,
        })
        .select("id")
        .single();
      if (!erroPessoa && nova) {
        idpessoa = Number(nova.id);
        pessoasCriadas.push(`${r.nome} (id ${idpessoa}, CPF ${cpfResponsavel ?? "não informado"})`);
      }
    }

    const dados: {
      nome: string;
      registro: string;
      cpf: string | null;
      datanascimento: string | null;
      ativo: boolean;
      idpessoa?: number | null;
    } = {
      nome: d.nome,
      registro: registroBase(d.numero_registro) ?? d.numero_registro,
      cpf: cpfJovem,
      datanascimento: d.data_nascimento ?? null,
      ativo: d.ativo ?? true,
    };
    if (idpessoa) dados.idpessoa = idpessoa;

    if (idjovem) {
      await supabase.from("jovem").update(dados).eq("idjovem", idjovem);
      atualizados += 1;
    } else {
      const { error } = await supabase.from("jovem").insert(dados);
      if (!error) criados += 1;
      else ignorados += 1;
    }
  }

  revalidatePath("/jovens");
  revalidatePath("/assinatura/pessoas");

  const partes = [`${criados} jovem(ns) criado(s), ${atualizados} atualizado(s), ${ignorados} ignorado(s).`];
  if (pessoasCriadas.length) {
    partes.push(
      `Pessoa(s) criada(s) como responsável — revise os dados pendentes no cadastro de Pessoas: ${pessoasCriadas.join("; ")}.`,
    );
  }
  redirect(`/jovens/importar-paxtu?ok=${encodeURIComponent(partes.join(" "))}`);
}
