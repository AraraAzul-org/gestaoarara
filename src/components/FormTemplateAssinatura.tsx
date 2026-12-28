"use client";

import { useState } from "react";
import { EditorRichTexto } from "@/components/EditorRichTexto";
import type { AssinaturaTemplateSignatario } from "@/lib/assinatura-templates";
import type { AssinaturaPessoa, AssinaturaTipoPessoa } from "@/lib/assinatura";
import {
  botao,
  botaoCompacto,
  botaoIcone,
  IconeAdicionar,
  IconeExcluir,
  IconeSalvar,
  IconeVisualizar,
} from "@/components/Botoes";

const campo =
  "w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:border-azul focus:outline-none focus:ring-2 focus:ring-azul/20";
const rotulo = "text-[11px] font-medium uppercase tracking-wide text-gray-600";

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
  rotuloBotao = "Salvar template",
}: {
  action: (formData: FormData) => Promise<void>;
  valores?: { id?: string; nome?: string; ativo?: boolean; cabecalho?: string; conteudo?: string };
  signatarios: AssinaturaTemplateSignatario[];
  pessoas: Pick<AssinaturaPessoa, "id" | "nome" | "cpf">[];
  tiposPessoa: AssinaturaTipoPessoa[];
  rotuloBotao?: string;
}) {
  const [linhas, setLinhas] = useState<SigLinha[]>(signatarios.map(toLinha));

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
        <p className="font-medium">Placeholders</p>
        <p className="mt-1 text-xs text-amber-800">
          Use os botões de placeholder dentro do editor para inserir a tag no local do cursor. <code>{"{{data_documento}}"}</code>, <code>{"{{data_final}}"}</code> e <code>{"{{data_encerramento}}"}</code> são preenchidos na geração do lote. <code>{"{{funcoes}}"}</code> usa as funções da pessoa. Para jovem vinculado ao responsável use <code>{"{{jovem_nome}}"}</code>, <code>{"{{jovem_cpf}}"}</code> e <code>{"{{jovem_data_nascimento}}"}</code>.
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
        <p className="text-xs text-gray-500">O cabeçalho aparece no topo do PDF. Pode conter imagem, texto formatado e placeholders.</p>
      </div>

      <div className="flex flex-col gap-1">
        <span className={rotulo}>Conteúdo do documento *</span>
        <EditorRichTexto
          name="conteudo"
          defaultValue={valores?.conteudo ?? ""}
          placeholder="Escreva o texto do documento e use os placeholders..."
        />
      </div>

      <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-950">
        <p className="font-semibold">Assinatura pelo GOV.br — sem marcação de local no texto</p>
        <p className="mt-1 text-xs text-blue-900">
          Não é mais necessário indicar no documento onde cada pessoa assina (não use tags como <code>{"{{assinatura_1}}"}</code>).
          Os <strong>signatários</strong> abaixo continuam sendo usados para <strong>gerar os envios</strong>; no <strong>GOV.br</strong> você marca visualmente onde cada assinatura será colocada.
        </p>
      </div>

      <div className="rounded-lg border border-gray-200 border-l-4 border-l-amarelo bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold text-gray-900">Signatários do template</h2>
            <p className="mt-0.5 text-xs text-gray-600">
              Defina quem assina: pessoa fixa ou por tipo de pessoa (quantidade). A ordem define a sequência.
              Estes signatários são usados para gerar os envios; o local da assinatura é marcado no GOV.br.
            </p>
          </div>
          <button type="button" onClick={addLinha} className={botaoCompacto}>
            <IconeAdicionar />
            Adicionar signatário
          </button>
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
                <th className="px-3 py-2 text-center">Obrig.</th>
                <th className="px-3 py-2">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {linhas.map((l, i) => (
                <tr key={i} className="align-top">
                  <td className="w-20 px-3 py-2">
                    <input name="sig_ordem" type="number" min={1} value={l.ordem} onChange={(e) => mudar(i, { ordem: Number(e.target.value) })} className={`${campo} w-16`} />
                  </td>
                  <td className="min-w-44 px-3 py-2">
                    <select
                      name="sig_tipo"
                      value={l.tipo}
                      onChange={(e) => mudar(i, { tipo: e.target.value as SigLinha["tipo"], pessoa_id: "", tipo_pessoa_id: "" })}
                      className={campo}
                    >
                      <option value="tipo_pessoa">Tipo de pessoa</option>
                      <option value="pessoa">Pessoa fixa</option>
                    </select>
                  </td>
                  <td className="min-w-56 px-3 py-2">
                    {l.tipo === "pessoa" ? (
                      <>
                        <select
                          name="sig_pessoa_id"
                          value={l.pessoa_id}
                          onChange={(e) => mudar(i, { pessoa_id: e.target.value })}
                          className={campo}
                        >
                          <option value="">Selecione a pessoa...</option>
                          {pessoas.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.nome}{p.cpf ? ` (${p.cpf})` : ""}
                            </option>
                          ))}
                        </select>
                        <input type="hidden" name="sig_tipo_pessoa_id" value="" />
                      </>
                    ) : (
                      <>
                        <select
                          name="sig_tipo_pessoa_id"
                          value={l.tipo_pessoa_id}
                          onChange={(e) => mudar(i, { tipo_pessoa_id: e.target.value })}
                          className={campo}
                        >
                          <option value="">Selecione o tipo...</option>
                          {tiposPessoa.map((t) => (
                            <option key={t.id} value={t.id}>{t.nome}{!t.ativo ? " (inativo)" : ""}</option>
                          ))}
                        </select>
                        <input type="hidden" name="sig_pessoa_id" value="" />
                      </>
                    )}
                  </td>
                  <td className="w-24 px-3 py-2">
                    <input name="sig_quantidade" type="number" min={1} value={l.quantidade} onChange={(e) => mudar(i, { quantidade: Number(e.target.value) })} className={`${campo} w-16`} />
                  </td>
                  <td className="px-3 py-2">
                    <input name="sig_rotulo" value={l.rotulo} onChange={(e) => mudar(i, { rotulo: e.target.value })} className={campo} placeholder="Ex.: Responsável" />
                  </td>
                  <td className="px-3 py-2 text-center">
                    <input type="hidden" name="sig_obrigatorio" value={l.obrigatorio ? "true" : "false"} />
                    <input type="checkbox" checked={l.obrigatorio} onChange={(e) => mudar(i, { obrigatorio: e.target.checked })} className="h-4 w-4 accent-azul" />
                  </td>
                  <td className="px-3 py-2">
                    <button type="button" onClick={() => remover(i)} className={botaoIcone} title="Remover signatário" aria-label="Remover signatário">
                      <IconeExcluir className="icone-acao" />
                    </button>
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

      <div className="flex flex-wrap items-center gap-3">
        <button className={botao} title={rotuloBotao}>
          <IconeSalvar />
          {rotuloBotao}
        </button>
        <button
          type="submit"
          formAction="/api/assinatura/templates/preview"
          formMethod="post"
          formTarget="_blank"
          className={botao}
        >
          <IconeVisualizar />
          Visualizar / Gerar PDF
        </button>
        <span className="text-xs text-gray-600">
          A visualização usa dados de exemplo nos placeholders. Não é mais preciso marcar locais de assinatura no texto para salvar nem para gerar documentos.
        </span>
      </div>
    </form>
  );
}
