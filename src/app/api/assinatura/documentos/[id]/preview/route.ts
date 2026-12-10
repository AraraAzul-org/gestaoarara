import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { escaparHtml } from "@/lib/assinatura-templates";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
  if (!eu.acessos.has("assinatura_lotes") && !eu.acessos.has("assinatura_documentos")) {
    return NextResponse.json({ erro: "Sem permissão." }, { status: 403 });
  }

  const { id: idStr } = await context.params;
  const id = Number(idStr);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ erro: "Documento inválido." }, { status: 400 });
  }

  const { data: doc } = await supabase
    .from("assinatura_documento")
    .select("id, nome_snapshot, cabecalho_html, conteudo_html, arquivo_atual_path")
    .eq("id", id)
    .maybeSingle();

  if (!doc) return NextResponse.json({ erro: "Documento não encontrado." }, { status: 404 });

  // Documento já assinado: mostra exatamente o PDF assinado que está no processo.
  if (doc.arquivo_atual_path) {
    const { data: arquivo, error } = await supabase.storage
      .from("assinatura-documentos")
      .download(doc.arquivo_atual_path);
    if (!error && arquivo) {
      return new NextResponse(arquivo, {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `inline; filename="documento-${id}-assinado.pdf"`,
          "Cache-Control": "no-store",
        },
      });
    }
    console.error("Não foi possível baixar o PDF assinado", { documento: id, ...(error ?? {}) });
  }

  const cabecalhoHtml = doc.cabecalho_html ?? "";
  const conteudoHtml = doc.conteudo_html ?? "";

  const html = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escaparHtml(doc.nome_snapshot ?? "Documento")} - Visualização</title>
  <style>
    @page { size: A4; margin: 20mm 15mm 20mm 15mm; }
    body { margin: 0; font-family: Arial, Helvetica, sans-serif; color: #111827; background: #f3f4f6; }
    .toolbar { position: sticky; top: 0; display: flex; gap: 8px; align-items: center; padding: 10px 16px; background: #0d3552; color: #fff; font-size: 14px; z-index: 10; }
    .toolbar button { background: #fff; color: #0d3552; border: 0; border-radius: 4px; padding: 6px 12px; font-weight: 600; cursor: pointer; }
    .toolbar span { opacity: .9; font-size: 12px; }
    .page { max-width: 210mm; min-height: 297mm; margin: 16px auto; background: #fff; padding: 20mm 15mm; box-shadow: 0 1px 4px rgba(0,0,0,.15); box-sizing: border-box; }
    .cabecalho { border-bottom: 1px solid #d1d5db; padding-bottom: 10px; margin-bottom: 18px; font-size: 13px; color: #1f2937; }
    .cabecalho img { max-height: 90px; max-width: 100%; height: auto; }
    .conteudo { font-size: 14px; line-height: 1.7; }
    .conteudo p { margin: 0 0 10px 0; }
    .conteudo ul { margin: 0 0 10px 20px; }
    .conteudo ol { margin: 0 0 10px 20px; }
    .conteudo img { max-width: 100%; height: auto; }
    @media print {
      body { background: #fff; }
      .toolbar { display: none !important; }
      .page { margin: 0; box-shadow: none; padding: 0; max-width: none; min-height: auto; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <button onclick="window.print()">Salvar / Imprimir PDF</button>
    <span>Documento gerado (${escaparHtml(doc.nome_snapshot ?? "")}).</span>
  </div>
  <div class="page">
    ${cabecalhoHtml ? `<div class="cabecalho">${cabecalhoHtml}</div>` : ""}
    <div class="conteudo">${conteudoHtml || "<p><em>(Sem conteúdo)</em></p>"}</div>
  </div>
</body>
</html>`;

  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
