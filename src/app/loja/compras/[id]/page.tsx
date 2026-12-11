import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { Shell } from "@/components/Shell";
import {
  adicionarItem,
  atualizarCompra,
  excluirCompra,
  excluirItem,
  reabrirCompra,
  salvarCabecalho,
} from "../actions";

export const instant = false;

const campo =
  "w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:border-azul focus:outline-none focus:ring-2 focus:ring-azul/20";
const rotulo = "text-[11px] font-medium uppercase tracking-wide text-gray-600";
const btn = "rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro";
const btnSec = "rounded border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50";
const moeda = (v: number | string) => Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

type ItemCompra = {
  id_compra_item: number;
  id_produto: number;
  quantidade: number;
  valor_unitario: number | string;
  valor_total: number | string;
  produto: { descricao: string } | { descricao: string }[] | null;
};

export default async function CompraDetalhePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; erro?: string }>;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("loja_compras")) redirect("/");

  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const sp = await searchParams;

  const { data: compraData } = await supabase
    .from("compra_cab")
    .select("id_compra, nota, id_fornecedor, data, status, total_nota, fornecedor:id_fornecedor(nome)")
    .eq("id_compra", id)
    .maybeSingle();
  if (!compraData) notFound();

  const compra = compraData as unknown as {
    id_compra: number; nota: string; id_fornecedor: number; data: string;
    status: string; total_nota: number | string;
    fornecedor: { nome: string } | { nome: string }[] | null;
  };

  const [{ data: itensData }, { data: fornecedoresData }, { data: produtosData }] = await Promise.all([
    supabase
      .from("compra_item")
      .select("id_compra_item, id_produto, quantidade, valor_unitario, valor_total, produto:id_produto(descricao)")
      .eq("id_compra", id)
      .order("id_compra_item"),
    supabase.from("fornecedor").select("idfornecedor, nome").order("nome"),
    supabase.from("produto").select("id_produto, descricao, preco, status").order("descricao"),
  ]);

  const itens = (itensData ?? []) as ItemCompra[];
  const fornecedores = (fornecedoresData ?? []) as { idfornecedor: number; nome: string }[];
  const produtos = (produtosData ?? []) as { id_produto: number; descricao: string; preco: number | string; status: string }[];

  const somaItens = itens.reduce((s, i) => s + Number(i.valor_total), 0);
  const totalNota = Number(compra.total_nota);
  const divergente = Math.abs(somaItens - totalNota) > 0.005;
  const aberta = compra.status === "R";

  return (
    <Shell>
      <main className="p-4">
        <div className="mb-4 flex items-center gap-3">
          <Link href="/loja/compras" className="rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro">
            ← Voltar
          </Link>
          <h1 className="text-xl font-semibold text-azul">Compra {compra.id_compra}</h1>
          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${aberta ? "bg-amber-100 text-amber-800" : "bg-green-100 text-green-800"}`}>
            {aberta ? "Rascunho" : "Atualizada"}
          </span>
        </div>

        {sp.erro && <p className="mb-3 rounded bg-red-50 p-2 text-sm text-red-700">{sp.erro}</p>}
        {sp.ok && <p className="mb-3 rounded bg-green-50 p-2 text-sm text-green-800">{sp.ok}</p>}
        {divergente && (
          <p className="mb-3 rounded border border-amber-200 bg-amber-50 p-2 text-sm text-amber-900">
            Atenção: o total da nota ({moeda(totalNota)}) diverge da soma dos itens ({moeda(somaItens)}).
          </p>
        )}

        <section className="rounded border border-gray-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-azul">Cabeçalho</h2>
          <form action={salvarCabecalho} className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
            <input type="hidden" name="id_compra" value={compra.id_compra} />
            <label className="flex flex-col gap-1">
              <span className={rotulo}>Nota fiscal *</span>
              <input name="nota" required defaultValue={compra.nota} className={campo} />
            </label>
            <label className="flex flex-col gap-1">
              <span className={rotulo}>Fornecedor *</span>
              <select name="id_fornecedor" required defaultValue={compra.id_fornecedor} className={campo}>
                {fornecedores.map((f) => (
                  <option key={f.idfornecedor} value={f.idfornecedor}>{f.nome}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className={rotulo}>Data *</span>
              <input name="data" type="date" required defaultValue={compra.data?.slice(0, 10)} className={campo} />
            </label>
            <label className="flex flex-col gap-1">
              <span className={rotulo}>Total da nota</span>
              <input name="total_nota" type="number" min={0} step="0.01" defaultValue={Number(compra.total_nota)} className={campo} />
            </label>
            <div className="flex items-end">
              <button className={btnSec}>Salvar cabeçalho</button>
            </div>
          </form>
        </section>

        <section className="mt-4 rounded border border-gray-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-azul">Itens da nota</h2>

          <form action={adicionarItem} className="mt-3 flex flex-wrap items-end gap-2 rounded border border-dashed border-gray-300 bg-gray-50 p-3">
            <input type="hidden" name="id_compra" value={compra.id_compra} />
            <label className="flex min-w-60 flex-col gap-1">
              <span className={rotulo}>Produto</span>
              <select name="id_produto" required defaultValue="" className={campo}>
                <option value="" disabled>Selecione</option>
                {produtos.map((p) => (
                  <option key={p.id_produto} value={p.id_produto}>
                    {p.descricao}{p.status !== "A" ? " (inativo)" : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className={rotulo}>Quantidade</span>
              <input name="quantidade" type="number" min={1} step={1} defaultValue={1} className={`${campo} w-24`} />
            </label>
            <label className="flex flex-col gap-1">
              <span className={rotulo}>Valor unitário</span>
              <input name="valor_unitario" type="number" min={0} step="0.01" defaultValue="0" className={`${campo} w-32`} />
            </label>
            <button className={btn}>Adicionar item</button>
          </form>

          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-left text-gray-700">
                <tr>
                  <th className="px-3 py-2">Produto</th>
                  <th className="px-3 py-2">Quantidade</th>
                  <th className="px-3 py-2">Valor unitário</th>
                  <th className="px-3 py-2">Valor total</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {itens.map((i) => {
                  const prod = Array.isArray(i.produto) ? i.produto[0]?.descricao : i.produto?.descricao;
                  return (
                    <tr key={i.id_compra_item} className="border-t">
                      <td className="px-3 py-2 font-medium text-gray-900">{prod ?? `Produto ${i.id_produto}`}</td>
                      <td className="px-3 py-2">{i.quantidade}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{moeda(i.valor_unitario)}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{moeda(i.valor_total)}</td>
                      <td className="px-3 py-2">
                        <form action={excluirItem}>
                          <input type="hidden" name="id_compra" value={compra.id_compra} />
                          <input type="hidden" name="id_compra_item" value={i.id_compra_item} />
                          <button className="rounded px-2 py-1 text-xs text-red-700 hover:bg-red-50">Excluir</button>
                        </form>
                      </td>
                    </tr>
                  );
                })}
                {!itens.length && (
                  <tr><td className="px-3 py-4 text-gray-500" colSpan={5}>Nenhum item nesta compra.</td></tr>
                )}
              </tbody>
              <tfoot>
                <tr className="border-t bg-gray-50">
                  <td className="px-3 py-2 font-medium" colSpan={3}>Soma dos itens</td>
                  <td className="px-3 py-2 font-medium whitespace-nowrap">{moeda(somaItens)}</td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        <section className="mt-4 flex flex-wrap items-center gap-2 rounded border border-gray-200 bg-white p-4">
          {aberta ? (
            <form action={atualizarCompra}>
              <input type="hidden" name="id_compra" value={compra.id_compra} />
              <button className={btn}>Atualizar compra (somar estoque)</button>
            </form>
          ) : eu.dirigente ? (
            <form action={reabrirCompra}>
              <input type="hidden" name="id_compra" value={compra.id_compra} />
              <button className={btnSec}>Reabrir compra (recompor estoque)</button>
            </form>
          ) : null}

          {eu.dirigente && (
            <details className="relative">
              <summary className="cursor-pointer list-none rounded border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 [&::-webkit-details-marker]:hidden">
                Excluir compra
              </summary>
              <div className="absolute left-0 z-10 mt-1 w-64 rounded border border-gray-200 bg-white p-3 text-xs text-gray-700 shadow-lg">
                <p>Excluir a compra <strong>{compra.id_compra}</strong>? O estoque será recomposto se ela estiver atualizada.</p>
                <form action={excluirCompra} className="mt-2">
                  <input type="hidden" name="id_compra" value={compra.id_compra} />
                  <button className="rounded bg-red-600 px-2 py-1 font-medium text-white hover:bg-red-700">Confirmar exclusão</button>
                </form>
              </div>
            </details>
          )}
          {!eu.dirigente && !aberta && <span className="text-xs text-gray-600">Compra atualizada. Somente dirigente pode reabrir ou excluir.</span>}
        </section>
      </main>
    </Shell>
  );
}
