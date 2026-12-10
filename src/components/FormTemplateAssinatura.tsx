"use client";

import { useState } from "react";
import {
  PLACEHOLDERS_TEMPLATE,
  extrairMarcadoresAssinatura,
  validarMarcadoresAssinatura,
  type AssinaturaTemplateSignatario,
} from "@/lib/assinatura-templates";
import type { AssinaturaPessoa, AssinaturaTipoPessoa } from "@/lib/assinatura";
import { EditorRichTexto } from "@/components/EditorRichTexto";

const campo =
  "w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:border-azul focus:outline-none focus:ring-2 focus:ring-azul/20";
const rotulo = "text-[11px] font-medium uppercase tracking-wide text-gray-600";
const btn =
  "rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul/40 focus-visible:ring-offset-1";
const btnSec =
  "rounded border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50";

type Valores = {
  id?: number;
  nome?: string;
  conteudo?: string;
  cabecalho?: string | null;
  ativo?: boolean;
};

type SigLinha = {
  ordem: number;
  tipo: "pessoa" | "tipo_pessoa";
  pessoa_id: string;
  tipo_pessoa_id: string;
  quantidade: number;
  rotulo: string;
  obrigatorio: boolean;
};

function toLinha(s: AssinaturaTemplateSignatario, idx: number): SigLinha {
  return {
    ordem: s.ordem ?? idx + 1,
    tipo: s.tipo,
    pessoa_id: s.pessoa_id ? String(s.pessoa_id) : "",
    tipo_pessoa_id: s.tipo_pessoa_id ? String(s.tipo_pessoa_id) : "",
    quantidade: s.quantidade ?? 1,
    rotulo: s.rotulo ?? "",
    obrigatorio: s.obrigatorio ?? true,
  };
}

export function FormTemplateAssinatura({
  action,
  valores,
  signatarios,
  pessoas,
  tiposPessoa,
  rotuloBotao,
}: {
  action: (formData: FormData) => Promise<void>;
  valores?: Valores;
  signatarios: AssinaturaTemplateSignatario[];
  pessoas: Pick<AssinaturaPessoa, "id" | "nome" | "cpf">[];
  tiposPessoa: AssinaturaTipoPessoa[];
  rotuloBotao: string;
}) {
  const [linhas, setLinhas] = useState<SigLinha[]>(
    signatarios.length ? signatarios.map(toLinha) : [],
  );
  const [cabecalhoHtml, setCabecalhoHtml] = useState(valores?.cabecalho ?? "");
  const [conteudoHtml, setConteudoHtml] = useState(valores?.conteudo ?? "");

  // Validação dos marcadores: cada signatário precisa do local indicado no documento.
  const marcadores = extrairMarcadoresAssinatura(cabecalhoHtml, conteudoHtml);
  const erroMarcadores = validarMarcadoresAssinatura(
    linhas.length,
    cabecalhoHtml,
    conteudoHtml,
  );

  // Opções de inserção: apenas os signatários que ainda não têm local no documento.
  const opcoesAssinatura = linhas
    .map((l, i) => ({ numero: i + 1, rotulo: l.rotulo?.trim() || `Signatário ${i + 1}` }))
    .filter((o) => !marcadores.includes(o.numero));

  function addLinha() {
    setLinhas((prev) => [
      ...prev,
      { ordem: prev.length + 1, tipo: "tipo_pessoa", pessoa_id: "", tipo_pessoa_id: "", quantidade: 1, rotulo: "", obrigatorio: true },
    ]);
  }
  function remover(i: number) {
    setLinhas((prev) => prev.filter((_, idx) => idx !== i).map((l, idx) => ({ ...l, ordem: idx + 1 })));
  }
  function mudar(i: number, patch: Partial<SigLinha>) {
    setLinhas((prev) => prev.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  }

  return (
    <form action={action} className="space-y-5">
      {valores?.id ? <input type="hidden" name="id" value={valores.id} /> : null}

      <div className="grid gap-4 md:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className={rotulo}>Nome do template *</span>
          <input name="nome" required defaultValue={valores?.nome ?? ""} className={campo} placeholder="Ex.: Termo de Uso de Imagem" />
        </label>
        <label className="flex items-center gap-2 self-end pb-2 text-sm text-gray-700">
          <input type="checkbox" name="ativo" defaultChecked={valores?.ativo ?? true} className="h-4 w-4 accent-azul" />
          Ativo
        </label>
      </div>

      <div className="rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
        <p className="font-medium">Placeholders disponíveis (clique para inserir no texto, ou copie/cole):</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {PLACEHOLDERS_TEMPLATE.map((p) => (
            <code key={p} className="rounded bg-white px-2 py-0.5 text-xs text-amber-900 ring-1 ring-amber-200">{p}</code>
          ))}
        </div>
        <p className="mt-2 text-xs text-amber-800">
          <code>{"{{data_documento}}"}</code>, <code>{"{{data_final}}"}</code> e <code>{"{{data_encerramento}}"}</code> são preenchidos na geração do lote. <code>{"{{funcoes}}"}</code> usa as funções da pessoa. Para jovem vinculado ao responsável use <code>{"{{jovem_nome}}"}</code>, <code>{"{{jovem_cpf}}"}</code> e <code>{"{{jovem_data_nascimento}}"}</code>.
        </p>
      </div>

      <div className="flex flex-col gap-1">
        <span className={rotulo}>Cabeçalho (opcional)</span>
        <EditorRichTexto
          name="cabecalho"
          defaultValue={valores?.cabecalho ?? ""}
          placeholder="Cabeçalho do documento (pode incluir logo/imagem, texto formatado...)"
          minHeightClass="min-h-[140px]"
          showPlaceholders={true}
          onTextoChange={setCabecalhoHtml}
          opcoesAssinatura={opcoesAssinatura}
          totalSignatarios={linhas.length}
        />
        <span className="text-[11px] text-gray-500">O cabeçalho aparece no topo do PDF. Pode conter imagem, texto formatado e placeholders.</span>
      </div>

      <div className="flex flex-col gap-1">
        <span className={rotulo}>Conteúdo do documento *</span>
        <EditorRichTexto
          name="conteudo"
          defaultValue={valores?.conteudo ?? ""}
          placeholder="Escreva o texto do documento e use os placeholders..."
          onTextoChange={setConteudoHtml}
          opcoesAssinatura={opcoesAssinatura}
          totalSignatarios={linhas.length}
        />
        <p className="text-xs text-amber-800">
          Para cada signatário, clique em <strong>“+ Local de assinatura”</strong> na barra do editor e escolha o signatário na lista (Assinatura 1, Assinatura 2, ...). O marcador não tem linha nem texto: a assinatura eletrônica substituirá esse espaço no PDF. <strong>É obrigatório indicar o local de todos os signatários para poder salvar.</strong>
        </p>
        {linhas.length > 0 && (
          <ul className="flex flex-wrap gap-2 text-xs">
            {linhas.map((l, i) => {
              const presente = marcadores.includes(i + 1);
              return (
                <li
                  key={i}
                  className={`inline-flex items-center gap-1 rounded px-2 py-0.5 ring-1 ${
                    presente
                      ? "bg-green-50 text-green-800 ring-green-200"
                      : "bg-red-50 text-red-700 ring-red-200"
                  }`}
                >
                  {presente ? "✓" : "✗"} Assinatura {i + 1}
                  {l.rotulo ? ` (${l.rotulo})` : ""}
                </li>
              );
            })}
          </ul>
        )}
        {erroMarcadores && (
          <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {erroMarcadores}
          </p>
        )}
      </div>

      <div className="rounded-lg border border-gray-200 bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-gray-200 px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold text-gray-900">Signatários do template</h2>
            <p className="text-xs text-gray-600">Defina quem assina: pessoa fixa ou por tipo de pessoa (quantidade). A numeração da coluna “Local” corresponde ao número do marcador “+ Local de assinatura” no documento (Assinatura 1, 2, ...).</p>
          </div>
          <button type="button" onClick={addLinha} className={btnSec}>+ Adicionar signatário</button>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-700">
              <tr>
                <th className="px-3 py-2">Ordem</th>
                <th className="px-3 py-2">Local</th>
                <th className="px-3 py-2">Tipo</th>
                <th className="px-3 py-2">Pessoa / Tipo de pessoa</th>
                <th className="px-3 py-2">Qtd.</th>
                <th className="px-3 py-2">Rótulo (opcional)</th>
                <th className="px-3 py-2">Obrig.</th>
                <th className="px-3 py-2">Ação</th>
              </tr>
            </thead>
            <tbody>
              {linhas.map((l, i) => (
                <tr key={i} className="border-t align-top">
                  <td className="px-3 py-2 w-20">
                    <input name="sig_ordem" type="number" min={1} value={l.ordem} onChange={(e) => mudar(i, { ordem: Number(e.target.value) })} className={`${campo} w-20`} />
                  </td>
                  <td className="px-3 py-2">
                    {marcadores.includes(i + 1) ? (
                      <span
                        title={`Marcador “Assinatura ${i + 1}” presente no documento.`}
                        className="inline-flex items-center gap-1 rounded bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700 ring-1 ring-green-200"
                      >
                        ✓ marcado
                      </span>
                    ) : (
                      <span
                        title={`Clique em “+ Local de assinatura” no editor para inserir o marcador ${i + 1}.`}
                        className="inline-flex items-center gap-1 rounded bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700 ring-1 ring-red-200"
                      >
                        ✗ falta
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2 w-44">
                    <select name="sig_tipo" value={l.tipo} onChange={(e) => mudar(i, { tipo: e.target.value as SigLinha["tipo"], pessoa_id: "", tipo_pessoa_id: "" })} className={campo}>
                      <option value="tipo_pessoa">Tipo de pessoa</option>
                      <option value="pessoa">Pessoa fixa</option>
                    </select>
                  </td>
                  <td className="px-3 py-2 min-w-[260px]">
                    {l.tipo === "pessoa" ? (
                      <select name="sig_pessoa_id" value={l.pessoa_id} onChange={(e) => mudar(i, { pessoa_id: e.target.value })} className={campo}>
                        <option value="">Selecione a pessoa...</option>
                        {pessoas.map((p) => (
                          <option key={p.id} value={p.id}>{p.nome}{p.cpf ? ` (${p.cpf})` : ""}</option>
                        ))}
                      </select>
                    ) : (
                      <select name="sig_tipo_pessoa_id" value={l.tipo_pessoa_id} onChange={(e) => mudar(i, { tipo_pessoa_id: e.target.value })} className={campo}>
                        <option value="">Selecione o tipo...</option>
                        {tiposPessoa.map((t) => (
                          <option key={t.id} value={t.id}>{t.nome}{!t.ativo ? " (inativo)" : ""}</option>
                        ))}
                      </select>
                    )}
                    {/* mantém ambos no payload para indexação estável; o não usado fica vazio */}
                    {l.tipo === "pessoa" ? <input type="hidden" name="sig_tipo_pessoa_id" value="" /> : <input type="hidden" name="sig_pessoa_id" value="" />}
                  </td>
                  <td className="px-3 py-2 w-24">
                    <input name="sig_quantidade" type="number" min={1} value={l.quantidade} onChange={(e) => mudar(i, { quantidade: Number(e.target.value) })} className={`${campo} w-20`} />
                  </td>
                  <td className="px-3 py-2">
                    <input name="sig_rotulo" value={l.rotulo} onChange={(e) => mudar(i, { rotulo: e.target.value })} className={campo} placeholder="Ex.: Responsável" />
                  </td>
                  <td className="px-3 py-2">
                    <input type="hidden" name="sig_obrigatorio" value={l.obrigatorio ? "true" : "false"} />
                    <input type="checkbox" checked={l.obrigatorio} onChange={(e) => mudar(i, { obrigatorio: e.target.checked })} className="h-4 w-4 accent-azul" />
                  </td>
                  <td className="px-3 py-2">
                    <button type="button" onClick={() => remover(i)} className="rounded px-2 py-1 text-xs text-red-700 hover:bg-red-50">Remover</button>
                  </td>
                </tr>
              ))}
              {!linhas.length && (
                <tr>
                  <td className="px-3 py-4 text-gray-500" colSpan={8}>
                    Nenhum signatário definido. Você pode salvar o template sem signatários e definir depois.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          className={`${btn} disabled:cursor-not-allowed disabled:opacity-50`}
          disabled={!!erroMarcadores}
          title={erroMarcadores ?? "Salvar template"}
        >
          {rotuloBotao}
        </button>
        <button
          type="submit"
          formAction="/api/assinatura/templates/preview"
          formMethod="post"
          formTarget="_blank"
          className={btnSec}
        >
          Visualizar / Gerar PDF
        </button>
        <span className="text-xs text-gray-500">
          {erroMarcadores
            ? "Para salvar, indique o local de assinatura de todos os signatários (botão “+ Local de assinatura”)."
            : "A visualização usa dados de exemplo nos placeholders."}
        </span>
      </div>
    </form>
  );
}
