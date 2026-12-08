import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { aplicarPlaceholdersExemplo, escaparHtml } from "@/lib/assinatura-templates";

function textoParaHtml(texto: string) {
  const linhas = escaparHtml(texto).split(/\r?\n/);
  return linhas.map((l) => (l.trim() ? `<div>${l}</div>` : "<div>&nbsp;</div>")).join("");
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
  if (!eu.acessos.has("assinatura_templates")) {
    return NextResponse.json({ erro: "Sem permissão." }, { status: 403 });
  }

  const form = await request.formData();
  const nome = String(form.get("nome") ?? "").trim() || "Template (visualização)";
  const conteudo = String(form.get("conteudo") ?? "");
  const cabecalho = String(form.get("cabecalho") ?? "").trim();
  const rodape = String(form.get("rodape") ?? "").trim();

  const conteudoHtml = aplicarPlaceholdersExemplo(conteudo);
  const cabecalhoHtml = cabecalho ? aplicarPlaceholdersExemplo(textoParaHtml(cabecalho)) : "";
  const rodapeHtml = rodape ? aplicarPlaceholdersExemplo(textoParaHtml(rodape)) : "";

  const html = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escaparHtml(nome)} - Visualização</title>
  <style>
    @page { size: A4; margin: 20mm 15mm 20mm 15mm; }
    body { margin: 0; font-family: Arial, Helvetica, sans-serif; color: #111827; background: #f3f4f6; }
    .toolbar { position: sticky; top: 0; display: flex; gap: 8px; align-items: center; padding: 10px 16px; background: #0d3552; color: #fff; font-size: 14px; z-index: 10; }
    .toolbar button { background: #fff; color: #0d3552; border: 0; border-radius: 4px; padding: 6px 12px; font-weight: 600; cursor: pointer; }
    .toolbar span { opacity: .9; font-size: 12px; }
    .page { max-width: 210mm; min-height: 297mm; margin: 16px auto; background: #fff; padding: 20mm 15mm; box-shadow: 0 1px 4px rgba(0,0,0,.15); box-sizing: border-box; }
    .cabecalho { border-bottom: 1px solid #d1d5db; padding-bottom: 10px; margin-bottom: 18px; font-size: 13px; color: #1f2937; white-space: normal; }
    .titulo { font-size: 18px; font-weight: 700; color: #0d3552; margin: 0 0 14px 0; }
    .conteudo { font-size: 14px; line-height: 1.7; }
    .conteudo p { margin: 0 0 10px 0; }
    .conteudo ul { margin: 0 0 10px 20px; }
    .conteudo ol { margin: 0 0 10px 20px; }
    .rodape { border-top: 1px solid #d1d5db; padding-top: 10px; margin-top: 28px; font-size: 11px; color: #4b5563; }
    .marca { margin-top: 24px; font-size: 10px; color: #9ca3af; text-align: right; }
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
    <span>Visualização do template com dados de exemplo (placeholders preenchidos).</span>
  </div>
  <div class="page">
    ${cabecalhoHtml ? `<div class="cabecalho">${cabecalhoHtml}</div>` : ""}
    <h1 class="titulo">${escaparHtml(nome)}</h1>
    <div class="conteudo">${conteudoHtml || "<p><em>(Sem conteúdo)</em></p>"}</div>
    ${rodapeHtml ? `<div class="rodape">${rodapeHtml}</div>` : ""}
    <div class="marca">Documento de visualização — cabeçalho/rodapé configurados no template.</div>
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
