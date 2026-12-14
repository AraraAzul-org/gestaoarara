import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { Shell } from "@/components/Shell";
import { ImportarPaxtu } from "@/components/ImportarPaxtu";

export const instant = false;
// A leitura de vários perfis no Paxtu pode demorar.
export const maxDuration = 300;

export default async function ImportarPaxtuPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("assinatura_pessoas")) redirect("/");

  const { erro } = await searchParams;

  return (
    <Shell>
      <main className="max-w-6xl p-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-semibold text-azul">Importar do Paxtu</h1>
          <Link href="/assinatura/pessoas" className="rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro">
            ← Pessoas
          </Link>
        </div>
        <p className="mt-1 text-sm text-gray-600">
          Consulta os associados adultos do Paxtu que ainda não estão em Pessoas e permite importá-los.
        </p>
        {erro && <p className="mt-3 rounded bg-red-50 p-2 text-sm text-red-700">{erro}</p>}
        <ImportarPaxtu />
      </main>
    </Shell>
  );
}
