"use client";

import { useState } from "react";
import { PLACEHOLDERS_TEMPLATE, type AssinaturaTemplateSignatario } from "@/lib/assinatura-templates";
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
        />
        <span className="text-[11px] text-gray-500">O cabeçalho aparece no topo do PDF. Pode conter imagem, texto formatado e placeholders.</span>
      </div>

      <div className="flex flex-col gap-1">
        <span className={rotulo}>Conteúdo do documento *</span>
        <EditorRichTexto
          name="conteudo"
          defaultValue={valores?.conteudo ?? ""}
          placeholder="Escreva o texto do documento e use os placeholders..."
        />
        <p className="text-xs text-amber-800">Para marcar onde a assinatura deve ficar, clique em <strong>“+ Local de assinatura”</strong> na barra do editor. O marcador visual é inserido no texto e indica a posição da assinatura no PDF.</p>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-gray-200 px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold text-gray-900">Signatários do template</h2>
            <p className="text-xs text-gray-600">Defina quem assina: pessoa fixa ou por tipo de pessoa (quantidade). Ordem define a sequência. Use o marcador de local de assinatura no texto para indicar onde assinar.</p>
          </div>
          <button type="button" onClick={addLinha} className={btnSec}>+ Adicionar signatário</button>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-700">
              <tr>
                <th className="px-3 py-2">Ordem</th>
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
                  <td className="px-3 py-4 text-gray-500" colSpan={7}>
                    Nenhum signatário definido. Você pode salvar o template sem signatários e definir depois.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button className={btn}>{rotuloBotao}</button>
        <button
          type="submit"
          formAction="/api/assinatura/templates/preview"
          formMethod="post"
          formTarget="_blank"
          className={btnSec}
        >
          Visualizar / Gerar PDF
        </button>
        <span className="text-xs text-gray-500">A visualização usa dados de exemplo nos placeholders. Use o botão “+ Local de assinatura” no editor para marcar onde a assinatura deve ficar.</span>
      </div>
    </form>
  );
}
