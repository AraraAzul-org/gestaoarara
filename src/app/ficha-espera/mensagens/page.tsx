import Link from "next/link";
import { redirect } from "next/navigation";
import { Shell } from "@/components/Shell";
import { carregarEu } from "@/lib/eu";
import { createClient } from "@/lib/supabase/server";
import { salvarMensagem } from "../actions";

export const instant = false;

const campo =
  "w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:border-azul focus:outline-none focus:ring-2 focus:ring-azul/20";
const rotulo = "text-[11px] font-medium uppercase tracking-wide text-gray-600";
const btn =
  "rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul/40 focus-visible:ring-offset-1";

const VARIAVEIS =
  "{{nome_contato}} {{nome_candidato}} {{numero_inscricao}} {{secao}} {{data_chamada}} {{hora_chamada}} {{local_reuniao}} {{nome_gestor}}";

type Mensagem = { id: number; nome: string; ativo: boolean };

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
    .select("id,nome,ativo")
    .order("nome");
  const mensagens = (data ?? []) as Mensagem[];

  return (
    <Shell>
      <main className="max-w-3xl p-4">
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

        <ul className="mt-4 divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white shadow-sm">
          {!mensagens.length && (
            <li className="px-4 py-8 text-center text-sm text-gray-500">Nenhuma mensagem cadastrada.</li>
          )}
          {mensagens.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-2 px-4 py-3">
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-gray-900">{m.nome}</span>
              <span className={`rounded px-2 py-0.5 text-xs font-medium ${m.ativo ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-600"}`}>
                {m.ativo ? "Ativa" : "Inativa"}
              </span>
              <Link
                href={`/ficha-espera/mensagens/${m.id}`}
                className="rounded border border-azul px-3 py-1.5 text-sm font-medium text-azul hover:bg-azul/5"
              >
                Editar
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </Shell>
  );
}
