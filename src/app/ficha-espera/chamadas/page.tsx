import Link from "next/link";
import { redirect } from "next/navigation";
import { Shell } from "@/components/Shell";
import { carregarEu } from "@/lib/eu";
import { dataHoraBR } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { ROTULO_STATUS_CHAMADA, ROTULO_STATUS_INSCRICAO } from "@/lib/ficha-espera";

export const instant = false;

export default async function FichaEsperaChamadas() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("fichaespera")) redirect("/");

  const { data } = await supabase
    .from("ficha_espera_chamada")
    .select("id,inscricao_id,data_chamada,status,observacoes,created_at,inscricao:ficha_espera_inscricao(numero_inscricao,nome_candidato,secao_ingresso,status,telefone)")
    .order("data_chamada", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(300);

  type ChamadaRow = {
    id: number;
    inscricao_id: number;
    data_chamada: string | null;
    status: string;
    observacoes: string | null;
    inscricao: { numero_inscricao: string; nome_candidato: string; secao_ingresso: string; status: string; telefone: string } | { numero_inscricao: string; nome_candidato: string; secao_ingresso: string; status: string; telefone: string }[] | null;
  };
  const chamadas = (data ?? []) as unknown as ChamadaRow[];

  return (
    <Shell>
      <main className="max-w-7xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-semibold text-azul">Chamadas — Ficha de Espera</h1>
            <p className="text-sm text-gray-600">Controle de quem foi chamado, data e status.</p>
          </div>
          <Link href="/ficha-espera" className="rounded border border-azul px-3 py-1.5 text-sm font-medium text-azul hover:bg-azul/5">Voltar às inscrições</Link>
        </div>

        <div className="mt-4 overflow-hidden rounded-lg border border-gray-200 border-l-4 border-l-amarelo bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <th className="px-4 py-2 font-medium">Data da chamada</th>
                  <th className="px-4 py-2 font-medium">Inscrição</th>
                  <th className="px-4 py-2 font-medium">Candidato / seção</th>
                  <th className="px-4 py-2 font-medium">Status chamada</th>
                  <th className="px-4 py-2 font-medium">Status inscrição</th>
                  <th className="px-4 py-2 font-medium">Observações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {chamadas.map((c) => {
                  const insc = Array.isArray(c.inscricao) ? c.inscricao[0] : c.inscricao;
                  return (
                    <tr key={c.id} className="hover:bg-gray-50">
                      <td className="px-4 py-2 whitespace-nowrap">{c.data_chamada ? dataHoraBR(c.data_chamada) : "—"}</td>
                      <td className="px-4 py-2 font-medium text-azul"><Link href={`/ficha-espera/${c.inscricao_id}`} className="hover:underline">{insc?.numero_inscricao || `#${c.inscricao_id}`}</Link></td>
                      <td className="px-4 py-2">
                        <div className="font-medium text-gray-900">{insc?.nome_candidato || "—"}</div>
                        <div className="text-xs text-gray-500">{insc?.secao_ingresso || ""} {insc?.telefone ? `· ${insc.telefone}` : ""}</div>
                      </td>
                      <td className="px-4 py-2">{ROTULO_STATUS_CHAMADA[c.status as keyof typeof ROTULO_STATUS_CHAMADA] || c.status}</td>
                      <td className="px-4 py-2">{ROTULO_STATUS_INSCRICAO[insc?.status as keyof typeof ROTULO_STATUS_INSCRICAO] || insc?.status || "—"}</td>
                      <td className="px-4 py-2 text-gray-600">{c.observacoes || "—"}</td>
                    </tr>
                  );
                })}
                {!chamadas.length && <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-gray-500">Nenhuma chamada registrada.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </Shell>
  );
}
