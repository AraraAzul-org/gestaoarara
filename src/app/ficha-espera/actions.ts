"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { STATUS_CHAMADA, STATUS_INSCRICAO } from "@/lib/ficha-espera";

async function autorizado() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("fichaespera")) redirect("/");
  return { supabase, eu };
}

async function autorizadoMensagens() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("fichaespera_mensagens")) redirect("/");
  return { supabase, eu };
}

function voltar(tipo: "ok" | "erro", msg: string, extra = ""): never {
  revalidatePath("/ficha-espera");
  revalidatePath("/ficha-espera/chamadas");
  revalidatePath("/ficha-espera/mensagens");
  revalidatePath("/ficha-espera/configuracao");
  redirect(`/ficha-espera${extra}?${tipo}=${encodeURIComponent(msg)}`);
}

function voltarMensagens(tipo: "ok" | "erro", msg: string): never {
  revalidatePath("/ficha-espera/mensagens");
  redirect(`/ficha-espera/mensagens?${tipo}=${encodeURIComponent(msg)}`);
}

export async function atualizarStatusInscricao(f: FormData) {
  const { supabase } = await autorizado();
  const id = Number(f.get("id"));
  const status = String(f.get("status") || "");
  if (!Number.isInteger(id) || id <= 0) voltar("erro", "Inscrição inválida.");
  if (!STATUS_INSCRICAO.includes(status as (typeof STATUS_INSCRICAO)[number])) voltar("erro", "Status inválido.");
  const { error } = await supabase.from("ficha_espera_inscricao").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) voltar("erro", error.message || "Não foi possível atualizar o status.", `/${id}`);
  await supabase.from("ficha_espera_auditoria").insert({ inscricao_id: id, acao: "status_alterado", detalhes: { status } });
  voltar("ok", "Status atualizado.", `/${id}`);
}

export async function salvarChamada(f: FormData) {
  const { supabase, eu } = await autorizado();
  const id = Number(f.get("id") || 0);
  const inscricaoId = Number(f.get("inscricao_id"));
  const status = String(f.get("status") || "agendado");
  const dataChamada = String(f.get("data_chamada") || "").trim();
  const observacoes = String(f.get("observacoes") || "").trim() || null;
  if (!Number.isInteger(inscricaoId) || inscricaoId <= 0) voltar("erro", "Inscrição inválida.");
  if (!STATUS_CHAMADA.includes(status as (typeof STATUS_CHAMADA)[number])) voltar("erro", "Status de chamada inválido.");
  const payload = {
    inscricao_id: inscricaoId,
    status,
    data_chamada: dataChamada ? new Date(dataChamada).toISOString() : null,
    responsavel_usuario_id: eu.idusuario,
    observacoes,
    updated_at: new Date().toISOString(),
  };
  const query = id > 0
    ? supabase.from("ficha_espera_chamada").update(payload).eq("id", id)
    : supabase.from("ficha_espera_chamada").insert(payload);
  const { error } = await query;
  if (error) voltar("erro", error.message || "Não foi possível salvar a chamada.", `/${inscricaoId}`);
  await supabase.from("ficha_espera_auditoria").insert({
    inscricao_id: inscricaoId,
    acao: id > 0 ? "chamada_atualizada" : "chamada_criada",
    usuario_id: eu.idusuario,
    detalhes: { status, data_chamada: payload.data_chamada },
  });
  voltar("ok", id > 0 ? "Chamada atualizada." : "Chamada registrada.", `/${inscricaoId}`);
}

export async function salvarParametroFichaEspera(f: FormData) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("fichaespera_config")) redirect("/");
  const chave = String(f.get("chave") || "").trim();
  const valor = String(f.get("valor") || "").trim();
  if (!chave || !valor) voltar("erro", "Informe a chave e o valor do parâmetro.", "/configuracao");
  const { error } = await supabase.from("ficha_espera_parametro").upsert({
    chave,
    valor,
    descricao: String(f.get("descricao") || "").trim() || null,
    updated_by: eu.idusuario,
    updated_at: new Date().toISOString(),
  }, { onConflict: "chave" });
  if (error) voltar("erro", error.message || "Não foi possível salvar o parâmetro.", "/configuracao");
  voltar("ok", "Parâmetro salvo.", "/configuracao");
}

export async function salvarMensagem(f: FormData) {
  const { supabase, eu } = await autorizadoMensagens();
  const id = Number(f.get("id") || 0);
  const nome = String(f.get("nome") || "").trim();
  const corpo = String(f.get("corpo") || "").trim();
  if (!nome) voltarMensagens("erro", "Informe a descrição da mensagem.");
  if (!corpo) voltarMensagens("erro", "Informe o corpo da mensagem.");
  const payload = {
    nome,
    corpo,
    ativo: f.get("ativo") === "on",
    updated_by: eu.idusuario,
    updated_at: new Date().toISOString(),
  };
  const { error } = id > 0
    ? await supabase.from("ficha_espera_mensagem").update(payload).eq("id", id)
    : await supabase.from("ficha_espera_mensagem").insert(payload);
  if (error) voltarMensagens("erro", "Não foi possível salvar a mensagem.");
  voltarMensagens("ok", id > 0 ? "Mensagem atualizada." : "Mensagem cadastrada.");
}

export async function excluirMensagem(f: FormData) {
  const { supabase } = await autorizadoMensagens();
  const id = Number(f.get("id"));
  if (!Number.isInteger(id) || id <= 0) voltarMensagens("erro", "Mensagem inválida.");
  const { error } = await supabase.from("ficha_espera_mensagem").delete().eq("id", id);
  if (error) voltarMensagens("erro", "Não foi possível excluir a mensagem.");
  voltarMensagens("ok", "Mensagem excluída.");
}

export async function reenviarConfirmacao(f: FormData) {
  const { supabase } = await autorizado();
  const id = Number(f.get("id"));
  if (!Number.isInteger(id) || id <= 0) voltar("erro", "Inscrição inválida.");
  const { data: insc } = await supabase.from("ficha_espera_inscricao").select("*").eq("id", id).maybeSingle();
  if (!insc) voltar("erro", "Inscrição não encontrada.");

  const key = String(process.env.RESEND_API_KEY ?? "").trim().replace(/^["']|["']$/g, "").replace(/\s+/g, "");
  const from = process.env.FICHA_ESPERA_EMAIL_FROM || "Grupo Escoteiro Arara Azul <contato@araraazul.org.br>";
  if (!key) voltar("erro", "RESEND_API_KEY não configurada no servidor.", `/${id}`);

  const dataEnvio = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(new Date());
  const assunto = `Confirmação de inscrição na Ficha de Espera — nº ${insc.numero_inscricao}`;
  const corpoTexto = `Inscrição ${insc.numero_inscricao}\nCandidato: ${insc.nome_candidato}\nSeção: ${insc.secao_ingresso}\nE-mail: ${insc.email}\nTelefone: ${insc.telefone}\nEndereço: ${insc.endereco}`;
  const corpoHtml = `<div style="font-family:Arial,sans-serif"><h2 style="color:#304090">Ficha de Espera — ${insc.numero_inscricao}</h2><p>Confirmação reenviada em ${dataEnvio}.</p><pre style="white-space:pre-wrap">${corpoTexto}</pre></div>`;

  let res: Response;
  try {
    res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [insc.email], subject: assunto, text: corpoTexto, html: corpoHtml }),
    });
  } catch {
    await supabase.from("ficha_espera_auditoria").insert({ inscricao_id: id, acao: "confirmacao_reenviada", detalhes: { ok: false, erro: "Falha ao conectar ao Resend" } });
    voltar("erro", "Falha ao conectar ao Resend.", `/${id}`);
  }
  const json = await res.json().catch(() => ({}));
  const ok = res.ok;
  const erro = ok ? null : (json?.message || `Erro Resend ${res.status}`);
  await supabase.from("ficha_espera_email_log").insert({
    inscricao_id: id,
    tipo: "confirmacao_inscricao",
    destinatario: insc.email,
    assunto,
    corpo_texto: corpoTexto,
    corpo_html: corpoHtml,
    status: ok ? "enviado" : "erro",
    erro,
    provider_id: json?.id || null,
    copia_interna: true,
    payload_resumo: { reenviado: true },
  });
  await supabase.from("ficha_espera_inscricao").update({
    confirmacao_email_status: ok ? "enviado" : "erro",
    confirmacao_email_enviada_em: ok ? new Date().toISOString() : insc.confirmacao_email_enviada_em,
    confirmacao_email_erro: erro,
    updated_at: new Date().toISOString(),
  }).eq("id", id);
  await supabase.from("ficha_espera_auditoria").insert({ inscricao_id: id, acao: "confirmacao_reenviada", detalhes: { ok, erro } });
  voltar(ok ? "ok" : "erro", ok ? "Confirmação reenviada." : `Falha ao reenviar: ${erro}`, `/${id}`);
}
