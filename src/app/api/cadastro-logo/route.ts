import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const tabela = searchParams.get("tabela");
  const id = searchParams.get("id");

  if (!tabela || !id) {
    return new NextResponse("Parametros invalidos", { status: 400 });
  }

  // Somente tabelas permitidas possuem coluna logo (bytea).
  if (tabela !== "ramo" && tabela !== "secao") {
    return new NextResponse("Tabela nao permitida", { status: 400 });
  }

  const chave = tabela === "ramo" ? "idramo" : "idsecao";

  const supabase = await createClient();
  const { data, error } = await supabase
    .from(tabela)
    .select("logo, logo_tipo")
    .eq(chave, Number(id))
    .maybeSingle();

  if (error || !data) {
    return new NextResponse("Imagem nao encontrada", { status: 404 });
  }

  const logo = data.logo as unknown;
  const tipo = (data.logo_tipo as string) || "image/png";

  if (!logo) {
    return new NextResponse("Sem imagem", { status: 404 });
  }

  let bytes: Uint8Array | null = null;

  if (typeof logo === "string") {
    if (logo.startsWith("\\x")) {
      // hex bytea
      const hex = logo.slice(2);
      const pairs = hex.match(/.{1,2}/g) ?? [];
      bytes = new Uint8Array(pairs.map((h) => parseInt(h, 16)));
    } else {
      // pode ser base64 (resposta padrao do supabase-js para bytea)
      try {
        const bin = atob(logo);
        bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      } catch {
        bytes = null;
      }
    }
  } else if (Array.isArray(logo)) {
    bytes = new Uint8Array(logo as number[]);
  } else if (logo && typeof logo === "object" && "data" in (logo as Record<string, unknown>)) {
    const arr = (logo as { data: unknown }).data;
    if (Array.isArray(arr)) bytes = new Uint8Array(arr as number[]);
  }

  if (!bytes || bytes.length === 0) {
    return new NextResponse("Sem imagem", { status: 404 });
  }

  return new NextResponse(Buffer.from(bytes), {
    status: 200,
    headers: {
      "Content-Type": tipo,
      "Cache-Control": "public, max-age=300",
    },
  });
}
