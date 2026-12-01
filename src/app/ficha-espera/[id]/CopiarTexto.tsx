"use client";

import { useState } from "react";

export function CopiarTexto({ texto }: { texto: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      className="rounded border border-azul px-3 py-1.5 text-sm font-medium text-azul hover:bg-azul/5"
      onClick={async () => {
        await navigator.clipboard.writeText(texto);
        setOk(true);
        setTimeout(() => setOk(false), 1500);
      }}
    >
      {ok ? "Copiado!" : "Copiar mensagem"}
    </button>
  );
}
