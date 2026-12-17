import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Voltar } from "@/components/Voltar";
import { carregarEu } from "@/lib/eu";
import { createClient } from "@/lib/supabase/server";
import { excluirMensagem, salvarMensagem } from "../../actions";
import { botao, botaoCompacto, botaoIcone, IconeSalvar, IconeEditar, IconeExcluir, IconeVoltar, IconeBuscar, IconeLimpar, IconeImportar, IconeVisualizar, IconeAdicionar, IconeAbrir, IconeConfirmar, IconeEnviar, IconeChamada } from "@/components/Botoes";

export const instant = false;

const campo =
  "w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:border-azul focus:outline-none focus:ring-2 focus:ring-azul/20";
const rotulo = "text-[11px] font-medium uppercase tracking-wide text-gray-600";
const btn =
  "rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul/40 focus-visible:ring-offset-1";

export default async function EditarMensagemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: idTexto } = await params;
  const id = Number(idTexto);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("fichaespera_mensagens")) redirect("/");

  const { data: mensagem } = await supabase
    .from("ficha_espera_mensagem")
    .select("id,nome,corpo,ativo")
    .eq("id", id)
    .maybeSingle();
  if (!mensagem) notFound();

  return (
    <Shell>
      <main className="max-w-3xl p-4">
        <Voltar href="/ficha-espera/mensagens" />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-semibold text-azul">Editar mensagem</h1>
            <p className="text-sm text-gray-600">{String(mensagem.nome)}</p>
          </div>
          <Link href="/ficha-espera/mensagens" className={botaoCompacto}>
            Voltar à lista
          </Link>
        </div>

        <form action={salvarMensagem} className="mt-4 space-y-2 rounded-lg border border-gray-200 border-l-4 border-l-amarelo bg-white p-4 shadow-sm">
          <input type="hidden" name="id" value={Number(mensagem.id)} />
          <label className="flex flex-col gap-1">
            <span className={rotulo}>Descrição</span>
            <input name="nome" required autoComplete="off" defaultValue={String(mensagem.nome)} className={campo} />
          </label>
          <label className="flex flex-col gap-1">
            <span className={rotulo}>Corpo da mensagem</span>
            <textarea name="corpo" required rows={10} defaultValue={String(mensagem.corpo)} className={`${campo} font-mono`} />
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" name="ativo" defaultChecked={!!mensagem.ativo} className="size-4 rounded border-gray-300 accent-azul" />
            <span>Mensagem ativa</span>
          </label>
          <button className={btn}>Salvar mensagem</button>
        </form>

        <details className="mt-4 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
          <summary className="cursor-pointer text-sm font-medium text-red-700">Excluir esta mensagem</summary>
          <form action={excluirMensagem} className="mt-3">
            <input type="hidden" name="id" value={Number(mensagem.id)} />
            <p className="text-xs leading-snug text-gray-600">
              Excluir <strong className="text-gray-900">“{String(mensagem.nome)}”</strong>? Não é possível desfazer.
            </p>
            <div className="mt-2.5">
              <button className={botaoCompacto}>
                Confirmar exclusão
              </button>
            </div>
          </form>
        </details>
      </main>
    </Shell>
  );
}
