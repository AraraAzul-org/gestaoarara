import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { Shell } from "@/components/Shell";
import { gerarLote } from "./actions";
import { templateUsaJovem } from "@/lib/assinatura-templates";
import { FormGerarLote } from "@/components/FormGerarLote";
import { BotaoExcluirLote } from "@/components/BotaoExcluirLote";
import { botaoIcone, IconeAbrir } from "@/components/Botoes";

export const instant = false;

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
    supabase.from("assinatura_lote").select("id, numero, descricao, data_documento, data_final, created_at, template:template_id(nome)").order("id", { ascending: false }).limit(50),
    supabase.from("assinatura_documento").select("lote_id"),
  ]);

  const contagem = new Map<number, number>();
  for (const d of (docsCountRows ?? []) as { lote_id: number }[]) {
    contagem.set(d.lote_id, (contagem.get(d.lote_id) ?? 0) + 1);
  }

  const tplList = (templates ?? []) as { id: number; nome: string; conteudo: string; cabecalho: string | null; ativo: boolean }[];
  const pessoaList = (pessoas ?? []) as { id: number; nome: string; cpf: string | null; ativo: boolean }[];
  const loteList = (lotes ?? []) as { id: number; numero: string | null; descricao: string | null; data_documento: string; data_final: string | null; created_at: string; template: { nome: string } | { nome: string }[] | null }[];

  return (
    <Shell>
      <main className="p-4">
        <h1 className="text-xl font-semibold text-azul">Lote de documentos (Assinatura)</h1>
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
            <FormGerarLote
              action={gerarLote}
              templates={tplList.map((t) => ({ id: t.id, nome: t.nome, usaJovem: templateUsaJovem(t.conteudo, t.cabecalho) }))}
              pessoas={pessoaList}
            />
          </div>
        </details>

        <p className="mt-6 text-xs text-gray-600">{loteList.length} lote(s) recente(s).</p>
        <div className="mt-2 overflow-x-auto rounded border border-gray-200 bg-white">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-700">
              <tr>
                <th className="px-3 py-2">Lote</th>
                <th className="px-3 py-2">Template</th>
                <th className="px-3 py-2">Descrição</th>
                <th className="px-3 py-2">Data doc.</th>
                <th className="px-3 py-2">Data final</th>
                <th className="px-3 py-2">Documentos (PDFs)</th>
                <th className="px-3 py-2">Criado em</th>
                <th className="px-3 py-2">Ação</th>
              </tr>
            </thead>
            <tbody>
              {loteList.map((l) => {
                const tplNome = Array.isArray(l.template) ? l.template[0]?.nome : l.template?.nome;
                const qtd = contagem.get(l.id) ?? 0;
                return (
                  <tr key={l.id} className="border-t">
                    <td className="px-3 py-2 whitespace-nowrap font-medium">{l.numero ?? `#${l.id}`}</td>
                    <td className="px-3 py-2">{tplNome ?? "—"}</td>
                    <td className="px-3 py-2">{l.descricao || "—"}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{new Date(l.data_documento + "T00:00:00").toLocaleDateString("pt-BR")}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{l.data_final ? new Date(l.data_final + "T00:00:00").toLocaleDateString("pt-BR") : "—"}</td>
                    <td className="px-3 py-2">{qtd}</td>
                    <td className="px-3 py-2 whitespace-nowrap text-gray-600">{new Date(l.created_at).toLocaleString("pt-BR")}</td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/assinatura/lotes/${l.id}`}
                          className={botaoIcone}
                          title={`Abrir lote ${l.numero ?? `#${l.id}`}`}
                          aria-label={`Abrir lote ${l.numero ?? `#${l.id}`}`}
                        >
                          <IconeAbrir className="icone-acao" />
                        </Link>
                        <BotaoExcluirLote idlote={l.id} descricao={l.descricao || `Lote ${l.numero ?? `#${l.id}`}`} documentos={qtd} />
                      </div>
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
