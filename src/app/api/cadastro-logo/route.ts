import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const tabela = searchParams.get("tabela");
  const id = searchParams.get("id");

  if (!tabela || !id) {
    return new NextResponse("Parâmetros inválidos", { status: 400 });
  }

  // Somente tabelas permitidas possuem coluna logo (bytea).
  if (tabela !== "ramo" && tabela !== "secao") {
    return new NextResponse("Tabela não permitida", { status: 400 });
  }

  const chave = tabela === "ramo" ? "idramo" : "idsecao";

  const supabase = await createClient();
  const { data, error } = await supabase
    .from(tabela)
    .select("logo, logo_tipo")
    .eq(chave, Number(id))
    .maybeSingle();

  if (error || !data) {
    return new NextResponse("Imagem não encontrada", { status: 404 });
  }

  const logo = data.logo;
  const tipo = (data.logo_tipo as string) || "image/png";

  if (!logo) {
    return new NextResponse("Sem imagem", { status: 404 });
  }

  // O Supabase pode retornar bytea como string hex (\x...) ou array de números.
  let bytes: number[];
  if (typeof logo === "string") {
    const hex = logo.startsWith("\\x") ? logo.slice(2) : logo;
    bytes = hex.match(/.{1,2}/g)?.map((h) => parseInt(h, 16)) ?? [];
  } else if (Array.isArray(logo)) {
    bytes = logo as number[];
  } else if (logo && typeof logo === "object" && "data" in logo) {
    bytes = (logo as { data: number[] }).data;
  } else {
    bytes = [];
  }

  if (bytes.length === 0) {
    return new NextResponse("Sem imagem", { status: 404 });
  }

  const buffer = Buffer.from(bytes);

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": tipo,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
