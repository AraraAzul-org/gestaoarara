"use client";

import { useState } from "react";
import { botao, botaoCompacto, botaoIcone, IconeSalvar, IconeEditar, IconeExcluir, IconeVoltar, IconeBuscar, IconeLimpar, IconeImportar, IconeVisualizar, IconeAdicionar, IconeAbrir, IconeConfirmar, IconeEnviar, IconeChamada } from "@/components/Botoes";

export function CopiarTexto({ texto }: { texto: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      className={botaoCompacto}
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
