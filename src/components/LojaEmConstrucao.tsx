import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { Shell } from "@/components/Shell";

// Moldura das telas da Loja enquanto cada etapa não é entregue.
export async function LojaEmConstrucao({
  chave,
  titulo,
  etapa,
}: {
  chave: string;
  titulo: string;
  etapa: string;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has(chave)) redirect("/");

  return (
    <Shell>
      <main className="p-4">
        <h1 className="text-xl font-semibold text-azul">{titulo}</h1>
        <p className="mt-3 rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          Em construção. Esta tela será entregue na {etapa}.
        </p>
      </main>
    </Shell>
  );
}
