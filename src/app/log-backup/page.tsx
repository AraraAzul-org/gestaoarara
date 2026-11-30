import { redirect } from "next/navigation";
import { carregarEu } from "@/lib/eu";
import { dataHoraBR } from "@/lib/data";
import { Shell } from "@/components/Shell";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export const metadata = {
  title: "Log de Backup · Gestão do Grupo",
};

type Linha = {
  idlogbackup: number;
  datahora: string;
  status: string;
  erro: string | null;
};

export default async function LogBackup() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("logbackup")) redirect("/");

  // A tabela mantém somente os últimos 30 dias; não há filtro de período.
  const { data } = await supabase
    .from("log_backup")
    .select("idlogbackup, datahora, status, erro")
    .order("datahora", { ascending: false })
    .limit(1000);
  const linhas = (data ?? []) as Linha[];

  return (
    <Shell>
      <main className="max-w-5xl p-4">
        <h1 className="text-xl font-semibold text-azul">Log de Backup</h1>
        <p className="mt-1 text-sm text-gray-600">
          Registros das últimas execuções do backup. Os registros com mais de 30 dias são removidos automaticamente a
          cada gravação.
        </p>

        {!linhas.length ? (
          <p className="mt-6 rounded border border-gray-200 bg-white p-4 text-sm text-gray-600">
            Nenhuma execução de backup registrada nos últimos 30 dias.
          </p>
        ) : (
          <>
            <p className="mt-4 text-sm text-gray-600">
              {linhas.length} {linhas.length === 1 ? "registro encontrado" : "registros encontrados"}
            </p>
            <div className="mt-2 overflow-hidden rounded-lg border border-gray-200 border-l-4 border-l-amarelo bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                      <th className="px-4 py-2 font-medium">Data e hora</th>
                      <th className="px-4 py-2 font-medium">Status</th>
                      <th className="px-4 py-2 font-medium">Retorno do erro</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {linhas.map((linha) => (
                      <tr key={linha.idlogbackup}>
                        <td className="whitespace-nowrap px-4 py-2 text-gray-600">
                          {dataHoraBR(linha.datahora)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2">
                          {linha.status === "sucesso" ? (
                            <span className="font-semibold text-green-700">Sucesso</span>
                          ) : (
                            <span className="font-semibold text-red-700">Erro</span>
                          )}
                        </td>
                        <td className="max-w-2xl px-4 py-2 text-gray-700">
                          {linha.erro ? (
                            <span className="block whitespace-pre-wrap break-words font-mono text-xs">
                              {linha.erro}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </main>
    </Shell>
  );
}
