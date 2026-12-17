import Link from "next/link";
import { redirect } from "next/navigation";
import { Shell } from "@/components/Shell";
import { carregarEu } from "@/lib/eu";
import { dataBR, dataHoraBR } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { carregarStatusFichaEspera, mapaRotulos, nomeStatus } from "@/lib/ficha-espera";
import { botao, botaoCompacto, botaoIcone, IconeSalvar, IconeEditar, IconeExcluir, IconeVoltar, IconeBuscar, IconeLimpar, IconeImportar, IconeVisualizar, IconeAdicionar, IconeAbrir, IconeConfirmar, IconeEnviar, IconeChamada } from "@/components/Botoes";

export const instant = false;

type ChamadaResumo = { data_chamada: string | null; status: string; created_at: string };

type Linha = {
  id: number;
  numero_inscricao: string;
  nome_candidato: string;
  nome_contato: string | null;
  secao_ingresso: string;
  telefone: string;
  status: string;
  created_at: string;
  chamadas: ChamadaResumo[] | ChamadaResumo | null;
};

export default async function FichaEsperaChamadas() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("fichaespera")) redirect("/");

  const [{ data }, statusInscricao, statusChamada] = await Promise.all([
    supabase
      .from("ficha_espera_inscricao")
      .select("id,numero_inscricao,nome_candidato,nome_contato,secao_ingresso,telefone,status,created_at,chamadas:ficha_espera_chamada(data_chamada,status,created_at)")
      .order("created_at", { ascending: true })
      .limit(500),
    carregarStatusFichaEspera(supabase, "inscricao", true),
    carregarStatusFichaEspera(supabase, "chamada", true),
  ]);
  const rotuloInscricao = mapaRotulos(statusInscricao, "inscricao");
  const rotuloChamada = mapaRotulos(statusChamada, "chamada");

  const linhas = ((data ?? []) as unknown as Linha[]).map((item) => {
    const lista = Array.isArray(item.chamadas) ? item.chamadas : item.chamadas ? [item.chamadas] : [];
    const ultima = [...lista].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0] ?? null;
    return { ...item, ultima };
  });

  const comChamada = linhas.filter((l) => l.ultima).length;

  return (
    <Shell>
      <main className="max-w-7xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-semibold text-azul">Chamadas — Ficha de Espera</h1>
            <p className="text-sm text-gray-600">Inscrições na ordem da fila, com o registro da última chamada.</p>
          </div>
          <Link href="/ficha-espera" className={botaoCompacto}>Voltar às inscrições</Link>
        </div>

        <p className="mt-3 text-sm text-gray-600">
          {linhas.length} inscrição(ões) · {comChamada} com chamada registrada · {linhas.length - comChamada} sem chamada
        </p>

        <div className="mt-2 overflow-hidden rounded-lg border border-gray-200 border-l-4 border-l-amarelo bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <th className="px-4 py-2 font-medium">Inscrição</th>
                  <th className="px-4 py-2 font-medium">Candidato / seção</th>
                  <th className="px-4 py-2 font-medium">Contato</th>
                  <th className="px-4 py-2 font-medium">Status inscrição</th>
                  <th className="px-4 py-2 font-medium">Última chamada</th>
                  <th className="px-4 py-2 font-medium">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {linhas.map((l) => (
                  <tr key={l.id} className="hover:bg-gray-50">
                    <td className="px-4 py-2">
                      <Link href={`/ficha-espera/${l.id}`} className="font-medium text-azul hover:underline">{l.numero_inscricao}</Link>
                      <div className="text-xs text-gray-500">Inscrita em {dataBR(l.created_at)}</div>
                    </td>
                    <td className="px-4 py-2">
                      <div className="font-medium text-gray-900">{l.nome_candidato}</div>
                      <div className="text-xs text-gray-500">{l.secao_ingresso}</div>
                    </td>
                    <td className="px-4 py-2 text-gray-700">
                      <div className="font-medium text-gray-900">{l.nome_contato || "—"}</div>
                      <div className="text-xs text-gray-500">{l.telefone || "—"}</div>
                    </td>
                    <td className="px-4 py-2">
                      <span className="rounded bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">
                        {nomeStatus(rotuloInscricao, l.status, l.status)}
                      </span>
                    </td>
                    <td className="px-4 py-2">
                      {l.ultima ? (
                        <>
                          <div className="text-gray-800">{l.ultima.data_chamada ? dataHoraBR(l.ultima.data_chamada) : "Sem data"}</div>
                          <div className="text-xs text-gray-500">{nomeStatus(rotuloChamada, l.ultima.status, l.ultima.status)}</div>
                        </>
                      ) : (
                        <span className="text-xs text-gray-500">Sem chamada</span>
                      )}
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap">
                      <div className="flex flex-wrap gap-2">
                        <Link href={`/ficha-espera/${l.id}`} className={botaoCompacto}><IconeChamada />Chamada</Link>
                        <Link href={`/ficha-espera/${l.id}/visualizar`} className={botaoCompacto}><IconeVisualizar />Visualizar</Link>
                      </div>
                    </td>
                  </tr>
                ))}
                {!linhas.length && (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-gray-500">Nenhuma inscrição na lista de espera.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </Shell>
  );
}
