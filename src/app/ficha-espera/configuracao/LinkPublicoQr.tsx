"use client";

import Image from "next/image";
import { useState } from "react";
import QRCode from "qrcode";

export function LinkPublicoQr({ link }: { link: string }) {
  const [src, setSrc] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [gerando, setGerando] = useState(false);

  const waLink = `https://wa.me/?text=${encodeURIComponent(`FICHA DE ESPERA — ${link}`)}`;

  async function gerar() {
    setErro(null);
    setGerando(true);
    try {
      const dataUrl = await QRCode.toDataURL(link, { width: 360, margin: 1, errorCorrectionLevel: "M" });
      setSrc(dataUrl);
    } catch {
      setErro("Não foi possível gerar o QR Code.");
    } finally {
      setGerando(false);
    }
  }

  return (
    <div className="mt-2">
      <div className="flex flex-wrap items-center gap-2">
        <p className="min-w-0 flex-1 rounded border border-gray-200 bg-gray-50 px-3 py-2 text-sm font-mono text-gray-800 break-all">
          {link}
        </p>
        {!src && (
          <button
            type="button"
            onClick={gerar}
            disabled={gerando}
            className="rounded border border-azul px-3 py-1.5 text-sm font-medium text-azul hover:bg-azul/5 disabled:opacity-60"
          >
            {gerando ? "Gerando..." : "Gerar QR Code"}
          </button>
        )}
      </div>

      {src && (
        <div className="mt-3 flex flex-col items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 p-4">
          <a
            href={waLink}
            target="_blank"
            rel="noreferrer"
            title="Chamar no WhatsApp e enviar o link"
            className="rounded bg-white p-2 shadow-sm"
          >
            <Image src={src} alt="QR Code da Ficha de Espera" width={224} height={224} unoptimized />
          </a>
          <a
            href={waLink}
            target="_blank"
            rel="noreferrer"
            title="Chamar no WhatsApp e enviar o link"
            className="text-sm font-semibold tracking-[0.15em] text-azul hover:underline"
          >
            FICHA DE ESPERA
          </a>
          <a
            href={waLink}
            target="_blank"
            rel="noreferrer"
            className="rounded bg-green-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-700"
          >
            Enviar pelo WhatsApp
          </a>
        </div>
      )}

      {erro && <p className="mt-2 text-sm text-red-700">{erro}</p>}
    </div>
  );
}
