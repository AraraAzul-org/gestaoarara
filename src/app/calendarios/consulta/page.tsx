import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { Shell } from "@/components/Shell";
import { Voltar } from "@/components/Voltar";
import { dataBR } from "@/lib/data";
import { botao, botaoCompacto } from "@/components/Botoes";

export const instant = false;

type CalendarioOpcao = { idcalendario: number; descricao: string; cor: string; idsecao: number | null };
type EventoCalendario = {
  idevento: number;
  idcalendario: number;
  titulo: string;
  datainicial: string;
  horainicial: string;
  datafinal: string | null;
  horafinal: string | null;
  local_nome: string | null;
  localizacao: string | null;
  origem: string | null;
};

const NOMES_DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const NOME_MESES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

const pad2 = (n: number) => String(n).padStart(2, "0");
const iso = (ano: number, mes: number, dia: number) => `${ano}-${pad2(mes)}-${pad2(dia)}`;

// "YYYY-MM" do parâmetro; inválido/vazio cai no mês atual (fuso local).
function mesDoParametro(bruto: string | undefined) {
  const hoje = new Date();
  const m = /^(\d{4})-(\d{2})$/.exec(bruto ?? "");
  if (!m) return { ano: hoje.getFullYear(), mes: hoje.getMonth() + 1 };
  const ano = Number(m[1]);
  const mes = Number(m[2]);
  if (mes < 1 || mes > 12 || ano < 2000 || ano > 2100) return { ano: hoje.getFullYear(), mes: hoje.getMonth() + 1 };
  return { ano, mes };
}

// Semana começa no domingo: desloca até o domingo anterior ao dia 1.
function semanasDoMes(ano: number, mes: number) {
  const totalDias = new Date(ano, mes, 0).getDate();
  const primeiroDiaSemana = new Date(ano, mes - 1, 1).getDay();
  const celulas: { dia: number | null; iso: string }[] = [];
  for (let i = 0; i < primeiroDiaSemana; i++) celulas.push({ dia: null, iso: "" });
  for (let dia = 1; dia <= totalDias; dia++) celulas.push({ dia, iso: iso(ano, mes, dia) });
  while (celulas.length % 7 !== 0) celulas.push({ dia: null, iso: "" });
  const semanas: { dia: number | null; iso: string }[][] = [];
  for (let i = 0; i < celulas.length; i += 7) semanas.push(celulas.slice(i, i + 7));
  return semanas;
}

// O evento ocupa o dia quando a data está entre o início e o fim (fim vazio = só o início).
const cobre = (e: { datainicial: string; datafinal: string | null }, diaIso: string) =>
  e.datainicial <= diaIso && diaIso <= (e.datafinal ?? e.datainicial);

export default async function ConsultaCalendarioPage({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string; cal?: string | string[] }>;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("calendario_consulta")) redirect("/");

  const params = await searchParams;
  const { ano, mes } = mesDoParametro(params.mes);

  const [{ data: calendariosData }, { data: eventosData }] = await Promise.all([
    supabase
      .from("calendario")
      .select("idcalendario, descricao, cor, idsecao")
      .order("descricao"),
    supabase
      .from("evento")
      .select(
        "idevento, idcalendario, titulo, datainicial, horainicial, datafinal, horafinal, local_nome, localizacao, origem",
      )
      .order("datainicial")
      .order("horainicial"),
  ]);

  // Diretor vê todos; demais veem os calendários gerais (sem seção) + o da própria seção.
  const aplicaveis = ((calendariosData ?? []) as CalendarioOpcao[]).filter(
    (c) => eu.diretor || c.idsecao === null || c.idsecao === eu.idsecao,
  );

  // Marcação: padrão = todos os aplicáveis; com parâmetro, só os que continuam aplicáveis.
  const idsMarcadosParam = (Array.isArray(params.cal) ? params.cal : params.cal ? [params.cal] : [])
    .map(Number)
    .filter((id) => aplicaveis.some((c) => c.idcalendario === id));
  const selecionados = new Set(idsMarcadosParam.length ? idsMarcadosParam : aplicaveis.map((c) => c.idcalendario));

  const inicioMes = iso(ano, mes, 1);
  const fimMes = iso(ano, mes, new Date(ano, mes, 0).getDate());
  // Evento entra no mês quando o período dele intersecta o mês
  // (início ainda dentro do mês e fim não anterior ao dia 1).
  const eventos = (eventosData ?? [] as EventoCalendario[])
    .filter(
      (e) =>
        selecionados.has(Number(e.idcalendario)) &&
        e.datainicial <= fimMes &&
        (e.datafinal ?? e.datainicial) >= inicioMes,
    );

  const contagemPorCalendario = new Map<number, number>();
  for (const e of eventos) {
    const chave = Number(e.idcalendario);
    contagemPorCalendario.set(chave, (contagemPorCalendario.get(chave) ?? 0) + 1);
  }

  const semanas = semanasDoMes(ano, mes);
  const hojeIso = iso(new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate());

  const anterior = mes === 1 ? { ano: ano - 1, mes: 12 } : { ano, mes: mes - 1 };
  const proximo = mes === 12 ? { ano: ano + 1, mes: 1 } : { ano, mes: mes + 1 };
  const filaCal = [...selecionados].map((id) => `cal=${id}`).join("&");
  const sufixo = filaCal ? `&${filaCal}` : "";
  const hrefMes = (dest: { ano: number; mes: number }) =>
    `/calendarios/consulta?mes=${dest.ano}-${pad2(dest.mes)}${sufixo}`;

  const nomeMes = `${NOME_MESES[mes - 1]} de ${ano}`;

  return (
    <Shell>
      <main className="w-full p-4">
        <Voltar href="/calendarios" />
        <h1 className="mt-2 text-xl font-semibold text-azul">Consulta de calendário</h1>
        <p className="mt-1 text-sm text-gray-600">
          {eu.diretor
            ? "Como diretor, você pode ver todos os calendários do Grupo."
            : "Você vê os calendários gerais e o da sua seção."}{" "}
          Marque ou desmarque os calendários e clique em Atualizar.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Link href={hrefMes(anterior)} className={botaoCompacto} aria-label="Mês anterior">◀</Link>
          <span className="min-w-44 text-center text-lg font-bold text-azul">{nomeMes}</span>
          <Link href={hrefMes(proximo)} className={botaoCompacto} aria-label="Próximo mês">▶</Link>
          <Link href={`/calendarios/consulta?mes=${hojeIso.slice(0, 7)}${sufixo}`} className={botaoCompacto}>Hoje</Link>
          <span className="ml-auto rounded bg-gray-50 px-2 py-1 text-xs font-medium text-gray-700 ring-1 ring-gray-200">
            {eventos.length} {eventos.length === 1 ? "evento" : "eventos"} no mês
          </span>
        </div>

        {aplicaveis.length ? (
          <form method="get" action="/calendarios/consulta" className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border border-gray-200 bg-white p-3">
            <input type="hidden" name="mes" value={`${ano}-${pad2(mes)}`} />
            <span className="text-xs font-semibold text-gray-700">Calendários exibidos:</span>
            {aplicaveis.map((c) => (
              <label key={c.idcalendario} className="inline-flex cursor-pointer select-none items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  name="cal"
                  value={c.idcalendario}
                  defaultChecked={selecionados.has(c.idcalendario)}
                  className="h-4 w-4 accent-azul"
                />
                <span
                  aria-hidden
                  className="inline-block h-3 w-3 rounded-full border border-black/15 align-middle"
                  style={{ backgroundColor: c.cor }}
                />
                {c.descricao}
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] text-gray-600">
                  {contagemPorCalendario.get(c.idcalendario) ?? 0}
                </span>
              </label>
            ))}
            <button className={botao}>Atualizar</button>
          </form>
        ) : (
          <p className="mt-3 rounded bg-red-50 p-3 text-sm text-red-700">
            Nenhum calendário disponível para você{eu.diretor ? "" : " — sua seção ainda não tem calendário e não há calendários gerais"}.
            Peça à direção para criar em Calendários.
          </p>
        )}

        {aplicaveis.length > 0 && (
          <div className="mt-4 overflow-x-auto rounded-lg border border-gray-200 bg-white">
            <table className="w-full table-fixed border-collapse text-sm">
              <thead>
                <tr>
                  {NOMES_DIAS.map((d) => (
                    <th key={d} className="border border-gray-200 bg-gray-50 px-2 py-1.5 text-center text-[11px] font-bold uppercase tracking-wide text-gray-500">
                      {d}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {semanas.map((semana, i) => (
                  <tr key={i}>
                    {semana.map((celula, j) => (
                      <td key={j} className={`h-24 align-top border border-gray-200 p-1 ${celula.dia ? "" : "bg-gray-50"}`}>
                        {celula.dia && (
                          <>
                            <span
                              className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                                celula.iso === hojeIso ? "bg-azul text-white" : "text-gray-700"
                              }`}
                            >
                              {celula.dia}
                            </span>
                            {eventos
                              .filter((e) => cobre(e, celula.iso))
                              .map((e) => {
                                const cor = aplicaveis.find((c) => c.idcalendario === Number(e.idcalendario))?.cor ?? "#d1d5db";
                                const inicio = e.datainicial === celula.iso;
                                const ultimoDia = (e.datafinal ?? e.datainicial) === celula.iso;
                                const feriado = e.origem === "feriado";
                                // Hora do chip: inicial no primeiro dia, final no último (quando houver);
                                // dias intermediários mostram só o nome.
                                const hora = inicio
                                  ? e.horainicial.slice(0, 5)
                                  : ultimoDia && e.horafinal
                                    ? e.horafinal.slice(0, 5)
                                    : null;
                                const prefixo = feriado ? "★ " : hora ? `${hora} ` : "";
                                return (
                                  <span
                                    key={e.idevento}
                                    title={`${e.titulo} — ${dataBR(e.datainicial)} ${e.horainicial.slice(0, 5)}${e.datafinal ? ` a ${dataBR(e.datafinal)}${e.horafinal ? ` ${e.horafinal.slice(0, 5)}` : ""}` : ""}`}
                                    className={`mt-1 block overflow-hidden rounded border-l-4 px-1.5 py-0.5 text-[10.5px] leading-tight ${feriado ? "italic" : ""}`}
                                    style={{ backgroundColor: `${cor}1a`, borderColor: cor, borderStyle: feriado ? "dashed" : "solid" }}
                                  >
                                    {prefixo ? <b>{prefixo}</b> : null}
                                    {e.titulo}
                                  </span>
                                );
                              })}
                          </>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {eventos.length > 0 && (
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
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {eventos.map((e) => {
                  const cal = aplicaveis.find((c) => c.idcalendario === Number(e.idcalendario));
                  return (
                    <tr key={e.idevento} className="align-top">
                      <td className="whitespace-nowrap px-3 py-2">
                        {dataBR(e.datainicial)} <span className="text-gray-600">{e.horainicial.slice(0, 5)}</span>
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
                      <td className="px-3 py-2 font-medium text-gray-900">{e.titulo}</td>
                      <td className="px-3 py-2">
                        <span
                          aria-hidden
                          className="mr-1.5 inline-block h-3 w-3 rounded-full border border-black/15 align-middle"
                          style={{ backgroundColor: cal?.cor ?? "#d1d5db" }}
                        />
                        {cal?.descricao ?? "—"}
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
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </Shell>
  );
}
