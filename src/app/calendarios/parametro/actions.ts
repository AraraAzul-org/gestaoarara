"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { buscarFeriadosApi, type FeriadoApi } from "@/lib/feriadosapi";

export type EstadoParametro = { ok?: string; erro?: string } | null;

export type FeriadoPreview = FeriadoApi & { existe: boolean };

export type EstadoPreview =
  | { erro: string }
  | {
      ok?: string;
      municipio: string;
      ano: number;
      idcalendario: number;
      feriados: FeriadoPreview[];
    }
  | null;

async function autorizado() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("parametro")) redirect("/");
  return { supabase, eu };
}

function lerCampos(formData: FormData) {
  return {
    ibge: String(formData.get("ibge") ?? "").trim(),
    chave: String(formData.get("chave_feriadosapi") ?? "").trim(),
    idcalendario: Number(formData.get("idcalendario") ?? 0),
    ano: Number(formData.get("ano") ?? 0),
    facultativos: formData.get("facultativos") === "on",
  };
}

function validarCampos(d: ReturnType<typeof lerCampos>): string | null {
  if (!/^\d{7}$/.test(d.ibge)) return "Informe o código IBGE com 7 dígitos.";
  if (!d.chave) return "Informe a chave da FeriadosAPI.";
  if (!Number.isInteger(d.idcalendario) || d.idcalendario <= 0) return "Selecione o calendário da importação.";
  if (!Number.isInteger(d.ano) || d.ano < 2000 || d.ano > 2100) return "Informe um ano entre 2000 e 2100.";
  return null;
}

// O cadastro tem um único registro: salvar atualiza o existente ou cria o primeiro.
export async function salvarParametro(_anterior: EstadoParametro, formData: FormData): Promise<EstadoParametro> {
  const { supabase } = await autorizado();
  const d = lerCampos(formData);
  const invalido = validarCampos(d);
  if (invalido) return { erro: invalido };

  const { data: atual } = await supabase.from("parametro").select("idparametro").limit(1).maybeSingle();
  const dados = {
    ibge: Number(d.ibge),
    chave_feriadosapi: d.chave,
    idcalendario: d.idcalendario,
    ano: d.ano,
    updated_at: new Date().toISOString(),
  };
  const { error } = atual
    ? await supabase.from("parametro").update(dados).eq("idparametro", Number(atual.idparametro))
    : await supabase.from("parametro").insert(dados);
  if (error) return { erro: "Não foi possível salvar os parâmetros." };
  revalidatePath("/calendarios/parametro");
  return { ok: "Parâmetros salvos." };
}

// Consulta a FeriadosAPI e monta a prévia, marcando os feriados que já existem
// no calendário de destino (mesma data + mesmo nome). Nada grava aqui.
export async function buscarFeriados(_anterior: EstadoPreview, formData: FormData): Promise<EstadoPreview> {
  const { supabase } = await autorizado();
  const d = lerCampos(formData);
  const invalido = validarCampos(d);
  if (invalido) return { erro: invalido };

  const resultado = await buscarFeriadosApi({
    chave: d.chave,
    ibge: d.ibge,
    ano: d.ano,
    facultativos: d.facultativos,
  });
  if ("erro" in resultado) return { erro: resultado.erro };

  const datas = [...new Set(resultado.feriados.map((f) => f.data))];
  const { data: existentes } = await supabase
    .from("evento")
    .select("datainicial, titulo")
    .eq("idcalendario", d.idcalendario)
    .in("datainicial", datas);
  const chavesExistentes = new Set(
    (existentes ?? []).map((e) => `${e.datainicial}|${String(e.titulo).trim().toLowerCase()}`),
  );

  const feriados = resultado.feriados.map((f) => ({
    ...f,
    existe: chavesExistentes.has(`${f.data}|${f.nome.trim().toLowerCase()}`),
  }));
  const mun = resultado.municipio;
  return {
    municipio: mun ? `${mun.nome}/${mun.uf} (IBGE ${d.ibge})` : `IBGE ${d.ibge}`,
    ano: resultado.ano,
    idcalendario: d.idcalendario,
    feriados,
  };
}

// Confirmação: grava um evento por feriado novo (mesma data + nome já existente
// no calendário continua sendo pulado, revalidado no servidor).
export async function importarFeriados(_anterior: EstadoPreview, formData: FormData): Promise<EstadoPreview> {
  const { supabase, eu } = await autorizado();
  const idcalendario = Number(formData.get("idcalendario") ?? 0);
  let lista: FeriadoApi[] = [];
  try {
    lista = JSON.parse(String(formData.get("feriados") ?? "[]"));
  } catch {
    lista = [];
  }
  if (!Number.isInteger(idcalendario) || idcalendario <= 0 || !lista.length) {
    return { erro: "Nada para importar. Clique em Buscar feriados primeiro." };
  }

  const { data: calendario } = await supabase
    .from("calendario")
    .select("idcalendario")
    .eq("idcalendario", idcalendario)
    .maybeSingle();
  if (!calendario) return { erro: "O calendário de destino não existe mais. Atualize os parâmetros." };

  const datas = [...new Set(lista.map((f) => f.data))];
  const { data: existentes } = await supabase
    .from("evento")
    .select("datainicial, titulo")
    .eq("idcalendario", idcalendario)
    .in("datainicial", datas);
  const chavesExistentes = new Set(
    (existentes ?? []).map((e) => `${e.datainicial}|${String(e.titulo).trim().toLowerCase()}`),
  );
  const novos = lista.filter((f) => !chavesExistentes.has(`${f.data}|${f.nome.trim().toLowerCase()}`));
  if (!novos.length) {
    return { erro: "Todos os feriados da lista já estavam cadastrados — nada foi importado." };
  }

  const { error } = await supabase.from("evento").insert(
    novos.map((f) => ({
      idcalendario,
      titulo: f.nome,
      datainicial: f.data,
      horainicial: "00:00",
      origem: "feriado",
      idusuario: eu.idusuario,
    })),
  );
  if (error) return { erro: "Não foi possível importar os feriados." };

  revalidatePath("/calendarios/consulta");
  revalidatePath("/calendarios/eventos");
  revalidatePath("/calendarios/parametro");

  const municipioTexto = String(formData.get("municipio") ?? "município configurado");
  return {
    ok: `${novos.length} feriado(s) importado(s) com sucesso.`,
    municipio: municipioTexto,
    ano: Number(formData.get("ano") ?? 0),
    idcalendario,
    feriados: lista.map((f) => ({ ...f, existe: true })),
  };
}
