import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { Shell } from "@/components/Shell";
import { botao, botaoCompacto, botaoIcone, IconeSalvar, IconeEditar, IconeExcluir, IconeVoltar, IconeBuscar, IconeLimpar, IconeImportar, IconeVisualizar, IconeAdicionar, IconeAbrir, IconeConfirmar, IconeEnviar, IconeChamada } from "@/components/Botoes";

export const instant = false;

const campo = "rounded border border-gray-300 bg-white p-1.5 text-sm";
const moeda = (v: number | string) => Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

type PedidoLinha = {
  id_pedido: number;
  data: string;
  status: string;
  valor_total: number | string;
  usuario: { nome: string } | { nome: string }[] | null;
  ramo: { nome: string } | { nome: string }[] | null;
};

const nome = (v: PedidoLinha["usuario"]) => (Array.isArray(v) ? v[0]?.nome : v?.nome) ?? "—";

export default async function ConsultaPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; de?: string; ate?: string; ramo?: string }>;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("loja_consulta") && !eu.acessos.has("loja_pedidos")) redirect("/");

  const sp = await searchParams;
  // Por padrão, somente os pedidos em aberto.
  const status = sp.status === "todos" ? "todos" : sp.status === "E" ? "E" : "A";
  const de = (sp.de ?? "").trim();
  const ate = (sp.ate ?? "").trim();
  const ramo = eu.dirigente && sp.ramo ? Number(sp.ramo) : null;

  let consulta = supabase
    .from("pedido_cab")
    .select("id_pedido, data, status, valor_total, usuario:id_usuario(nome), ramo:id_ramo(nome)")
    .order("data", { ascending: false })
    .order("id_pedido", { ascending: false })
    .limit(200);
  if (status !== "todos") consulta = consulta.eq("status", status);
  if (de) consulta = consulta.gte("data", de);
  if (ate) consulta = consulta.lte("data", ate);
  if (ramo) consulta = consulta.eq("id_ramo", ramo);

  const [{ data: pedidosData }, { data: ramosData }] = await Promise.all([
    consulta,
    eu.dirigente ? supabase.from("ramo").select("idramo, nome").order("nome") : Promise.resolve({ data: [] }),
  ]);
  const pedidos = (pedidosData ?? []) as PedidoLinha[];
  const ramos = (ramosData ?? []) as { idramo: number; nome: string }[];

  return (
    <Shell>
      <main className="p-4">
        <h1 className="text-xl font-semibold text-azul">Consulta de pedidos (Loja)</h1>
        <p className="mt-1 text-sm text-gray-600">
          {eu.dirigente
            ? "Você vê os pedidos de todos os ramos."
            : "Você vê os pedidos do seu ramo."}
        </p>

        <form className="mt-4 flex flex-wrap items-end gap-3 rounded border border-gray-200 bg-white p-3">
          <label className="flex flex-col text-sm">Status
            <select name="status" defaultValue={status} className={campo}>
              <option value="A">Aberto</option>
              <option value="E">Encerrado</option>
              <option value="todos">Todos</option>
            </select>
          </label>
          <label className="flex flex-col text-sm">Data — de
            <input type="date" name="de" defaultValue={de} className={campo} />
          </label>
          <label className="flex flex-col text-sm">Data — até
            <input type="date" name="ate" defaultValue={ate} className={campo} />
          </label>
          {eu.dirigente && (
            <label className="flex flex-col text-sm">Ramo
              <select name="ramo" defaultValue={ramo ?? ""} className={campo}>
                <option value="">Todos</option>
                {ramos.map((r) => (
                  <option key={r.idramo} value={r.idramo}>{r.nome}</option>
                ))}
              </select>
            </label>
          )}
          <button className={botaoCompacto}><IconeBuscar />Filtrar</button>
        </form>

        <p className="mt-4 text-xs text-gray-600">{pedidos.length} pedido(s).</p>
        <div className="mt-2 overflow-x-auto rounded border border-gray-200 bg-white">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-700">
              <tr>
                <th className="px-3 py-2">Nº</th>
                <th className="px-3 py-2">Data</th>
                <th className="px-3 py-2">Solicitante</th>
                {eu.dirigente && <th className="px-3 py-2">Ramo</th>}
                <th className="px-3 py-2">Valor entregue</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Ação</th>
              </tr>
            </thead>
            <tbody>
              {pedidos.map((p) => (
                <tr key={p.id_pedido} className="border-t">
                  <td className="px-3 py-2 font-medium">{p.id_pedido}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{new Date(p.data + "T00:00:00").toLocaleDateString("pt-BR")}</td>
                  <td className="px-3 py-2">{nome(p.usuario)}</td>
                  {eu.dirigente && <td className="px-3 py-2">{nome(p.ramo)}</td>}
                  <td className="px-3 py-2 whitespace-nowrap">{moeda(p.valor_total)}</td>
                  <td className="px-3 py-2">{p.status === "A" ? "Aberto" : "Encerrado"}</td>
                  <td className="px-3 py-2">
                    <Link href={`/loja/consulta/${p.id_pedido}`} className={botaoIcone} title="Abrir" aria-label="Abrir pedido"><IconeAbrir className="icone-acao" /></Link>
                  </td>
                </tr>
              ))}
              {!pedidos.length && (
                <tr><td className="px-3 py-4 text-gray-500" colSpan={eu.dirigente ? 7 : 6}>Nenhum pedido encontrado.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </Shell>
  );
}
