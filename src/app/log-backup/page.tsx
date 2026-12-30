import Link from "next/link";
import { redirect } from "next/navigation";
import { carregarEu } from "@/lib/eu";
import { dataHoraBR } from "@/lib/data";
import { NOMES_DIAS, NOME_MESES, iso, mesDoParametro, pad2, semanasDoMes } from "@/lib/calendario-grid";
import { Shell } from "@/components/Shell";
import { createClient } from "@/lib/supabase/server";
import { botaoCompacto } from "@/components/Botoes";

export const instant = false;

export const metadata = {
  title: "Log de Backup · Gestão do Grupo",
};

type Linha = {
  idlogbackup: number;
  datahora: string;
  status: string;
  erro: string | null;
};

export default async function LogBackup({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string }>;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("logbackup")) redirect("/");

  const params = await searchParams;
  const { ano, mes } = mesDoParametro(params.mes);

  // A tabela mantém somente os últimos 30 dias; não há filtro de período.
  const { data } = await supabase
    .from("log_backup")
    .select("idlogbackup, datahora, status, erro")
    .order("datahora", { ascending: false })
    .limit(1000);
  const linhas = (data ?? []) as Linha[];

  // Agrupa as execuções pelo dia local.
  const porDia = new Map<string, Linha[]>();
  for (const linha of linhas) {
    const d = new Date(linha.datahora);
    const chave = iso(d.getFullYear(), d.getMonth() + 1, d.getDate());
    const lista = porDia.get(chave) ?? [];
    lista.push(linha);
    porDia.set(chave, lista);
  }

  const inicioMes = iso(ano, mes, 1);
  const fimMes = iso(ano, mes, new Date(ano, mes, 0).getDate());
  const doMes = linhas.filter((l) => {
    const d = new Date(l.datahora);
    const diaIso = iso(d.getFullYear(), d.getMonth() + 1, d.getDate());
    return diaIso >= inicioMes && diaIso <= fimMes;
  });

  const semanas = semanasDoMes(ano, mes);
  const hojeIso = iso(new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate());

  const anterior = mes === 1 ? { ano: ano - 1, mes: 12 } : { ano, mes: mes - 1 };
  const proximo = mes === 12 ? { ano: ano + 1, mes: 1 } : { ano, mes: mes + 1 };
  const hrefMes = (dest: { ano: number; mes: number }) => `/log-backup?mes=${dest.ano}-${pad2(dest.mes)}`;

  return (
    <Shell>
      <main className="max-w-5xl p-4">
        <h1 className="text-xl font-semibold text-azul">Log de Backup</h1>
        <p className="mt-1 text-sm text-gray-600">
          Registros das execuções do backup em formato de calendário — passe o mouse sobre a execução para ver as
          informações. Os registros com mais de 30 dias são removidos automaticamente a cada gravação.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Link href={hrefMes(anterior)} className={botaoCompacto} aria-label="Mês anterior">◀</Link>
          <span className="min-w-44 text-center text-lg font-bold text-azul">{NOME_MESES[mes - 1]} de {ano}</span>
          <Link href={hrefMes(proximo)} className={botaoCompacto} aria-label="Próximo mês">▶</Link>
          <Link href={`/log-backup?mes=${hojeIso.slice(0, 7)}`} className={botaoCompacto}>Hoje</Link>
          <span className="ml-auto rounded bg-gray-50 px-2 py-1 text-xs font-medium text-gray-700 ring-1 ring-gray-200">
            {doMes.length} {doMes.length === 1 ? "execução no mês" : "execuções no mês"}
          </span>
        </div>

        <div className="mt-3 overflow-x-auto rounded-lg border border-gray-200 bg-white">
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
                  {semana.map((celula, j) => {
                    const execucoes = celula.iso ? (porDia.get(celula.iso) ?? []) : [];
                    return (
                      <td key={j} className={`h-20 align-top border border-gray-200 p-1 ${celula.dia ? "" : "bg-gray-50"}`}>
                        {celula.dia && (
                          <>
                            <span
                              className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                                celula.iso === hojeIso ? "bg-azul text-white" : "text-gray-700"
                              }`}
                            >
                              {celula.dia}
                            </span>
                            {execucoes.map((l) => {
                              const ok = l.status === "sucesso";
                              const d = new Date(l.datahora);
                              const hora = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
                              return (
                                <span
                                  key={l.idlogbackup}
                                  title={`Backup — ${ok ? "Sucesso" : "Erro"} em ${hora}${l.erro ? `: ${l.erro}` : ""}`}
                                  className={`mt-1 block overflow-hidden rounded border-l-4 px-1.5 py-0.5 text-[10.5px] leading-tight ${
                                    ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"
                                  }`}
                                  style={{ borderColor: ok ? "#16a34a" : "#dc2626" }}
                                >
                                  <b>{ok ? "✓" : "✗"} {hora}</b> Backup
                                </span>
                              );
                            })}
                          </>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-gray-500">
          <span className="font-semibold text-green-700">✓ Sucesso</span> ·{" "}
          <span className="font-semibold text-red-700">✗ Erro</span> — passe o mouse sobre a execução para ver o
          retorno completo.
        </p>

        {doMes.length > 0 && (
          <div className="mt-6 overflow-hidden rounded-lg border border-gray-200 border-l-4 border-l-amarelo bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                    <th className="px-4 py-2 font-medium">Data e hora</th>
                    <th className="px-4 py-2 font-medium">Status</th>
                    <th className="px-4 py-2 font-medium">Retorno do erro</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {doMes.map((linha) => (
                    <tr key={linha.idlogbackup}>
                      <td className="whitespace-nowrap px-4 py-2 text-gray-600">{dataHoraBR(linha.datahora)}</td>
                      <td className="whitespace-nowrap px-4 py-2">
                        {linha.status === "sucesso" ? (
                          <span className="font-semibold text-green-700">Sucesso</span>
                        ) : (
                          <span className="font-semibold text-red-700">Erro</span>
                        )}
                      </td>
                      <td className="max-w-2xl px-4 py-2 text-gray-700">
                        {linha.erro ? (
                          <span className="block whitespace-pre-wrap break-words font-mono text-xs">{linha.erro}</span>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {doMes.length === 0 && (
          <p className="mt-6 rounded border border-gray-200 bg-white p-4 text-sm text-gray-600">
            Nenhuma execução de backup registrada neste mês (os registros têm 30 dias de retenção).
          </p>
        )}
      </main>
    </Shell>
  );
}
