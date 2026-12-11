import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";

// Serve a imagem do produto sob demanda (ela não vai junto nas listagens).
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) return new NextResponse("Não autenticado.", { status: 401 });
  if (!eu.acessos.has("loja_produtos") && !eu.acessos.has("loja_pedidos") && !eu.acessos.has("loja_consulta")) {
    return new NextResponse("Sem permissão.", { status: 403 });
  }

  const id = Number((await context.params).id);
  if (!Number.isInteger(id) || id <= 0) return new NextResponse("Produto inválido.", { status: 400 });

  const { data, error } = await supabase.rpc("loja_imagem_produto", { p_id_produto: id });
  if (error || data == null) return new NextResponse("Imagem não encontrada.", { status: 404 });

  const { mime, base64 } = data as { mime: string; base64: string };
  const bytes = Buffer.from(base64, "base64");
  const ab = new ArrayBuffer(bytes.length);
  new Uint8Array(ab).set(bytes);

  return new NextResponse(new Blob([ab], { type: mime }), {
    headers: { "Content-Type": mime, "Cache-Control": "no-store" },
  });
}
