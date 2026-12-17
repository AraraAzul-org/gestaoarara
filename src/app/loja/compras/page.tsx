import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { Shell } from "@/components/Shell";
import { criarCompra } from "./actions";
import { botao, botaoCompacto, botaoIcone, IconeSalvar, IconeEditar, IconeExcluir, IconeVoltar, IconeBuscar, IconeLimpar, IconeImportar, IconeVisualizar, IconeAdicionar, IconeAbrir, IconeConfirmar, IconeEnviar, IconeChamada } from "@/components/Botoes";

export const instant = false;

const campo =
  "w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:border-azul focus:outline-none focus:ring-2 focus:ring-azul/20";
const rotulo = "text-[11px] font-medium uppercase tracking-wide text-gray-600";
const btn = "rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro";
const moeda = (v: number | string) => Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

type CompraLinha = {
  id_compra: number;
  nota: string;
  data: string;
  status: string;
  total_nota: number | string;
  fornecedor: { nome: string } | { nome: string }[] | null;
};

export default async function ComprasPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erro?: string }>;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("loja_compras")) redirect("/");

  const sp = await searchParams;

  const [{ data: comprasData }, { data: fornecedoresData }, { data: itensData }] = await Promise.all([
    supabase
      .from("compra_cab")
      .select("id_compra, nota, data, status, total_nota, fornecedor:id_fornecedor(nome)")
      .order("data", { ascending: false })
      .order("id_compra", { ascending: false })
      .limit(100),
    supabase.from("fornecedor").select("idfornecedor, nome").order("nome"),
    supabase.from("compra_item").select("id_compra, valor_total"),
  ]);

  const compras = (comprasData ?? []) as CompraLinha[];
  const fornecedores = (fornecedoresData ?? []) as { idfornecedor: number; nome: string }[];
  const somaItens = new Map<number, number>();
  for (const i of (itensData ?? []) as { id_compra: number; valor_total: number | string }[]) {
    somaItens.set(i.id_compra, (somaItens.get(i.id_compra) ?? 0) + Number(i.valor_total));
  }
  const nomeFornecedor = (f: CompraLinha["fornecedor"]) => (Array.isArray(f) ? f[0]?.nome : f?.nome) ?? "—";

  return (
    <Shell>
      <main className="p-4">
        <h1 className="text-xl font-semibold text-azul">Compras (Loja)</h1>
        <p className="mt-1 text-sm text-gray-600">
          Entrada de estoque. A compra nasce como rascunho; ao ser atualizada, as quantidades são somadas ao estoque.
        </p>

        {sp.erro && <p className="mt-3 rounded bg-red-50 p-2 text-sm text-red-700">{sp.erro}</p>}
        {sp.ok && <p className="mt-3 rounded bg-green-50 p-2 text-sm text-green-800">{sp.ok}</p>}

        <div className="mt-4 rounded-lg border border-azul/20 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-semibold text-azul">Nova compra</h2>
          <form action={criarCompra} className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <label className="flex flex-col gap-1">
              <span className={rotulo}>Nota fiscal *</span>
              <input name="nota" required className={campo} />
            </label>
            <label className="flex flex-col gap-1">
              <span className={rotulo}>Fornecedor *</span>
              <select name="id_fornecedor" required defaultValue="" className={campo}>
                <option value="" disabled>Selecione</option>
                {fornecedores.map((f) => (
                  <option key={f.idfornecedor} value={f.idfornecedor}>{f.nome}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className={rotulo}>Data *</span>
              <input name="data" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} className={campo} />
            </label>
            <label className="flex flex-col gap-1">
              <span className={rotulo}>Total da nota</span>
              <input name="total_nota" type="number" min={0} step="0.01" defaultValue="0" className={campo} />
            </label>
            <div className="md:col-span-2 xl:col-span-4">
              <button className={btn}>Criar compra</button>
            </div>
          </form>
        </div>

        <p className="mt-6 text-xs text-gray-600">{compras.length} compra(s) recente(s).</p>
        <div className="mt-2 overflow-x-auto rounded border border-gray-200 bg-white">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-700">
              <tr>
                <th className="px-3 py-2">Nº</th>
                <th className="px-3 py-2">Data</th>
                <th className="px-3 py-2">Fornecedor</th>
                <th className="px-3 py-2">Nota</th>
                <th className="px-3 py-2">Total da nota</th>
                <th className="px-3 py-2">Soma dos itens</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Ação</th>
              </tr>
            </thead>
            <tbody>
              {compras.map((c) => (
                <tr key={c.id_compra} className="border-t">
                  <td className="px-3 py-2 font-medium">{c.id_compra}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{new Date(c.data + "T00:00:00").toLocaleDateString("pt-BR")}</td>
                  <td className="px-3 py-2">{nomeFornecedor(c.fornecedor)}</td>
                  <td className="px-3 py-2">{c.nota}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{moeda(c.total_nota)}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{moeda(somaItens.get(c.id_compra) ?? 0)}</td>
                  <td className="px-3 py-2">{c.status === "A" ? "Atualizada" : "Rascunho"}</td>
                  <td className="px-3 py-2">
                    <Link href={`/loja/compras/${c.id_compra}`} className={botaoIcone} title="Abrir" aria-label="Abrir compra"><IconeAbrir className="icone-acao" /></Link>
                  </td>
                </tr>
              ))}
              {!compras.length && (
                <tr><td className="px-3 py-4 text-gray-500" colSpan={8}>Nenhuma compra cadastrada.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </Shell>
  );
}
