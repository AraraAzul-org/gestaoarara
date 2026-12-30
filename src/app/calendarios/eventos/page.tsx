import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { Shell } from "@/components/Shell";
import { Voltar } from "@/components/Voltar";
import { dataBR } from "@/lib/data";
import { excluirEvento, salvarEvento } from "./actions";
import { botao, botaoCompacto, botaoIcone, IconeEditar, IconeExcluir, IconeSalvar } from "@/components/Botoes";

export const instant = false;

const campo =
  "w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:border-azul focus:outline-none focus:ring-2 focus:ring-azul/20";
const rotulo = "text-[11px] font-medium uppercase tracking-wide text-gray-600";

type CalendarioOpcao = {
  idcalendario: number;
  descricao: string;
  cor: string;
  idsecao: number | null;
  secao: { nome: string } | { nome: string }[] | null;
};

type EventoLista = {
  idevento: number;
  idcalendario: number;
  titulo: string;
  datainicial: string;
  horainicial: string | null;
  datafinal: string | null;
  horafinal: string | null;
  local_nome: string | null;
  local_endereco: string | null;
  localizacao: string | null;
  origem: string | null;
  calendario: { descricao: string; cor: string } | { descricao: string; cor: string }[] | null;
};

export default async function EventosPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erro?: string; editar?: string }>;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("calendario_eventos")) redirect("/");

  const params = await searchParams;
  const editarId = params.editar ? Number(params.editar) : 0;

  const [{ data: calendariosData }, { data: eventosData }] = await Promise.all([
    supabase
      .from("calendario")
      .select("idcalendario, descricao, cor, idsecao, secao:idsecao(nome)")
      .order("descricao"),
    supabase
      .from("evento")
      .select(
        "idevento, idcalendario, titulo, datainicial, horainicial, datafinal, horafinal, local_nome, localizacao, origem, calendario:idcalendario(descricao, cor)",
      )
      .order("datainicial", { ascending: false })
      .order("horainicial", { ascending: false }),
  ]);

  const calendarios = ((calendariosData ?? []) as CalendarioOpcao[]).map((c) => ({
    ...c,
    secaoNome: Array.isArray(c.secao) ? (c.secao[0]?.nome ?? null) : (c.secao?.nome ?? null),
  }));

  // Diretor (função que avalia) escolhe qualquer calendário. Os demais recebem
  // o calendário da própria seção; sem calendário para a seção, não cadastra.
  const calendarioFixo = eu.diretor ? null : (calendarios.find((c) => c.idsecao === eu.idsecao) ?? null);
  const podeCadastrar = eu.diretor || !!calendarioFixo;

  const eventos = ((eventosData ?? []) as EventoLista[]).map((e) => {
    const cal = Array.isArray(e.calendario) ? e.calendario[0] : e.calendario;
    return { ...e, calendarioNome: cal?.descricao ?? "—", calendarioCor: cal?.cor ?? "#d1d5db" };
  });
  const editar = editarId ? eventos.find((e) => e.idevento === editarId) : undefined;

  return (
    <Shell>
      <main className="w-full p-4">
        <Voltar href="/calendarios" />
        <h1 className="mt-2 text-xl font-semibold text-azul">Eventos</h1>
        {params.erro && <p className="mt-3 rounded bg-red-50 p-2 text-sm text-red-700">{params.erro}</p>}
        {params.ok && <p className="mt-3 rounded bg-green-50 p-2 text-sm text-green-800">{params.ok}</p>}

        {/* A key remonta o formulário ao entrar/sair de uma edição: é o que
            garante que os defaultValue (calendário, datas, título...) sejam
            reaplicados também na navegação dentro da mesma rota. */}
        {podeCadastrar ? (
          <form
            key={editar ? `editar-${editar.idevento}` : "novo"}
            action={salvarEvento}
            className="mt-4 grid max-w-4xl gap-3 rounded-lg border border-gray-200 border-l-4 border-l-amarelo bg-white p-4 shadow-sm sm:grid-cols-2"
          >
            {editar ? <input type="hidden" name="id" value={editar.idevento} /> : null}
            <label className="flex flex-col gap-1">
              <span className={rotulo}>Calendário {eu.diretor ? "*" : ""}</span>
              {eu.diretor ? (
                <select
                  name="idcalendario"
                  defaultValue={editar ? String(editar.idcalendario) : ""}
                  required
                  className={campo}
                >
                  <option value="" disabled>Selecione</option>
                  {calendarios.map((c) => (
                    <option key={c.idcalendario} value={c.idcalendario}>
                      {c.descricao}{c.secaoNome ? ` — ${c.secaoNome}` : " — geral"}
                    </option>
                  ))}
                </select>
              ) : (
                <>
                  <input
                    value={calendarioFixo?.descricao ?? ""}
                    readOnly
                    tabIndex={-1}
                    aria-readonly="true"
                    className={`${campo} cursor-default bg-gray-50 text-gray-700`}
                  />
                  <input type="hidden" name="idcalendario" value={calendarioFixo?.idcalendario ?? ""} />
                  <span className="text-xs text-gray-500">
                    Definido automaticamente pela sua seção. Só um diretor pode escolher outro calendário.
                  </span>
                </>
              )}
            </label>
            <label className="flex flex-col gap-1">
              <span className={rotulo}>Título *</span>
              <input name="titulo" required defaultValue={editar?.titulo ?? ""} className={campo} placeholder="Ex.: Acampamento de abril" />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1">
                <span className={rotulo}>Data inicial *</span>
                <input name="datainicial" type="date" required defaultValue={editar?.datainicial?.slice(0, 10) ?? ""} className={campo} />
              </label>
              <label className="flex flex-col gap-1">
                <span className={rotulo}>Hora inicial</span>
                <input name="horainicial" type="time" defaultValue={editar?.horainicial?.slice(0, 5) ?? ""} className={campo} />
              </label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1">
                <span className={rotulo}>Data final</span>
                <input name="datafinal" type="date" defaultValue={editar?.datafinal?.slice(0, 10) ?? ""} className={campo} />
              </label>
              <label className="flex flex-col gap-1">
                <span className={rotulo}>Hora final</span>
                <input name="horafinal" type="time" defaultValue={editar?.horafinal?.slice(0, 5) ?? ""} className={campo} />
              </label>
            </div>
            <label className="flex flex-col gap-1">
              <span className={rotulo}>Nome do local</span>
              <input name="local_nome" defaultValue={editar?.local_nome ?? ""} className={campo} placeholder="Ex.: ACM — Sede de campo" />
            </label>
            <label className="flex flex-col gap-1">
              <span className={rotulo}>Endereço</span>
              <input name="local_endereco" defaultValue={editar?.local_endereco ?? ""} className={campo} placeholder="Ex.: Rod. BR-040, km 12" />
            </label>
            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className={rotulo}>Localização (link do mapa)</span>
              <input name="localizacao" type="url" defaultValue={editar?.localizacao ?? ""} className={campo} placeholder="https://maps.app.goo.gl/..." />
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-gray-700 sm:col-span-2">
              <input
                type="checkbox"
                name="feriado"
                defaultChecked={editar?.origem === "feriado"}
                className="h-4 w-4 accent-azul"
              />
              Feriado <span className="text-azul" aria-hidden>★</span>
              <span className="text-xs text-gray-500">
                Marca o evento como feriado — na Consulta ele aparece com o marcador ★ e borda tracejada
                (use também para cadastrar um feriado manualmente, sem precisar importar).
              </span>
            </label>
            <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
              <button className={botao}>
                <IconeSalvar />
                {editar ? "Salvar alterações" : "Salvar evento"}
              </button>
              {editar && (
                <Link href="/calendarios/eventos" className="text-xs font-medium text-azul underline">
                  Cancelar edição
                </Link>
              )}
              <span className="text-xs text-gray-500">
                Horas são opcionais; quando a data e a hora finais estiverem preenchidas, o fim não pode vir antes do início.
              </span>
            </div>
          </form>
        ) : (
          <div className="mt-4 rounded bg-red-50 p-3 text-sm text-red-700">
            Sua seção ainda não tem calendário cadastrado. Peça à direção para criar em Calendários antes de cadastrar
            eventos.
          </div>
        )}

        <div className="mt-6 overflow-x-auto rounded-lg border border-gray-200 bg-white">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-700">
              <tr>
                <th className="px-3 py-2">Início</th>
                <th className="px-3 py-2">Fim</th>
                <th className="px-3 py-2">Título</th>
                <th className="px-3 py-2">Calendário</th>
                <th className="px-3 py-2">Local</th>
                <th className="px-3 py-2">Mapa</th>
                <th className="px-3 py-2">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {eventos.map((e) => (
                <tr key={e.idevento} className="align-top">
                  <td className="whitespace-nowrap px-3 py-2">
                    {dataBR(e.datainicial)}
                    {e.horainicial && <span className="text-gray-600"> {e.horainicial.slice(0, 5)}</span>}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-gray-600">
                    {e.datafinal ? (
                      <>
                        {dataBR(e.datafinal)} {e.horafinal ? e.horafinal.slice(0, 5) : ""}
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-3 py-2 font-medium text-gray-900">
                    {e.origem === "feriado" && <span className="mr-1 text-azul" aria-hidden>★</span>}
                    {e.titulo}
                  </td>
                  <td className="px-3 py-2">
                    <span
                      aria-hidden
                      className="mr-1.5 inline-block h-3 w-3 rounded-full border border-black/15 align-middle"
                      style={{ backgroundColor: e.calendarioCor }}
                    />
                    {e.calendarioNome}
                  </td>
                  <td className="px-3 py-2">{e.local_nome ?? "—"}</td>
                  <td className="px-3 py-2">
                    {e.localizacao ? (
                      <a href={e.localizacao} target="_blank" rel="noreferrer" className="text-xs font-medium text-azul underline">
                        Ver mapa
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-1.5">
                      <Link
                        href={`/calendarios/eventos?editar=${e.idevento}`}
                        className={botaoIcone}
                        title="Editar"
                        aria-label={`Editar ${e.titulo}`}
                      >
                        <IconeEditar className="icone-acao" />
                      </Link>
                      <details className="relative">
                        <summary title="Excluir" aria-label={`Excluir ${e.titulo}`} className={botaoIcone}>
                          <IconeExcluir className="icone-acao" />
                        </summary>
                        <div className="absolute right-0 z-10 mt-1 w-64 rounded border border-gray-200 bg-white p-3 text-xs text-gray-700 shadow-lg">
                          <p>Excluir o evento “{e.titulo}”?</p>
                          <form action={excluirEvento} className="mt-2">
                            <input type="hidden" name="id" value={e.idevento} />
                            <button className={botaoCompacto}>
                              <IconeExcluir />
                              Confirmar exclusão
                            </button>
                          </form>
                        </div>
                      </details>
                    </div>
                  </td>
                </tr>
              ))}
              {!eventos.length && (
                <tr>
                  <td className="px-3 py-4 text-gray-500" colSpan={7}>
                    Nenhum evento cadastrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </Shell>
  );
}
