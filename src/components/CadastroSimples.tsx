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
const iconBtn =
  "inline-flex h-8 w-8 cursor-pointer list-none items-center justify-center rounded text-gray-400 hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300 [&::-webkit-details-marker]:hidden";

function Campos({
  campos,
  valores,
  comRotulo = false,
  opcoes,
}: {
  campos: CampoCadastro[];
  valores?: Record<string, string | number | boolean>;
  comRotulo?: boolean;
  opcoes: Map<string, { valor: string; rotulo: string }[]>;
}) {
  return (
    <>
      {campos.map((c) => {
        if (c.tipo === "imagem") {
          const valorBytea = valores?.[c.nome];
          const valorUrl = valores?.[`${c.nome}_url`];
          const tipo = valores?.[`${c.nome}_tipo`];
          // Coluna binária (bytea): decodifica para exibir thumbnail na lista.
          // O Supabase pode retornar como string hex, array de números ou objeto Buffer.
          let thumb: string | undefined;
          if (typeof valorUrl === "string" && valorUrl.length > 0) {
            thumb = valorUrl;
          } else if (valorBytea) {
            const bytes =
              typeof valorBytea === "string"
                ? valorBytea.startsWith("\\x")
                  ? valorBytea.slice(2).match(/.{1,2}/g)?.map((h) => parseInt(h, 16)) ?? []
                  : []
                : Array.isArray(valorBytea)
                  ? valorBytea
                  : valorBytea &&
                    typeof valorBytea === "object" &&
                    "data" in valorBytea &&
                    Array.isArray((valorBytea as { data: unknown[] }).data)
                    ? (valorBytea as { data: number[] }).data
                    : [];
            if (bytes.length > 0 && typeof Buffer !== "undefined") {
              const base64 = Buffer.from(bytes).toString("base64");
              thumb = `data:image/${typeof tipo === "string" && tipo ? tipo : "png"};base64,${base64}`;
            }
          }
          const existe = Boolean(thumb);
          return (
            <label key={c.nome} className="flex min-w-48 flex-1 flex-col gap-1">
              <span className={comRotulo ? rotulo : "sr-only"}>{c.rotulo}</span>
              <input
                name={c.nome}
                type="file"
                accept="image/*"
                className="block w-full text-sm text-gray-600 file:mr-2 file:rounded file:border-0 file:bg-azul file:px-3 file:py-1.5 file:text-white hover:file:bg-azul-escuro"
              />
              {existe && thumb && (
                <img
                  src={thumb}
                  alt={c.rotulo}
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                  className="mt-1.5 h-12 w-12 rounded border border-gray-200 object-cover"
                />
              )}
              {existe && (
                <p className="text-[10px] text-gray-500">
                  Imagem gravada no banco (clique no arquivo para trocar).
                </p>
              )}
            </label>
          );
        }
        if (c.tipo === "bool") {
          return (
            <label key={c.nome} className="flex items-center gap-2 self-end pb-1.5 text-sm text-gray-700">
              <input
                name={c.nome}
                type="checkbox"
                defaultChecked={!!valores?.[c.nome]}
                className="size-4 rounded border-gray-300 accent-azul"
              />
              <span className={comRotulo ? undefined : "sr-only"}>{c.rotulo}</span>
            </label>
          );
        }
        if (c.tipo === "selecao") {
          return (
            <label key={c.nome} className="flex min-w-48 flex-1 flex-col gap-1">
              <span className={comRotulo ? rotulo : "sr-only"}>{c.rotulo}</span>
              <select
                name={c.nome}
                required={!c.opcional}
                defaultValue={valores ? String(valores[c.nome] ?? "") : ""}
                className={campo}
              >
                <option value="" disabled>Selecione</option>
                {(opcoes.get(c.nome) ?? []).map((o) => (
                  <option key={o.valor} value={o.valor}>{o.rotulo}</option>
                ))}
              </select>
            </label>
          );
        }
        return (
          <label key={c.nome} className="flex min-w-48 flex-1 flex-col gap-1">
            <span className={comRotulo ? rotulo : "sr-only"}>{c.rotulo}</span>
            <input
              name={c.nome}
              required={!c.opcional}
              autoComplete="off"
              defaultValue={valores ? String(valores[c.nome]) : ""}
              className={campo}
            />
          </label>
        );
      })}
    </>
  );
}

export async function CadastroSimples({
  tabela,
  searchParams,
}: {
  tabela: keyof typeof CADASTROS;
  searchParams: Promise<{ ok?: string; erro?: string }>;
}) {
  const cfg = CADASTROS[tabela];
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has(cfg.chaveMenu)) redirect("/");

  const { ok, erro } = await searchParams;
  const { data } = await supabase.from(tabela).select("*").order(cfg.chave);
  const linhas = (data ?? []) as Record<string, string | number | boolean>[];
  const campoNome = cfg.campos.find((c) => c.tipo === "texto")?.nome ?? cfg.chave;

  // Opções dos campos de seleção (ex.: Ramo no cadastro de Seções).
  const opcoes = new Map<string, { valor: string; rotulo: string }[]>();
  for (const c of cfg.campos) {
    if (c.tipo !== "selecao") continue;
    const { data: op } = await supabase
      .from(c.opcoesTabela)
      .select("*")
      .order(c.opcoesRotulo);
    opcoes.set(
      c.nome,
      ((op ?? []) as Record<string, unknown>[]).map((o) => ({
        valor: String(o[c.opcoesChave]),
        rotulo: String(o[c.opcoesRotulo]),
      })),
    );
  }

  return (
    <Shell>
      <main className="max-w-3xl p-4">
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
          className="mt-5 flex flex-wrap items-end gap-2 rounded-lg border border-gray-200 border-l-4 border-l-amarelo bg-white p-4 shadow-sm"
        >
          <input type="hidden" name="tabela" value={tabela} />
          <Campos campos={cfg.campos} comRotulo opcoes={opcoes} />
          <button className={btn}>Adicionar</button>
        </form>

        <ul className="mt-4 divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white shadow-sm">
          {!linhas.length && (
            <li className="px-4 py-8 text-center text-sm text-gray-500">Nenhum registro cadastrado.</li>
          )}
          {linhas.map((l) => (
            <li
              key={String(l[cfg.chave])}
              className="linha-cadastro group flex flex-wrap items-center gap-2 px-3 py-2.5 transition-colors first:rounded-t-lg last:rounded-b-lg hover:bg-gray-50/70 focus-within:bg-gray-50/70"
            >
              <form action={salvarSimples} className="flex min-w-0 flex-1 flex-wrap items-end gap-2">
                <input type="hidden" name="tabela" value={tabela} />
                <input type="hidden" name="id" value={String(l[cfg.chave])} />
                <Campos campos={cfg.campos} valores={l} opcoes={opcoes} />
                <button className={`${btn} acoes-linha`}>Salvar</button>
              </form>
              <details className="relative">
                <summary
                  className={`${iconBtn} acoes-linha`}
                  aria-label={`Excluir ${String(l[campoNome])}`}
                  title="Excluir (clique novamente para cancelar)"
                >
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="size-4 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.7]"
                  >
                    <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5" />
                  </svg>
                </summary>
                <form
                  action={excluirSimples}
                  className="absolute right-0 z-20 mt-1 w-60 rounded-lg border border-gray-200 bg-white p-3 shadow-lg"
                >
                  <input type="hidden" name="tabela" value={tabela} />
                  <input type="hidden" name="id" value={String(l[cfg.chave])} />
                  <p className="text-xs leading-snug text-gray-600">
                    Excluir <strong className="text-gray-900">“{String(l[campoNome])}”</strong>? Não é possível desfazer.
                  </p>
                  <div className="mt-2.5 flex justify-end">
                    <button className="rounded bg-red-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-red-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300">
                      Confirmar exclusão
                    </button>
                  </div>
                </form>
              </details>
            </li>
          ))}
        </ul>
      </main>
    </Shell>
  );
}
