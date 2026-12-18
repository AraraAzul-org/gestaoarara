import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { Shell } from "@/components/Shell";
import { ConfirmarExclusao } from "@/components/ConfirmarExclusao";
import { ConfirmarCancelamento } from "@/components/ConfirmarCancelamento";
import { salvarAvaliacao, alternarPpf } from "./actions";
import { dataBR } from "@/lib/data";
import { botao, botaoCompacto, botaoIcone, IconeSalvar, IconeEditar, IconeExcluir, IconeVoltar, IconeBuscar, IconeLimpar, IconeImportar, IconeVisualizar, IconeAdicionar, IconeAbrir, IconeConfirmar, IconeEnviar, IconeChamada } from "@/components/Botoes";

export const instant = false;

const campo = "rounded border border-gray-300 p-1.5 text-sm";
const btn = botaoCompacto;

const STATUS: Record<string, { rotulo: string; classe: string }> = {
  rascunho: { rotulo: "Rascunho", classe: "text-gray-700" },
  aberta: { rotulo: "Aberta", classe: "text-green-800" },
  finalizada: { rotulo: "Finalizada", classe: "text-azul" },
};

type QuestionarioOpcao = { idquestionario: number; descricao: string; ativo: boolean };
type AvaliacaoCampos = {
  descricao: string;
  prazo: string;
  idquestionario: number;
  gerarppf: boolean;
};

function Campos({
  valores,
  questionarios,
}: {
  valores?: AvaliacaoCampos;
  questionarios: QuestionarioOpcao[];
}) {
  return (
    <>
      <label className="flex flex-col gap-1 sm:col-span-2">
        <span className="text-gray-600">Descrição</span>
        <input
          name="descricao"
          required
          placeholder="Ex.: Avaliação de desempenho 2026"
          defaultValue={valores?.descricao ?? ""}
          className={campo}
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-gray-600">Questionário</span>
        <select name="idquestionario" required defaultValue={valores ? String(valores.idquestionario) : ""} className={campo}>
          <option value="" disabled>
            Escolha o questionário
          </option>
          {questionarios.map((x) => (
            <option key={x.idquestionario} value={x.idquestionario}>
              {x.descricao}
              {x.ativo ? "" : " (inativo)"}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-gray-600">Prazo</span>
        <input name="prazo" type="date" required defaultValue={valores?.prazo ?? ""} className={campo} />
      </label>
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input name="gerarppf" type="checkbox" defaultChecked={valores?.gerarppf ?? false} />
        Gerar PPF (Plano Pessoal de Formação) quando o APF concluir a avaliação
      </label>
    </>
  );
}

export default async function Avaliacoes({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erro?: string }>;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("avaliacoes")) redirect("/");

  const { ok, erro } = await searchParams;

  const [q, a, g, e, p, r] = await Promise.all([
    supabase.from("questionario").select("idquestionario, descricao, ativo").order("descricao"),
    supabase
      .from("avaliacao")
      .select("idavaliacao, descricao, prazo, status, datageracao, idquestionario, gerarppf")
      .order("prazo", { ascending: false }),
    supabase.from("avaliacaousuario").select("idavaliacao"),
    supabase.from("etapa").select("idetapa, idquestionario"),
    supabase.from("pergunta").select("idpergunta, idetapa"),
    supabase.from("resposta").select("idavaliacao"),
  ]);

  const questionarios = q.data ?? [];
  const avaliacoes = a.data ?? [];
  const nomeQuestionario = new Map(questionarios.map((x) => [x.idquestionario, x.descricao]));
  const geradas = new Map<number, number>();
  g.data?.forEach((x) => geradas.set(x.idavaliacao, (geradas.get(x.idavaliacao) ?? 0) + 1));

  const respostas = new Map<number, number>();
  r.data?.forEach((x) => respostas.set(x.idavaliacao, (respostas.get(x.idavaliacao) ?? 0) + 1));

  // Quantas perguntas cada questionário tem, para avisar quando está vazio.
  const questionarioDaEtapa = new Map((e.data ?? []).map((x) => [x.idetapa, x.idquestionario]));
  const perguntasPorQuestionario = new Map<number, number>();
  p.data?.forEach((x) => {
    const qid = questionarioDaEtapa.get(x.idetapa);
    if (qid != null) perguntasPorQuestionario.set(qid, (perguntasPorQuestionario.get(qid) ?? 0) + 1);
  });

  return (
    <Shell>
      <main className="max-w-4xl p-4">
        <h1 className="text-xl font-semibold text-azul">Avaliações</h1>
        <p className="mt-1 text-sm text-gray-600">
          Cada avaliação usa um questionário e tem um prazo. Ela nasce como <strong>rascunho</strong> e passa a{" "}
          <strong>aberta</strong> quando você gera as avaliações dos adultos.
        </p>
        <p className="mt-1 text-xs text-gray-500">
          Fase de desenvolvimento: a avaliação pode ser excluída enquanto não tiver nenhuma resposta. Depois disso, use{" "}
          <strong>Cancelar avaliação</strong> para zerar as respostas e gerar de novo.
        </p>
        {erro && <p className="mt-3 rounded bg-red-50 p-2 text-sm text-red-700">{erro}</p>}
        {ok && <p className="mt-3 rounded bg-green-50 p-2 text-sm text-green-800">{ok}</p>}

        <details className="mt-4 rounded border border-gray-200 bg-white p-3 text-sm">
          <summary className={`${btn} inline-flex cursor-pointer list-none items-center [&::-webkit-details-marker]:hidden`}>Nova avaliação</summary>
          {!questionarios.length ? (
            <p className="mt-3 text-gray-600">
              Cadastre um questionário antes de criar uma avaliação.
            </p>
          ) : (
            <form action={salvarAvaliacao} className="mt-3 grid gap-2 sm:grid-cols-2">
              <Campos questionarios={questionarios} />
              <div className="sm:col-span-2">
                <button className={btn}>Criar avaliação</button>
              </div>
            </form>
          )}
        </details>

        {!avaliacoes.length && (
          <p className="mt-6 text-sm text-gray-600">Nenhuma avaliação cadastrada. Crie a primeira acima.</p>
        )}

        {avaliacoes.map((av) => {
          const st = STATUS[av.status] ?? STATUS.rascunho;
          const total = geradas.get(av.idavaliacao) ?? 0;
          const rascunho = av.status === "rascunho";
          const totalRespostas = respostas.get(av.idavaliacao) ?? 0;
          const semPerguntas = (perguntasPorQuestionario.get(av.idquestionario) ?? 0) === 0;
          return (
            <section key={av.idavaliacao} className="mt-4 overflow-hidden rounded-lg border border-gray-200 border-l-4 border-l-amarelo bg-white shadow-sm">
              <div className="flex flex-wrap items-start gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold text-azul">{av.descricao}</h2>
                    <span className={`rounded bg-gray-100 px-2 py-0.5 text-xs font-medium ${st.classe}`}>{st.rotulo}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-gray-700">
                    <span>Questionário: <strong>{nomeQuestionario.get(av.idquestionario) ?? "—"}</strong>{rascunho && semPerguntas && <span className="text-red-700"> (sem perguntas)</span>}</span>
                    <span>Prazo: <strong>{dataBR(av.prazo)}</strong></span>
                    <span>PPF: <strong>{av.gerarppf ? "gera ao concluir o APF" : "não gera"}</strong></span>
                    <span>{total} {total === 1 ? "avaliação gerada" : "avaliações geradas"}</span>
                    <span>{totalRespostas} {totalRespostas === 1 ? "resposta" : "respostas"}</span>
                    {av.datageracao && <span>Aberta em <strong>{dataBR(av.datageracao.slice(0, 10))}</strong></span>}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {rascunho && (
                    <details className="relative text-sm">
                      <summary className={botaoIcone} title="Editar avaliação" aria-label="Editar avaliação"><IconeEditar className="icone-acao" /></summary>
                      <div className="absolute right-0 z-10 mt-1 w-[min(36rem,calc(100vw-3rem))] rounded border border-gray-200 bg-white p-3 shadow-lg">
                        <form action={salvarAvaliacao} className="grid gap-2 text-gray-900 sm:grid-cols-2">
                          <input type="hidden" name="idavaliacao" value={av.idavaliacao} />
                          <Campos valores={av} questionarios={questionarios} />
                          <div className="sm:col-span-2"><button className={btn}><IconeSalvar />Salvar</button></div>
                        </form>
                      </div>
                    </details>
                  )}
                  {!rascunho && (
                    <details className="relative text-sm">
                      <summary className={botaoIcone} title="Editar PPF" aria-label="Editar PPF"><IconeEditar className="icone-acao" /></summary>
                      <div className="absolute right-0 z-10 mt-1 w-72 rounded border border-gray-200 bg-white p-3 shadow-lg">
                        <form action={alternarPpf} className="text-gray-900">
                          <input type="hidden" name="idavaliacao" value={av.idavaliacao} />
                          <label className="flex items-center gap-2">
                            <input name="gerarppf" type="checkbox" defaultChecked={av.gerarppf} />
                            Gerar PPF quando o APF concluir a avaliação
                          </label>
                          <button className={`${btn} mt-2`}><IconeSalvar />Salvar</button>
                        </form>
                      </div>
                    </details>
                  )}
                  {!rascunho && (
                    <ConfirmarCancelamento
                      idavaliacao={av.idavaliacao}
                      descricao={av.descricao}
                      status={av.status}
                      participantes={total}
                      respostas={totalRespostas}
                    />
                  )}
                  {totalRespostas === 0 ? (
                    <ConfirmarExclusao
                      idavaliacao={av.idavaliacao}
                      descricao={av.descricao}
                      participantes={total}
                    />
                  ) : (
                    <span className="text-xs text-gray-500">Exclusão indisponível: já tem {totalRespostas === 1 ? "1 resposta" : `${totalRespostas} respostas`}</span>
                  )}
                </div>
              </div>

              {av.status !== "finalizada" && (
                <div className="border-t border-gray-100 bg-gray-50/40 px-4 py-3">
                  {semPerguntas ? (
                    <div>
                      <span className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg bg-gray-200 px-3 py-2 text-sm font-medium text-gray-500">Gerar avaliações</span>
                      <p className="mt-1 text-xs text-red-700">O questionário escolhido não tem perguntas. Cadastre as perguntas em Questionário antes de gerar.</p>
                    </div>
                  ) : (
                    <Link href={`/avaliacoes/${av.idavaliacao}/gerar`} className={botaoCompacto}>
                      <IconeAdicionar />
                      {rascunho ? "Gerar avaliações" : "Incluir novos adultos"}
                    </Link>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </main>
    </Shell>
  );
}
