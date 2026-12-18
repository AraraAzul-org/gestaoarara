"use client";

import { useEffect, useRef, useState } from "react";
import { botaoCompacto, botaoIcone, IconeExcluir } from "@/components/Botoes";

export function ProdutoDesativar({
  id,
  nome,
  action,
}: {
  id: number;
  nome: string;
  action: (formData: FormData) => void | Promise<void>;
}) {
  const [aberto, setAberto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function aoClicarFora(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setAberto(false);
    }
    document.addEventListener("mousedown", aoClicarFora);
    return () => document.removeEventListener("mousedown", aoClicarFora);
  }, []);

  useEffect(() => {
    function aoAbrirOutro(e: Event) {
      const detail = (e as CustomEvent<number>).detail;
      if (detail !== id) setAberto(false);
    }
    window.addEventListener("produto-desativar:abrir", aoAbrirOutro as EventListener);
    return () => window.removeEventListener("produto-desativar:abrir", aoAbrirOutro as EventListener);
  }, [id]);

  function alternar() {
    const proximo = !aberto;
    setAberto(proximo);
    if (proximo) window.dispatchEvent(new CustomEvent("produto-desativar:abrir", { detail: id }));
  }

  return (
    <div className="relative" ref={ref}>
      <button type="button" className={botaoIcone} title="Desativar" aria-label={`Desativar ${nome}`} aria-expanded={aberto} onClick={alternar}>
        <IconeExcluir className="icone-acao" />
      </button>
      {aberto && (
        <div className="absolute right-0 z-10 mt-1 w-64 rounded border border-gray-200 bg-white p-3 text-xs text-gray-700 shadow-lg">
          <p>Desativar <strong>{nome}</strong>? O produto não aparecerá para novos pedidos.</p>
          <form action={action} className="mt-2 flex items-center gap-2">
            <input type="hidden" name="id" value={id} />
            <button className={botaoCompacto}><IconeExcluir />Desativar</button>
            <button type="button" className={botaoCompacto} onClick={() => setAberto(false)}>Cancelar</button>
          </form>
        </div>
      )}
    </div>
  );
}
