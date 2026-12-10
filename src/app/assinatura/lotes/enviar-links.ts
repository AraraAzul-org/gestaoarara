"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";

const ROTA = "/assinatura/lotes";
const BASE_LINK = "https://sitearara.vercel.app/assinatura/assinar";

function voltar(tipo: "ok" | "erro", msg: string): never {
  revalidatePath(ROTA);
  redirect(`${ROTA}?${tipo}=${encodeURIComponent(msg)}`);
}

async function autorizado() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("assinatura_lotes")) redirect("/");
  return supabase;
}

function esc(v: unknown) {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function enviarViaResend(to: string, subject: string, texto: string, html: string) {
  const key = String(process.env.RESEND_API_KEY ?? "").trim().replace(/^["']|["']$/g, "").replace(/\s+/g, "");
  if (!key) {
    console.error("RESEND_API_KEY não configurada: não foi possível enviar o link de assinatura.");
    return false;
  }
  const from = (process.env.FICHA_ESPERA_EMAIL_FROM || "Grupo Escoteiro Arara Azul <contato@araraazul.org.br>").trim();
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject, text: texto, html }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.error("Falha ao enviar link de assinatura", { to, status: res.status, message: json?.message ?? null });
      return false;
    }
    return true;
  } catch (e) {
    console.error("Falha ao conectar ao Resend", { to, erro: String(e) });
    return false;
  }
}

type SignatarioRow = {
  id: number;
  documento_id: number;
  ordem: number;
  rotulo: string | null;
  token: string | null;
  status: string;
  tipo_origem: string;
  pessoa_id: number | null;
  tipo_pessoa_id: number | null;
};

type AssinaturaItem = { ordem: number; rotulo: string | null; link: string };
type DocumentoItem = { id: number; nome: string; assinaturas: AssinaturaItem[] };

// Corpo HTML no mesmo padrão visual dos e-mails existentes (ficha de espera).
function montarHtml(destinatario: string, documentos: DocumentoItem[]) {
  const blocos = documentos
    .map((d) => {
      const linhas = d.assinaturas
        .map(
          (a) => `
              <tr>
                <td style="padding:10px 16px;border-top:1px solid #E5E7EB;font-size:13px;line-height:1.6;color:#4B5563;">
                  <strong>Assinatura ${a.ordem}</strong>${a.rotulo ? ` — ${esc(a.rotulo)}` : ""}
                </td>
                <td style="padding:10px 16px;border-top:1px solid #E5E7EB;text-align:right;">
                  <a href="${esc(a.link)}"
                     style="display:inline-block;background-color:#304090;color:#ffffff;text-decoration:none;font-size:13px;font-weight:bold;padding:8px 16px;border-radius:6px;">
                    Assinar
                  </a>
                </td>
              </tr>`,
        )
        .join("");
      return `
              <tr>
                <td colspan="2" style="padding:18px 16px 4px 16px;font-size:14px;font-weight:bold;color:#304090;">
                  ${esc(d.nome)}
                </td>
              </tr>
              <tr>
                <td colspan="2" style="padding:0 16px 10px 16px;font-size:12px;color:#6B7280;">
                  Documento nº ${d.id}
                </td>
              </tr>
              ${linhas}`;
    })
    .join("");

  return `<!DOCTYPE html>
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
                Documentos para assinatura
              </h1>

              <p style="margin:0 0 14px 0;font-size:15px;line-height:1.6;color:#374151;">
                Olá, <strong>${esc(destinatario)}</strong>. Você tem documento(s) aguardando a sua assinatura.
                Use os botões abaixo para abrir o documento e assinar.
              </p>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
                     style="background-color:#F8FAFF;border-left:4px solid #f4d137;border-radius:6px;overflow:hidden;">
                ${blocos}
              </table>

              <p style="margin:16px 0 22px 0;font-size:13px;line-height:1.6;color:#6B7280;">
                Cada link é pessoal e dá acesso apenas à sua assinatura. Se você recebeu esta mensagem por engano, ignore-a.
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
}

function montarTexto(destinatario: string, documentos: DocumentoItem[]) {
  const linhas: string[] = [
    "Documentos para assinatura — Grupo Escoteiro Arara Azul",
    "",
    `Olá, ${destinatario}. Você tem documento(s) aguardando a sua assinatura.`,
    "",
  ];
  for (const d of documentos) {
    linhas.push(`Documento ${d.id}: ${d.nome}`);
    for (const a of d.assinaturas) {
      linhas.push(`- Assinatura ${a.ordem}${a.rotulo ? ` (${a.rotulo})` : ""}: ${a.link}`);
    }
    linhas.push("");
  }
  linhas.push("Cada link é pessoal e dá acesso apenas à sua assinatura.");
  linhas.push("", "Grupo Escoteiro Arara Azul");
  return linhas.join("\n");
}

type SupabaseSrv = Awaited<ReturnType<typeof createClient>>;

// Destinatários de um signatário: pessoa fixa usa o e-mail da pessoa;
// tipo de pessoa usa todos os vínculos ativos.
async function resolverEmails(supabase: SupabaseSrv, s: SignatarioRow): Promise<string[]> {
  if (s.tipo_origem === "pessoa" && s.pessoa_id) {
    const { data: p } = await supabase
      .from("assinatura_pessoa")
      .select("email")
      .eq("id", s.pessoa_id)
      .maybeSingle();
    return p?.email ? [p.email] : [];
  }
  if (s.tipo_origem === "tipo_pessoa" && s.tipo_pessoa_id) {
    const { data: vinc } = await supabase
      .from("assinatura_pessoa_tipo")
      .select("pessoa_id")
      .eq("tipo_pessoa_id", s.tipo_pessoa_id);
    const ids = (vinc ?? []).map((v: { pessoa_id: number }) => v.pessoa_id);
    if (!ids.length) return [];
    const { data: ps } = await supabase
      .from("assinatura_pessoa")
      .select("email")
      .in("id", ids)
      .eq("ativo", true);
    return (ps ?? []).map((p: { email: string | null }) => p.email).filter(Boolean) as string[];
  }
  return [];
}

async function enviarEmail(
  email: string,
  documentos: DocumentoItem[],
): Promise<boolean> {
  return enviarViaResend(
    email,
    "Documentos para assinatura — Grupo Escoteiro Arara Azul",
    montarTexto(email, documentos),
    montarHtml(email, documentos),
  );
}

export async function enviarLinksAssinatura(formData: FormData) {
  const supabase = await autorizado();
  const loteId = Number(formData.get("lote_id") ?? 0);
  if (!Number.isInteger(loteId) || loteId <= 0) voltar("erro", "Lote inválido.");

  const { data: docs } = await supabase
    .from("assinatura_documento")
    .select("id, nome_snapshot")
    .eq("lote_id", loteId)
    .order("id");
  if (!docs || !docs.length) voltar("erro", "Lote sem documentos.");

  const docIds = (docs as { id: number; nome_snapshot: string }[]).map((d) => d.id);
  const docNome = new Map((docs as { id: number; nome_snapshot: string }[]).map((d) => [d.id, d.nome_snapshot]));

  const { data: sigs } = await supabase
    .from("assinatura_documento_signatario")
    .select("id, documento_id, ordem, rotulo, token, status, tipo_origem, pessoa_id, tipo_pessoa_id")
    .in("documento_id", docIds)
    .order("ordem");

  // e-mail -> documento -> assinaturas (um único link por documento × assinatura)
  const porEmail = new Map<string, Map<number, AssinaturaItem[]>>();

  function adicionar(email: string, documentoId: number, item: AssinaturaItem) {
    let docsMap = porEmail.get(email);
    if (!docsMap) {
      docsMap = new Map();
      porEmail.set(email, docsMap);
    }
    const lista = docsMap.get(documentoId) ?? [];
    if (lista.some((a) => a.ordem === item.ordem)) return; // já enviado para este documento/assinatura
    lista.push(item);
    docsMap.set(documentoId, lista);
  }

  // Agrupa por documento e envia apenas ao PRÓXIMO signatário pendente (menor ordem).
  const porDocumento = new Map<number, SignatarioRow[]>();
  for (const s of (sigs ?? []) as SignatarioRow[]) {
    const lista = porDocumento.get(s.documento_id) ?? [];
    lista.push(s);
    porDocumento.set(s.documento_id, lista);
  }

  for (const [documentoId, lista] of porDocumento) {
    const proximo = lista
      .filter((s) => s.token && s.status !== "assinado")
      .sort((a, b) => a.ordem - b.ordem)[0];
    if (!proximo || !proximo.token) continue;

    const emails = await resolverEmails(supabase, proximo);
    const item = { ordem: proximo.ordem, rotulo: proximo.rotulo, link: `${BASE_LINK}?token=${proximo.token}` };
    for (const email of emails) adicionar(email, documentoId, item);
  }

  if (!porEmail.size) {
    voltar("ok", "Nenhum link de assinatura para enviar (todos os signatários já estão assinados ou não têm token).");
  }

  let enviadosComSucesso = 0;
  for (const [email, docsMap] of porEmail) {
    const documentos: DocumentoItem[] = [...docsMap.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([id, assinaturas]) => ({
        id,
        nome: docNome.get(id) ?? `Documento ${id}`,
        assinaturas: assinaturas.sort((a, b) => a.ordem - b.ordem),
      }));
    if (await enviarEmail(email, documentos)) enviadosComSucesso += 1;
  }

  voltar("ok", `Links de assinatura enviados para ${porEmail.size} destinatário(s) (${enviadosComSucesso} e-mail(s) entregue(s)).`);
}

// Envia o link apenas para o próximo signatário pendente de UM documento.
export async function enviarLinkDocumento(formData: FormData) {
  const supabase = await autorizado();
  const documentoId = Number(formData.get("documento_id") ?? 0);
  if (!Number.isInteger(documentoId) || documentoId <= 0) voltar("erro", "Documento inválido.");

  const { data: doc } = await supabase
    .from("assinatura_documento")
    .select("id, nome_snapshot, status")
    .eq("id", documentoId)
    .maybeSingle();
  if (!doc) voltar("erro", "Documento não encontrado.");
  if (doc.status === "assinado") voltar("erro", "Este documento já está concluído.");

  const { data: sigs } = await supabase
    .from("assinatura_documento_signatario")
    .select("id, documento_id, ordem, rotulo, token, status, tipo_origem, pessoa_id, tipo_pessoa_id")
    .eq("documento_id", documentoId)
    .order("ordem");

  const proximo = ((sigs ?? []) as SignatarioRow[])
    .filter((s) => s.token && s.status !== "assinado")
    .sort((a, b) => a.ordem - b.ordem)[0];
  if (!proximo || !proximo.token) voltar("erro", "Não há próximo signatário pendente neste documento.");

  const emails = await resolverEmails(supabase, proximo);
  if (!emails.length) voltar("erro", "O próximo signatário não tem e-mail cadastrado.");

  const item = { ordem: proximo.ordem, rotulo: proximo.rotulo, link: `${BASE_LINK}?token=${proximo.token}` };
  const documentos: DocumentoItem[] = [{ id: documentoId, nome: doc.nome_snapshot, assinaturas: [item] }];

  let enviados = 0;
  for (const email of emails) {
    if (await enviarEmail(email, documentos)) enviados += 1;
  }

  voltar(
    "ok",
    enviados
      ? `Link de assinatura enviado para ${emails.join(", ")}.`
      : "Não foi possível enviar o e-mail. Verifique a configuração do Resend.",
  );
}
