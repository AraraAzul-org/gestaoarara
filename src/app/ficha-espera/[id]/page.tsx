import { notFound, redirect } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Voltar } from "@/components/Voltar";
import { carregarEu } from "@/lib/eu";
import { dataBR, dataHoraBR } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import {
  ROTULO_STATUS_CHAMADA,
  ROTULO_STATUS_INSCRICAO,
  STATUS_CHAMADA,
  STATUS_INSCRICAO,
  aplicarTemplate,
  formatarDataHoraInput,
  normalizarDiagnosticos,
  type ChamadaFichaEspera,
  type InscricaoFichaEspera,
} from "@/lib/ficha-espera";
import { atualizarStatusInscricao, reenviarConfirmacao, salvarChamada } from "../actions";
import { CopiarTexto } from "./CopiarTexto";

export const instant = false;

function Item({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <div className="text-[11px] font-medium uppercase tracking-wide text-gray-500">{label}</div>
      <div className="mt-0.5 whitespace-pre-wrap text-sm text-gray-900">{value?.trim() ? value : "—"}</div>
    </div>
  );
}

export default async function FichaEsperaDetalhe({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; erro?: string }>;
}) {
  const { id: idTexto } = await params;
  const id = Number(idTexto);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("fichaespera")) redirect("/");

  const [{ data: insc }, { data: chamadas }, { data: paramsWa }, { data: auditoria }, { data: emails }] = await Promise.all([
    supabase.from("ficha_espera_inscricao").select("*").eq("id", id).maybeSingle(),
    supabase.from("ficha_espera_chamada").select("*").eq("inscricao_id", id).order("created_at", { ascending: false }),
    supabase.from("ficha_espera_parametro").select("valor").eq("chave", "whatsapp_convite_modelo").maybeSingle(),
    supabase.from("ficha_espera_auditoria").select("id,acao,detalhes,created_at").eq("inscricao_id", id).order("created_at", { ascending: false }).limit(20),
    supabase.from("ficha_espera_email_log").select("id,tipo,status,erro,created_at,destinatario").eq("inscricao_id", id).order("created_at", { ascending: false }).limit(10),
  ]);
  if (!insc) notFound();
  const inscricao = insc as InscricaoFichaEspera;
  const chamadasList = (chamadas ?? []) as ChamadaFichaEspera[];
  const ultimaChamada = chamadasList[0];
  const templateWa = String(paramsWa?.valor || "Olá, {{nome_contato}}! Aqui é do Grupo Escoteiro Arara Azul — 15º GO.\n\nInscrição nº {{numero_inscricao}} de {{nome_candidato}} ({{secao}}).\n\nData: {{data_chamada}} às {{hora_chamada}} em {{local_reuniao}}.\n\n{{nome_gestor}}");
  const dataChamada = ultimaChamada?.data_chamada ? new Date(ultimaChamada.data_chamada) : null;
  const waTexto = aplicarTemplate(templateWa, {
    nome_contato: inscricao.nome_mae || inscricao.nome_pai || inscricao.nome_candidato,
    nome_candidato: inscricao.nome_candidato,
    numero_inscricao: inscricao.numero_inscricao,
    secao: inscricao.secao_ingresso,
    data_chamada: dataChamada ? dataChamada.toLocaleDateString("pt-BR") : "[data]",
    hora_chamada: dataChamada ? dataChamada.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "[hora]",
    local_reuniao: "[local]",
    nome_gestor: eu.nome || "Gestor",
  });
  const waLink = `https://wa.me/55${String(inscricao.telefone || "").replace(/\D/g, "")}?text=${encodeURIComponent(waTexto)}`;
  const sp = await searchParams;
  const diagnosticos = normalizarDiagnosticos(inscricao.diagnosticos);

  return (
    <Shell>
      <main className="max-w-6xl p-4">
        <Voltar href="/ficha-espera" />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-semibold text-azul">Inscrição {inscricao.numero_inscricao}</h1>
            <p className="text-sm text-gray-600">{inscricao.nome_candidato} · {inscricao.secao_ingresso}</p>
          </div>
          <form action={reenviarConfirmacao}>
            <input type="hidden" name="id" value={inscricao.id} />
            <button className="rounded border border-azul px-3 py-1.5 text-sm font-medium text-azul hover:bg-azul/5">Reenviar confirmação</button>
          </form>
        </div>

        {sp.erro && <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{sp.erro}</p>}
        {sp.ok && <p role="status" className="mt-3 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">{sp.ok}</p>}

        <div className="mt-4 grid gap-4 lg:grid-cols-[2fr_1fr]">
          <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-azul">Dados da inscrição</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <Item label="E-mail" value={inscricao.email} />
              <Item label="Telefone" value={inscricao.telefone} />
              <Item label="Data de nascimento" value={dataBR(inscricao.data_nascimento)} />
              <Item label="CEP / Endereço" value={`${inscricao.cep} — ${inscricao.endereco}`} />
              <Item label="Nome da mãe" value={inscricao.nome_mae} />
              <Item label="Nome do pai" value={inscricao.nome_pai} />
              <Item label="Familiar no grupo" value={inscricao.possui_familiar ? `Sim — ${inscricao.familiar_nome || ""} (${inscricao.familiar_secao || ""})` : "Não"} />
              <Item label="Amigo no grupo" value={inscricao.possui_amigo ? `Sim — ${inscricao.amigo_nome || ""} (${inscricao.amigo_secao || ""})` : "Não"} />
              <Item label="Medicação" value={inscricao.uso_medicacao ? `Sim — ${inscricao.medicacao_info || ""}` : "Não"} />
              <Item label="Autismo" value={inscricao.autismo ? `Sim — ${inscricao.autismo_suporte || ""}` : "Não"} />
              <Item label="Diagnósticos/condições" value={diagnosticos.join(", ") || "—"} />
              <Item label="Outra condição" value={inscricao.outra_condicao} />
              <div className="md:col-span-2"><Item label="Observações gerais" value={inscricao.observacoes} /></div>
              <Item label="E-mail confirmação" value={`${inscricao.confirmacao_email_status || "—"}${inscricao.confirmacao_email_enviada_em ? ` em ${dataHoraBR(inscricao.confirmacao_email_enviada_em)}` : ""}${inscricao.confirmacao_email_erro ? ` — ${inscricao.confirmacao_email_erro}` : ""}`} />
              <Item label="Criada em" value={dataHoraBR(inscricao.created_at)} />
            </div>
          </section>

          <div className="space-y-4">
            <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-azul">Status</h2>
              <form action={atualizarStatusInscricao} className="mt-3 space-y-2">
                <input type="hidden" name="id" value={inscricao.id} />
                <select name="status" defaultValue={inscricao.status} className="w-full rounded border border-gray-300 px-3 py-2 text-sm">
                  {STATUS_INSCRICAO.map((s) => <option key={s} value={s}>{ROTULO_STATUS_INSCRICAO[s]}</option>)}
                </select>
                <button className="rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro">Salvar status</button>
              </form>
            </section>

            <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-azul">WhatsApp (manual)</h2>
              <p className="mt-1 text-xs text-gray-500">Texto gerado a partir do modelo de parâmetros. O envio é manual pelo gestor.</p>
              <textarea readOnly value={waTexto} rows={10} className="mt-3 w-full rounded border border-gray-300 bg-gray-50 px-3 py-2 text-xs" />
              <div className="mt-2 flex flex-wrap gap-2">
                <CopiarTexto texto={waTexto} />
                <a href={waLink} target="_blank" rel="noreferrer" className="rounded bg-green-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-700">Abrir WhatsApp</a>
              </div>
            </section>
          </div>
        </div>

        <section className="mt-4 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-azul">Controle de chamadas</h2>
          <form action={salvarChamada} className="mt-3 grid gap-2 md:grid-cols-4">
            <input type="hidden" name="inscricao_id" value={inscricao.id} />
            <label className="text-sm">Data/hora
              <input type="datetime-local" name="data_chamada" defaultValue={formatarDataHoraInput(ultimaChamada?.data_chamada)} className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm" />
            </label>
            <label className="text-sm">Status
              <select name="status" defaultValue={ultimaChamada?.status || "agendado"} className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm">
                {STATUS_CHAMADA.map((s) => <option key={s} value={s}>{ROTULO_STATUS_CHAMADA[s]}</option>)}
              </select>
            </label>
            <label className="text-sm md:col-span-2">Observações
              <input name="observacoes" defaultValue={ultimaChamada?.observacoes || ""} className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm" />
            </label>
            <div className="md:col-span-4">
              <button className="rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro">{ultimaChamada ? "Salvar nova chamada / atualizar" : "Registrar chamada"}</button>
            </div>
          </form>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b bg-gray-50 text-xs uppercase tracking-wide text-gray-500"><th className="px-3 py-2">Data</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Observações</th><th className="px-3 py-2">Registrado</th></tr></thead>
              <tbody className="divide-y divide-gray-100">
                {chamadasList.map((c) => (
                  <tr key={c.id}>
                    <td className="px-3 py-2">{c.data_chamada ? dataHoraBR(c.data_chamada) : "—"}</td>
                    <td className="px-3 py-2">{ROTULO_STATUS_CHAMADA[c.status] || c.status}</td>
                    <td className="px-3 py-2">{c.observacoes || "—"}</td>
                    <td className="px-3 py-2 text-xs text-gray-500">{dataHoraBR(c.created_at)}</td>
                  </tr>
                ))}
                {!chamadasList.length && <tr><td colSpan={4} className="px-3 py-4 text-center text-sm text-gray-500">Nenhuma chamada registrada.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-azul">Auditoria</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {(auditoria ?? []).map((a) => {
                const item = a as { id: number; acao: string; created_at: string };
                return (
                  <li key={item.id} className="border-b border-gray-100 pb-2">
                    <div className="font-medium text-gray-800">{item.acao}</div>
                    <div className="text-xs text-gray-500">{dataHoraBR(item.created_at)}</div>
                  </li>
                );
              })}
              {!auditoria?.length && <li className="text-gray-500">Sem registros.</li>}
            </ul>
          </section>
          <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-azul">Log de e-mails</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {(emails ?? []).map((e) => {
                const item = e as { id: number; tipo: string; status: string; destinatario: string; erro: string | null; created_at: string };
                return (
                  <li key={item.id} className="border-b border-gray-100 pb-2">
                    <div className="font-medium text-gray-800">{item.tipo} — {item.status} <span className="font-normal text-gray-500">({item.destinatario})</span></div>
                    {item.erro ? <div className="text-xs text-red-600">{item.erro}</div> : null}
                    <div className="text-xs text-gray-500">{dataHoraBR(item.created_at)}</div>
                  </li>
                );
              })}
              {!emails?.length && <li className="text-gray-500">Sem envios registrados.</li>}
            </ul>
          </section>
        </div>
      </main>
    </Shell>
  );
}
