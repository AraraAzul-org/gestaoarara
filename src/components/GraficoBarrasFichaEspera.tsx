import type { ItemDistribuicao } from "./GraficoDistribuicao";

const CORES = [
  "bg-sky-500",
  "bg-amber-500",
  "bg-emerald-600",
  "bg-indigo-500",
  "bg-rose-500",
  "bg-gray-400",
];

// Gráfico de colunas usado no resumo da Ficha de Espera da home.
export function GraficoBarrasFichaEspera({ itens }: { itens: ItemDistribuicao[] }) {
  const maior = Math.max(1, ...itens.map((item) => item.quantidade));
  const alturaMaxima = 180;
  const total = itens.reduce((soma, item) => soma + item.quantidade, 0);

  return (
    <>
      <div
        role="img"
        aria-label={`Gráfico de barras com ${total} inscrições em lista de espera distribuídas por ramo`}
        className="mt-2 flex items-end justify-around gap-2 sm:gap-6"
      >
        {itens.map((item, indice) => {
          const altura =
            item.quantidade === 0
              ? 3
              : Math.max(8, Math.round((item.quantidade / maior) * alturaMaxima));
          return (
            <div
              key={item.rotulo}
              className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1"
            >
              <span className="text-sm font-semibold text-gray-900">{item.quantidade}</span>
              <div
                style={{ height: `${altura}px` }}
                title={`${item.rotulo}: ${item.quantidade}`}
                className={`w-full max-w-16 rounded-t ${CORES[indice % CORES.length]} ${
                  item.quantidade === 0 ? "opacity-20" : ""
                }`}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex justify-around gap-2 border-t border-gray-200 pt-3 sm:gap-6">
        {itens.map((item) => (
          <div key={item.rotulo} className="min-w-0 flex-1 text-center">
            <p className="text-xs font-semibold text-gray-800">{item.rotulo}</p>
          </div>
        ))}
      </div>
    </>
  );
}
