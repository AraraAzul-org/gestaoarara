import Link from "next/link";
import { redirect } from "next/navigation";
import { Shell } from "@/components/Shell";
import { carregarEu } from "@/lib/eu";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

type RamoDashboard = {
  nome: string;
  secao: string;
  cor: string;
  corSuave: string;
};

const RAMOS: RamoDashboard[] = [
  { nome: "Filhotes", secao: "Filhotes", cor: "bg-sky-500", corSuave: "bg-sky-100 text-sky-800" },
  { nome: "Lobinho", secao: "Alcateia", cor: "bg-amber-500", corSuave: "bg-amber-100 text-amber-800" },
  { nome: "Escoteiro", secao: "Tropa Escoteira", cor: "bg-emerald-600", corSuave: "bg-emerald-100 text-emerald-800" },
  { nome: "Sênior", secao: "Tropa Sênior", cor: "bg-indigo-500", corSuave: "bg-indigo-100 text-indigo-800" },
  { nome: "Pioneiro", secao: "Pioneiros", cor: "bg-rose-500", corSuave: "bg-rose-100 text-rose-800" },
];

// Converte o texto gravado no formulário (seção de ingresso) para o ramo
// equivalente no sistema de gestão. Aceita também os nomes antigos com "Mista".
function ramoDaSecao(valor: string): string | null {
  const v = valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  if (v.includes("filhote")) return "Filhotes";
  if (v.includes("alcateia") || v.includes("lobinho")) return "Lobinho";
  if (v.includes("tropa escoteira") || v.includes("escoteir")) return "Escoteiro";
  if (v.includes("tropa senior") || v.includes("senior")) return "Sênior";
  if (v.includes("pioneir")) return "Pioneiro";
  return null;
}

export default async function FichaEsperaDashboard() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("fichaespera_dashboard")) redirect("/");

  const { data, error } = await supabase
    .from("ficha_espera_inscricao")
    .select("secao_ingresso")
    .eq("status", "lista_espera");

  const linhas = (data ?? []) as { secao_ingresso: string | null }[];
  const contagem = new Map<string, number>(RAMOS.map((ramo) => [ramo.nome, 0]));
  let semRamo = 0;

  for (const linha of linhas) {
    const ramo = ramoDaSecao(String(linha.secao_ingresso ?? ""));
    if (ramo) contagem.set(ramo, (contagem.get(ramo) ?? 0) + 1);
    else semRamo += 1;
  }

  const total = linhas.length;
  const dados = RAMOS.map((ramo) => ({ ...ramo, total: contagem.get(ramo.nome) ?? 0 }));
  const maior = Math.max(1, ...dados.map((ramo) => ramo.total));
  const alturaMaxima = 180;

  return (
    <Shell>
      <main className="max-w-5xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-semibold text-azul">Dashboard — Ficha de Espera</h1>
            <p className="text-sm text-gray-600">
              Inscrições aguardando chamada, agrupadas por ramo.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/ficha-espera"
              className="rounded border border-azul px-3 py-1.5 text-sm font-medium text-azul hover:bg-azul/5"
            >
              Inscrições
            </Link>
            <Link
              href="/ficha-espera/chamadas"
              className="rounded border border-azul px-3 py-1.5 text-sm font-medium text-azul hover:bg-azul/5"
            >
              Chamadas
            </Link>
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-3 rounded bg-red-50 p-2 text-sm text-red-700">
            Não foi possível carregar os dados do dashboard.
          </p>
        )}

        <section className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-gray-200 border-l-4 border-l-amarelo bg-white p-4 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Em lista de espera</p>
            <p className="mt-1 text-3xl font-semibold text-azul">{total}</p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Ramos com inscrições</p>
            <p className="mt-1 text-3xl font-semibold text-azul">
              {dados.filter((ramo) => ramo.total > 0).length}
            </p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Sem ramo identificado</p>
            <p className="mt-1 text-3xl font-semibold text-gray-700">{semRamo}</p>
          </div>
        </section>

        <section className="mt-4 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-azul">Lista de espera por ramo</h2>
            <span className="text-xs text-gray-500">Somente status “Lista de espera”</span>
          </div>

          {!total && (
            <p className="mt-4 rounded border border-gray-200 bg-gray-50 px-3 py-6 text-center text-sm text-gray-600">
              Nenhuma inscrição em lista de espera no momento.
            </p>
          )}

          {total > 0 && (
            <>
              <div
                role="img"
                aria-label={`Gráfico de barras com ${total} inscrições em lista de espera distribuídas por ramo`}
                className="mt-6 flex items-end justify-around gap-2 sm:gap-6"
              >
                {dados.map((ramo) => {
                  const altura = ramo.total === 0 ? 3 : Math.max(8, Math.round((ramo.total / maior) * alturaMaxima));
                  return (
                    <div key={ramo.nome} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1">
                      <span className="text-sm font-semibold text-gray-900">{ramo.total}</span>
                      <div
                        style={{ height: `${altura}px` }}
                        title={`${ramo.nome}: ${ramo.total}`}
                        className={`w-full max-w-16 rounded-t ${ramo.cor} ${ramo.total === 0 ? "opacity-20" : ""}`}
                      />
                    </div>
                  );
                })}
              </div>

              <div className="mt-2 flex justify-around gap-2 border-t border-gray-200 pt-3 sm:gap-6">
                {dados.map((ramo) => (
                  <div key={ramo.nome} className="min-w-0 flex-1 text-center">
                    <p className="text-xs font-semibold text-gray-800">{ramo.nome}</p>
                    <p className="truncate text-[10px] text-gray-500" title={ramo.secao}>
                      {ramo.secao}
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {dados.map((ramo) => (
              <div key={ramo.nome} className="rounded border border-gray-200 p-2.5">
                <span className={`inline-block rounded px-2 py-0.5 text-[11px] font-medium ${ramo.corSuave}`}>
                  {ramo.nome}
                </span>
                <p className="mt-1.5 text-lg font-semibold text-gray-900">{ramo.total}</p>
                <p className="text-[11px] text-gray-500">
                  {total ? `${Math.round((ramo.total / total) * 100)}% da lista` : "—"}
                </p>
              </div>
            ))}
          </div>

          <p className="mt-3 text-xs text-gray-500">
            Equivalência: Alcateia = Lobinho · Tropa Escoteira = Escoteiro · Tropa Sênior = Sênior.
          </p>
        </section>
      </main>
    </Shell>
  );
}
