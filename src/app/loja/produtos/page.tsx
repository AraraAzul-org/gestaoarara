import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { Shell } from "@/components/Shell";
import { desativarProduto, salvarProduto } from "./actions";
import { botao, botaoCompacto, botaoIcone, IconeSalvar, IconeEditar, IconeExcluir, IconeVoltar, IconeBuscar, IconeLimpar, IconeImportar, IconeVisualizar, IconeAdicionar, IconeAbrir, IconeConfirmar, IconeEnviar, IconeChamada } from "@/components/Botoes";

export const instant = false;

const campo =
  "w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:border-azul focus:outline-none focus:ring-2 focus:ring-azul/20";
const rotulo = "text-[11px] font-medium uppercase tracking-wide text-gray-600";


type Categoria = { id_categoria: string; descricao: string };
type Produto = {
  id_produto: number;
  descricao: string;
  id_categoria: string;
  quant_estoque: number;
  preco: number | string;
  status: string;
  tem_imagem: boolean;
  categoria: { descricao: string } | { descricao: string }[] | null;
};

const nomeCategoria = (c: Produto["categoria"]) => (Array.isArray(c) ? c[0]?.descricao : c?.descricao) ?? "—";
const moeda = (v: number | string) => Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default async function ProdutosPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erro?: string; editar?: string }>;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("loja_produtos")) redirect("/");

  const sp = await searchParams;
  const editarId = Number(sp.editar ?? 0);

  const [{ data: categoriasData }, { data: produtosData }] = await Promise.all([
    supabase.from("categoria").select("id_categoria, descricao").order("descricao"),
    // A imagem (binário) não é carregada na listagem: só tem_imagem.
    supabase
      .from("produto")
      .select("id_produto, descricao, id_categoria, quant_estoque, preco, status, tem_imagem, categoria:id_categoria(descricao)")
      .order("descricao"),
  ]);

  const categorias = (categoriasData ?? []) as Categoria[];
  const produtos = (produtosData ?? []) as Produto[];
  const editando = editarId > 0 ? produtos.find((p) => p.id_produto === editarId) : undefined;

  return (
    <Shell>
      <main className="p-4">
        <h1 className="text-xl font-semibold text-azul">Produtos (Loja)</h1>
        <p className="mt-1 text-sm text-gray-600">
          Estoque só muda por compra, atendimento ou estorno — nunca pela edição do cadastro.
        </p>

        {sp.erro && <p className="mt-3 rounded bg-red-50 p-2 text-sm text-red-700">{sp.erro}</p>}
        {sp.ok && <p className="mt-3 rounded bg-green-50 p-2 text-sm text-green-800">{sp.ok}</p>}

        <details className="mt-4 rounded-lg border border-azul/20 bg-white shadow-sm" open={!!editando}>
          <summary className="cursor-pointer list-none px-4 py-3 text-sm font-semibold text-azul [&::-webkit-details-marker]:hidden">
            {editando ? `Editar produto #${editando.id_produto}` : "Novo produto"}
          </summary>
          <div className="border-t border-gray-200 px-4 pb-4">
            {editando && (
              <p className="mt-3 text-xs text-gray-600">
                Editando <strong>{editando.descricao}</strong>.{" "}
                <Link href="/loja/produtos" className="text-azul underline">Cancelar edição</Link>
              </p>
            )}
            <form key={editando?.id_produto ?? "novo"} action={salvarProduto} className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {editando ? <input type="hidden" name="id" value={editando.id_produto} /> : null}
              <label className="flex flex-col gap-1 md:col-span-2">
                <span className={rotulo}>Descrição *</span>
                <input name="descricao" required defaultValue={editando?.descricao ?? ""} className={campo} />
              </label>
              <label className="flex flex-col gap-1">
                <span className={rotulo}>Categoria *</span>
                <select name="id_categoria" required defaultValue={editando?.id_categoria ?? ""} className={campo}>
                  <option value="" disabled>Selecione</option>
                  {categorias.map((c) => (
                    <option key={c.id_categoria} value={c.id_categoria}>{c.descricao}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className={rotulo}>Preço de venda (R$)</span>
                <input
                  name="preco"
                  type="number"
                  min={0}
                  step="0.01"
                  inputMode="decimal"
                  defaultValue={editando ? Number(editando.preco) : "0"}
                  className={campo}
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className={rotulo}>Status</span>
                <select name="status" defaultValue={editando?.status ?? "A"} className={campo}>
                  <option value="A">Ativo</option>
                  <option value="I">Inativo</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className={rotulo}>Estoque atual (somente leitura)</span>
                <input value={editando?.quant_estoque ?? 0} readOnly tabIndex={-1} className={`${campo} cursor-default bg-gray-50 text-gray-700`} />
              </label>
              <label className="flex flex-col gap-1 md:col-span-2">
                <span className={rotulo}>Imagem (JPG ou PNG, opcional)</span>
                <input type="file" name="imagem" accept="image/jpeg,image/png" className={campo} />
                <span className="text-xs text-gray-500">Recomendado: imagem quadrada (aprox. 5 cm), até 1 MB.</span>
              </label>
              {editando?.tem_imagem && (
                <div className="flex flex-col gap-2">
                  <span className={rotulo}>Imagem atual</span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/loja/produto/${editando.id_produto}/imagem`}
                    alt="Imagem do produto"
                    className="h-24 w-24 rounded border border-gray-200 bg-white object-contain p-1"
                  />
                  <label className="flex items-center gap-2 text-xs text-gray-700">
                    <input type="checkbox" name="remover_imagem" className="h-4 w-4 accent-azul" />
                    Remover imagem
                  </label>
                </div>
              )}
              <div className="md:col-span-2 xl:col-span-3">
                <button className={botao}><IconeSalvar />Salvar produto</button>
              </div>
            </form>
          </div>
        </details>

        <p className="mt-6 text-xs text-gray-600">{produtos.length} produto(s).</p>
        <div className="mt-2 overflow-x-auto rounded border border-gray-200 bg-white">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-700">
              <tr>
                <th className="px-3 py-2">Imagem</th>
                <th className="px-3 py-2">Produto</th>
                <th className="px-3 py-2">Categoria</th>
                <th className="px-3 py-2">Preço</th>
                <th className="px-3 py-2">Estoque</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Ações</th>
              </tr>
            </thead>
            <tbody>
              {produtos.map((p) => (
                <tr key={p.id_produto} className="border-t align-middle">
                  <td className="px-3 py-2">
                    {p.tem_imagem ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={`/api/loja/produto/${p.id_produto}/imagem`}
                        alt=""
                        loading="lazy"
                        className="h-10 w-10 rounded border border-gray-200 bg-white object-contain p-0.5"
                      />
                    ) : (
                      <span className="text-xs text-gray-400">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2 font-medium text-gray-900">{p.descricao}</td>
                  <td className="px-3 py-2">{nomeCategoria(p.categoria)}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{moeda(p.preco)}</td>
                  <td className="px-3 py-2">{p.quant_estoque}</td>
                  <td className="px-3 py-2">{p.status === "A" ? "Ativo" : "Inativo"}</td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-1.5">
                      <Link
                        href={`/loja/produtos?editar=${p.id_produto}`}
                        className={botaoIcone}
                        title="Editar"
                        aria-label={`Editar ${p.descricao}`}
                      >
                        <IconeEditar className="icone-acao" />
                      </Link>
                      {p.status === "A" && Number(p.quant_estoque) === 0 && (
                        <details className="relative">
                          <summary className={botaoIcone} title="Desativar" aria-label={`Desativar ${p.descricao}`}>
                            <IconeExcluir className="icone-acao" />
                          </summary>
                          <div className="absolute right-0 z-10 mt-1 w-60 rounded border border-gray-200 bg-white p-3 text-xs text-gray-700 shadow-lg">
                            <p>Desativar <strong>{p.descricao}</strong>? O produto n?o aparecer? para novos pedidos.</p>
                            <form action={desativarProduto} className="mt-2">
                              <input type="hidden" name="id" value={p.id_produto} />
                              <button className={botaoCompacto}><IconeExcluir />Desativar</button>
                            </form>
                          </div>
                        </details>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {!produtos.length && (
                <tr>
                  <td className="px-3 py-4 text-gray-500" colSpan={7}>Nenhum produto cadastrado.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </Shell>
  );
}
