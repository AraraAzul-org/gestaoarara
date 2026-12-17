import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { Shell } from "@/components/Shell";
import { acaoItem } from "../actions";
import { botao, botaoCompacto, botaoIcone, IconeSalvar, IconeEditar, IconeExcluir, IconeVoltar, IconeBuscar, IconeLimpar, IconeImportar, IconeVisualizar, IconeAdicionar, IconeAbrir, IconeConfirmar, IconeEnviar, IconeChamada } from "@/components/Botoes";

export const instant = false;

const moeda = (v: number | string) => Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const campo = "rounded border border-gray-300 bg-white px-2 py-1 text-sm";

type ItemRow = {
  id_pedido_item: number;
  id_produto: number;
  quant_sol: number;
  quant_atend: number;
  quant_cancela: number;
  valor: number | string;
  produto: { descricao: string } | { descricao: string }[] | null;
};

const nomeProduto = (p: ItemRow["produto"]) => (Array.isArray(p) ? p[0]?.descricao : p?.descricao) ?? "—";

export default async function ConsultaPedidoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; erro?: string }>;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("loja_consulta") && !eu.acessos.has("loja_pedidos")) redirect("/");

  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const sp = await searchParams;

  const { data: pedido } = await supabase
    .from("pedido_cab")
    .select("id_pedido, data, status, valor_total, usuario:id_usuario(nome), ramo:id_ramo(nome), secao:id_secao(nome)")
    .eq("id_pedido", id)
    .maybeSingle();
  if (!pedido) notFound();

  const { data: itensData } = await supabase
    .from("pedido_item")
    .select("id_pedido_item, id_produto, quant_sol, quant_atend, quant_cancela, valor, produto:id_produto(descricao)")
    .eq("id_pedido", id)
    .order("id_pedido_item");
  const itens = (itensData ?? []) as ItemRow[];

  const p = pedido as unknown as {
    id_pedido: number; data: string; status: string; valor_total: number | string;
    usuario: { nome: string } | { nome: string }[] | null;
    ramo: { nome: string } | { nome: string }[] | null;
    secao: { nome: string } | { nome: string }[] | null;
  };
  const primeiro = (v: { nome: string } | { nome: string }[] | null) => (Array.isArray(v) ? v[0]?.nome : v?.nome) ?? "—";

  return (
    <Shell>
      <main className="p-4">
        <div className="mb-4 flex items-center gap-3">
          <Link href="/loja/consulta" className={botaoCompacto}>
            ← Voltar
          </Link>
          <h1 className="text-xl font-semibold text-azul">Pedido {p.id_pedido}</h1>
        </div>

        {sp.erro && <p className="mb-3 rounded bg-red-50 p-2 text-sm text-red-700">{sp.erro}</p>}
        {sp.ok && <p className="mb-3 rounded bg-green-50 p-2 text-sm text-green-800">{sp.ok}</p>}

        <div className="rounded border border-gray-200 bg-white p-4 text-sm text-gray-700">
          <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
            <p><span className="font-medium text-gray-900">Data:</span> {new Date(p.data + "T00:00:00").toLocaleDateString("pt-BR")}</p>
            <p><span className="font-medium text-gray-900">Solicitante:</span> {primeiro(p.usuario)}</p>
            <p><span className="font-medium text-gray-900">Ramo:</span> {primeiro(p.ramo)}</p>
            <p><span className="font-medium text-gray-900">Status:</span> {p.status === "A" ? "Aberto" : "Encerrado"}</p>
            <p><span className="font-medium text-gray-900">Seção:</span> {primeiro(p.secao)}</p>
            <p><span className="font-medium text-gray-900">Valor entregue:</span> {moeda(p.valor_total)}</p>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto rounded border border-gray-200 bg-white">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-700">
              <tr>
                <th className="px-3 py-2">Produto</th>
                <th className="px-3 py-2">Solicitado</th>
                <th className="px-3 py-2">Atendido</th>
                <th className="px-3 py-2">Cancelado</th>
                <th className="px-3 py-2">Pendente</th>
                <th className="px-3 py-2">Valor unit.</th>
                {eu.dirigente && p.status === "A" && <th className="px-3 py-2">Ações (dirigente)</th>}
              </tr>
            </thead>
            <tbody>
              {itens.map((i) => {
                const pendente = i.quant_sol - i.quant_atend - i.quant_cancela;
                return (
                  <tr key={i.id_pedido_item} className="border-t align-top">
                    <td className="px-3 py-2 font-medium text-gray-900">{nomeProduto(i.produto)}</td>
                    <td className="px-3 py-2">{i.quant_sol}</td>
                    <td className="px-3 py-2">{i.quant_atend}</td>
                    <td className="px-3 py-2">{i.quant_cancela}</td>
                    <td className="px-3 py-2 font-medium">{pendente}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{moeda(i.valor)}</td>
                    {eu.dirigente && p.status === "A" && (
                      <td className="px-3 py-2">
                        {(() => {
                          const finalizado = pendente === 0;
                          return (
                            <form action={acaoItem} className="flex flex-wrap items-center gap-1.5">
                              <input type="hidden" name="id_pedido" value={p.id_pedido} />
                              <input type="hidden" name="id_item" value={i.id_pedido_item} />
                              <input
                                name="quantidade"
                                type="number"
                                min={1}
                                max={Math.max(pendente, i.quant_atend)}
                                defaultValue={pendente > 0 ? pendente : i.quant_atend}
                                disabled={finalizado}
                                className={`${campo} w-20 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500`}
                              />
                              <button name="acao" value="atender" disabled={finalizado} className="rounded bg-azul px-2 py-1 text-xs font-medium text-white hover:bg-azul-escuro disabled:cursor-not-allowed disabled:opacity-40">Atender</button>
                              <button name="acao" value="cancelar" disabled={finalizado} className={botaoCompacto}><IconeLimpar />Cancelar</button>
                              <button name="acao" value="estornar" disabled={finalizado || i.quant_atend === 0} className="rounded border border-amber-300 px-2 py-1 text-xs text-amber-800 hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-40">Estornar</button>
                              {finalizado && <span className="text-xs font-semibold text-green-700">✓ Item finalizado</span>}
                            </form>
                          );
                        })()}
                      </td>
                    )}
                  </tr>
                );
              })}
              {!itens.length && (
                <tr><td className="px-3 py-4 text-gray-500" colSpan={7}>Nenhum item neste pedido.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </Shell>
  );
}
