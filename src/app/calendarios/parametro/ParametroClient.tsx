"use client";

import { useActionState, useState } from "react";
import {
  buscarFeriados,
  importarFeriados,
  salvarParametro,
  type EstadoParametro,
  type EstadoPreview,
  type FeriadoPreview,
} from "./actions";
import { botao, botaoCompacto } from "@/components/Botoes";

const campo =
  "w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:border-azul focus:outline-none focus:ring-2 focus:ring-azul/20";
const rotulo = "text-[11px] font-medium uppercase tracking-wide text-gray-600";

type PreviewOk = Extract<EstadoPreview, { feriados: FeriadoPreview[] }>;

const chaveFeriado = (f: FeriadoPreview) => `${f.data}|${f.nome.trim().toLowerCase()}`;

// Prévia da importação. Feriados comuns entram automaticamente; pontos
// facultativos só entram se marcados no checkbox da linha. A key no uso do
// componente reinicia a seleção a cada nova busca.
function PreviewFeriados({
  preview,
  acaoImportar,
  importando,
  erroImportar,
}: {
  preview: PreviewOk;
  acaoImportar: (formData: FormData) => void;
  importando: boolean;
  erroImportar?: string;
}) {
  const [facSelecionados, setFacSelecionados] = useState<Set<string>>(new Set());
  const marcarFac = (chave: string, marcado: boolean) => {
    setFacSelecionados((atual) => {
      const novo = new Set(atual);
      if (marcado) novo.add(chave);
      else novo.delete(chave);
      return novo;
    });
  };

  const novos = preview.feriados.filter(
    (f) => !f.existe && (f.tipo !== "FACULTATIVO" || facSelecionados.has(chaveFeriado(f))),
  ).length;

  return (
    <>
      <div className="mt-3 overflow-x-auto rounded border border-gray-200">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-700">
            <tr>
              <th className="px-3 py-2">Importar</th>
              <th className="px-3 py-2">Data</th>
              <th className="px-3 py-2">Feriado</th>
              <th className="px-3 py-2">Tipo</th>
              <th className="px-3 py-2">Situação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {preview.feriados.map((f) => (
              <tr key={`${f.data}|${f.nome}`} className={f.tipo === "FACULTATIVO" && !facSelecionados.has(chaveFeriado(f)) ? "opacity-60" : ""}>
                <td className="px-3 py-2">
                  {f.tipo === "FACULTATIVO" ? (
                    <input
                      type="checkbox"
                      name="facSelecionados"
                      value={chaveFeriado(f)}
                      checked={facSelecionados.has(chaveFeriado(f))}
                      onChange={(e) => marcarFac(chaveFeriado(f), e.target.checked)}
                      aria-label={`Importar ${f.nome} (ponto facultativo)`}
                      className="h-4 w-4 accent-azul"
                    />
                  ) : (
                    "—"
                  )}
                </td>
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
                <td className="px-3 py-4 text-gray-500" colSpan={5}>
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
          Feriados entram automaticamente; pontos facultativos só entram se marcados. Os “já existe” são pulados —
          nada é duplicado.
        </span>
      </form>
      {erroImportar && <p className="mt-2 rounded bg-red-50 p-2 text-sm text-red-700">{erroImportar}</p>}
    </>
  );
}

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
  const previewOk = preview && !("erro" in preview) ? preview : null;
  // Reinicia a seleção de facultativos a cada nova prévia.
  const previewChave = previewOk ? previewOk.feriados.map((f) => `${f.data}|${f.nome}`).join(";") : "";
  const contagemTipos = previewOk
    ? previewOk.feriados.reduce<Record<string, number>>((acc, f) => {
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
        </label>
        <label className="flex flex-col gap-1">
          <span className={rotulo}>Calendário da importação *</span>
          <select name="idcalendario" defaultValue={valoresIniciais.idcalendario} required className={campo}>
            <option value="" disabled>Selecione</option>
            {calendarios.map((c) => (
              <option key={c.idcalendario} value={c.idcalendario}>{c.descricao}</option>
            ))}
          </select>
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

      {previewOk && (
        <div className="mt-6 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-900">
            Prévia de {previewOk.ano} · destino: {previewOk.municipio}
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
          {previewOk.ok && <p className="mt-2 rounded bg-green-50 p-2 text-sm text-green-800">{previewOk.ok}</p>}
          <PreviewFeriados
            key={previewChave}
            preview={previewOk}
            acaoImportar={acaoImportar}
            importando={importando}
            erroImportar={estadoImportar && "erro" in estadoImportar ? estadoImportar.erro : undefined}
          />
        </div>
      )}
    </>
  );
}
