import { redirect } from "next/navigation";
import { Shell } from "@/components/Shell";
import { carregarEu } from "@/lib/eu";
import { createClient } from "@/lib/supabase/server";
import { salvarParametroFichaEspera } from "../actions";

export const instant = false;

const PADRAO_WA = `Olá, {{nome_contato}}! Aqui é do Grupo Escoteiro Arara Azul — 15º GO.

Estamos entrando em contato sobre a inscrição nº {{numero_inscricao}} de {{nome_candidato}} ({{secao}}) na ficha de espera.

Gostaríamos de convidá-lo(a) para uma reunião no dia {{data_chamada}} às {{hora_chamada}}, em {{local_reuniao}}.

Por favor, confirme se poderá comparecer respondendo esta mensagem.

Atenciosamente,
{{nome_gestor}}`;

export default async function FichaEsperaConfig({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erro?: string }>;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("fichaespera")) redirect("/");

  const { data: parametros } = await supabase.from("ficha_espera_parametro").select("chave,valor,descricao").order("chave");
  const map = new Map((parametros ?? []).map((p) => [String((p as { chave: unknown }).chave), String((p as { valor: unknown }).valor || "")]));
  const wa = map.get("whatsapp_convite_modelo") || PADRAO_WA;
  const assunto = map.get("email_confirmacao_assunto") || "Confirmação de inscrição na Ficha de Espera — nº {{numero_inscricao}}";
  const remetente = map.get("email_confirmacao_remetente") || "Grupo Escoteiro Arara Azul <contato@araraazul.org.br>";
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
          <p className="mt-2 rounded border border-gray-200 bg-gray-50 px-3 py-2 text-sm font-mono text-gray-800 break-all">{linkPublico}</p>
          <p className="mt-2 text-xs text-gray-500">Compartilhe este link no site/redes. O formulário grava no mesmo banco do sistema de gestão.</p>
        </section>

        <section className="mt-4 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-azul">Modelo WhatsApp</h2>
          <p className="mt-1 text-xs text-gray-500">Variáveis: {"{{nome_contato}} {{nome_candidato}} {{numero_inscricao}} {{secao}} {{data_chamada}} {{hora_chamada}} {{local_reuniao}} {{nome_gestor}}"}. O envio é manual pelo gestor.</p>
          <form action={salvarParametroFichaEspera} className="mt-3 space-y-2">
            <input type="hidden" name="chave" value="whatsapp_convite_modelo" />
            <input type="hidden" name="descricao" value="Modelo de mensagem WhatsApp para convite de chamada" />
            <textarea name="valor" defaultValue={wa} rows={12} className="w-full rounded border border-gray-300 px-3 py-2 text-sm font-mono" />
            <button className="rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro">Salvar modelo WhatsApp</button>
          </form>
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
      </main>
    </Shell>
  );
}
