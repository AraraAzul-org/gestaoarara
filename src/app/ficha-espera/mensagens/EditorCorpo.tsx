"use client";

import { useRef } from "react";

const VARIAVEIS = [
  "{{nome_contato}}",
  "{{nome_candidato}}",
  "{{numero_inscricao}}",
  "{{secao}}",
  "{{data_chamada}}",
  "{{hora_chamada}}",
  "{{local_reuniao}}",
  "{{nome_gestor}}",
];

// Corpo da mensagem com placeholders clicáveis: cada variável é um link que
// insere o texto na posição do cursor do textarea.
export function EditorCorpo({ valorInicial = "" }: { valorInicial?: string }) {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  function inserir(token: string) {
    const ta = ref.current;
    if (!ta) return;
    const inicio = ta.selectionStart ?? ta.value.length;
    const fim = ta.selectionEnd ?? inicio;
    const antes = ta.value.slice(0, inicio);
    const depois = ta.value.slice(fim);
    ta.value = antes + token + depois;
    const pos = inicio + token.length;
    ta.focus();
    ta.setSelectionRange(pos, pos);
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-medium uppercase tracking-wide text-gray-600">Inserir variável:</span>
        {VARIAVEIS.map((v) => (
          <button
            key={v}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => inserir(v)}
            className="rounded bg-amber-50 px-2 py-0.5 font-mono text-[11px] text-amber-900 ring-1 ring-amber-200 hover:bg-amber-100"
          >
            {v}
          </button>
        ))}
      </div>
      <textarea
        ref={ref}
        name="corpo"
        required
        rows={10}
        defaultValue={valorInicial}
        className="w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 font-mono focus:border-azul focus:outline-none focus:ring-2 focus:ring-azul/20"
      />
    </>
  );
}
