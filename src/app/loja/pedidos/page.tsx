import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { Shell } from "@/components/Shell";
import { FormPedidoLoja, type ItemPedido, type ProdutoOpcao } from "@/components/FormPedidoLoja";
import { salvarPedido } from "./actions";
import { botaoCompacto, IconeLimpar } from "@/components/Botoes";

export const instant = false;

export default async function PedidosPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erro?: string; editar?: string }>;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("loja_pedidos")) redirect("/");

  const sp = await searchParams;
  const editarId = Number(sp.editar ?? 0);

  const { data: produtosData } = await supabase
    .from("produto")
    .select("id_produto, descricao, preco, quant_estoque, status, tem_imagem, categoria:id_categoria(descricao)")
    .order("descricao");
  const produtos: ProdutoOpcao[] = ((produtosData ?? []) as {
    id_produto: number; descricao: string; preco: number | string; quant_estoque: number;
    status: string; tem_imagem: boolean; categoria: { descricao: string } | { descricao: string }[] | null;
  }[])
    .filter((p) => p.status === "A")
    .map((p) => ({
    id: p.id_produto,
    descricao: p.descricao,
    categoria: (Array.isArray(p.categoria) ? p.categoria[0]?.descricao : p.categoria?.descricao) ?? "—",
    preco: Number(p.preco),
    quant_estoque: p.quant_estoque,
    status: p.status,
    tem_imagem: !!p.tem_imagem,
  }));

  const { data: secoesData } = await supabase
    .from("secao")
    .select("idsecao, nome, idramo, ramo:idramo(nome)")
    .order("nome");
  const secoes = ((secoesData ?? []) as Array<{ idsecao: number; nome: string; idramo: number; ramo: { nome: string } | { nome: string }[] | null }>).map((s) => ({
    id: s.idsecao,
    rotulo: s.nome,
    ramo: Array.isArray(s.ramo) ? (s.ramo[0]?.nome ?? "") : (s.ramo?.nome ?? ""),
  }));

  let itensIniciais: ItemPedido[] = [];
  let pedidoEditando: { id_pedido: number; status: string; id_secao: number | null } | null = null;
  if (Number.isInteger(editarId) && editarId > 0) {
    const { data: pedido } = await supabase
      .from("pedido_cab")
      .select("id_pedido, status, id_secao")
      .eq("id_pedido", editarId)
      .maybeSingle();
    if (pedido && pedido.status === "A") {
      pedidoEditando = pedido as { id_pedido: number; status: string; id_secao: number | null };
      const { data: itens } = await supabase
        .from("pedido_item")
        .select("id_produto, quant_sol, quant_atend, quant_cancela")
        .eq("id_pedido", editarId)
        .order("id_pedido_item");
      itensIniciais = (itens ?? []) as ItemPedido[];
    }
  }

  return (
    <Shell>
      <main className="p-4">
        <h1 className="text-xl font-semibold text-azul">Pedidos (Loja)</h1>
        <p className="mt-1 text-sm text-gray-600">
          Monte o pedido de materiais do seu ramo. A quantidade pode ser maior que o estoque disponível.
        </p>

        {sp.erro && <p className="mt-3 rounded bg-red-50 p-2 text-sm text-red-700">{sp.erro}</p>}
        {sp.ok && <p className="mt-3 rounded bg-green-50 p-2 text-sm text-green-800">{sp.ok}</p>}

        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          {pedidoEditando && (
            <Link href="/loja/pedidos" className={botaoCompacto}>
              <IconeLimpar />
              Cancelar edição
            </Link>
          )}
        </div>

        <div className="mt-4 rounded-lg border border-azul/20 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-semibold text-azul">
            {pedidoEditando ? `Editar pedido ${pedidoEditando.id_pedido}` : "Novo pedido"}
          </h2>
          {editarId > 0 && !pedidoEditando && (
            <p className="mt-2 rounded bg-amber-50 p-2 text-sm text-amber-900">
              O pedido informado não existe ou não está aberto para edição.
            </p>
          )}
          {(editarId === 0 || pedidoEditando) && (
            <FormPedidoLoja
              action={salvarPedido}
              produtos={produtos}
              secoes={secoes}
              podeEscolherSecao={eu.dirigente && !pedidoEditando}
              idSecaoPadrao={pedidoEditando?.id_secao ?? eu.idsecao}
              itensIniciais={itensIniciais}
              pedidoId={pedidoEditando?.id_pedido}
            />
          )}
        </div>
      </main>
    </Shell>
  );
}
