import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { Shell } from "@/components/Shell";

export const instant = false;

type Faltante = {
  id_produto: number;
  descricao: string;
  status: string;
  quant_estoque: number;
  pendente: number | string;
  faltante: number | string;
};

export default async function FaltantesPage() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("loja_faltantes")) redirect("/");

  const { data, error } = await supabase.rpc("loja_faltantes");
  const linhas = (data ?? []) as Faltante[];

  return (
    <Shell>
      <main className="p-4">
        <h1 className="text-xl font-semibold text-azul">Faltantes (Loja)</h1>
        <p className="mt-1 text-sm text-gray-600">
          Produtos cujo pendente nos pedidos abertos é maior que o estoque atual. Somente consulta: serve de
          apoio para decidir as compras.
        </p>

        {error && <p className="mt-3 rounded bg-red-50 p-2 text-sm text-red-700">{error.message}</p>}

        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          <Link href="/loja/produtos" className="rounded bg-azul px-3 py-1.5 font-medium text-white hover:bg-azul-escuro">
            Produtos
          </Link>
          <Link href="/loja/compras" className="rounded bg-azul px-3 py-1.5 font-medium text-white hover:bg-azul-escuro">
            Compras
          </Link>
          <Link href="/loja/consulta" className="rounded bg-azul px-3 py-1.5 font-medium text-white hover:bg-azul-escuro">
            Pedidos
          </Link>
        </div>

        <p className="mt-4 text-xs text-gray-600">{linhas.length} produto(s) com faltante.</p>
        <div className="mt-2 overflow-x-auto rounded border border-gray-200 bg-white">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-700">
              <tr>
                <th className="px-3 py-2">Produto</th>
                <th className="px-3 py-2">Pendente nos pedidos abertos</th>
                <th className="px-3 py-2">Estoque atual</th>
                <th className="px-3 py-2">Faltante</th>
              </tr>
            </thead>
            <tbody>
              {linhas.map((l) => (
                <tr key={l.id_produto} className="border-t">
                  <td className="px-3 py-2 font-medium text-gray-900">
                    {l.descricao}
                    {l.status !== "A" ? <span className="ml-1 text-xs text-amber-700">(inativo)</span> : null}
                  </td>
                  <td className="px-3 py-2">{Number(l.pendente)}</td>
                  <td className="px-3 py-2">{l.quant_estoque}</td>
                  <td className="px-3 py-2 font-semibold text-red-700">{Number(l.faltante)}</td>
                </tr>
              ))}
              {!linhas.length && (
                <tr>
                  <td className="px-3 py-4 text-gray-500" colSpan={4}>
                    Nenhum produto com faltante: o estoque atende os pedidos abertos.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </Shell>
  );
}
