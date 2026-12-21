import Image from "next/image";

export default function Loading() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f7f8fc] p-6">
      <Image
        src="/logo.png"
        alt="Grupo Escoteiro Arara Azul"
        width={96}
        height={111}
        priority
      />
      <div
        aria-hidden="true"
        className="h-8 w-8 animate-spin rounded-full border-[3px] border-azul/20 border-t-azul"
      />
      <p className="text-sm font-medium text-gray-600" role="status" aria-live="polite">
        Carregando...
      </p>
    </main>
  );
}
