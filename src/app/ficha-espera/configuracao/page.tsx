import { redirect } from "next/navigation";
import { Shell } from "@/components/Shell";
import { carregarEu } from "@/lib/eu";
import { createClient } from "@/lib/supabase/server";
import { definirStatusInicial, salvarParametroFichaEspera, salvarStatusFichaEspera } from "../actions";
import { LinkPublicoQr } from "./LinkPublicoQr";

export const instant = false;

export default async function FichaEsperaConfig({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erro?: string }>;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("fichaespera_config")) redirect("/");

  const [{ data: parametros }, { data: statusRows }] = await Promise.all([
    supabase.from("ficha_espera_parametro").select("chave,valor,descricao").order("chave"),
    supabase.from("ficha_espera_status").select("codigo,tipo,nome,ordem,ativo").order("tipo").order("ordem").order("nome"),
  ]);
  const map = new Map((parametros ?? []).map((p) => [String((p as { chave: unknown }).chave), String((p as { valor: unknown }).valor || "")]));
  const assunto = map.get("email_confirmacao_assunto") || "Confirmação de inscrição na Ficha de Espera — nº {{numero_inscricao}}";
  const remetente = map.get("email_confirmacao_remetente") || "Grupo Escoteiro Arara Azul <contato@araraazul.org.br>";
  const statusInicial = map.get("status_inicial") || "lista_espera";
  type StatusRow = { codigo: string; tipo: string; nome: string; ordem: number; ativo: boolean };
  const statusList = (statusRows ?? []) as StatusRow[];
  const statusInscricao = statusList.filter((s) => s.tipo === "inscricao");
  const statusChamada = statusList.filter((s) => s.tipo === "chamada");
  const statusInicialOpcoes = statusInscricao.filter((s) => s.ativo);
  const sp = await searchParams;
  const linkPublico = "https://sitearara.vercel.app/ficha-espera-arara-azul";

  return (
    <Shell>
      <main className="max-w-5xl p-4">
        <h1 className="text-xl font-semibold text-azul">Configuração — Ficha de Espera</h1>
        <p className="mt-1 text-sm text-gray-600">Parâmetros operacionais do formulário público e das chamadas.</p>

        {sp.erro && <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{sp.erro}</p>}
        {sp.ok && <p role="status" className="mt-3 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">{sp.ok}</p>}

        <section className="mt-4 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-azul">Link público</h2>
          <LinkPublicoQr link={linkPublico} />
          <p className="mt-2 text-xs text-gray-500">Compartilhe este link no site/redes. O formulário grava no mesmo banco do sistema de gestão.</p>
        </section>

        <section className="mt-4 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-azul">E-mail de confirmação (Resend)</h2>
          <p className="mt-1 text-xs text-gray-500">Resend configurado para o domínio <strong>araraazul.org.br</strong>. O assunto/remetente podem ser parametrizados; o corpo base é gerado pelo sistema com os dados da inscrição e cópia interna registrada.</p>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            <form action={salvarParametroFichaEspera} className="space-y-2">
              <input type="hidden" name="chave" value="email_confirmacao_assunto" />
              <input type="hidden" name="descricao" value="Assunto do e-mail de confirmação" />
              <label className="text-sm font-medium text-gray-700">Assunto
                <input name="valor" defaultValue={assunto} className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm" />
              </label>
              <button className="rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro">Salvar assunto</button>
            </form>
            <form action={salvarParametroFichaEspera} className="space-y-2">
              <input type="hidden" name="chave" value="email_confirmacao_remetente" />
              <input type="hidden" name="descricao" value="Remetente do e-mail de confirmação" />
              <label className="text-sm font-medium text-gray-700">Remetente
                <input name="valor" defaultValue={remetente} className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm" />
              </label>
              <button className="rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro">Salvar remetente</button>
            </form>
          </div>
        </section>

        <section className="mt-4 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-azul">Cadastro de status</h2>
          <p className="mt-1 text-xs text-gray-500">
            Nomes exibidos podem ser editados e status ativados/desativados. O <strong>código</strong> interno não muda
            (é o que fica salvo em cada inscrição/chamada). Não é possível incluir novos códigos por aqui.
          </p>

          {/* Status inicial usado ao inserir uma nova Ficha de Espera. */}
          <form action={definirStatusInicial} className="mt-3 flex flex-wrap items-end gap-2 rounded border border-gray-200 bg-gray-50 p-3">
            <label className="text-sm font-medium text-gray-700">Status inicial ao inserir uma Ficha de Espera
              <select name="codigo" defaultValue={statusInicial} className="mt-1 block w-64 rounded border border-gray-300 px-3 py-2 text-sm">
                {statusInicialOpcoes.map((s) => <option key={s.codigo} value={s.codigo}>{s.nome}</option>)}
              </select>
            </label>
            <button className="rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro">Salvar status inicial</button>
            <span className="text-xs text-gray-500">Padrão: <code>lista_espera</code> (Aguardando). Usado pela RPC <code>ficha_espera_criar_inscricao</code>, inclusive pelo formulário público.</span>
          </form>

          <div className="mt-4 grid gap-6 md:grid-cols-2">
            {[
              { titulo: "Status da inscrição", tipo: "inscricao", itens: statusInscricao },
              { titulo: "Status da chamada", tipo: "chamada", itens: statusChamada },
            ].map((grupo) => (
              <div key={grupo.tipo}>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">{grupo.titulo}</h3>
                <ul className="mt-2 space-y-2">
                  {grupo.itens.map((s) => (
                    <li key={`${s.tipo}:${s.codigo}`}>
                      <form action={salvarStatusFichaEspera} className="flex flex-wrap items-center gap-2 rounded border border-gray-200 p-2">
                        <input type="hidden" name="codigo" value={s.codigo} />
                        <input type="hidden" name="tipo" value={s.tipo} />
                        <input name="nome" defaultValue={s.nome} required className="min-w-40 flex-1 rounded border border-gray-300 px-2 py-1.5 text-sm" />
                        <label className="flex items-center gap-1 text-xs text-gray-600">
                          <input type="number" name="ordem" defaultValue={s.ordem} className="w-16 rounded border border-gray-300 px-2 py-1.5 text-sm" /> ordem
                        </label>
                        <label className="flex items-center gap-1 text-xs text-gray-600">
                          <input type="checkbox" name="ativo" defaultChecked={s.ativo} /> ativo
                        </label>
                        <button className="rounded border border-azul px-2.5 py-1 text-xs font-medium text-azul hover:bg-azul/5">Salvar</button>
                        <code className="w-full text-[10px] text-gray-400">{s.codigo}</code>
                      </form>
                    </li>
                  ))}
                  {!grupo.itens.length && <li className="text-sm text-gray-500">Nenhum status.</li>}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-4 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-azul">Mensagens de WhatsApp</h2>
          <p className="mt-2 text-sm text-gray-700">
            Os modelos de mensagem agora ficam no cadastro <strong>Lista de Espera → Mensagens</strong>, onde é possível criar quantas mensagens quiser.
          </p>
        </section>
      </main>
    </Shell>
  );
}
