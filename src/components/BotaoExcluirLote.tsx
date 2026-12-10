"use client";

import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { excluirLote } from "@/app/assinatura/lotes/actions";

const btnNeutro = "rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50";
const btnPerigo =
  "rounded bg-red-700 px-3 py-1.5 text-sm text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:bg-gray-300";

function Confirmar({ liberado }: { liberado: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending || !liberado} className={btnPerigo}>
      {pending ? "Excluindo..." : "Excluir lote"}
    </button>
  );
}

export function BotaoExcluirLote({
  idlote,
  descricao,
  documentos,
}: {
  idlote: number;
  descricao: string;
  documentos: number;
}) {
  const [aberto, setAberto] = useState(false);
  const [digitado, setDigitado] = useState("");
  const gatilho = useRef<HTMLButtonElement>(null);
  const cancelar = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!aberto) return;
    cancelar.current?.focus();
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAberto(false);
    };
    document.addEventListener("keydown", aoTeclar);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", aoTeclar);
      document.body.style.overflow = "";
    };
  }, [aberto]);

  const fechar = () => {
    setAberto(false);
    setDigitado("");
    gatilho.current?.focus();
  };

  const liberado = digitado.trim().toUpperCase() === "CANCELAR";

  return (
    <>
      <button
        ref={gatilho}
        type="button"
        onClick={() => setAberto(true)}
        className="rounded border border-red-300 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
      >
        Excluir
      </button>

      {aberto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) fechar();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`excluir-lote-${idlote}`}
            className="w-full max-w-lg rounded-lg bg-white p-4 text-left shadow-xl"
          >
            <h2 id={`excluir-lote-${idlote}`} className="text-base font-semibold text-red-700">
              Excluir lote
            </h2>
            <p className="mt-2 text-sm text-gray-700">
              <strong>{descricao}</strong> ({documentos} documento(s)/processo(s))
            </p>

            <ul className="mt-3 rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
              <li>
                Apenas documentos <strong>não assinados</strong> (pendente, parcial, recusado,
                expirado ou cancelado) serão excluídos junto com o lote.
              </li>
              <li className="mt-1">
                Documentos <strong>já assinados</strong> <strong>não</strong> podem ser excluídos:
                eles permanecem no lote e o lote será mantido.
              </li>
              <li className="mt-1">
                Se nenhum documento estiver assinado, o lote inteiro será removido.
              </li>
            </ul>

            <form action={excluirLote} className="mt-4">
              <input type="hidden" name="idlote" value={idlote} />
              <input type="hidden" name="confirmacao" value={liberado ? "CANCELAR" : ""} />
              <label className="mb-3 block text-sm text-gray-700">
                <span>Para confirmar, digite <strong>CANCELAR</strong>:</span>
                <input
                  type="text"
                  value={digitado}
                  onChange={(e) => setDigitado(e.target.value)}
                  autoComplete="off"
                  className="mt-1 w-full rounded border border-gray-300 p-1.5 text-sm"
                />
              </label>
              <div className="flex flex-wrap justify-end gap-2">
                <button ref={cancelar} type="button" onClick={fechar} className={btnNeutro}>
                  Voltar
                </button>
                <Confirmar liberado={liberado} />
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
