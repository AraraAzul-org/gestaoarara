import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { Shell } from "@/components/Shell";
import { enviarLinkDocumento, enviarLinksAssinatura } from "../enviar-links";
import { botao, botaoCompacto, botaoIcone, IconeSalvar, IconeEditar, IconeExcluir, IconeVoltar, IconeBuscar, IconeLimpar, IconeImportar, IconeVisualizar, IconeAdicionar, IconeAbrir, IconeConfirmar, IconeEnviar, IconeChamada } from "@/components/Botoes";

export const instant = false;

export default async function LoteDetalhePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; erro?: string }>;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("assinatura_lotes")) redirect("/");

  const { id: idStr } = await params;
  const id = Number(idStr);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const sp = await searchParams;

  const { data: lote } = await supabase
    .from("assinatura_lote")
    .select("id, numero, descricao, data_documento, data_final, created_at, template:template_id(nome)")
    .eq("id", id)
    .maybeSingle();
  if (!lote) notFound();

  const { data: docs } = await supabase
    .from("assinatura_documento")
    .select("id, nome_snapshot, status, created_at, pessoa:pessoa_id(nome), jovem:jovem_id(nome)")
    .eq("lote_id", id)
    .order("id");

  const docList = (docs ?? []) as {
    id: number; nome_snapshot: string; status: string; created_at: string;
    pessoa: { nome: string } | { nome: string }[] | null;
    jovem: { nome: string } | { nome: string }[] | null;
  }[];

  const { data: sigs } = await supabase
    .from("assinatura_documento_signatario")
    .select("documento_id, status")
    .in("documento_id", docList.length ? docList.map((d) => d.id) : [-1]);
  const sigCount = new Map<number, number>();
  const sigAssinados = new Map<number, number>();
  for (const s of (sigs ?? []) as { documento_id: number; status: string }[]) {
    sigCount.set(s.documento_id, (sigCount.get(s.documento_id) ?? 0) + 1);
    if (s.status === "assinado") sigAssinados.set(s.documento_id, (sigAssinados.get(s.documento_id) ?? 0) + 1);
  }

  const tplRaw = (lote as { template: { nome: string } | { nome: string }[] | null }).template;
  const tplNome = Array.isArray(tplRaw) ? tplRaw[0]?.nome : tplRaw?.nome;
  const loteNumero = (lote as { numero: string | null }).numero;
  const todosAssinados = docList.length > 0 && docList.every((d) => d.status === "assinado");

  return (
    <Shell>
      <main className="p-4">
        <div className="mb-4 flex items-center gap-3">
          <Link href="/assinatura/lotes" className={botaoCompacto}>← Voltar</Link>
          <h1 className="text-xl font-semibold text-azul">Lote {loteNumero ?? `#${id}`}</h1>
        </div>
        {sp.erro && <p className="mb-3 rounded bg-red-50 p-2 text-sm text-red-700">{sp.erro}</p>}
        {sp.ok && <p className="mb-3 rounded bg-green-50 p-2 text-sm text-green-800">{sp.ok}</p>}

        <div className="rounded border border-gray-200 bg-white p-4 text-sm text-gray-700">
          <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
            <p><span className="font-medium text-gray-900">Template:</span> {tplNome ?? "—"}</p>
            <p><span className="font-medium text-gray-900">Descrição:</span> {(lote as { descricao: string | null }).descricao || "—"}</p>
            <p><span className="font-medium text-gray-900">Data documento:</span> {new Date((lote as { data_documento: string }).data_documento + "T00:00:00").toLocaleDateString("pt-BR")}</p>
            <p><span className="font-medium text-gray-900">Data final:</span> {(lote as { data_final: string | null }).data_final ? new Date((lote as { data_final: string }).data_final + "T00:00:00").toLocaleDateString("pt-BR") : "—"}</p>
          </div>
        </div>

        <form action={enviarLinksAssinatura} className="mt-4">
          <input type="hidden" name="lote_id" value={id} />
          <button
            disabled={todosAssinados}
            title={todosAssinados ? "Todos os documentos do lote já estão assinados." : "Enviar os links ao próximo signatário de cada documento."}
            className={botaoCompacto}
          >
            Enviar links de assinatura
          </button>
          {todosAssinados && <span className="ml-3 text-xs text-gray-600">Todos os documentos já estão assinados.</span>}
        </form>

        <p className="mt-5 text-xs text-gray-600">{docList.length} documento(s) gerado(s) (PDFs/processos).</p>
        <div className="mt-2 overflow-x-auto rounded border border-gray-200 bg-white">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-700">
              <tr>
                <th className="px-3 py-2">ID</th>
                <th className="px-3 py-2">Pessoa</th>
                <th className="px-3 py-2">Jovem</th>
                <th className="px-3 py-2">Documento</th>
                <th className="px-3 py-2">Assinaturas</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Ação</th>
              </tr>
            </thead>
            <tbody>
              {docList.map((d) => {
                const pessoaNome = Array.isArray(d.pessoa) ? d.pessoa[0]?.nome : d.pessoa?.nome;
                const jovemNome = Array.isArray(d.jovem) ? d.jovem[0]?.nome : d.jovem?.nome;
                return (
                  <tr key={d.id} className="border-t">
                    <td className="px-3 py-2">{d.id}</td>
                    <td className="px-3 py-2">{pessoaNome ?? "—"}</td>
                    <td className="px-3 py-2">{jovemNome ?? "—"}</td>
                    <td className="px-3 py-2">{d.nome_snapshot}</td>
                    <td className="px-3 py-2">{sigAssinados.get(d.id) ?? 0}/{sigCount.get(d.id) ?? 0} assinados</td>
                    <td className="px-3 py-2">{d.status}</td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <form action={enviarLinkDocumento}>
                          <input type="hidden" name="documento_id" value={d.id} />
                          <button
                            disabled={d.status === "assinado"}
                            title={d.status === "assinado" ? "Documento já concluído: não há link a enviar." : "Enviar o link ao próximo signatário"}
                            className="rounded border border-azul px-2 py-1 text-xs font-medium text-azul hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Enviar link
                          </button>
                        </form>
                        <a
                          href={`/api/assinatura/documentos/${d.id}/preview`}
                          target="_blank"
                          rel="noreferrer"
                          className={botaoCompacto}
                        >
                          Ver / PDF
                        </a>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!docList.length && (
                <tr><td className="px-3 py-4 text-gray-500" colSpan={7}>Nenhum documento neste lote.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </Shell>
  );
}
