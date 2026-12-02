import { redirect } from "next/navigation";
import { Shell } from "@/components/Shell";
import { carregarEu } from "@/lib/eu";
import { createClient } from "@/lib/supabase/server";
import { excluirMensagem, salvarMensagem } from "../actions";

export const instant = false;

const campo =
  "w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:border-azul focus:outline-none focus:ring-2 focus:ring-azul/20";
const rotulo = "text-[11px] font-medium uppercase tracking-wide text-gray-600";
const btn =
  "rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul/40 focus-visible:ring-offset-1";
const iconBtn =
  "inline-flex h-8 w-8 cursor-pointer list-none items-center justify-center rounded text-gray-400 hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300 [&::-webkit-details-marker]:hidden";

const VARIAVEIS =
  "{{nome_contato}} {{nome_candidato}} {{numero_inscricao}} {{secao}} {{data_chamada}} {{hora_chamada}} {{local_reuniao}} {{nome_gestor}}";

type Mensagem = { id: number; nome: string; corpo: string; ativo: boolean };

export default async function MensagensPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erro?: string }>;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("fichaespera_mensagens")) redirect("/");

  const { ok, erro } = await searchParams;
  const { data } = await supabase
    .from("ficha_espera_mensagem")
    .select("id,nome,corpo,ativo")
    .order("nome");
  const mensagens = (data ?? []) as Mensagem[];

  return (
    <Shell>
      <main className="max-w-4xl p-4">
        <h1 className="text-xl font-semibold text-azul">Mensagens — Ficha de Espera</h1>
        <p className="mt-1 text-sm text-gray-600">
          Cadastre quantos modelos de mensagem precisar. Eles ficam disponíveis na hora de enviar o WhatsApp ao candidato.
        </p>
        <p className="mt-2 rounded border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-600">
          Variáveis: <span className="font-mono">{VARIAVEIS}</span>. O envio é manual pelo gestor.
        </p>

        {erro && (
          <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {erro}
          </p>
        )}
        {ok && (
          <p role="status" className="mt-3 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">
            {ok}
          </p>
        )}

        <form
          action={salvarMensagem}
          className="mt-5 space-y-2 rounded-lg border border-gray-200 border-l-4 border-l-amarelo bg-white p-4 shadow-sm"
        >
          <label className="flex flex-col gap-1">
            <span className={rotulo}>Descrição</span>
            <input name="nome" required autoComplete="off" placeholder="Ex.: Convite para reunião" className={campo} />
          </label>
          <label className="flex flex-col gap-1">
            <span className={rotulo}>Corpo da mensagem</span>
            <textarea name="corpo" required rows={6} className={`${campo} font-mono`} />
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" name="ativo" defaultChecked className="size-4 rounded border-gray-300 accent-azul" />
            <span>Mensagem ativa</span>
          </label>
          <button className={btn}>Adicionar mensagem</button>
        </form>

        <ul className="mt-4 space-y-3">
          {!mensagens.length && (
            <li className="rounded-lg border border-gray-200 bg-white px-4 py-8 text-center text-sm text-gray-500">
              Nenhuma mensagem cadastrada.
            </li>
          )}
          {mensagens.map((m) => (
            <li key={m.id} className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-sm font-semibold text-gray-900">{m.nome}</h2>
                <span className={`rounded px-2 py-0.5 text-xs font-medium ${m.ativo ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-600"}`}>
                  {m.ativo ? "Ativa" : "Inativa"}
                </span>
              </div>
              <form action={salvarMensagem} className="mt-3 space-y-2">
                <input type="hidden" name="id" value={m.id} />
                <label className="flex flex-col gap-1">
                  <span className={rotulo}>Descrição</span>
                  <input name="nome" required defaultValue={m.nome} className={campo} />
                </label>
                <label className="flex flex-col gap-1">
                  <span className={rotulo}>Corpo da mensagem</span>
                  <textarea name="corpo" required rows={6} defaultValue={m.corpo} className={`${campo} font-mono`} />
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-2 text-sm text-gray-700">
                    <input type="checkbox" name="ativo" defaultChecked={m.ativo} className="size-4 rounded border-gray-300 accent-azul" />
                    <span>Mensagem ativa</span>
                  </label>
                  <button className={btn}>Salvar</button>
                </div>
              </form>
              <details className="relative mt-2">
                <summary className={iconBtn} aria-label={`Excluir ${m.nome}`} title="Excluir (clique novamente para cancelar)">
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="size-4 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.7]"
                  >
                    <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5" />
                  </svg>
                </summary>
                <form action={excluirMensagem} className="absolute right-0 z-20 mt-1 w-64 rounded-lg border border-gray-200 bg-white p-3 shadow-lg">
                  <input type="hidden" name="id" value={m.id} />
                  <p className="text-xs leading-snug text-gray-600">
                    Excluir <strong className="text-gray-900">“{m.nome}”</strong>? Não é possível desfazer.
                  </p>
                  <div className="mt-2.5 flex justify-end">
                    <button className="rounded bg-red-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-red-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300">
                      Confirmar exclusão
                    </button>
                  </div>
                </form>
              </details>
            </li>
          ))}
        </ul>
      </main>
    </Shell>
  );
}
