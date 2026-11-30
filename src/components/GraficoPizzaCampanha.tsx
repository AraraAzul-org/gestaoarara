export type DadosPizzaCampanha = {
  titulo: string;
  total: number;
  acertados: number;
  entreguesPendentes: number;
  aguardando: number;
};

const numero = new Intl.NumberFormat("pt-BR");

const fatias = (dados: DadosPizzaCampanha) => [
  { rotulo: "Acertados", quantidade: dados.acertados, cor: "#304090" },
  { rotulo: "Entregues pendentes", quantidade: dados.entreguesPendentes, cor: "#f4d137" },
  { rotulo: "Aguardando", quantidade: dados.aguardando, cor: "#cbd5e1" },
];

/** Pizza de uma campanha iniciada. As fatias são exclusivas e somam o total de bilhetes. */
export function GraficoPizzaCampanha({ dados }: { dados: DadosPizzaCampanha }) {
  const itens = fatias(dados);
  const soma = itens.reduce((total, item) => total + item.quantidade, 0);

  const { partes } = itens.reduce(
    (acumulado, item) => {
      const fim = acumulado.fim + (item.quantidade / soma) * 100;
      return {
        fim,
        partes: [...acumulado.partes, `${item.cor} ${acumulado.fim}% ${fim}%`],
      };
    },
    { fim: 0, partes: [] as string[] },
  );

  const descricao = itens.map((item) => `${item.rotulo}: ${item.quantidade}`).join("; ");

  return (
    <section className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center gap-2 border-b-2 border-amarelo bg-azul p-3 text-white">
        <h2 className="flex-1 text-sm font-semibold">Campanha: {dados.titulo}</h2>
        <span className="rounded bg-white/90 px-2 py-0.5 text-xs font-medium text-gray-800">iniciada</span>
        <span className="rounded bg-white/90 px-2 py-0.5 text-xs font-medium text-gray-800">
          {numero.format(soma)} {soma === 1 ? "bilhete" : "bilhetes"}
        </span>
      </div>
      <div className="p-4">
        {soma === 0 ? (
          <p className="text-sm text-gray-600">Campanha sem bilhetes cadastrados.</p>
        ) : (
          <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
            <div
              className="h-40 w-40 shrink-0 rounded-full border-2 border-white shadow-sm ring-1 ring-gray-200"
              role="img"
              aria-label={`Bilhetes da campanha ${dados.titulo}. ${descricao}.`}
              style={{ background: `conic-gradient(${partes.join(", ")})` }}
            />
            <ul className="w-full space-y-2">
              {itens.map((item) => (
                <li key={item.rotulo} className="flex items-center gap-2 text-sm">
                  <span
                    aria-hidden="true"
                    className="h-3 w-3 shrink-0 rounded-sm ring-1 ring-gray-200"
                    style={{ backgroundColor: item.cor }}
                  />
                  <span className="min-w-0 flex-1 text-gray-700">{item.rotulo}</span>
                  <strong className="whitespace-nowrap text-gray-900">
                    {numero.format(item.quantidade)}
                    <span className="ml-1 text-xs font-normal text-gray-500">
                      ({((item.quantidade / soma) * 100).toFixed(1).replace(".", ",")}%)
                    </span>
                  </strong>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
