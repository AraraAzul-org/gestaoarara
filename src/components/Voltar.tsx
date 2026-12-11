import Link from "next/link";

export function Voltar({ href }: { href: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1 rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro"
    >
      <span aria-hidden="true">←</span>
      <span>Voltar</span>
    </Link>
  );
}
