import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { Shell } from "@/components/Shell";
import { gerarLote } from "./actions";
import { templateUsaJovem } from "@/lib/assinatura-templates";

export const instant = false;

const campo =
  "w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:border-azul focus:outline-none focus:ring-2 focus:ring-azul/20";
const rotulo = "text-[11px] font-medium uppercase tracking-wide text-gray-600";
const btn =
  "rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul/40 focus-visible:ring-offset-1";

export default async function LotesAssinaturaPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erro?: string }>;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("assinatura_lotes")) redirect("/");

  const params = await searchParams;

  const [{ data: templates }, { data: pessoas }, { data: lotes }, { data: docsCountRows }] = await Promise.all([
    supabase.from("assinatura_template").select("id, nome, conteudo, cabecalho, ativo").eq("ativo", true).order("nome"),
    supabase.from("assinatura_pessoa").select("id, nome, cpf, ativo").eq("ativo", true).order("nome"),
    supabase.from("assinatura_lote").select("id, descricao, data_documento, data_final, created_at, template:template_id(nome)").order("id", { ascending: false }).limit(50),
    supabase.from("assinatura_documento").select("lote_id"),
  ]);

  const contagem = new Map<number, number>();
  for (const d of (docsCountRows ?? []) as { lote_id: number }[]) {
    contagem.set(d.lote_id, (contagem.get(d.lote_id) ?? 0) + 1);
  }

  const tplList = (templates ?? []) as { id: number; nome: string; conteudo: string; cabecalho: string | null; ativo: boolean }[];
  const pessoaList = (pessoas ?? []) as { id: number; nome: string; cpf: string | null; ativo: boolean }[];
  const loteList = (lotes ?? []) as { id: number; descricao: string | null; data_documento: string; data_final: string | null; created_at: string; template: { nome: string } | { nome: string }[] | null }[];

  return (
    <Shell>
      <main className="p-4">
        <h1 className="text-xl font-semibold text-azul">Gerar lote (Assinatura)</h1>
        <p className="mt-1 text-sm text-gray-600">
          Gera documentos a partir de um template para as pessoas selecionadas. Se o template usar campos de jovem (<code>{"{{jovem_*}}"}</code>), será gerado um documento por jovem vinculado ao responsável.
        </p>

        {params.erro && <p className="mt-3 rounded bg-red-50 p-2 text-sm text-red-700">{params.erro}</p>}
        {params.ok && <p className="mt-3 rounded bg-green-50 p-2 text-sm text-green-800">{params.ok}</p>}

        <details className="mt-4 rounded-lg border border-azul/20 bg-white shadow-sm" open>
          <summary className="cursor-pointer list-none px-4 py-3 text-sm font-semibold text-azul [&::-webkit-details-marker]:hidden">
            Novo lote
          </summary>
          <div className="border-t border-gray-200 px-4 pb-4 pt-3">
            <form action={gerarLote} className="space-y-4">
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                <label className="flex flex-col gap-1 xl:col-span-2">
                  <span className={rotulo}>Template *</span>
                  <select name="template_id" required className={campo} defaultValue="">
                    <option value="" disabled>Selecione...</option>
                    {tplList.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nome}{templateUsaJovem(t.conteudo, t.cabecalho) ? " (usa jovem)" : ""}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className={rotulo}>Data do documento *</span>
                  <input type="date" name="data_documento" required className={campo} />
                </label>
                <label className="flex flex-col gap-1">
                  <span className={rotulo}>Data final / encerramento</span>
                  <input type="date" name="data_final" className={campo} />
                </label>
              </div>
              <label className="flex flex-col gap-1">
                <span className={rotulo}>Descrição (opcional)</span>
                <input name="descricao" className={campo} placeholder="Ex.: Autorização de imagem - 2026" />
              </label>

              <fieldset className="rounded border border-gray-200 p-3">
                <legend className={rotulo}>Pessoas do lote *</legend>
                <p className="mb-2 text-xs text-gray-500">Marque as pessoas (responsáveis/participantes) que receberão o documento. Para templates com campos de jovem, o sistema gera 1 PDF por jovem vinculado à pessoa.</p>
                <div className="max-h-72 overflow-auto rounded border border-gray-100 p-2">
                  <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                    {pessoaList.map((p) => (
                      <label key={p.id} className="inline-flex items-start gap-2 text-sm text-gray-800">
                        <input type="checkbox" name="pessoas" value={p.id} className="mt-0.5 h-4 w-4 accent-azul" />
                        <span>{p.nome}{p.cpf ? <span className="text-gray-500"> ({p.cpf})</span> : ""}</span>
                      </label>
                    ))}
                  </div>
                  {!pessoaList.length && <p className="text-sm text-gray-500">Nenhuma pessoa ativa cadastrada.</p>}
                </div>
              </fieldset>

              <button className={btn}>Gerar lote</button>
            </form>
          </div>
        </details>

        <p className="mt-6 text-xs text-gray-600">{loteList.length} lote(s) recente(s).</p>
        <div className="mt-2 overflow-x-auto rounded border border-gray-200 bg-white">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-700">
              <tr>
                <th className="px-3 py-2">#</th>
                <th className="px-3 py-2">Template</th>
                <th className="px-3 py-2">Descrição</th>
                <th className="px-3 py-2">Data doc.</th>
                <th className="px-3 py-2">Data final</th>
                <th className="px-3 py-2">Documentos</th>
                <th className="px-3 py-2">Criado em</th>
                <th className="px-3 py-2">Ação</th>
              </tr>
            </thead>
            <tbody>
              {loteList.map((l) => {
                const tplNome = Array.isArray(l.template) ? l.template[0]?.nome : l.template?.nome;
                return (
                  <tr key={l.id} className="border-t">
                    <td className="px-3 py-2">{l.id}</td>
                    <td className="px-3 py-2">{tplNome ?? "—"}</td>
                    <td className="px-3 py-2">{l.descricao || "—"}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{new Date(l.data_documento + "T00:00:00").toLocaleDateString("pt-BR")}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{l.data_final ? new Date(l.data_final + "T00:00:00").toLocaleDateString("pt-BR") : "—"}</td>
                    <td className="px-3 py-2">{contagem.get(l.id) ?? 0}</td>
                    <td className="px-3 py-2 whitespace-nowrap text-gray-600">{new Date(l.created_at).toLocaleString("pt-BR")}</td>
                    <td className="px-3 py-2">
                      <Link href={`/assinatura/lotes/${l.id}`} className="rounded border border-gray-300 px-2 py-1 text-xs text-gray-700 hover:bg-gray-50">Abrir</Link>
                    </td>
                  </tr>
                );
              })}
              {!loteList.length && (
                <tr><td className="px-3 py-4 text-gray-500" colSpan={8}>Nenhum lote gerado ainda.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </Shell>
  );
}
