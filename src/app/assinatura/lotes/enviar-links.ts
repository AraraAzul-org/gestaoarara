"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";

const ROTA = "/assinatura/lotes";
const BASE_LINK = "https://sitearara.vercel.app/assinatura/assinar";
const EMAIL_FROM =
  "Grupo Escoteiro Arara Azul <contato@araraazul.org.br>";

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

async function enviarViaResend(to: string, subject: string, texto: string) {
  const key = String(process.env.RESEND_API_KEY ?? "").trim().replace(/^["']|["']$/g, "").replace(/\s+/g, "");
  if (!key) {
    console.error("RESEND_API_KEY não configurada: não foi possível enviar o link de assinatura.");
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: EMAIL_FROM, to: [to], subject, text: texto }),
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
  token: string | null;
  status: string;
  tipo_origem: string;
  pessoa_id: number | null;
  tipo_pessoa_id: number | null;
};

export async function enviarLinksAssinatura(formData: FormData) {
  const supabase = await autorizado();
  const loteId = Number(formData.get("lote_id") ?? 0);
  if (!Number.isInteger(loteId) || loteId <= 0) voltar("erro", "Lote inválido.");

  // Documentos do lote
  const { data: docs } = await supabase
    .from("assinatura_documento")
    .select("id, nome_snapshot")
    .eq("lote_id", loteId);
  if (!docs || !docs.length) voltar("erro", "Lote sem documentos.");

  const docIds = (docs as { id: number }[]).map((d) => d.id);

  // Signatários dos documentos (apenas pendentes/parcial/recusados/expirados: ainda sem assinatura)
  const { data: sigs } = await supabase
    .from("assinatura_documento_signatario")
    .select("id, token, status, tipo_origem, pessoa_id, tipo_pessoa_id")
    .in("documento_id", docIds);

  // email -> links
  const porEmail = new Map<string, string[]>();
  const enviados = new Set<string>(); // "email|token"

  for (const s of (sigs ?? []) as SignatarioRow[]) {
    if (!s.token || s.status === "assinado") continue;

    // Destinatários do signatário
    let emails: string[] = [];
    if (s.tipo_origem === "pessoa" && s.pessoa_id) {
      const { data: p } = await supabase
        .from("assinatura_pessoa")
        .select("email")
        .eq("id", s.pessoa_id)
        .maybeSingle();
      if (p?.email) emails = [p.email];
    } else if (s.tipo_origem === "tipo_pessoa" && s.tipo_pessoa_id) {
      const { data: vinc } = await supabase
        .from("assinatura_pessoa_tipo")
        .select("pessoa_id")
        .eq("tipo_pessoa_id", s.tipo_pessoa_id);
      const ids = (vinc ?? []).map((v: { pessoa_id: number }) => v.pessoa_id);
      if (ids.length) {
        const { data: ps } = await supabase
          .from("assinatura_pessoa")
          .select("email")
          .in("id", ids)
          .eq("ativo", true);
        emails = (ps ?? []).map((p: { email: string }) => p.email).filter(Boolean) as string[];
      }
    }

    const link = `${BASE_LINK}?token=${s.token}`;
    for (const email of emails) {
      const chave = `${email}|${s.id}`;
      if (enviados.has(chave)) continue;
      enviados.add(chave);
      const lista = porEmail.get(email) ?? [];
      lista.push(link);
      porEmail.set(email, lista);
    }
  }

  if (!porEmail.size) {
    voltar("ok", "Nenhum link de assinatura para enviar (todos os signatários já estão assinados ou não têm token).");
  }

  // Enviar e-mails
  let enviadosComSucesso = 0;
  for (const [email, links] of porEmail) {
    const subject = "Link de assinatura — Grupo Escoteiro Arara Azul";
    const texto = [
      "Olá,",
      "",
      "Um link para acessar a página de assinatura do seu documento está abaixo.",
      "",
      ...links.map((l) => `Link: ${l}`),
      "",
      "Acesse o link para visualizar o documento e assinar onde for necessário.",
      "",
      "Grupo Escoteiro Arara Azul",
    ].join("\n");
    if (await enviarViaResend(email, subject, texto)) enviadosComSucesso += 1;
  }

  voltar("ok", `Links de assinatura enviados para ${porEmail.size} destinatário(s) (${enviadosComSucesso} e-mail(s) entregue(s)).`);
}
