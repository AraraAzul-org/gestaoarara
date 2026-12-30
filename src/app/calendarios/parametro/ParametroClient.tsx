"use client";

import { useActionState } from "react";
import {
  buscarFeriados,
  importarFeriados,
  salvarParametro,
  type EstadoParametro,
  type EstadoPreview,
} from "./actions";
import { botao, botaoCompacto } from "@/components/Botoes";

const campo =
  "w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:border-azul focus:outline-none focus:ring-2 focus:ring-azul/20";
const rotulo = "text-[11px] font-medium uppercase tracking-wide text-gray-600";

export function ParametroClient({
  valoresIniciais,
  calendarios,
}: {
  valoresIniciais: { ibge: string; chave: string; idcalendario: string; ano: string };
  calendarios: { idcalendario: number; descricao: string }[];
}) {
  const [estadoSalvar, acaoSalvar, salvando] = useActionState<EstadoParametro, FormData>(salvarParametro, null);
  const [estadoBusca, acaoBuscar, buscando] = useActionState<EstadoPreview, FormData>(buscarFeriados, null);
  const [estadoImportar, acaoImportar, importando] = useActionState<EstadoPreview, FormData>(importarFeriados, null);

  const preview = estadoImportar ?? estadoBusca;
  const novos = preview && !("erro" in preview) ? preview.feriados.filter((f) => !f.existe).length : 0;
  const contagemTipos =
    preview && !("erro" in preview)
      ? preview.feriados.reduce<Record<string, number>>((acc, f) => {
          const tipo = f.tipo.toLowerCase();
          acc[tipo] = (acc[tipo] ?? 0) + 1;
          return acc;
        }, {})
      : {};

  return (
    <>
      <form action={acaoSalvar} className="mt-4 grid max-w-4xl gap-3 rounded-lg border border-gray-200 border-l-4 border-l-amarelo bg-white p-4 shadow-sm sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className={rotulo}>Código IBGE do município</span>
          <input
            name="ibge"
            inputMode="numeric"
            maxLength={7}
            defaultValue={valoresIniciais.ibge}
            placeholder="5208707"
            className={`${campo} max-w-52`}
          />
          <span className="text-xs text-gray-500">
            Base da importação municipal e da UF dos feriados estaduais (5208707 = Goiânia/GO, grátis no plano Free).
          </span>
        </label>
        <label className="flex flex-col gap-1">
          <span className={rotulo}>Chave da FeriadosAPI</span>
          <input
            name="chave_feriadosapi"
            type="password"
            defaultValue={valoresIniciais.chave}
            placeholder="Cole a chave (X-API-Key)"
            className={campo}
          />
          <span className="text-xs text-gray-500">
            Conta grátis em feriadosapi.com (sem cartão). Colada uma vez, fica gravada — visível só nesta tela.
          </span>
        </label>
        <label className="flex flex-col gap-1">
          <span className={rotulo}>Calendário da importação *</span>
          <select name="idcalendario" defaultValue={valoresIniciais.idcalendario} required className={campo}>
            <option value="" disabled>Selecione</option>
            {calendarios.map((c) => (
              <option key={c.idcalendario} value={c.idcalendario}>{c.descricao}</option>
            ))}
          </select>
          <span className="text-xs text-gray-500">
            Calendário que receberá os feriados. Exige cadastro prévio em Calendários.
          </span>
        </label>
        <label className="flex flex-col gap-1">
          <span className={rotulo}>Ano dos feriados *</span>
          <input
            name="ano"
            inputMode="numeric"
            maxLength={4}
            defaultValue={valoresIniciais.ano}
            className={`${campo} max-w-32`}
          />
          <span className="text-xs text-gray-500">Atualizado todo ano antes de importar.</span>
        </label>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button className={botao} disabled={salvando}>
            {salvando ? "Salvando..." : "Salvar parâmetros"}
          </button>
          <button type="submit" formAction={acaoBuscar} className={botaoCompacto} disabled={buscando}>
            {buscando ? "Consultando a FeriadosAPI..." : "Buscar feriados"}
          </button>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-gray-600">
            <input type="checkbox" name="facultativos" className="h-4 w-4 accent-azul" />
            Incluir pontos facultativos
          </label>
        </div>
        {(estadoSalvar?.ok || estadoSalvar?.erro) && (
          <p className={`rounded p-2 text-sm sm:col-span-2 ${estadoSalvar.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>
            {estadoSalvar.ok ?? estadoSalvar.erro}
          </p>
        )}
        {estadoBusca && "erro" in estadoBusca && (
          <p className="rounded bg-red-50 p-2 text-sm text-red-700 sm:col-span-2">{estadoBusca.erro}</p>
        )}
      </form>

      {preview && !("erro" in preview) && (
        <div className="mt-6 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-900">
            Prévia de {preview.ano} · destino: {preview.municipio}
          </h2>
          {Object.keys(contagemTipos).length > 0 && (
            <p className="mt-1 text-xs text-gray-600">
              A busca trouxe:{" "}
              {Object.entries(contagemTipos)
                .map(([tipo, qtd]) => `${qtd} ${tipo}${qtd === 1 ? "" : "s"}`)
                .join(" · ")}
              . Se faltar algum tipo (ex.: estadual), a FeriadosAPI ainda não o publicou para este ano — tente mais
              tarde ou verifique o ano.
            </p>
          )}
          {preview.ok && <p className="mt-2 rounded bg-green-50 p-2 text-sm text-green-800">{preview.ok}</p>}
          <div className="mt-3 overflow-x-auto rounded border border-gray-200">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-left text-gray-700">
                <tr>
                  <th className="px-3 py-2">Data</th>
                  <th className="px-3 py-2">Feriado</th>
                  <th className="px-3 py-2">Tipo</th>
                  <th className="px-3 py-2">Situação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {preview.feriados.map((f) => (
                  <tr key={`${f.data}|${f.nome}`}>
                    <td className="whitespace-nowrap px-3 py-2">{f.data.split("-").reverse().join("/")}</td>
                    <td className="px-3 py-2">{f.nome}</td>
                    <td className="px-3 py-2 text-gray-600">{f.tipo}</td>
                    <td className="px-3 py-2">
                      <span
                        className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                          f.existe
                            ? "border-yellow-300 bg-yellow-50 text-yellow-800"
                            : "border-green-300 bg-green-50 text-green-700"
                        }`}
                      >
                        {f.existe ? "já existe" : "novo"}
                      </span>
                    </td>
                  </tr>
                ))}
                {!preview.feriados.length && (
                  <tr>
                    <td className="px-3 py-4 text-gray-500" colSpan={4}>
                      A FeriadosAPI não retornou feriados para este ano.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <form action={acaoImportar} className="mt-3 flex flex-wrap items-center gap-3">
            <input type="hidden" name="idcalendario" value={preview.idcalendario} />
            <input type="hidden" name="ano" value={preview.ano} />
            <input type="hidden" name="municipio" value={preview.municipio} />
            <input type="hidden" name="feriados" value={JSON.stringify(preview.feriados)} />
            <button className={botao} disabled={importando || novos === 0}>
              {importando ? "Importando..." : `Importar ${novos} feriado(s)`}
            </button>
            <span className="text-xs text-gray-500">
              Os marcados como “já existe” são pulados automaticamente — nada é duplicado.
            </span>
          </form>
          {estadoImportar && "erro" in estadoImportar && (
            <p className="mt-2 rounded bg-red-50 p-2 text-sm text-red-700">{estadoImportar.erro}</p>
          )}
        </div>
      )}
    </>
  );
}
