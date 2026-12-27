import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { Shell } from "@/components/Shell";
import { excluirTemplate } from "./actions";
import { botao, botaoCompacto, botaoIcone, IconeSalvar, IconeEditar, IconeExcluir, IconeVoltar, IconeBuscar, IconeLimpar, IconeImportar, IconeVisualizar, IconeAdicionar, IconeAbrir, IconeConfirmar, IconeEnviar, IconeChamada } from "@/components/Botoes";

export const instant = false;

const btn =
  "rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul/40 focus-visible:ring-offset-1";

export default async function TemplatesAssinaturaPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erro?: string; q?: string }>;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("assinatura_templates")) redirect("/");

  const params = await searchParams;
  const termo = (params.q ?? "").trim().slice(0, 120);

  let query = supabase
    .from("assinatura_template")
    .select("id, nome, ativo, updated_at")
    .order("nome");
  if (termo) query = query.ilike("nome", `%${termo}%`);

  const [{ data: templatesData }, { data: sigs }] = await Promise.all([
    query,
    supabase.from("assinatura_template_signatario").select("template_id"),
  ]);

  const contagem = new Map<number, number>();
  for (const s of (sigs ?? []) as { template_id: number }[]) {
    contagem.set(s.template_id, (contagem.get(s.template_id) ?? 0) + 1);
  }

  const templates = (templatesData ?? []) as {
    id: number; nome: string; ativo: boolean; updated_at: string | null;
  }[];

  return (
    <Shell>
      <main className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-azul">Templates (Assinatura)</h1>
            <p className="mt-1 text-sm text-gray-600">
              Modelos de documento do módulo de assinatura. Defina o texto (com placeholders) e os signatários.
            </p>
          </div>
          <Link href="/assinatura/templates/novo" className={btn}>+ Novo template</Link>
        </div>

        {params.erro && <p className="mt-3 rounded bg-red-50 p-2 text-sm text-red-700">{params.erro}</p>}
        {params.ok && <p className="mt-3 rounded bg-green-50 p-2 text-sm text-green-800">{params.ok}</p>}

        <form className="mt-4 flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium uppercase tracking-wide text-gray-600">Buscar por nome</span>
            <input name="q" defaultValue={termo} className="w-72 rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm" placeholder="Nome..." />
          </label>
          <button className={btn}>Buscar</button>
          {termo && <Link href="/assinatura/templates" className={botaoCompacto}><IconeLimpar />Limpar</Link>}
        </form>

        <p className="mt-4 text-xs text-gray-600">{templates.length} template(s).</p>
        <div className="mt-2 overflow-x-auto rounded border border-gray-200 bg-white">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-700">
              <tr>
                <th className="px-3 py-2">Nome</th>
                <th className="px-3 py-2">Signatários</th>
                <th className="px-3 py-2">Ativo</th>
                <th className="px-3 py-2">Atualizado</th>
                <th className="px-3 py-2">Ações</th>
              </tr>
            </thead>
            <tbody>
              {templates.map((t) => (
                <tr key={t.id} className="border-t align-top">
                  <td className="px-3 py-2 font-medium text-gray-900">{t.nome}</td>
                  <td className="px-3 py-2">{contagem.get(t.id) ?? 0}</td>
                  <td className="px-3 py-2">{t.ativo ? "Sim" : "Não"}</td>
                  <td className="px-3 py-2 whitespace-nowrap text-gray-600">
                    {t.updated_at ? new Date(t.updated_at).toLocaleString("pt-BR") : "—"}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2">
                      <Link href={`/assinatura/templates/${t.id}`} className={botaoIcone} title="Editar" aria-label="Editar"><IconeEditar className="icone-acao" /></Link>
                      <details className="relative">
                        <summary className={botaoIcone} title="Excluir" aria-label={`Excluir ${t.nome}`}>
                          <IconeExcluir className="icone-acao" />
                        </summary>
                        <div className="absolute right-0 z-10 mt-1 w-64 rounded border border-gray-200 bg-white p-3 text-xs text-gray-700 shadow-lg">
                          <p>Excluir o template <strong>{t.nome}</strong>? Signatários configurados também serão removidos.</p>
                          <form action={excluirTemplate} className="mt-2">
                            <input type="hidden" name="id" value={t.id} />
                            <button className={botaoCompacto}><IconeExcluir />Excluir</button>
                          </form>
                        </div>
                      </details>
                    </div>
                  </td>
                </tr>
              ))}
              {!templates.length && (
                <tr><td className="px-3 py-4 text-gray-500" colSpan={5}>Nenhum template encontrado.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </Shell>
  );
}
