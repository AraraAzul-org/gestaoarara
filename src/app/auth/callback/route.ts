import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Só permite redirecionar para caminhos internos (evita open redirect).
function caminhoInterno(v: string | null): string {
  if (!v) return "/";
  let caminho = v;
  try {
    caminho = decodeURIComponent(v);
  } catch {
    return "/";
  }
  if (!caminho.startsWith("/") || caminho.startsWith("//") || caminho.startsWith("/\\")) return "/";
  if (caminho.includes("\\") || /[\r\n]/.test(caminho)) return "/";
  // Bloqueia esquemas como javascript:, data:, http: embutidos.
  if (/^\/[a-z][a-z0-9+.-]*:/i.test(caminho)) return "/";
  return caminho;
}

export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const destino = caminhoInterno(searchParams.get("next"));
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${destino}`);
  }
  return NextResponse.redirect(`${origin}/login`);
}
