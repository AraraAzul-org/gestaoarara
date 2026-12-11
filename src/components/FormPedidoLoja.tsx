"use client";

import { useState } from "react";

export type ProdutoOpcao = {
  id: number;
  descricao: string;
  preco: number;
  quant_estoque: number;
  status: string;
};

export type ItemPedido = {
  id_produto: number;
  quant_sol: number;
  quant_atend: number;
  quant_cancela: number;
};

const campo = "rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm";
const btn = "rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro";
const btnSec = "rounded border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50";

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
  const [novoProduto, setNovoProduto] = useState("");
  const [novaQtd, setNovaQtd] = useState("1");
  const [idsecao, setIdsecao] = useState(String(idSecaoPadrao ?? secoes[0]?.id ?? ""));

  const info = new Map(produtos.map((p) => [p.id, p]));
  const disponiveis = produtos.filter((p) => p.status === "A" && !itens.some((i) => i.id_produto === p.id));

  function adicionar() {
    const id = Number(novoProduto);
    const q = Number(novaQtd);
    if (!id || !Number.isInteger(q) || q <= 0) {
      window.alert("Escolha o produto e uma quantidade inteira maior que zero.");
      return;
    }
    setItens((prev) => [...prev, { id_produto: id, quant_sol: q, quant_atend: 0, quant_cancela: 0 }]);
    setNovoProduto("");
    setNovaQtd("1");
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
          <button disabled={!itens.length} className={`${btn} disabled:cursor-not-allowed disabled:opacity-50`}>
            {pedidoId ? "Salvar pedido" : "Criar pedido"}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-2 rounded border border-dashed border-gray-300 bg-gray-50 p-3">
        <label className="flex min-w-60 flex-col gap-1 text-sm">
          <span className="text-[11px] font-medium uppercase tracking-wide text-gray-600">Produto</span>
          <select value={novoProduto} onChange={(e) => setNovoProduto(e.target.value)} className={campo}>
            <option value="">Selecione...</option>
            {disponiveis.map((p) => (
              <option key={p.id} value={p.id}>
                {p.descricao} (estoque: {p.quant_estoque})
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-[11px] font-medium uppercase tracking-wide text-gray-600">Quantidade</span>
          <input type="number" min={1} step={1} value={novaQtd} onChange={(e) => setNovaQtd(e.target.value)} className={`${campo} w-24`} />
        </label>
        <button type="button" onClick={adicionar} className={btnSec}>Adicionar item</button>
      </div>

      <div className="overflow-x-auto rounded border border-gray-200">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-700">
            <tr>
              <th className="px-3 py-2">Produto</th>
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
                      className="rounded px-2 py-1 text-xs text-red-700 hover:bg-red-50"
                    >
                      Remover
                    </button>
                  </td>
                </tr>
              );
            })}
            {!itens.length && (
              <tr>
                <td className="px-3 py-4 text-gray-500" colSpan={5}>Nenhum item no pedido.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </form>
  );
}
