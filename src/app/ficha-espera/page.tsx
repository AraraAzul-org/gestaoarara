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
    .select("id,numero_inscricao,status,email,nome_candidato,data_nascimento,telefone,secao_ingresso,confirmacao_email_status,created_at")
    .order("created_at", { ascending: false })
    .limit(500);
  if (statusFiltro) query = query.eq("status", statusFiltro);
  if (secaoFiltro) query = query.eq("secao_ingresso", secaoFiltro);
  const [{ data, error }, statusInscricao] = await Promise.all([
    query,
    carregarStatusFichaEspera(supabase, "inscricao", true),
  ]);
  const rotuloInscricao = mapaRotulos(statusInscricao, "inscricao");
  const statusAtivos = statusInscricao.filter((s) => s.ativo);
  let inscricoes = (data ?? []) as Pick<InscricaoFichaEspera, "id" | "numero_inscricao" | "status" | "email" | "nome_candidato" | "data_nascimento" | "telefone" | "secao_ingresso" | "confirmacao_email_status" | "created_at">[];
  if (q) {
    inscricoes = inscricoes.filter((i) =>
      [i.numero_inscricao, i.nome_candidato, i.email, i.telefone, i.secao_ingresso].some((v) => String(v || "").toLowerCase().includes(q)),
    );
  }

  const secoes = Array.from(new Set(inscricoes.map((i) => i.secao_ingresso).filter(Boolean)));

  return (
    <Shell>
      <main className="max-w-7xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-semibold text-azul">Ficha de Espera</h1>
            <p className="text-sm text-gray-600">Inscrições recebidas pelo site público e controle operacional.</p>
          </div>
          <div className="flex gap-2">
            <Link href="/ficha-espera/chamadas" className="rounded border border-azul px-3 py-1.5 text-sm font-medium text-azul hover:bg-azul/5">Chamadas</Link>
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
          <button className="rounded bg-azul px-3 py-2 text-sm font-medium text-white hover:bg-azul-escuro">Filtrar</button>
        </form>

        <p className="mt-3 text-sm text-gray-600">{inscricoes.length} inscrição(ões)</p>
        <div className="mt-2 overflow-hidden rounded-lg border border-gray-200 border-l-4 border-l-amarelo bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <th className="px-4 py-2 font-medium">Número</th>
                  <th className="px-4 py-2 font-medium">Candidato</th>
                  <th className="px-4 py-2 font-medium">Data de nascimento</th>
                  <th className="px-4 py-2 font-medium">Idade</th>
                  <th className="px-4 py-2 font-medium">Seção</th>
                  <th className="px-4 py-2 font-medium">Contato</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 font-medium">E-mail</th>
                  <th className="px-4 py-2 font-medium">Criado em</th>
                  <th className="px-4 py-2 font-medium">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {inscricoes.map((i) => (
                  <tr key={i.id} className="hover:bg-gray-50">
                    <td className="px-4 py-2 font-medium text-azul"><Link href={`/ficha-espera/${i.id}`} className="hover:underline">{i.numero_inscricao}</Link></td>
                    <td className="px-4 py-2">
                      <div className="font-medium text-gray-900">{i.nome_candidato}</div>
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap text-gray-700">{dataBR(i.data_nascimento)}</td>
                    <td className="px-4 py-2 whitespace-nowrap text-gray-700">{idadeAnosMeses(i.data_nascimento)}</td>
                    <td className="px-4 py-2 text-gray-700">{i.secao_ingresso}</td>
                    <td className="px-4 py-2 text-gray-700">
                      <div>{i.email}</div>
                      <div className="text-xs text-gray-500">{i.telefone}</div>
                    </td>
                    <td className="px-4 py-2"><span className={`rounded px-2 py-0.5 text-xs font-medium ${corStatus[i.status] || "bg-gray-100 text-gray-700"}`}>{nomeStatus(rotuloInscricao, i.status, i.status)}</span></td>
                    <td className="px-4 py-2 text-xs text-gray-600">{i.confirmacao_email_status || "—"}</td>
                    <td className="px-4 py-2 whitespace-nowrap text-xs text-gray-600">{dataHoraBR(i.created_at)}</td>
                    <td className="px-4 py-2 whitespace-nowrap">
                      <Link href={`/ficha-espera/${i.id}/visualizar`} className="rounded border border-azul px-2.5 py-1 text-xs font-medium text-azul hover:bg-azul/5">Visualizar</Link>
                    </td>
                  </tr>
                ))}
                {!inscricoes.length && (
                  <tr><td colSpan={9} className="px-4 py-8 text-center text-sm text-gray-500">Nenhuma inscrição encontrada.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </Shell>
  );
}
