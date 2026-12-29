"use client";

import { useState } from "react";

// Seletor de cor com o valor em hexadecimal ao lado (padrão aprovado no protótipo).
// O input escondido é o que vai para o servidor.
export function CampoCor({ nome = "cor", valorInicial = "#304090" }: { nome?: string; valorInicial?: string }) {
  const inicial = /^#[0-9a-fA-F]{6}$/.test(valorInicial) ? valorInicial : "#304090";
  const [cor, setCor] = useState(inicial);
  const valida = /^#[0-9a-fA-F]{6}$/.test(cor);

  return (
    <div className="flex items-center gap-2">
      <input
        type="color"
        value={valida ? cor : inicial}
        onChange={(e) => setCor(e.target.value)}
        className="h-9 w-14 cursor-pointer rounded border border-gray-300 bg-white p-1"
        aria-label="Escolher cor"
      />
      <input
        value={cor}
        onChange={(e) => setCor(e.target.value)}
        maxLength={7}
        placeholder="#304090"
        aria-label="Cor em hexadecimal"
        className={`w-24 rounded border px-2 py-1.5 text-sm ${valida ? "border-gray-300" : "border-red-400"}`}
      />
      <input type="hidden" name={nome} value={cor} />
    </div>
  );
}
