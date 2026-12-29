"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";

const ROTA = "/calendarios/eventos";

async function autorizado() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("calendario_eventos")) redirect("/");
  return { supabase, eu };
}

function voltar(tipo: "ok" | "erro", msg: string): never {
  revalidatePath(ROTA);
  redirect(`${ROTA}?${tipo}=${encodeURIComponent(msg)}`);
}

// Não-diretor: calendário automático pela seção da pessoa. Sem calendário para
// a seção, o evento não pode ser cadastrado (regra aprovada no protótipo).
async function calendarioDaSecao(
  supabase: Awaited<ReturnType<typeof autorizado>>["supabase"],
  idsecao: number | null,
): Promise<{ idcalendario: number; descricao: string } | null> {
  if (!idsecao) return null;
  const { data } = await supabase
    .from("calendario")
    .select("idcalendario, descricao")
    .eq("idsecao", idsecao)
    .order("descricao")
    .limit(1)
    .maybeSingle();
  return data ? { idcalendario: Number(data.idcalendario), descricao: String(data.descricao) } : null;
}

export async function salvarEvento(formData: FormData) {
  const { supabase, eu } = await autorizado();
  const id = Number(formData.get("id") ?? 0);
  const titulo = String(formData.get("titulo") ?? "").trim();
  const datainicial = String(formData.get("datainicial") ?? "").trim();
  const horainicial = String(formData.get("horainicial") ?? "").trim();
  const datafinal = String(formData.get("datafinal") ?? "").trim() || null;
  const horafinal = String(formData.get("horafinal") ?? "").trim() || null;
  const localNome = String(formData.get("local_nome") ?? "").trim() || null;
  const localEndereco = String(formData.get("local_endereco") ?? "").trim() || null;
  const localizacao = String(formData.get("localizacao") ?? "").trim() || null;

  let idcalendario = Number(formData.get("idcalendario") ?? 0);

  if (!eu.diretor) {
    const fixo = await calendarioDaSecao(supabase, eu.idsecao);
    if (!fixo) {
      voltar("erro", "Sua seção ainda não tem calendário cadastrado. Peça à direção para criar em Calendários.");
    }
    idcalendario = fixo.idcalendario;
  }

  if (!titulo) voltar("erro", "Informe o título do evento.");
  if (!datainicial) voltar("erro", "Informe a data inicial do evento.");
  if (!horainicial) voltar("erro", "Informe a hora inicial do evento.");
  if (!Number.isInteger(idcalendario) || idcalendario <= 0) voltar("erro", "Selecione o calendário do evento.");
  if (datafinal && datafinal < datainicial) {
    voltar("erro", "A data final deve ser igual ou posterior à data inicial.");
  }
  if (datafinal && datafinal === datainicial && horafinal && horafinal < horainicial) {
    voltar("erro", "A hora final deve ser depois da hora inicial quando o evento termina no mesmo dia.");
  }

  const dados = {
    idcalendario,
    titulo,
    datainicial,
    horainicial,
    datafinal,
    horafinal,
    local_nome: localNome,
    local_endereco: localEndereco,
    localizacao,
  };

  // Gravação sempre revalidada pela regra acima: diretor escolhe; não-diretor
  // recebe o calendário da própria seção, sem possibilidade de troca.
  const { error } = id
    ? await supabase.from("evento").update(dados).eq("idevento", id)
    : await supabase.from("evento").insert({ ...dados, idusuario: eu.idusuario });
  if (error) voltar("erro", "Não foi possível salvar o evento.");
  voltar("ok", id ? "Evento atualizado." : "Evento cadastrado.");
}

export async function excluirEvento(formData: FormData) {
  const { supabase } = await autorizado();
  const id = Number(formData.get("id") ?? 0);
  if (!Number.isInteger(id) || id <= 0) voltar("erro", "Evento inválido.");
  const { error } = await supabase.from("evento").delete().eq("idevento", id);
  if (error) voltar("erro", "Não foi possível excluir o evento.");
  voltar("ok", "Evento excluído.");
}
