import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { Shell } from "@/components/Shell";
import { ImportarPaxtu } from "@/components/ImportarPaxtu";

export const instant = false;

export default async function ImportarPaxtuPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erro?: string }>;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("assinatura_pessoas")) redirect("/");

  const { erro } = await searchParams;

  return (
    <Shell>
      <main className="max-w-6xl p-4">
        <h1 className="text-xl font-semibold text-azul">Importar do Paxtu</h1>
        <p className="mt-1 text-sm text-gray-600">
          Consulte os associados do Paxtu e importe os que ainda não estão cadastrados no sistema.
        </p>
        {erro && <p className="mt-3 rounded bg-red-50 p-2 text-sm text-red-700">{erro}</p>}
        <ImportarPaxtu />
      </main>
    </Shell>
  );
}
