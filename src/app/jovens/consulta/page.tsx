import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { Shell } from "@/components/Shell";
import { dataBR } from "@/lib/data";
import { dataPromessaOuAcolhida, RAMO_JOVEM } from "@/lib/jovem";
import { mascaraCpf } from "@/lib/assinatura";

export const instant = false;

const campo =
  "w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:border-azul focus:outline-none focus:ring-2 focus:ring-azul/20";

type Resultado = {
  chave: string;
  tipo: "Jovem" | "Associado";
  registro: string;
  nome: string;
  cpf: string | null;
  ramo: string | null;
  nascimento: string | null;
  dataPromessa: string | null;
  rotuloData: string;
};

const normalizar = (v: string | null | undefined) =>
  String(v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const soDigitos = (v: string | null | undefined) => String(v ?? "").replace(/\D/g, "");

export default async function ConsultaJovemPage({
  searchParams,
}: {
  searchParams: Promise<{ registro?: string }>;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("jovens")) redirect("/");

  const sp = await searchParams;
  const termo = (sp.registro ?? "").trim();

  const resultados: Resultado[] = [];
  let erro: string | null = null;

  if (termo) {
    const [
      { data: jovensData, error: jovensErr },
      { data: usuariosData, error: usuariosErr },
      { data: secoesData },
      { data: ramosData },
      { data: pessoasAssinaturaData },
    ] = await Promise.all([
      supabase
        .from("jovem")
        .select(
          "idjovem, registro, nome, cpf, idsecao, datanascimento, dataacolhida, datapromessalobinho, datapromessaescoteiro, datapromessasenior, datapromessapioneiro, ativo",
        )
        .order("nome")
        .limit(1000),
      supabase
        .from("usuario")
        .select("idusuario, registro, nome, idramo, idsecao, datapromessa")
        .order("nome")
        .limit(1000),
      supabase.from("secao").select("idsecao, idramo"),
      supabase.from("ramo").select("idramo, nome"),
      supabase.from("assinatura_pessoa").select("idusuario, cpf").not("idusuario", "is", null),
    ]);
    erro = jovensErr?.message ?? usuariosErr?.message ?? null;

    const ramoDaSecao = new Map(
      ((secoesData ?? []) as { idsecao: number; idramo: number }[]).map((s) => [s.idsecao, s.idramo]),
    );
    const nomeRamo = new Map(
      ((ramosData ?? []) as { idramo: number; nome: string }[]).map((r) => [r.idramo, r.nome]),
    );
    // O cadastro de associado não guarda CPF: ele pode existir no cadastro de
    // pessoa da assinatura, quando houver vínculo.
    const cpfPorUsuario = new Map(
      ((pessoasAssinaturaData ?? []) as { idusuario: number | null; cpf: string | null }[])
        .filter((p) => p.idusuario != null && p.cpf)
        .map((p) => [Number(p.idusuario), String(p.cpf)]),
    );

    const termoNorm = normalizar(termo);
    const termoDig = soDigitos(termo);
    const casa = (registro: string | null) => {
      const reg = String(registro ?? "");
      if (!reg) return false;
      if (normalizar(reg).includes(termoNorm)) return true;
      return !!termoDig && soDigitos(reg).includes(termoDig);
    };

    for (const j of (jovensData ?? []) as {
      idjovem: number; registro: string; nome: string; cpf: string | null; idsecao: number | null;
      datanascimento: string | null; dataacolhida: string | null; datapromessalobinho: string | null;
      datapromessaescoteiro: string | null; datapromessasenior: string | null; datapromessapioneiro: string | null;
      ativo: boolean;
    }[]) {
      if (!casa(j.registro)) continue;
      const idramo = j.idsecao != null ? (ramoDaSecao.get(j.idsecao) ?? null) : null;
      const data = dataPromessaOuAcolhida({ ...j, idramo });
      resultados.push({
        chave: `j-${j.idjovem}`,
        tipo: "Jovem",
        registro: j.registro,
        nome: j.nome + (j.ativo ? "" : " (inativo)"),
        cpf: j.cpf,
        ramo: idramo != null ? (nomeRamo.get(idramo) ?? null) : null,
        nascimento: j.datanascimento,
        dataPromessa: data,
        rotuloData: idramo === RAMO_JOVEM.filhotes ? "Acolhida" : "Promessa",
      });
    }

    for (const u of (usuariosData ?? []) as {
      idusuario: number; registro: string | null; nome: string; idramo: number | null;
      idsecao: number | null; datapromessa: string | null;
    }[]) {
      if (!casa(u.registro)) continue;
      const idramo = u.idramo ?? (u.idsecao != null ? (ramoDaSecao.get(u.idsecao) ?? null) : null);
      resultados.push({
        chave: `u-${u.idusuario}`,
        tipo: "Associado",
        registro: u.registro ?? "",
        nome: u.nome,
        cpf: cpfPorUsuario.get(u.idusuario) ?? null,
        ramo: idramo != null ? (nomeRamo.get(idramo) ?? null) : null,
        nascimento: null,
        dataPromessa: u.datapromessa,
        rotuloData: "Promessa",
      });
    }
    resultados.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" }));
  }

  return (
    <Shell>
      <main className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-semibold text-azul">Consulta por registro</h1>
          <Link href="/jovens" className="rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro">
            ← Jovens
          </Link>
        </div>
        <p className="mt-1 text-sm text-gray-600">
          Digite o número de registro (completo ou só os dígitos) para localizar jovens e associados no sistema.
        </p>

        <form className="mt-4 flex flex-wrap items-end gap-2 rounded border border-gray-200 bg-white p-3">
          <label className="flex min-w-64 flex-1 flex-col gap-1">
            <span className="text-[11px] font-medium uppercase tracking-wide text-gray-600">Número de registro</span>
            <input name="registro" defaultValue={termo} autoComplete="off" className={campo} placeholder="Ex.: 1621452 ou 041911-7" />
          </label>
          <button className="rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro">
            Pesquisar
          </button>
          {termo && (
            <Link href="/jovens/consulta" className="rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro">
              Limpar
            </Link>
          )}
        </form>

        {erro && <p className="mt-3 rounded bg-red-50 p-2 text-sm text-red-700">Erro na consulta: {erro}</p>}

        {!termo ? (
          <p className="mt-4 rounded border border-gray-200 bg-white p-4 text-sm text-gray-600">
            Informe o número de registro e clique em Pesquisar.
          </p>
        ) : (
          <>
            <p className="mt-4 text-xs text-gray-600">{resultados.length} registro(s) encontrado(s) para “{termo}”.</p>
            <div className="mt-2 overflow-x-auto rounded border border-gray-200 bg-white">
              <table className="min-w-full text-sm">
                <thead className="bg-gray-50 text-left text-gray-700">
                  <tr>
                    <th className="px-3 py-2">Tipo</th>
                    <th className="px-3 py-2">Registro</th>
                    <th className="px-3 py-2">Nome</th>
                    <th className="px-3 py-2">CPF</th>
                    <th className="px-3 py-2">Ramo</th>
                    <th className="px-3 py-2">Data de nascimento</th>
                    <th className="px-3 py-2">Promessa / acolhida</th>
                  </tr>
                </thead>
                <tbody>
                  {resultados.map((l) => (
                    <tr key={l.chave} className="border-t">
                      <td className="px-3 py-2">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${l.tipo === "Jovem" ? "bg-blue-100 text-blue-800" : "bg-gray-100 text-gray-700"}`}>
                          {l.tipo}
                        </span>
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">{l.registro}</td>
                      <td className="px-3 py-2 font-medium text-gray-900">{l.nome}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{l.cpf ? mascaraCpf(l.cpf) : "—"}</td>
                      <td className="px-3 py-2">{l.ramo ?? "—"}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{dataBR(l.nascimento)}</td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {l.dataPromessa ? `${l.rotuloData}: ${dataBR(l.dataPromessa)}` : "—"}
                      </td>
                    </tr>
                  ))}
                  {!resultados.length && (
                    <tr>
                      <td className="px-3 py-4 text-gray-500" colSpan={7}>Nenhum registro encontrado com esse número.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
    </Shell>
  );
}
