"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { semAcento } from "@/lib/texto";
import {
  entrarPaxtu,
  listarCategoria,
  carregarPerfil,
  type PerfilPaxtu,
  type ResponsavelPaxtu,
} from "@/lib/paxtu";

// Categoria 1 = Beneficiário (jovens) no Paxtu.
const CATEGORIA_BENEFICIARIO = 1;

export type DadosResponsavelPaxtu = {
  nome: string | null;
  cpf: string | null;
  registro: string | null;
  nascimento: string | null;
  sexo: string | null;
  email: string | null;
  fone: string | null;
  endereco: string | null;
  profissao: string | null;
};

function paraDados(r: ResponsavelPaxtu): DadosResponsavelPaxtu {
  return {
    nome: r.nome,
    cpf: r.cpf,
    registro: r.registro,
    nascimento: r.nascimento,
    sexo: r.sexo,
    email: r.email,
    fone: r.fone,
    endereco: r.endereco,
    profissao: r.profissao,
  };
}

export type CandidatoJovemPaxtu = {
  id: number;
  nome: string;
  cpf: string | null;
  email: string | null;
  data_nascimento: string | null;
  sexo: string | null;
  fone: string | null;
  endereco_completo: string | null;
  profissao: string | null;
  numero_registro: string | null;
  ramo: string | null;
  secaoCorrespondente: { id: number; nome: string } | null;
  responsavelNome: string | null;
  responsavelCpf: string | null;
  responsavelDados: DadosResponsavelPaxtu | null;
  responsavel2Nome: string | null;
  responsavel2Cpf: string | null;
  responsavel2Dados: DadosResponsavelPaxtu | null;
  ativo: boolean;
  jaCadastrado: boolean;
};

export type DetalheJovemImportacao = {
  id: number;
  nome: string;
  cpf: string | null;
  email: string | null;
  data_nascimento: string | null;
  sexo: string | null;
  fone: string | null;
  endereco_completo: string | null;
  profissao: string | null;
  numero_registro: string | null;
  ramo: string | null;
  secaoCorrespondente: { id: number; nome: string } | null;
  responsavelNome: string | null;
  responsavelCpf: string | null;
  responsavelDados: DadosResponsavelPaxtu | null;
  responsavel2Nome: string | null;
  responsavel2Cpf: string | null;
  responsavel2Dados: DadosResponsavelPaxtu | null;
  ativo: boolean;
  jaCadastrado: boolean;
  temDiferenca: boolean;
  dadosSistema?: {
    nome: string | null;
    registro: string | null;
    cpf: string | null;
    data_nascimento: string | null;
    email: string | null;
    secaoNome: string | null;
    responsavelNome: string | null;
    responsavelCpf: string | null;
    responsavel2Nome: string | null;
    responsavel2Cpf: string | null;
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

// Chave de comparação de ramos: sem acento, minúscula e no singular
// (o Paxtu costuma pluralizar: "Escoteiros", "Lobinhos", "Seniores"...).
function chaveRamo(texto: string | null | undefined): string {
  const t = semAcento(String(texto ?? "")).toLowerCase().trim();
  if (t.length > 4 && t.endsWith("res")) return t.slice(0, -2);
  return t.length > 3 && t.endsWith("s") ? t.slice(0, -1) : t;
}

type SecaoCorrespondente = { id: number; nome: string };

// Ramo → seção. Hoje cada ramo tem uma única seção, então o casamento é direto.
async function mapaRamoSecao(supabase: Awaited<ReturnType<typeof autorizado>>["supabase"]) {
  const [{ data: ramos }, { data: secoes }] = await Promise.all([
    supabase.from("ramo").select("idramo, nome"),
    supabase.from("secao").select("idsecao, nome, idramo"),
  ]);
  const nomeRamoPorId = new Map<number, string>();
  for (const r of (ramos ?? []) as Array<{ idramo: number; nome: string }>) {
    nomeRamoPorId.set(Number(r.idramo), String(r.nome));
  }
  const porChave = new Map<string, SecaoCorrespondente>();
  const nomePorId = new Map<number, string>();
  for (const s of (secoes ?? []) as Array<{ idsecao: number; nome: string; idramo: number }>) {
    const nomeRamo = nomeRamoPorId.get(Number(s.idramo));
    nomePorId.set(Number(s.idsecao), String(s.nome));
    if (!nomeRamo) continue;
    porChave.set(chaveRamo(nomeRamo), { id: Number(s.idsecao), nome: String(s.nome) });
  }
  return { porChave, nomePorId };
}

function secaoDoRamo(
  mapa: Map<string, SecaoCorrespondente>,
  ramo: string | null | undefined,
): SecaoCorrespondente | null {
  if (!ramo) return null;
  return mapa.get(chaveRamo(ramo)) ?? null;
}

type JovemExistente = {
  idjovem: number;
  nome: string;
  registro: string;
  cpf: string | null;
  datanascimento: string | null;
  email: string | null;
  idsecao: number | null;
  idpessoa: number | null;
  idpessoa_responsavel2: number | null;
  responsavelNome: string | null;
  responsavelCpf: string | null;
  responsavel2Nome: string | null;
  responsavel2Cpf: string | null;
};

async function jaCadastradosMap(supabase: Awaited<ReturnType<typeof autorizado>>["supabase"]) {
  const { data } = await supabase
    .from("jovem")
    .select(
      "idjovem, nome, registro, cpf, datanascimento, email, idsecao, idpessoa, idpessoa_responsavel2",
    );
  const jovens = (data ?? []) as JovemExistente[];

  const pessoaIds = [
    ...new Set(
      jovens
        .flatMap((j) => [j.idpessoa, j.idpessoa_responsavel2])
        .filter((id): id is number => !!id),
    ),
  ];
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
    const responsavel2 = j.idpessoa_responsavel2
      ? pessoasPorId.get(Number(j.idpessoa_responsavel2))
      : null;
    j.responsavel2Nome = responsavel2?.nome ?? null;
    j.responsavel2Cpf = responsavel2?.cpf ?? null;
  }

  const porRegistro = new Map<string, JovemExistente>();
  const porCpf = new Map<string, JovemExistente>();
  const porNome = new Map<string, JovemExistente>();
  const porId = new Map<number, JovemExistente>();
  for (const j of jovens) {
    porId.set(j.idjovem, j);
    if (j.registro) porRegistro.set(String(j.registro), j);
    const regBase = registroBase(j.registro);
    if (regBase) porRegistro.set(regBase, j);
    const c = cpfDigitos(j.cpf);
    if (c) porCpf.set(c, j);
    if (j.nome) porNome.set(String(j.nome).trim().toLowerCase(), j);
  }
  return { porRegistro, porCpf, porNome, porId };
}

// Compara o jovem do sistema com o Paxtu. Só marca diferença que será corrigida:
// o que o Paxtu não trouxer (e-mail vazio, responsável ausente) não é diferença.
function temDiferenca(
  p: JovemExistente,
  d: DetalheJovemImportacao,
  secao: SecaoCorrespondente | null,
): boolean {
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
  const pCpfResp2 = cpfDigitos(p.responsavel2Cpf);
  const dCpfResp2 = cpfDigitos(d.responsavel2Cpf);
  return (
    !cmp(p.nome, d.nome) ||
    !cmp(pReg, dReg) ||
    !cmp(pCpf, dCpf) ||
    !cmp(p.datanascimento, d.data_nascimento) ||
    (!!d.email && !cmp(p.email ?? "", d.email)) ||
    (!!secao && p.idsecao !== secao.id) ||
    (!!d.responsavelNome && !cmp(p.responsavelNome, d.responsavelNome)) ||
    (!!dCpfResp && !cmp(pCpfResp, dCpfResp)) ||
    (!!d.responsavel2Nome && !cmp(p.responsavel2Nome, d.responsavel2Nome)) ||
    (!!dCpfResp2 && !cmp(pCpfResp2, dCpfResp2))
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
  const [jaCadastrados, mapaRamos] = await Promise.all([
    jaCadastradosMap(supabase),
    mapaRamoSecao(supabase),
  ]);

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
      email: perfil.email,
      data_nascimento: perfil.nascimento,
      sexo: perfil.sexo,
      fone: perfil.fone,
      endereco_completo: perfil.endereco,
      profissao: perfil.profissao,
      numero_registro: registro,
      ramo: a.ramo || null,
      secaoCorrespondente: secaoDoRamo(mapaRamos.porChave, a.ramo),
      responsavelNome: perfil.responsavel?.nome ?? null,
      responsavelCpf: perfil.responsavel?.cpf ?? null,
      responsavelDados: perfil.responsavel ? paraDados(perfil.responsavel) : null,
      responsavel2Nome: perfil.responsavel2?.nome ?? null,
      responsavel2Cpf: perfil.responsavel2?.cpf ?? null,
      responsavel2Dados: perfil.responsavel2 ? paraDados(perfil.responsavel2) : null,
      ativo: true,
      jaCadastrado: Boolean(
        (registro && jaCadastrados.porRegistro.has(String(registro))) ||
        (regBase && jaCadastrados.porRegistro.has(regBase)) ||
        (c && jaCadastrados.porCpf.has(c)) ||
        (perfil.nome && jaCadastrados.porNome.has(String(perfil.nome).trim().toLowerCase())) ||
        (a.nome && jaCadastrados.porNome.has(String(a.nome).trim().toLowerCase()))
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
  const [jaCadastrados, mapaRamos] = await Promise.all([
    jaCadastradosMap(supabase),
    mapaRamoSecao(supabase),
  ]);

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
    if (d.numero_registro) existente = jaCadastrados.porRegistro.get(String(d.numero_registro)) ?? null;
    if (!existente) {
      const regBase = registroBase(d.numero_registro);
      if (regBase) existente = jaCadastrados.porRegistro.get(regBase) ?? null;
    }
    if (!existente) {
      const c = cpfDigitos(d.cpf);
      if (c) existente = jaCadastrados.porCpf.get(c) ?? null;
    }
    if (!existente && d.nome) existente = jaCadastrados.porNome.get(String(d.nome).trim().toLowerCase()) ?? null;

    const secao = secaoDoRamo(mapaRamos.porChave, d.ramo);
    const jaCadastrado = !!existente;
    const temDiferencaFlag = jaCadastrado && existente ? temDiferenca(existente, d, secao) : false;

    const item: DetalheJovemImportacao = { ...d, jaCadastrado, temDiferenca: temDiferencaFlag };
    if (jaCadastrado && existente) {
      item.dadosSistema = {
        nome: existente.nome,
        registro: existente.registro,
        cpf: existente.cpf,
        data_nascimento: existente.datanascimento,
        email: existente.email,
        secaoNome: existente.idsecao ? mapaRamos.nomePorId.get(existente.idsecao) ?? null : null,
        responsavelNome: existente.responsavelNome,
        responsavelCpf: existente.responsavelCpf,
        responsavel2Nome: existente.responsavel2Nome,
        responsavel2Cpf: existente.responsavel2Cpf,
      };
    }
    detalhes.push(item);
  }

  return { detalhes };
}

// Responsável: procura em Pessoas pelo CPF; se não existir, cria com o que o
// Paxtu trouxe. Sem CPF não importa (o Paxtu só permite cadastro com CPF) e
// não gera aviso.
async function resolverResponsavel(
  supabase: Awaited<ReturnType<typeof autorizado>>["supabase"],
  cpfBruto: string | null,
  dados: DadosResponsavelPaxtu | null,
  pessoasCriadas: string[],
): Promise<number | null> {
  const cpf = cpfDigitos(cpfBruto);
  if (!cpf) return null;
  const { data: pessoa } = await supabase
    .from("assinatura_pessoa")
    .select("id")
    .eq("cpf", cpf)
    .maybeSingle();
  if (pessoa) return Number(pessoa.id);
  if (!dados?.nome) return null;

  const { data: nova, error } = await supabase
    .from("assinatura_pessoa")
    .insert({
      nome: dados.nome,
      cpf,
      email: dados.email ?? null,
      data_nascimento: dados.nascimento ?? null,
      sexo: dados.sexo ?? null,
      fone: dados.fone ?? null,
      endereco_completo: dados.endereco ?? null,
      profissao: dados.profissao ?? null,
      numero_registro: dados.registro ?? null,
      ativo: true,
      linha: null,
      membrogrupo: false,
    })
    .select("id")
    .single();
  if (error || !nova) return null;
  const id = Number(nova.id);
  pessoasCriadas.push(`${dados.nome} (id ${id}, CPF ${cpf})`);
  return id;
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

  const [jaCadastrados, mapaRamos] = await Promise.all([
    jaCadastradosMap(supabase),
    mapaRamoSecao(supabase),
  ]);

  let criados = 0;
  let atualizados = 0;
  let ignorados = 0;
  const pessoasCriadas: string[] = [];
  const secoesCorrigidas: string[] = [];
  const ramosSemSecao: string[] = [];

  for (const d of paraImportar) {
    if (!d.numero_registro) {
      ignorados += 1;
      continue;
    }

    // Localiza o jovem existente (registro com ou sem dígito, CPF ou nome).
    const cpfJovem = cpfDigitos(d.cpf);
    const registro = d.numero_registro;
    const regBase = registroBase(registro);
    let existente: JovemExistente | undefined;
    if (registro) existente = jaCadastrados.porRegistro.get(String(registro));
    if (!existente && regBase) existente = jaCadastrados.porRegistro.get(regBase);
    if (!existente && cpfJovem) existente = jaCadastrados.porCpf.get(cpfJovem);
    if (!existente && d.nome) existente = jaCadastrados.porNome.get(String(d.nome).trim().toLowerCase());
    const idjovem = existente?.idjovem ?? null;

    // Seção correspondente ao ramo do Paxtu.
    const secao = secaoDoRamo(mapaRamos.porChave, d.ramo);

    // Responsáveis: primeiro e segundo. Sem CPF não importa e não avisa;
    // o segundo igual ao primeiro fica de fora (não se repete pessoa).
    const idpessoa = await resolverResponsavel(supabase, d.responsavelCpf, d.responsavelDados, pessoasCriadas);
    let idpessoa2: number | null = null;
    const cpfResp2 = cpfDigitos(d.responsavel2Cpf);
    if (cpfResp2 && cpfResp2 !== cpfDigitos(d.responsavelCpf)) {
      idpessoa2 = await resolverResponsavel(supabase, d.responsavel2Cpf, d.responsavel2Dados, pessoasCriadas);
    }

    const dados: {
      nome: string;
      registro: string;
      cpf: string | null;
      datanascimento: string | null;
      ativo: boolean;
      email?: string;
      idpessoa?: number | null;
      idpessoa_responsavel2?: number | null;
      idsecao?: number;
    } = {
      nome: d.nome,
      registro: regBase ?? registro,
      cpf: cpfJovem,
      datanascimento: d.data_nascimento ?? null,
      ativo: d.ativo ?? true,
    };
    if (d.email) dados.email = d.email;
    if (idpessoa) dados.idpessoa = idpessoa;
    if (idpessoa2) dados.idpessoa_responsavel2 = idpessoa2;

    if (idjovem && existente) {
      // Atualização: corrige a seção quando o ramo do Paxtu apontar para outra.
      if (secao) {
        if (existente.idsecao !== secao.id) {
          const nomeAntigo = existente.idsecao
            ? mapaRamos.nomePorId.get(existente.idsecao) ?? `#${existente.idsecao}`
            : "—";
          secoesCorrigidas.push(`${d.nome}: ${nomeAntigo} → ${secao.nome}`);
        }
        dados.idsecao = secao.id;
      }
      await supabase.from("jovem").update(dados).eq("idjovem", idjovem);
      atualizados += 1;
    } else {
      if (!secao) {
        ramosSemSecao.push(`${d.nome} (ramo: ${d.ramo ?? "não informado"})`);
        ignorados += 1;
        continue;
      }
      dados.idsecao = secao.id;
      const { error } = await supabase.from("jovem").insert(dados);
      if (!error) criados += 1;
      else ignorados += 1;
    }
  }

  revalidatePath("/jovens");
  revalidatePath("/assinatura/pessoas");

  const partes = [`${criados} jovem(ns) criado(s), ${atualizados} atualizado(s), ${ignorados} ignorado(s).`];
  if (secoesCorrigidas.length) {
    partes.push(`Seções corrigidas pelo ramo do Paxtu: ${secoesCorrigidas.join("; ")}.`);
  }
  if (ramosSemSecao.length) {
    partes.push(`Fora da importação por ramo sem seção correspondente: ${ramosSemSecao.join("; ")}.`);
  }
  if (pessoasCriadas.length) {
    partes.push(
      `Pessoa(s) criada(s) como responsável — revise os dados pendentes no cadastro de Pessoas: ${pessoasCriadas.join("; ")}.`,
    );
  }
  redirect(`/jovens/importar-paxtu?ok=${encodeURIComponent(partes.join(" "))}`);
}
