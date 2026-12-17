import type { ReactNode } from "react";

/**
 * Padrão visual aprovado para os botões do sistema: azul sólido, ícone + texto,
 * cantos arredondados e leve elevação no hover.
 */
export const botao =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-azul px-4 py-2.5 text-sm font-semibold text-white transition hover:-translate-y-px hover:bg-azul-escuro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul/40 focus-visible:ring-offset-1";

/** Versão compacta para filtros e ações de topo. */
export const botaoCompacto =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-azul px-3 py-1.5 text-sm font-semibold text-white transition hover:-translate-y-px hover:bg-azul-escuro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul/40 focus-visible:ring-offset-1";

/** Ações em ícone na grade/listas: quadrado azul de 34x34 (estilo ícone compacto). */
export const botaoIcone =
  "inline-flex h-[34px] w-[34px] cursor-pointer list-none items-center justify-center rounded-lg bg-azul text-white transition hover:-translate-y-px hover:bg-azul-escuro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul/40 focus-visible:ring-offset-1 [&::-webkit-details-marker]:hidden";

function Icone({ children, className = "icone-botao" }: { children: ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

export function IconeSalvar({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
      <path d="M17 21v-8H7v8M7 3v5h8" />
    </Icone>
  );
}

export function IconeEditar({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </Icone>
  );
}

export function IconeExcluir({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5" />
    </Icone>
  );
}

export function IconeVoltar({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M15 18l-6-6 6-6" />
    </Icone>
  );
}

export function IconeBuscar({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </Icone>
  );
}

export function IconeLimpar({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M18 6 6 18M6 6l12 12" />
    </Icone>
  );
}

export function IconeImportar({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M12 3v12M7 10l5 5 5-5M4 19h16" />
    </Icone>
  );
}

export function IconeVisualizar({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
      <circle cx="12" cy="12" r="2.5" />
    </Icone>
  );
}

export function IconeAdicionar({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M12 5v14M5 12h14" />
    </Icone>
  );
}

export function IconeAbrir({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </Icone>
  );
}

export function IconeConfirmar({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M20 6 9 17l-5-5" />
    </Icone>
  );
}

export function IconeEnviar({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M22 2 11 13M22 2l-7 20-4-9-9-4Z" />
    </Icone>
  );
}

export function IconeChamada({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.7 2Z" />
    </Icone>
  );
}
