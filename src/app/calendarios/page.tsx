import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { Shell } from "@/components/Shell";
import { CampoCor } from "@/components/CampoCor";
import { excluirCalendario, salvarCalendario } from "./actions";
import { botao, botaoCompacto, botaoIcone, IconeEditar, IconeExcluir, IconeSalvar } from "@/components/Botoes";

export const instant = false;

type CalendarioLista = {
  idcalendario: number;
  descricao: string;
  idsecao: number | null;
  cor: string;
  secao: { nome: string } | { nome: string }[] | null;
};

export default async function CalendariosPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erro?: string; editar?: string }>;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("calendarios")) redirect("/");

  const params = await searchParams;
  const editarId = params.editar ? Number(params.editar) : 0;

  const [{ data: secoesData }, { data: calendariosData }] = await Promise.all([
    supabase.from("secao").select("idsecao, nome").order("nome"),
    supabase
      .from("calendario")
      .select("idcalendario, descricao, idsecao, cor, secao:idsecao(nome)")
      .order("descricao"),
  ]);
  const secoes = (secoesData ?? []) as { idsecao: number; nome: string }[];
  const calendarios = ((calendariosData ?? []) as CalendarioLista[]).map((c) => ({
    ...c,
    secaoNome: Array.isArray(c.secao) ? (c.secao[0]?.nome ?? null) : (c.secao?.nome ?? null),
  }));
  const editar = editarId ? calendarios.find((c) => c.idcalendario === editarId) : undefined;

  return (
    <Shell>
      <main className="w-full p-4">
        <h1 className="text-xl font-semibold text-azul">Calendários</h1>
        <p className="mt-1 text-sm text-gray-600">
          Cadastro de calendários do Grupo. O calendário de uma seção é usado automaticamente nos eventos dos
          não-diretores; sem seção, vale como calendário geral.
        </p>
        {params.erro && <p className="mt-3 rounded bg-red-50 p-2 text-sm text-red-700">{params.erro}</p>}
        {params.ok && <p className="mt-3 rounded bg-green-50 p-2 text-sm text-green-800">{params.ok}</p>}

        {/* A key remonta o formulário ao entrar/sair de uma edição, reaplicando
            os defaultValue na navegação dentro da mesma rota. */}
        <form
          key={editar ? `editar-${editar.idcalendario}` : "novo"}
          action={salvarCalendario}
          className="mt-4 grid max-w-3xl gap-3 rounded-lg border border-gray-200 border-l-4 border-l-amarelo bg-white p-4 shadow-sm sm:grid-cols-2"
        >
          {editar ? <input type="hidden" name="id" value={editar.idcalendario} /> : null}
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium uppercase tracking-wide text-gray-600">Descrição *</span>
            <input
              name="descricao"
              required
              defaultValue={editar?.descricao ?? ""}
              placeholder="Ex.: Calendário da Alcateia Anhanguera"
              className="w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:border-azul focus:outline-none focus:ring-2 focus:ring-azul/20"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium uppercase tracking-wide text-gray-600">Seção (opcional)</span>
            <select
              name="idsecao"
              defaultValue={editar?.idsecao ? String(editar.idsecao) : ""}
              className="w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:border-azul focus:outline-none focus:ring-2 focus:ring-azul/20"
            >
              <option value="">Sem seção (geral)</option>
              {secoes.map((s) => (
                <option key={s.idsecao} value={s.idsecao}>{s.nome}</option>
              ))}
            </select>
            <span className="text-xs text-gray-500">
              O calendário da seção é usado automaticamente nos eventos dos não-diretores.
            </span>
          </label>
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium uppercase tracking-wide text-gray-600">Cor *</span>
            <CampoCor valorInicial={editar?.cor ?? "#304090"} />
            <span className="text-xs text-gray-500">Identifica o calendário nos eventos.</span>
          </div>
          <div className="flex flex-wrap items-center gap-3 self-end pb-1">
            <button className={botao}>
              <IconeSalvar />
              {editar ? "Salvar alterações" : "Salvar calendário"}
            </button>
            {editar && (
              <Link href="/calendarios" className="text-xs font-medium text-azul underline">
                Cancelar edição
              </Link>
            )}
          </div>
        </form>

        <div className="mt-6 overflow-x-auto rounded-lg border border-gray-200 bg-white">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-700">
              <tr>
                <th className="px-3 py-2">Cor</th>
                <th className="px-3 py-2">Descrição</th>
                <th className="px-3 py-2">Seção</th>
                <th className="px-3 py-2">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {calendarios.map((c) => (
                <tr key={c.idcalendario} className="align-top">
                  <td className="px-3 py-2">
                    <span
                      aria-label={`Cor do calendário ${c.descricao}`}
                      className="inline-block h-4 w-4 rounded border border-black/15 align-middle"
                      style={{ backgroundColor: c.cor }}
                    />
                  </td>
                  <td className="px-3 py-2">{c.descricao}</td>
                  <td className="px-3 py-2 text-gray-600">{c.secaoNome ?? "—"}</td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-1.5">
                      <Link
                        href={`/calendarios?editar=${c.idcalendario}`}
                        className={botaoIcone}
                        title="Editar"
                        aria-label={`Editar ${c.descricao}`}
                      >
                        <IconeEditar className="icone-acao" />
                      </Link>
                      <details className="relative">
                        <summary title="Excluir" aria-label={`Excluir ${c.descricao}`} className={botaoIcone}>
                          <IconeExcluir className="icone-acao" />
                        </summary>
                        <div className="absolute right-0 z-10 mt-1 w-64 rounded border border-gray-200 bg-white p-3 text-xs text-gray-700 shadow-lg">
                          <p>Excluir o calendário “{c.descricao}”? Calendário com eventos não pode ser excluído.</p>
                          <form action={excluirCalendario} className="mt-2">
                            <input type="hidden" name="id" value={c.idcalendario} />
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
              {!calendarios.length && (
                <tr>
                  <td className="px-3 py-4 text-gray-500" colSpan={4}>
                    Nenhum calendário cadastrado.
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
