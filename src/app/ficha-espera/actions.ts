"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { STATUS_CHAMADA, STATUS_INSCRICAO, aplicarTemplate, type StatusChamada, type StatusInscricao } from "@/lib/ficha-espera";

const STATUS_INSCRICAO_POR_CHAMADA: Record<StatusChamada, StatusInscricao> = {
  agendado: "chamado",
  convite_enviado: "convite_enviado",
  confirmou: "confirmou",
  compareceu: "compareceu",
  nao_compareceu: "nao_compareceu",
  remarcado: "remarcado",
  cancelado: "cancelado",
};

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

  const statusInscricao = STATUS_INSCRICAO_POR_CHAMADA[status as StatusChamada];
  if (statusInscricao) {
    await supabase
      .from("ficha_espera_inscricao")
      .update({ status: statusInscricao, updated_at: new Date().toISOString() })
      .eq("id", inscricaoId);
  }

  await supabase.from("ficha_espera_auditoria").insert({
    inscricao_id: inscricaoId,
    acao: id > 0 ? "chamada_atualizada" : "chamada_criada",
    usuario_id: eu.idusuario,
    detalhes: { status, status_inscricao: statusInscricao, data_chamada: payload.data_chamada },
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

// ===== Cadastro de status (catálogo public.ficha_espera_status) =====
const TIPOS_STATUS = ["inscricao", "chamada"] as const;

export async function salvarStatusFichaEspera(f: FormData) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("fichaespera_config")) redirect("/");

  const codigo = String(f.get("codigo") || "").trim();
  const tipo = String(f.get("tipo") || "").trim();
  const nome = String(f.get("nome") || "").trim();
  const ordem = Number(f.get("ordem") ?? 0);
  if (!codigo || !nome) voltar("erro", "Informe o nome do status.", "/configuracao");
  if (!TIPOS_STATUS.includes(tipo as (typeof TIPOS_STATUS)[number])) voltar("erro", "Tipo de status inválido.", "/configuracao");
  if (!Number.isFinite(ordem)) voltar("erro", "Ordem inválida.", "/configuracao");

  const { data: existe } = await supabase
    .from("ficha_espera_status")
    .select("codigo")
    .eq("codigo", codigo)
    .eq("tipo", tipo)
    .maybeSingle();
  if (!existe) voltar("erro", "Status não encontrado no cadastro.", "/configuracao");

  const { error } = await supabase
    .from("ficha_espera_status")
    .update({
      nome,
      ativo: f.get("ativo") === "on" || f.get("ativo") === "true",
      ordem,
      updated_at: new Date().toISOString(),
    })
    .eq("codigo", codigo)
    .eq("tipo", tipo);
  if (error) voltar("erro", error.message || "Não foi possível salvar o status.", "/configuracao");
  voltar("ok", "Status salvo.", "/configuracao");
}

export async function definirStatusInicial(f: FormData) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("fichaespera_config")) redirect("/");

  const codigo = String(f.get("codigo") || "").trim();
  if (!codigo) voltar("erro", "Escolha o status inicial.", "/configuracao");

  const { data: existe } = await supabase
    .from("ficha_espera_status")
    .select("codigo")
    .eq("codigo", codigo)
    .eq("tipo", "inscricao")
    .eq("ativo", true)
    .maybeSingle();
  if (!existe) voltar("erro", "Status inicial inválido ou inativo.", "/configuracao");

  const { error } = await supabase.from("ficha_espera_parametro").upsert({
    chave: "status_inicial",
    valor: codigo,
    descricao: "Código do status inicial usado ao inserir uma nova Ficha de Espera",
    updated_by: eu.idusuario,
    updated_at: new Date().toISOString(),
  }, { onConflict: "chave" });
  if (error) voltar("erro", error.message || "Não foi possível salvar o status inicial.", "/configuracao");
  voltar("ok", "Status inicial salvo.", "/configuracao");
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

export type ResultadoReenvio = { ok: boolean; mensagem: string } | null;

export async function reenviarConfirmacao(
  _anterior: ResultadoReenvio,
  f: FormData,
): Promise<ResultadoReenvio> {
  const { supabase } = await autorizado();
  const id = Number(f.get("id"));
  if (!Number.isInteger(id) || id <= 0) return { ok: false, mensagem: "Inscrição inválida." };
  const { data: insc } = await supabase.from("ficha_espera_inscricao").select("*").eq("id", id).maybeSingle();
  if (!insc) return { ok: false, mensagem: "Inscrição não encontrada." };

  const key = String(process.env.RESEND_API_KEY ?? "").trim().replace(/^["']|["']$/g, "").replace(/\s+/g, "");
  if (!key) return { ok: false, mensagem: "RESEND_API_KEY não configurada no servidor." };

  const { data: parametros } = await supabase
    .from("ficha_espera_parametro")
    .select("chave,valor")
    .in("chave", ["email_confirmacao_assunto", "email_confirmacao_remetente"]);
  const mapa = new Map(
    (parametros ?? []).map((p) => [
      String((p as { chave: unknown }).chave),
      String((p as { valor: unknown }).valor || ""),
    ]),
  );

  const from = (mapa.get("email_confirmacao_remetente") || process.env.FICHA_ESPERA_EMAIL_FROM || "Grupo Escoteiro Arara Azul <contato@araraazul.org.br>").trim();
  const assunto = aplicarTemplate(
    mapa.get("email_confirmacao_assunto") || "Confirmação de inscrição na Lista de Espera — nº {{numero_inscricao}}",
    { numero_inscricao: String(insc.numero_inscricao) },
  );

  const dataEnvio = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(new Date());
  const dataNasc = String(insc.data_nascimento || "").split("-").reverse().join("/");
  const diagnosticos = Array.isArray(insc.diagnosticos) ? (insc.diagnosticos as string[]) : [];
  const nomeContato = insc.nome_contato || insc.nome_mae || insc.nome_pai || insc.nome_candidato;

  const corpoTexto = [
    "Confirmação de inscrição na Lista de Espera — Grupo Escoteiro Arara Azul",
    "",
    `Número da inscrição: ${insc.numero_inscricao}`,
    `Data/hora: ${dataEnvio}`,
    "",
    "Dados informados:",
    `- Candidato: ${insc.nome_candidato}`,
    `- Data de nascimento: ${dataNasc}`,
    `- Nome do contato: ${nomeContato}`,
    insc.nome_mae ? `- Nome da mãe: ${insc.nome_mae}` : null,
    insc.nome_pai ? `- Nome do pai: ${insc.nome_pai}` : null,
    `- Seção: ${insc.secao_ingresso}`,
    `- E-mail: ${insc.email}`,
    `- Telefone: ${insc.telefone}`,
    `- CEP: ${insc.cep}`,
    `- Endereço: ${insc.endereco}`,
    insc.possui_familiar ? `- Familiar no grupo: ${insc.familiar_nome || ""} (${insc.familiar_secao || ""})` : null,
    insc.possui_amigo ? `- Amigo no grupo: ${insc.amigo_nome || ""} (${insc.amigo_secao || ""})` : null,
    insc.uso_medicacao ? `- Medicação/orientações: ${insc.medicacao_info || ""}` : null,
    insc.autismo ? `- Autismo - suporte: ${insc.autismo_suporte || ""}` : null,
    diagnosticos.length ? `- Diagnósticos/condições: ${diagnosticos.join(", ")}` : null,
    insc.outra_condicao ? `- Outra condição: ${insc.outra_condicao}` : null,
    insc.observacoes ? `- Observações: ${insc.observacoes}` : null,
    "",
    "Recebemos sua inscrição na lista de espera. Em caso de chamada, entraremos em contato pelos dados informados.",
    "",
    "Grupo Escoteiro Arara Azul — 15º GO",
  ].filter((l) => l !== null).join("\n");

  const esc = (v: unknown) =>
    String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const linhasHtml: [string, string][] = [
    ["Candidato", String(insc.nome_candidato)],
    ["Data de nascimento", dataNasc],
    ["Nome do contato", String(nomeContato)],
    ["Nome da mãe", insc.nome_mae || "—"],
    ["Nome do pai", insc.nome_pai || "—"],
    ["Seção", String(insc.secao_ingresso)],
    ["E-mail", String(insc.email)],
    ["Telefone", String(insc.telefone)],
    ["CEP", String(insc.cep)],
    ["Endereço", String(insc.endereco)],
  ];
  const corpoHtml = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
</head>
<body style="margin:0;padding:0;background-color:#f4f6fb;font-family:Arial,Helvetica,sans-serif;">

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f6fb;padding:24px 12px;">
    <tr>
      <td align="center">

        <table role="presentation" width="600" cellpadding="0" cellspacing="0"
               style="width:600px;max-width:600px;background-color:#ffffff;border-radius:12px;overflow:hidden;">

          <!-- Cabeçalho -->
          <tr>
            <td style="background-color:#304090;padding:18px 28px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td valign="middle" width="52" style="padding-right:12px;">
                    <img src="https://gestaoarara.araraazul.org.br/logo.png"
                         alt="Grupo Escoteiro Arara Azul"
                         width="46" height="53"
                         style="display:block;border:0;outline:none;text-decoration:none;background:#ffffff;padding:4px;border-radius:8px;" />
                  </td>
                  <td valign="middle" style="color:#ffffff;font-size:17px;font-weight:bold;line-height:1.3;">
                    Grupo Escoteiro Arara Azul<br />
                    <span style="font-size:13px;font-weight:normal;color:#DBE4FF;">15º GO</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Acento amarelo -->
          <tr>
            <td style="height:6px;background-color:#f4d137;font-size:0;line-height:0;">&nbsp;</td>
          </tr>

          <!-- Corpo -->
          <tr>
            <td style="padding:32px 28px 8px 28px;">
              <h1 style="margin:0 0 16px 0;font-size:22px;line-height:1.3;color:#304090;font-weight:bold;">
                Nova inscrição na Lista de Espera
              </h1>

              <p style="margin:0 0 14px 0;font-size:15px;line-height:1.6;color:#374151;">
                Recebemos sua inscrição. Guarde o número para referência.
              </p>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
                     style="background-color:#F8FAFF;border-left:4px solid #f4d137;border-radius:6px;">
                <tr>
                  <td style="padding:14px 16px;font-size:13px;line-height:1.6;color:#4B5563;">
                    <strong>Número da inscrição:</strong> ${esc(insc.numero_inscricao)}<br />
                    <strong>Data/hora:</strong> ${esc(dataEnvio)}<br />
                    <strong>Candidato:</strong> ${esc(insc.nome_candidato)}<br />
                    <strong>Data de nascimento:</strong> ${esc(dataNasc)}<br />
                    ${esc(insc.nome_contato || insc.nome_mae || insc.nome_pai || insc.nome_candidato) ? `<strong>Nome do contato:</strong> ${esc(insc.nome_contato || insc.nome_mae || insc.nome_pai || insc.nome_candidato)}<br />` : ``}
                    ${insc.nome_mae ? `<strong>Nome da mãe:</strong> ${esc(insc.nome_mae)}<br />` : ``}
                    ${insc.nome_pai ? `<strong>Nome do pai:</strong> ${esc(insc.nome_pai)}<br />` : ``}
                    <strong>Seção:</strong> ${esc(insc.secao_ingresso)}<br />
                    <strong>E-mail:</strong> ${esc(insc.email)}<br />
                    <strong>Telefone:</strong> ${esc(insc.telefone)}<br />
                    <strong>CEP:</strong> ${esc(insc.cep)}<br />
                    <strong>Endereço:</strong> ${esc(insc.endereco)}<br />
                    ${insc.outra_condicao ? `<strong>Informações adicionais:</strong> ${esc(insc.outra_condicao)}<br />` : ``}
                    ${insc.observacoes ? `<strong>Observações:</strong> ${esc(insc.observacoes)}<br />` : ``}
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 22px 0;font-size:15px;line-height:1.6;color:#374151;">
                Em caso de chamada, entraremos em contato pelos dados informados.
              </p>
            </td>
          </tr>

          <!-- Assinatura -->
          <tr>
            <td style="padding:20px 28px 32px 28px;">
              <p style="margin:0;font-size:15px;line-height:1.6;color:#374151;">
                Atenciosamente,<br />
                <strong>Direção do Grupo Escoteiro Arara Azul</strong>
              </p>
            </td>
          </tr>

          <!-- Rodapé -->
          <tr>
            <td style="background-color:#24316E;padding:22px 28px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="font-size:12px;line-height:1.7;color:#DBE4FF;">
                    Grupo Escoteiro Arara Azul · 15º GO<br />
                    Vila Ambiental do Parque Areião — Goiânia, GO<br />
                    <a href="mailto:15go@escoteiros.org.br" style="color:#f4d137;text-decoration:underline;">15go@escoteiros.org.br</a>
                  </td>
                  <td align="right" valign="top">
                    <img src="https://gestaoarara.araraazul.org.br/logo.png"
                         alt=""
                         width="40" height="46"
                         style="display:block;border:0;background:#ffffff;padding:3px;border-radius:6px;" />
                  </td>
                </tr>
                <tr>
                  <td colspan="2" style="padding-top:14px;font-size:11px;color:#9FB0E0;">
                    Este é um e-mail automático do sistema Gestão do Grupo. Por favor, não responda esta mensagem.
                  </td>
                </tr>
              </table>
            </td>
          </tr>

        </table>

      </td>
    </tr>
  </table>

</body>
</html>`;

  let res: Response;
  try {
    res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [insc.email], subject: assunto, text: corpoTexto, html: corpoHtml }),
    });
  } catch {
    await supabase.from("ficha_espera_auditoria").insert({ inscricao_id: id, acao: "confirmacao_reenviada", detalhes: { ok: false, erro: "Falha ao conectar ao Resend" } });
    return { ok: false, mensagem: "Falha ao conectar ao Resend." };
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
  revalidatePath(`/ficha-espera/${id}`);
  return ok
    ? { ok: true, mensagem: `Confirmação reenviada para ${insc.email}.` }
    : { ok: false, mensagem: `Falha ao reenviar: ${erro}` };
}
