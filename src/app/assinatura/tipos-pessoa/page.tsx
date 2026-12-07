import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { Shell } from "@/components/Shell";
import { excluirTipoPessoa, salvarTipoPessoa } from "./actions";

export const instant = false;

const campo =
  "w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:border-azul focus:outline-none focus:ring-2 focus:ring-azul/20";
const rotulo = "text-[11px] font-medium uppercase tracking-wide text-gray-600";
const btn =
  "rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul/40 focus-visible:ring-offset-1";
const iconBtn =
  "inline-flex h-8 w-8 cursor-pointer list-none items-center justify-center rounded text-gray-400 hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300 [&::-webkit-details-marker]:hidden";

export default async function TiposPessoaAssinaturaPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erro?: string }>;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("assinatura_tipos_pessoa")) redirect("/");

  const params = await searchParams;
  const { data } = await supabase
    .from("assinatura_tipo_pessoa")
    .select("id, nome, ativo")
    .order("nome");
  const itens = (data ?? []) as { id: number; nome: string; ativo: boolean }[];

  return (
    <Shell>
      <main className="p-4">
        <h1 className="text-xl font-semibold text-azul">Tipos de pessoa (Assinatura)</h1>
        <p className="mt-1 text-sm text-gray-600">
          Cadastro isolado do módulo de assinatura. Uma pessoa pode ter vários tipos.
        </p>
        {params.erro && <p className="mt-3 rounded bg-red-50 p-2 text-sm text-red-700">{params.erro}</p>}
        {params.ok && <p className="mt-3 rounded bg-green-50 p-2 text-sm text-green-800">{params.ok}</p>}

        <form action={salvarTipoPessoa} className="mt-4 flex max-w-xl flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className={rotulo}>Nome do tipo *</span>
            <input name="nome" required className={campo} placeholder="Ex.: Adulto voluntário" />
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" name="ativo" defaultChecked className="h-4 w-4 accent-azul" />
            Ativo
          </label>
          <div>
            <button className={btn}>Adicionar tipo</button>
          </div>
        </form>

        <div className="mt-6 overflow-x-auto rounded border border-gray-200 bg-white">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-700">
              <tr>
                <th className="px-3 py-2">Nome</th>
                <th className="px-3 py-2">Ativo</th>
                <th className="px-3 py-2">Ações</th>
              </tr>
            </thead>
            <tbody>
              {itens.map((item) => (
                <tr key={item.id} className="border-t align-top">
                  <td className="px-3 py-2">
                    <form id={`t-${item.id}`} action={salvarTipoPessoa}>
                      <input type="hidden" name="id" value={item.id} />
                    </form>
                    <input form={`t-${item.id}`} name="nome" defaultValue={item.nome} className={`${campo} min-w-56`} />
                  </td>
                  <td className="px-3 py-2">
                    <input form={`t-${item.id}`} type="checkbox" name="ativo" defaultChecked={item.ativo} className="h-4 w-4 accent-azul" />
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-1">
                      <button form={`t-${item.id}`} title="Salvar" className="inline-flex h-8 w-8 items-center justify-center rounded text-gray-500 hover:bg-gray-100 hover:text-azul">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4"><path d="M5 5h11l3 3v11H5z" /><path d="M9 5h6v4H9zM9 17h6" /></svg>
                      </button>
                      <details className="relative">
                        <summary title="Excluir" aria-label="Excluir" className={iconBtn}>
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4"><path d="M8 7V5h8v2M6 7h12l-1 12H7L6 7Z" /></svg>
                        </summary>
                        <div className="absolute right-0 z-10 mt-1 w-64 rounded border border-gray-200 bg-white p-3 text-xs text-gray-700 shadow-lg">
                          <p>Excluir este tipo? Pessoas vinculadas bloqueiam a exclusão.</p>
                          <form action={excluirTipoPessoa} className="mt-2 flex gap-2">
                            <input type="hidden" name="id" value={item.id} />
                            <button className="rounded bg-red-600 px-2 py-1 font-medium text-white hover:bg-red-700">Excluir</button>
                          </form>
                        </div>
                      </details>
                    </div>
                  </td>
                </tr>
              ))}
              {!itens.length && (
                <tr><td className="px-3 py-4 text-gray-500" colSpan={3}>Nenhum tipo cadastrado.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </Shell>
  );
}
