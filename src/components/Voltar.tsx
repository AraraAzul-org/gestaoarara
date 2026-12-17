import Link from "next/link";
import { botaoCompacto, IconeVoltar } from "@/components/Botoes";

export function Voltar({ href }: { href: string }) {
  return (
    <Link href={href} className={botaoCompacto}>
      <IconeVoltar />
      <span>Voltar</span>
    </Link>
  );
}
