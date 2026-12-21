"use client";

import { useState } from "react";
import { botao, botaoCompacto, botaoIcone, IconeSalvar, IconeEditar, IconeExcluir, IconeVoltar, IconeBuscar, IconeLimpar, IconeImportar, IconeVisualizar, IconeAdicionar, IconeAbrir, IconeConfirmar, IconeEnviar, IconeChamada } from "@/components/Botoes";

export type ProdutoOpcao = {
  id: number;
  descricao: string;
  categoria: string;
  preco: number;
  quant_estoque: number;
  status: string;
  tem_imagem: boolean;
};

export type ItemPedido = {
  id_produto: number;
  quant_sol: number;
  quant_atend: number;
  quant_cancela: number;
};

const campo = "rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm";
const moeda = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const semAcento = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function FormPedidoLoja({
  action,
  produtos,
  secoes,
  podeEscolherSecao,
  idSecaoPadrao,
  itensIniciais = [],
  pedidoId,
}: {
  action: (formData: FormData) => void | Promise<void>;
  produtos: ProdutoOpcao[];
  secoes: { id: number; rotulo: string; ramo: string }[];
  podeEscolherSecao: boolean;
  idSecaoPadrao?: number | null;
  itensIniciais?: ItemPedido[];
  pedidoId?: number;
}) {
  const [itens, setItens] = useState<ItemPedido[]>(itensIniciais);
  const [busca, setBusca] = useState("");
  const [quantidades, setQuantidades] = useState<Record<number, number>>({});
  const [idsecao, setIdsecao] = useState(String(idSecaoPadrao ?? secoes[0]?.id ?? ""));

  const info = new Map(produtos.map((p) => [p.id, p]));

  // Busca por palavras no nome do produto e na categoria (sem acento).
  // Só lista produtos quando o usuário digitar uma pesquisa.
  const termos = semAcento(busca.trim()).split(/\s+/).filter(Boolean);
  const encontrados =
    termos.length === 0
      ? []
      : produtos
          .filter((p) => p.status === "A" && !itens.some((i) => i.id_produto === p.id))
          .filter((p) => {
            const alvo = semAcento(`${p.categoria} ${p.descricao}`);
            return termos.every((t) => alvo.includes(t));
          });
  const resultados = encontrados.slice(0, 50);

  function adicionar(id: number) {
    const q = Math.trunc(quantidades[id] ?? 1);
    if (!Number.isInteger(q) || q <= 0) {
      window.alert("Informe uma quantidade inteira maior que zero.");
      return;
    }
    setItens((prev) => [...prev, { id_produto: id, quant_sol: q, quant_atend: 0, quant_cancela: 0 }]);
    setQuantidades((prev) => {
      const copia = { ...prev };
      delete copia[id];
      return copia;
    });
  }

  function remover(id: number) {
    const item = itens.find((i) => i.id_produto === id);
    if (item && item.quant_atend > 0) {
      window.alert("Item com entrega registrada não pode ser removido.");
      return;
    }
    setItens((prev) => prev.filter((i) => i.id_produto !== id));
  }

  function mudarQtd(id: number, valor: string) {
    setItens((prev) => prev.map((i) => (i.id_produto === id ? { ...i, quant_sol: Number(valor) } : i)));
  }

  return (
    <form action={action} className="mt-3 space-y-4">
      {pedidoId ? <input type="hidden" name="id_pedido" value={pedidoId} /> : null}

      <div className="flex flex-wrap items-end gap-2 rounded border border-gray-200 bg-white p-3">
        <label className="flex min-w-64 flex-col gap-1 text-sm">
          <span className="text-[11px] font-medium uppercase tracking-wide text-gray-600">Seção do pedido</span>
          {podeEscolherSecao ? (
            <select name="id_secao" value={idsecao} onChange={(e) => setIdsecao(e.target.value)} className={campo}>
              <option value="">—</option>
              {secoes.map((s) => (
                <option key={s.id} value={s.id}>{s.rotulo} ({s.ramo})</option>
              ))}
            </select>
          ) : (
            <input
              value={secoes.find((s) => String(s.id) === idsecao)?.rotulo ?? "—"}
              readOnly
              tabIndex={-1}
              aria-readonly="true"
              className={`${campo} cursor-default bg-gray-50 text-gray-700`}
            />
          )}
        </label>
        <div className="ml-auto">
          <button disabled={!itens.length} className={`${botao} disabled:cursor-not-allowed disabled:opacity-50`}>
            <IconeSalvar />
            {pedidoId ? "Salvar pedido" : "Criar pedido"}
          </button>
        </div>
      </div>

      {/* Pesquisa de produtos por nome e categoria */}
      <div className="rounded border border-gray-200 bg-white p-3">
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex min-w-64 flex-1 flex-col gap-1 text-sm">
            <span className="text-[11px] font-medium uppercase tracking-wide text-gray-600">Pesquisar produto</span>
            <input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Ex.: certificado atividade"
              autoComplete="off"
              className={campo}
            />
          </label>
          {busca && (
            <button type="button" onClick={() => setBusca("")} className={botaoCompacto}>
              <IconeLimpar />
              Limpar
            </button>
          )}
        </div>
        <p className="mt-1 text-xs text-gray-600">
          A busca encontra palavras no <strong>nome do produto</strong> e na <strong>categoria</strong>, ignorando
          acentos. Digite para listar os produtos. A categoria aparece em cada linha para diferenciar produtos com o mesmo nome.
        </p>

        <div className="mt-3 overflow-hidden rounded border border-gray-200">
          {/* Mobile: 2 linhas por produto, sem rolagem lateral */}
          <div className="md:hidden">
            {resultados.map((p) => (
              <div key={p.id} className="border-t p-3 first:border-t-0">
                <div className="flex items-start gap-3">
                  {p.tem_imagem ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`/api/loja/produto/${p.id}/imagem`}
                      alt=""
                      loading="lazy"
                      className="h-11 w-11 shrink-0 rounded border border-gray-200 bg-white object-contain p-0.5"
                    />
                  ) : (
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded border border-gray-200 bg-gray-50 text-[10px] text-gray-400">
                      sem foto
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-gray-900">{p.descricao}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-600">
                      <span className="inline-block rounded-full bg-[#EEF2FF] px-2 py-0.5 font-medium text-azul">
                        {p.categoria}
                      </span>
                      <span className="font-semibold text-gray-900">{moeda(p.preco)}</span>
                      <span>Estoque: {p.quant_estoque}</span>
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-end gap-2">
                  <label className="flex items-center gap-2 text-xs text-gray-600">
                    <span>Qtd.</span>
                    <input
                      type="number"
                      min={1}
                      step={1}
                      value={quantidades[p.id] ?? 1}
                      onChange={(e) =>
                        setQuantidades((prev) => ({ ...prev, [p.id]: Number(e.target.value) }))
                      }
                      className={`${campo} w-20`}
                    />
                  </label>
                  <button type="button" onClick={() => adicionar(p.id)} className={botaoCompacto}>
                    <IconeAdicionar />
                    Adicionar
                  </button>
                </div>
              </div>
            ))}
            {!resultados.length && (
              <p className="px-3 py-4 text-sm text-gray-500">
                {termos.length === 0
                  ? "Digite na pesquisa para listar produtos."
                  : `Nenhum produto encontrado para “${busca}”.`}
              </p>
            )}
          </div>

          {/* Desktop: tabela */}
          <div className="hidden overflow-x-auto md:block">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-left text-gray-700">
                <tr>
                  <th className="px-3 py-2">Imagem</th>
                  <th className="px-3 py-2">Produto</th>
                  <th className="px-3 py-2">Categoria</th>
                  <th className="px-3 py-2">Preço</th>
                  <th className="px-3 py-2">Estoque</th>
                  <th className="px-3 py-2">Qtd.</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {resultados.map((p) => (
                  <tr key={p.id} className="border-t align-middle">
                    <td className="px-3 py-2">
                      {p.tem_imagem ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={`/api/loja/produto/${p.id}/imagem`}
                          alt=""
                          loading="lazy"
                          className="h-9 w-9 rounded border border-gray-200 bg-white object-contain p-0.5"
                        />
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2 font-medium text-gray-900">{p.descricao}</td>
                    <td className="px-3 py-2">
                      <span className="inline-block rounded-full bg-[#EEF2FF] px-2 py-0.5 text-xs font-medium text-azul">
                        {p.categoria}
                      </span>
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">{moeda(p.preco)}</td>
                    <td className="px-3 py-2">{p.quant_estoque}</td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        min={1}
                        step={1}
                        value={quantidades[p.id] ?? 1}
                        onChange={(e) =>
                          setQuantidades((prev) => ({ ...prev, [p.id]: Number(e.target.value) }))
                        }
                        className={`${campo} w-20`}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <button type="button" onClick={() => adicionar(p.id)} className={botaoCompacto}>
                        <IconeAdicionar />
                        Adicionar
                      </button>
                    </td>
                  </tr>
                ))}
                {!resultados.length && (
                  <tr>
                    <td className="px-3 py-4 text-gray-500" colSpan={7}>
                      {termos.length === 0
                        ? "Digite na pesquisa para listar produtos."
                        : `Nenhum produto encontrado para “${busca}”.`}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        <p className="mt-1 text-xs text-gray-600">
          {termos.length === 0
            ? "Nenhum produto listado. Informe um termo de pesquisa."
            : `${encontrados.length} produto(s) encontrado(s)${
                encontrados.length > resultados.length
                  ? ` — mostrando os ${resultados.length} primeiros; refine a busca.`
                  : "."
              }`}
        </p>
      </div>

      {/* Itens adicionados ao pedido */}
      <div className="overflow-x-auto rounded border border-gray-200 bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-700">
            <tr>
              <th className="px-3 py-2">Produto</th>
              <th className="px-3 py-2">Categoria</th>
              <th className="px-3 py-2">Estoque atual</th>
              <th className="px-3 py-2">Quantidade solicitada</th>
              <th className="px-3 py-2">Atendido / cancelado</th>
              <th className="px-3 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {itens.map((i) => {
              const p = info.get(i.id_produto);
              const minimo = Math.max(1, i.quant_atend + i.quant_cancela);
              return (
                <tr key={i.id_produto} className="border-t align-middle">
                  <td className="px-3 py-2 font-medium text-gray-900">
                    {p?.descricao ?? `Produto ${i.id_produto}`}
                    {p && p.status !== "A" ? <span className="ml-1 text-xs text-amber-700">(inativo)</span> : null}
                  </td>
                  <td className="px-3 py-2">
                    <span className="inline-block rounded-full bg-[#EEF2FF] px-2 py-0.5 text-xs font-medium text-azul">
                      {p?.categoria ?? "—"}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-gray-600">{p ? p.quant_estoque : "—"}</td>
                  <td className="px-3 py-2">
                    <input type="hidden" name="item_produto" value={i.id_produto} />
                    <input
                      name="item_quantidade"
                      type="number"
                      min={minimo}
                      step={1}
                      value={i.quant_sol}
                      onChange={(e) => mudarQtd(i.id_produto, e.target.value)}
                      className={`${campo} w-24`}
                    />
                  </td>
                  <td className="px-3 py-2 text-gray-600">
                    {i.quant_atend} atendido(s) · {i.quant_cancela} cancelado(s)
                  </td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      onClick={() => remover(i.id_produto)}
                      className={botaoIcone}
                      title="Remover item"
                      aria-label="Remover item"
                    >
                      <IconeExcluir className="icone-acao" />
                    </button>
                  </td>
                </tr>
              );
            })}
            {!itens.length && (
              <tr>
                <td className="px-3 py-4 text-gray-500" colSpan={6}>Nenhum item no pedido.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </form>
  );
}
