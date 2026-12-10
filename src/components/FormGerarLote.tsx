"use client";

import { useFormStatus } from "react-dom";

const campo =
  "w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:border-azul focus:outline-none focus:ring-2 focus:ring-azul/20";
const rotulo = "text-[11px] font-medium uppercase tracking-wide text-gray-600";
const btn =
  "rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul/40 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60";

function BotaoGerar() {
  const { pending } = useFormStatus();
  return (
    <>
      <button className={btn} disabled={pending} aria-busy={pending}>
        {pending ? "Gerando lote..." : "Gerar lote"}
      </button>
      {pending && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="status" aria-live="polite">
          <div className="w-full max-w-md rounded-lg bg-white p-5 text-center shadow-xl">
            <div className="mx-auto mb-3 h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-azul" />
            <h2 className="text-base font-semibold text-gray-900">Gerando lote de documentos</h2>
            <p className="mt-2 text-sm text-gray-600">
              Aguarde. Os documentos estão sendo gerados com base no template e nas pessoas selecionadas.
            </p>
            <p className="mt-2 text-xs text-gray-500">Não feche esta página até a conclusão.</p>
          </div>
        </div>
      )}
    </>
  );
}

export function FormGerarLote({
  action,
  templates,
  pessoas,
}: {
  action: (formData: FormData) => Promise<void>;
  templates: { id: number; nome: string; usaJovem: boolean }[];
  pessoas: { id: number; nome: string; cpf: string | null }[];
}) {
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <label className="flex flex-col gap-1 xl:col-span-2">
          <span className={rotulo}>Template *</span>
          <select name="template_id" required className={campo} defaultValue="">
            <option value="" disabled>Selecione...</option>
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nome}{t.usaJovem ? " (usa jovem)" : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className={rotulo}>Data do documento *</span>
          <input type="date" name="data_documento" required className={campo} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={rotulo}>Data final / encerramento</span>
          <input type="date" name="data_final" className={campo} />
        </label>
      </div>
      <label className="flex flex-col gap-1">
        <span className={rotulo}>Descrição (opcional)</span>
        <input name="descricao" className={campo} placeholder="Ex.: Autorização de imagem - 2026" />
      </label>

      <fieldset className="rounded border border-gray-200 p-3">
        <legend className={rotulo}>Pessoas do lote *</legend>
        <p className="mb-2 text-xs text-gray-500">Marque as pessoas (responsáveis/participantes) que receberão o documento. Para templates com campos de jovem, o sistema gera 1 PDF por jovem vinculado à pessoa.</p>
        <div className="max-h-72 overflow-auto rounded border border-gray-100 p-2">
          <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
            {pessoas.map((p) => (
              <label key={p.id} className="inline-flex items-start gap-2 text-sm text-gray-800">
                <input type="checkbox" name="pessoas" value={p.id} className="mt-0.5 h-4 w-4 accent-azul" />
                <span>{p.nome}{p.cpf ? <span className="text-gray-500"> ({p.cpf})</span> : ""}</span>
              </label>
            ))}
          </div>
          {!pessoas.length && <p className="text-sm text-gray-500">Nenhuma pessoa ativa cadastrada.</p>}
        </div>
      </fieldset>

      <BotaoGerar />
    </form>
  );
}
