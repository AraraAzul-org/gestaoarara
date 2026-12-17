import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { CADASTROS, type CampoCadastro } from "@/lib/cadastros";
import { Shell } from "@/components/Shell";
import { excluirSimples, salvarSimples } from "@/app/cadastros/actions";

const campo =
  "w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:border-azul focus:outline-none focus:ring-2 focus:ring-azul/20";
const rotulo = "text-[11px] font-medium uppercase tracking-wide text-gray-600";
const btn =
  "rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul/40 focus-visible:ring-offset-1";
const btnSec =
  "rounded border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50";
const iconBtn =
  "inline-flex h-8 w-8 items-center justify-center rounded text-gray-400 hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300";

function Campos({
  campos,
  valores,
  tabela,
  cfgKey,
  comRotulo = false,
  opcoes,
}: {
  campos: CampoCadastro[];
  valores?: Record<string, string | number | boolean | null>;
  tabela?: string;
  cfgKey?: string;
  comRotulo?: boolean;
  opcoes: Map<string, { valor: string; rotulo: string }[]>;
}) {
  return (
    <>
      {campos.map((c) => {
        if (c.tipo === "imagem") {
          const id = cfgKey ? valores?.[cfgKey] : undefined;
          const temTipo = typeof valores?.[`${c.nome}_tipo`] === "string" && String(valores?.[`${c.nome}_tipo`]).length > 0;
          const temUrl = typeof valores?.[`${c.nome}_url`] === "string" && String(valores?.[`${c.nome}_url`]).length > 0;
          const temImagem = Boolean(id && (temTipo || temUrl));
          const thumb = temImagem ? `/api/cadastro-logo?tabela=${tabela}&id=${String(id)}` : undefined;
          return (
            <label key={c.nome} className="flex w-52 flex-col gap-1">
              <span className={comRotulo ? rotulo : "sr-only"}>{c.rotulo}</span>
              <input
                name={c.nome}
                type="file"
                accept="image/*"
                className="block w-full text-sm text-gray-600 file:mr-2 file:rounded file:border-0 file:bg-azul file:px-3 file:py-1.5 file:text-white hover:file:bg-azul-escuro"
              />
              {thumb && (
                <img
                  src={thumb}
                  alt={c.rotulo}
                  className="mt-1 h-10 w-10 rounded border border-gray-200 object-cover"
                />
              )}
              {temImagem && (
                <p className="text-[10px] text-gray-500">Imagem atual (selecione para trocar).</p>
              )}
            </label>
          );
        }
        if (c.tipo === "selecao") {
          const op = opcoes.get(c.nome) ?? [];
          return (
            <label key={c.nome} className="min-w-48 flex-1">
              <span className={comRotulo ? rotulo : "sr-only"}>{c.rotulo}</span>
              <select
                name={c.nome}
                defaultValue={String(valores?.[c.nome] ?? "")}
                required={!c.opcional}
                className={campo}
              >
                <option value="">{c.rotulo}...</option>
                {op.map((o) => (
                  <option key={o.valor} value={o.valor}>
                    {o.rotulo}
                  </option>
                ))}
              </select>
            </label>
          );
        }
        return (
          <label
            key={c.nome}
            className={c.tipo === "bool" ? "flex items-center gap-2 px-2 py-1.5 text-sm text-gray-700" : "min-w-48 flex-1"}
          >
            {c.tipo === "bool" ? (
              <>
                <input
                  type="checkbox"
                  name={c.nome}
                  defaultChecked={!!valores?.[c.nome]}
                  className="h-4 w-4 rounded border-gray-300 text-azul focus:ring-azul/30"
                />
                <span>{c.rotulo}</span>
              </>
            ) : (
              <>
                <span className={comRotulo ? rotulo : "sr-only"}>{c.rotulo}</span>
                <input
                  name={c.nome}
                  type="text"
                  defaultValue={String(valores?.[c.nome] ?? "")}
                  placeholder={c.rotulo}
                  required={!c.opcional}
                  className={campo}
                />
              </>
            )}
          </label>
        );
      })}
    </>
  );
}

function valorExibicao(
  c: CampoCadastro,
  linha: Record<string, string | number | boolean | null>,
  opcoes: Map<string, { valor: string; rotulo: string }[]>,
) {
  if (c.tipo === "bool") return linha[c.nome] ? "Sim" : "Nao";
  if (c.tipo === "selecao") {
    const op = opcoes.get(c.nome) ?? [];
    const atual = op.find((o) => o.valor === String(linha[c.nome] ?? ""));
    return atual?.rotulo ?? String(linha[c.nome] ?? "");
  }
  if (c.tipo === "imagem") return "";
  return String(linha[c.nome] ?? "");
}

export async function CadastroSimples({
  tabela,
  searchParams,
}: {
  tabela: keyof typeof CADASTROS;
  searchParams: Promise<{ ok?: string; erro?: string; editar?: string }>;
}) {
  const cfg = CADASTROS[tabela];
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has(cfg.chaveMenu)) redirect("/");

  const { ok, erro, editar } = await searchParams;
  const idEditar = editar ? Number(editar) : null;

  const colunas = [cfg.chave, ...cfg.campos.map((c) => c.nome).filter((n) => n !== "logo")];
  if (cfg.campos.some((c) => c.tipo === "imagem")) {
    colunas.push("logo_tipo", "logo_url");
  }
  const { data } = await supabase.from(tabela).select(colunas.join(",")).order(cfg.chave);
  const linhas = ((data ?? []) as unknown) as Record<string, string | number | boolean | null>[];
  const campoNome = cfg.campos.find((c) => c.tipo === "texto")?.nome ?? cfg.chave;
  const linhaEditar = idEditar ? linhas.find((l) => Number(l[cfg.chave]) === idEditar) : undefined;

  const opcoes = new Map<string, { valor: string; rotulo: string }[]>();
  for (const c of cfg.campos) {
    if (c.tipo !== "selecao") continue;
    const { data: op } = await supabase
      .from(c.opcoesTabela)
      .select("*")
      .order(c.opcoesRotulo);
    opcoes.set(
      c.nome,
      (op ?? []).map((o: Record<string, unknown>) => ({
        valor: String(o[c.opcoesChave]),
        rotulo: String(o[c.opcoesRotulo]),
      })),
    );
  }

  return (
    <Shell>
      <main className="max-w-4xl p-4">
        <h1 className="text-xl font-semibold text-azul">{cfg.titulo}</h1>
        <p className="mt-1 text-sm text-gray-600">{cfg.ajuda}</p>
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
          action={salvarSimples}
          className="mt-5 rounded-lg border border-gray-200 border-l-4 border-l-amarelo bg-white p-4 shadow-sm"
        >
          <input type="hidden" name="tabela" value={tabela} />
          {linhaEditar && <input type="hidden" name="id" value={String(linhaEditar[cfg.chave])} />}
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-gray-800">
              {linhaEditar ? `Editar: ${String(linhaEditar[campoNome] ?? "")}` : "Novo cadastro"}
            </h2>
            {linhaEditar && (
              <a href={cfg.rota} className="text-xs text-azul hover:underline">
                Cancelar edicao
              </a>
            )}
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <Campos campos={cfg.campos} tabela={tabela} cfgKey={cfg.chave} valores={linhaEditar} comRotulo opcoes={opcoes} />
            <div className="flex items-center gap-2">
              <button className={btn}>{linhaEditar ? "Salvar" : "Adicionar"}</button>
              {linhaEditar && <a href={cfg.rota} className={btnSec}>Cancelar</a>}
            </div>
          </div>
        </form>

        <div className="mt-6 overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-600">
              <tr>
                {cfg.campos.map((c) => (
                  <th key={c.nome} className={`px-3 py-2 font-medium ${c.tipo === "imagem" ? "w-20" : ""}`}>{c.rotulo}</th>
                ))}
                <th className="w-20 px-3 py-2 font-medium">Acoes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {linhas.map((l) => (
                <tr key={String(l[cfg.chave])} className="hover:bg-gray-50/80">
                  {cfg.campos.map((c) => (
                    <td key={c.nome} className={`px-3 py-2 align-middle text-gray-800 ${c.tipo === "imagem" ? "w-20" : ""}`}>
                      {c.tipo === "imagem" ? (
                        (() => {
                          const id = l[cfg.chave];
                          const temTipo = typeof l[`${c.nome}_tipo`] === "string" && String(l[`${c.nome}_tipo`]).length > 0;
                          const temUrl = typeof l[`${c.nome}_url`] === "string" && String(l[`${c.nome}_url`]).length > 0;
                          if (!id || (!temTipo && !temUrl)) return <span className="text-gray-400">-</span>;
                          return (
                            <img
                              src={`/api/cadastro-logo?tabela=${tabela}&id=${String(id)}`}
                              alt={String(l[campoNome] ?? c.rotulo)}
                              className="h-9 w-9 rounded border border-gray-200 object-cover"
                            />
                          );
                        })()
                      ) : (
                        valorExibicao(c, l, opcoes) || <span className="text-gray-400">-</span>
                      )}
                    </td>
                  ))}
                  <td className="px-3 py-2 align-middle">
                    <div className="flex items-center gap-1">
                      <a
                        href={`${cfg.rota}?editar=${String(l[cfg.chave])}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded text-azul hover:bg-azul/10"
                        title="Editar"
                        aria-label={`Editar ${String(l[campoNome])}`}
                      >
                        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.7]">
                          <path d="M12 20h9" />
                          <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                        </svg>
                      </a>
                      <details className="relative">
                        <summary
                          className={`${iconBtn} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}
                          aria-label={`Excluir ${String(l[campoNome])}`}
                          title="Excluir"
                        >
                          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.7]">
                            <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5" />
                          </svg>
                        </summary>
                        <div className="absolute right-0 top-full z-10 mt-1 w-44 rounded-md border border-red-200 bg-white p-2 text-xs shadow-lg">
                          <p className="mb-2 text-gray-700">Excluir &ldquo;{String(l[campoNome])}&rdquo;?</p>
                          <div className="flex items-center gap-2">
                            <form action={excluirSimples}>
                              <input type="hidden" name="tabela" value={tabela} />
                              <input type="hidden" name="id" value={String(l[cfg.chave])} />
                              <button className="rounded bg-red-600 px-2 py-1 font-medium text-white hover:bg-red-700">Excluir</button>
                            </form>
                            <span className="text-gray-500">ou clique fora</span>
                          </div>
                        </div>
                      </details>
                    </div>
                  </td>
                </tr>
              ))}
              {linhas.length === 0 && (
                <tr>
                  <td colSpan={cfg.campos.length + 1} className="px-3 py-6 text-center text-sm text-gray-500">
                    Nenhum registro.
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
