import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { Shell } from "@/components/Shell";

export const instant = false;

const CORES = [
  "bg-sky-500",
  "bg-amber-500",
  "bg-emerald-600",
  "bg-indigo-500",
  "bg-rose-500",
  "bg-gray-400",
];

type ProdutoEstoque = {
  id_produto: number;
  descricao: string;
  id_categoria: string;
  quant_estoque: number;
  preco: number | string;
  categoria: { descricao: string } | { descricao: string }[] | null;
};

const moeda = (v: number) => Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const nomeCategoria = (c: ProdutoEstoque["categoria"]) =>
  (Array.isArray(c) ? c[0]?.descricao : c?.descricao) ?? "Sem categoria";

export default async function EstoquePage() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.dirigente) redirect("/sem-acesso");

  const { data: produtosData } = await supabase
    .from("produto")
    .select("id_produto, descricao, id_categoria, quant_estoque, preco, categoria:id_categoria(descricao)")
    .order("descricao");

  const produtos = (produtosData ?? []) as ProdutoEstoque[];

  // Agrupa por categoria: soma quantidade e valor (quant_estoque * preco).
  const porCategoria = new Map<
    string,
    { categoria: string; quantidade: number; valor: number }
  >();
  let totalGeral = 0;
  let quantidadeGeral = 0;
  for (const p of produtos) {
    const cat = nomeCategoria(p.categoria);
    const qtde = Number(p.quant_estoque) || 0;
    const preco = Number(p.preco) || 0;
    const valor = qtde * preco;
    const atual = porCategoria.get(cat) ?? { categoria: cat, quantidade: 0, valor: 0 };
    atual.quantidade += qtde;
    atual.valor += valor;
    porCategoria.set(cat, atual);
    totalGeral += valor;
    quantidadeGeral += qtde;
  }

  const itens = [...porCategoria.values()].sort((a, b) => b.valor - a.valor);

  return (
    <Shell>
      <main className="p-4">
        <h1 className="text-xl font-semibold text-azul">Estoque do Grupo</h1>
        <p className="mt-1 text-sm text-gray-600">
          Gráfico de barras por categoria totalizando o valor do estoque (quantidade × preço de venda).
        </p>

        <div className="mt-4 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-900 mb-3">
            Total geral: {moeda(totalGeral)} ({quantidadeGeral} item(ns) em estoque)
          </h2>
          <div
            role="img"
            aria-label={`Gráfico de barras do estoque por categoria, total de ${moeda(totalGeral)}`}
            className="mt-2 flex items-end justify-around gap-2 sm:gap-6"
          >
            {itens.map((item, indice) => {
              const maior = Math.max(1, ...itens.map((i) => i.valor));
              const alturaMaxima = 160;
              const altura =
                item.valor === 0
                  ? 3
                  : Math.max(8, Math.round((item.valor / maior) * alturaMaxima));
              return (
                <div
                  key={item.categoria}
                  className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1"
                >
                  <span className="text-sm font-semibold text-gray-900">
                    {moeda(item.valor)}
                  </span>
                  <div
                    style={{ height: `${altura}px` }}
                    title={`${item.categoria}: ${moeda(item.valor)} (${item.quantidade} itens)`}
                    className={`w-full max-w-16 rounded-t ${CORES[indice % CORES.length]} ${
                      item.valor === 0 ? "opacity-20" : ""
                    }`}
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex justify-around gap-2 border-t border-gray-200 pt-3 sm:gap-6">
            {itens.map((item) => (
              <div key={item.categoria} className="min-w-0 flex-1 text-center">
                <p className="text-xs font-semibold text-gray-800">{item.categoria}</p>
                <p className="text-[10px] text-gray-500">
                  {moeda(item.valor)} · {item.quantidade} un.
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 overflow-x-auto rounded border border-gray-200 bg-white">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-700">
              <tr>
                <th className="px-3 py-2">Categoria</th>
                <th className="px-3 py-2 text-right">Quantidade</th>
                <th className="px-3 py-2 text-right">Valor do estoque</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {itens.map((item) => (
                <tr key={item.categoria} className="border-t">
                  <td className="px-3 py-2 font-medium text-gray-900">{item.categoria}</td>
                  <td className="px-3 py-2 text-right">{item.quantidade}</td>
                  <td className="px-3 py-2 text-right font-medium">{moeda(item.valor)}</td>
                </tr>
              ))}
              <tr className="border-t bg-gray-50 font-semibold">
                <td className="px-3 py-2">Total geral</td>
                <td className="px-3 py-2 text-right">{quantidadeGeral}</td>
                <td className="px-3 py-2 text-right">{moeda(totalGeral)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {!produtos.length && (
          <p className="mt-6 rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            Nenhum produto cadastrado na loja.
          </p>
        )}
      </main>
    </Shell>
  );
}
