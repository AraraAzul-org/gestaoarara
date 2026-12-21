import Image from "next/image";

export default function Loading() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-5 bg-[#f7f8fc] p-6">
      <Image
        src="/logo.png"
        alt="Grupo Escoteiro Arara Azul"
        width={120}
        height={139}
        priority
      />
      <p className="text-center text-2xl font-semibold text-azul">Gestão do Grupo</p>
      <div
        aria-hidden="true"
        className="h-9 w-9 animate-spin rounded-full border-[3px] border-azul/20 border-t-azul"
      />
      <p className="text-sm text-gray-600" role="status" aria-live="polite">
        Carregando...
      </p>
    </main>
  );
}
