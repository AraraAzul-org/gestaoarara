"use client";

import { useMemo, useState } from "react";
import { aplicarTemplate } from "@/lib/ficha-espera";
import { CopiarTexto } from "./CopiarTexto";

export type MensagemOpcao = { id: number; nome: string; corpo: string };

export function MensagemWhatsApp({
  mensagens,
  variaveis,
  telefone,
}: {
  mensagens: MensagemOpcao[];
  variaveis: Record<string, string>;
  telefone: string;
}) {
  const [selecionada, setSelecionada] = useState(mensagens[0]?.id ?? 0);
  const mensagem = mensagens.find((m) => m.id === selecionada);
  const texto = useMemo(
    () => (mensagem ? aplicarTemplate(mensagem.corpo, variaveis) : ""),
    [mensagem, variaveis],
  );
  const waLink = `https://wa.me/55${String(telefone || "").replace(/\D/g, "")}?text=${encodeURIComponent(texto)}`;

  if (!mensagens.length) {
    return (
      <p className="mt-2 text-xs text-gray-500">
        Nenhuma mensagem ativa cadastrada. Cadastre os modelos em <strong>Lista de Espera → Mensagens</strong>.
      </p>
    );
  }

  return (
    <>
      <label className="mt-3 block text-sm">
        <span className="text-gray-700">Mensagem</span>
        <select
          value={selecionada}
          onChange={(e) => setSelecionada(Number(e.target.value))}
          className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm"
        >
          {mensagens.map((m) => (
            <option key={m.id} value={m.id}>{m.nome}</option>
          ))}
        </select>
      </label>
      <textarea
        readOnly
        value={texto}
        rows={10}
        className="mt-3 w-full rounded border border-gray-300 bg-gray-50 px-3 py-2 text-xs"
      />
      <div className="mt-2 flex flex-wrap gap-2">
        <CopiarTexto texto={texto} />
        <a
          href={waLink}
          target="_blank"
          rel="noreferrer"
          className="rounded bg-green-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-700"
        >
          Abrir WhatsApp
        </a>
      </div>
    </>
  );
}
