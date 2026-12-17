import Link from "next/link";
import { redirect } from "next/navigation";
import { Shell } from "@/components/Shell";
import { carregarEu } from "@/lib/eu";
import { dataBR, dataHoraBR, idadeAnosMeses } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import {
  carregarStatusFichaEspera,
  mapaRotulos,
  nomeStatus,
  type InscricaoFichaEspera,
} from "@/lib/ficha-espera";
import { botaoCompacto, botaoIcone, IconeBuscar, IconeChamada, IconeVisualizar } from "@/components/Botoes";

export const instant = false;

const corStatus: Record<string, string> = {
  lista_espera: "bg-yellow-100 text-yellow-800",
  chamado: "bg-blue-100 text-blue-800",
  convite_enviado: "bg-indigo-100 text-indigo-800",
  confirmou: "bg-cyan-100 text-cyan-800",
  compareceu: "bg-green-100 text-green-800",
  nao_compareceu: "bg-orange-100 text-orange-800",
  remarcado: "bg-amber-100 text-amber-800",
  cancelado: "bg-gray-200 text-gray-700",
  desistente: "bg-red-100 text-red-700",
  matriculado: "bg-emerald-100 text-emerald-800",
};

export default async function FichaEsperaPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; secao?: string; ok?: string; erro?: string }>;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("fichaespera")) redirect("/");

  const params = await searchParams;
  const q = (params.q || "").trim().toLowerCase();
  const statusFiltro = (params.status || "").trim();
  const secaoFiltro = (params.secao || "").trim();

  let query = supabase
    .from("ficha_espera_inscricao")
    .select("id,numero_inscricao,nome_candidato,data_nascimento,telefone,email,secao_ingresso,status,created_at,chamadas:ficha_espera_chamada(data_chamada,status,created_at)")
    .order("created_at", { ascending: false })
    .limit(500);
  if (statusFiltro) query = query.eq("status", statusFiltro);
  if (secaoFiltro) query = query.eq("secao_ingresso", secaoFiltro);

  const [{ data, error }, statusInscricao, statusChamada] = await Promise.all([
    query,
    carregarStatusFichaEspera(supabase, "inscricao", true),
    carregarStatusFichaEspera(supabase, "chamada", true),
  ]);
  const rotuloInscricao = mapaRotulos(statusInscricao, "inscricao");
  const rotuloChamada = mapaRotulos(statusChamada, "chamada");
  const statusAtivos = statusInscricao.filter((s) => s.ativo);
  let inscricoes = (data ?? []) as Array<{
    id: number;
    numero_inscricao: string;
    nome_candidato: string;
    data_nascimento: string;
    telefone: string;
    email: string;
    secao_ingresso: string;
    status: string;
    created_at: string;
    chamadas: { data_chamada: string | null; status: string; created_at: string }[] | { data_chamada: string | null; status: string; created_at: string } | null;
  }>;
  if (q) {
    inscricoes = inscricoes.filter((i) =>
      [i.numero_inscricao, i.nome_candidato, i.email, i.telefone, i.secao_ingresso].some((v) => String(v || "").toLowerCase().includes(q)),
    );
  }

  const SECOES_ORDEM = [
    "Filhotes (5 – 6 anos)",
    "Alcateia (6,5 – 10 anos)",
    "Tropa Escoteira (11 – 14 anos)",
    "Tropa Sênior (15 – 17 anos)",
    "Pioneiros (18 – 22 anos)",
  ];
  const secoesSet = new Set(inscricoes.map((i) => i.secao_ingresso).filter(Boolean));
  const secoes = SECOES_ORDEM.filter((s) => secoesSet.has(s));

  // Ordenar chamadas para pegar a última de cada inscrição
  const linhas = inscricoes.map((i) => {
    const lista = Array.isArray(i.chamadas) ? i.chamadas : i.chamadas ? [i.chamadas] : [];
    const ultima = [...lista].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0] ?? null;
    return { ...i, ultima };
  });

  return (
    <Shell>
      <main className="max-w-7xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-semibold text-azul">Ficha de Espera</h1>
            <p className="text-sm text-gray-600">Inscrições recebidas pelo site público e controle operacional.</p>
          </div>
        </div>

        {params.erro && <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{params.erro}</p>}
        {params.ok && <p role="status" className="mt-3 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">{params.ok}</p>}
        {error && <p role="alert" className="mt-3 rounded bg-red-50 p-2 text-sm text-red-700">Não foi possível carregar as inscrições.</p>}

        <form className="mt-4 grid gap-2 rounded-lg border border-gray-200 bg-white p-3 md:grid-cols-[1fr_220px_220px_auto]">
          <input name="q" defaultValue={params.q || ""} placeholder="Buscar por número, nome, e-mail ou telefone" className="rounded border border-gray-300 px-3 py-2 text-sm" />
          <select name="status" defaultValue={statusFiltro} className="rounded border border-gray-300 px-3 py-2 text-sm">
            <option value="">Todos os status</option>
            {statusAtivos.map((s) => <option key={s.codigo} value={s.codigo}>{s.nome}</option>)}
          </select>
          <select name="secao" defaultValue={secaoFiltro} className="rounded border border-gray-300 px-3 py-2 text-sm">
            <option value="">Todas as seções</option>
            {secoes.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <button className={botaoCompacto}><IconeBuscar />Filtrar</button>
        </form>

        <p className="mt-3 text-sm text-gray-600">{inscricoes.length} inscrição(ões)</p>
        <div className="mt-2 overflow-hidden rounded-lg border border-gray-200 border-l-4 border-l-amarelo bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <th className="px-4 py-2 font-medium">Número</th>
                  <th className="px-4 py-2 font-medium">Candidato / seção</th>
                  <th className="px-4 py-2 font-medium">Contato</th>
                  <th className="px-4 py-2 font-medium">Idade</th>
                  <th className="px-4 py-2 font-medium">Data nascimento</th>
                  <th className="px-4 py-2 font-medium">Status inscrição</th>
                  <th className="px-4 py-2 font-medium">Última chamada</th>
                  <th className="px-4 py-2 font-medium">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {inscricoes.map((i) => {
                  const lista = Array.isArray(i.chamadas) ? i.chamadas : i.chamadas ? [i.chamadas] : [];
                  const ultima = [...lista].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0] ?? null;
                  return (
                    <tr key={i.id} className="hover:bg-gray-50">
                      <td className="px-4 py-2 font-medium text-azul">
                        <Link href={`/ficha-espera/${i.id}`} className="hover:underline">{i.numero_inscricao}</Link>
                        <div className="text-xs text-gray-500">Inscrita em {dataBR(i.created_at)}</div>
                      </td>
                      <td className="px-4 py-2">
                        <div className="font-medium text-gray-900">{i.nome_candidato}</div>
                        <div className="text-xs text-gray-500">{i.secao_ingresso}</div>
                      </td>
                      <td className="px-4 py-2 text-gray-700">
                        <div className="font-medium text-gray-900">{i.email}</div>
                        <div className="text-xs text-gray-500">{i.telefone}</div>
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap text-gray-700">{idadeAnosMeses(i.data_nascimento)}</td>
                      <td className="px-4 py-2 whitespace-nowrap text-gray-700">{dataBR(i.data_nascimento)}</td>
                      <td className="px-4 py-2">
                        <span className={`rounded px-2 py-0.5 text-xs font-medium ${corStatus[i.status] || "bg-gray-100 text-gray-700"}`}>
                          {nomeStatus(rotuloInscricao, i.status, i.status)}
                        </span>
                      </td>
                      <td className="px-4 py-2">
                        {ultima ? (
                          <>
                            <div className="text-gray-800">{ultima.data_chamada ? dataHoraBR(ultima.data_chamada) : "Sem data"}</div>
                            <div className="text-xs text-gray-500">{nomeStatus(rotuloChamada, ultima.status, ultima.status)}</div>
                          </>
                        ) : (
                          <span className="text-xs text-gray-500">Sem chamada</span>
                        )}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap">
                        <div className="flex flex-wrap gap-2">
                          <Link href={`/ficha-espera/${i.id}`} className={botaoIcone} title="Chamada" aria-label={`Registrar chamada de ${i.nome_candidato}`}>
                            <IconeChamada className="icone-acao" />
                          </Link>
                          <Link href={`/ficha-espera/${i.id}/visualizar`} className={botaoIcone} title="Visualizar" aria-label={`Visualizar inscrição de ${i.nome_candidato}`}>
                            <IconeVisualizar className="icone-acao" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {!inscricoes.length && (
                  <tr><td colSpan={8} className="px-4 py-8 text-center text-sm text-gray-500">Nenhuma inscrição encontrada.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </Shell>
  );
}
