"use client";

import { useActionState } from "react";
import { reenviarConfirmacao, type ResultadoReenvio } from "../actions";

export function BotaoReenviar({ id }: { id: number }) {
  const [estado, acao, enviando] = useActionState<ResultadoReenvio, FormData>(
    reenviarConfirmacao,
    null,
  );

  return (
    <form action={acao} className="flex flex-col items-start gap-1">
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={enviando}
        className="rounded border border-azul px-3 py-1.5 text-sm font-medium text-azul hover:bg-azul/5 disabled:cursor-wait disabled:opacity-60"
      >
        {enviando ? "Enviando..." : "Reenviar confirmação"}
      </button>
      {estado && (
        <span
          role={estado.ok ? "status" : "alert"}
          className={`text-xs ${estado.ok ? "text-green-700" : "text-red-700"}`}
        >
          {estado.mensagem}
        </span>
      )}
    </form>
  );
}
