import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Shell } from "@/components/Shell";
import { FormJovem } from "@/components/FormJovem";
import { carregarEu } from "@/lib/eu";
import { dataBR } from "@/lib/data";
import { semAcento } from "@/lib/texto";
import { criarJovem } from "./actions";

export const instant = false;

const campo = "rounded border border-gray-300 bg-white p-1.5 text-sm";

type Jovem = {
  idjovem: number;
  registro: string;
  nome: string;
  idsecao: number | null;
  datanascimento: string | null;
  ativo: boolean;
  datainativacao: string | null;
};

export default async function Jovens({
  searchParams,
}: {
  searchParams: Promise<{
    erro?: string;
    ok?: string;
    nome?: string;
    inativos?: string;
    buscar?: string;
    secao?: string;
  }>;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("jovens")) redirect("/");

  const params = await searchParams;
  const { erro, ok } = params;
  const nomeBusca = (params.nome ?? "").trim();
  const mostrarInativos = params.inativos === "1" || params.inativos === "on";
  // Dirigente escolhe a seção; quem não é dirigente fica preso às seções do próprio ramo.
  const secaoPedida = params.secao ? Number(params.secao) : null;
  const secaoEscolhida = eu.dirigente
    ? secaoPedida && Number.isInteger(secaoPedida)
      ? secaoPedida
      : null
    : null;
  // A lista só aparece depois que a pessoa clica em Pesquisar.
  const pesquisou = "buscar" in params;

  const [r, pRes] = await Promise.all([
    supabase.from("secao").select("idsecao, nome, idramo, ramo:idramo(nome)").order("nome"),
    supabase.from("assinatura_pessoa").select("id, nome").eq("ativo", true).order("nome"),
  ]);
  const secoes = ((r.data ?? []) as Array<{ idsecao: number; nome: string; idramo: number; ramo: { nome: string } | { nome: string }[] | null }>).map((s) => ({
    id: s.idsecao,
    rotulo: s.nome,
    idramo: s.idramo,
    ramo: Array.isArray(s.ramo) ? (s.ramo[0]?.nome ?? "") : (s.ramo?.nome ?? ""),
  }));
  const pessoas = ((pRes.data ?? []) as Array<{ id: number; nome: string }>).map((p) => ({ id: p.id, nome: p.nome }));
  const nomeSecao = new Map(secoes.map((x) => [x.id, x.rotulo]));

  // Para quem não é dirigente: todas as seções do ramo do associado.
  const secoesDoMeuRamo = eu.idramo !== null ? secoes.filter((s) => s.idramo === eu.idramo).map((s) => s.id) : [];

  let jovens: Jovem[] = [];
  if (pesquisou) {
    let consulta = supabase.from("jovem").select("*").order("nome");
    if (!mostrarInativos) consulta = consulta.eq("ativo", true);
    if (eu.dirigente) {
      if (secaoEscolhida !== null) consulta = consulta.eq("idsecao", secaoEscolhida);
    } else {
      consulta = consulta.in("idsecao", secoesDoMeuRamo.length ? secoesDoMeuRamo : [-1]);
    }
    const j = await consulta;
    jovens = ((j.data ?? []) as Jovem[]).filter(
      (x) => !nomeBusca || semAcento(x.nome).includes(semAcento(nomeBusca)),
    );
  }

  // Filtro atual, para a listagem ser restaurada depois de editar e salvar.
  const filtro = new URLSearchParams();
  if (pesquisou) {
    if (nomeBusca) filtro.set("nome", nomeBusca);
    if (secaoPedida) filtro.set("secao", String(secaoPedida));
    if (mostrarInativos) filtro.set("inativos", "1");
    filtro.set("buscar", "1");
  }
  const retorno = filtro.toString();

  return (
    <Shell>
      <main className="w-full p-4">
        <h1 className="text-xl font-semibold text-azul">Cadastro de jovens</h1>
        <div className="mt-2 flex gap-2">
          <Link href="/jovens/importar-paxtu" className="rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro">
            Importar do Paxtu
          </Link>
          <Link href="/jovens/vinculo-pessoa" className="rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro">
            Vincular Pessoa
          </Link>
        </div>

        {erro && <p className="mt-3 rounded bg-red-50 p-2 text-sm text-red-700">{erro}</p>}
        {ok && (
          <p className="mt-3 rounded bg-green-50 p-2 text-sm text-green-800">
            {ok === "criado" ? "Jovem cadastrado." : "Dados salvos."}
          </p>
        )}

        <FormJovem
          action={criarJovem}
          botao="Cadastrar"
          secoes={secoes}
          pessoas={pessoas}
        />

        <form method="get" className="mt-6 flex flex-wrap items-end gap-3 rounded border border-gray-200 bg-white p-3">
          <label className="flex min-w-64 flex-1 flex-col text-sm">
            Nome
            <input
              name="nome"
              defaultValue={nomeBusca}
              placeholder="Parte do nome do jovem"
              className={campo}
            />
          </label>
          {eu.dirigente && (
            <label className="flex min-w-48 flex-col text-sm">
              Seção
              <select name="secao" defaultValue={secaoPedida ?? ""} className={campo}>
                <option value="">Todas as seções</option>
                {secoes.map((x) => (
                  <option key={x.id} value={x.id}>{x.rotulo}</option>
                ))}
              </select>
            </label>
          )}
          <label className="flex items-center gap-2 pb-1.5 text-sm text-gray-700">
            <input name="inativos" type="checkbox" value="1" defaultChecked={mostrarInativos} />
            Mostra Inativos
          </label>
          <button className="rounded bg-azul px-3 py-1.5 text-sm text-white hover:bg-azul-escuro">
            Pesquisar
          </button>
          <input type="hidden" name="buscar" value="1" />
          {pesquisou && (
            <Link
              href="/jovens"
              className="rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro"
            >
              Limpar filtro
            </Link>
          )}
          {pesquisou && (
            <span className="ml-auto rounded bg-gray-50 px-2 py-1 text-xs font-medium text-gray-700 ring-1 ring-gray-200">
              {jovens.length} {jovens.length === 1 ? "jovem" : "jovens"}
            </span>
          )}
        </form>

        {!pesquisou ? (
          <p className="mt-4 rounded border border-gray-200 bg-white p-4 text-sm text-gray-600">
            Informe o nome e clique em Pesquisar para listar os jovens cadastrados. Por padrão, apenas os ativos
            aparecem.
          </p>
        ) : jovens.length === 0 ? (
          <p className="mt-4 rounded border border-gray-200 bg-white p-4 text-sm text-gray-600">
            Nenhum jovem encontrado com esses filtros.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-azul text-white">
                <tr>
                  {["Nome", "Registro", "Seção", "Nascimento", "Status", ""].map((h) => (
                    <th key={h} className="p-2 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {jovens.map((x) => (
                  <tr key={x.idjovem}>
                    <td className="p-2">{x.nome}</td>
                    <td className="whitespace-nowrap p-2 text-gray-600">{x.registro}</td>
                    <td className="p-2">{nomeSecao.get(x.idsecao ?? 0) ?? "—"}</td>
                    <td className="whitespace-nowrap p-2 text-gray-600">{dataBR(x.datanascimento)}</td>
                    <td className="p-2">
                      {x.ativo ? (
                        "Ativo"
                      ) : (
                        <span className="text-red-700">
                          Inativo
                          {x.datainativacao && (
                            <span className="block text-xs font-normal text-gray-600">
                              em {dataBR(x.datainativacao)}
                            </span>
                          )}
                        </span>
                      )}
                    </td>
                    <td className="p-2">
                      <Link
                        href={`/jovens/${x.idjovem}${retorno ? `?retorno=${encodeURIComponent(retorno)}` : ""}`}
                        className="rounded bg-azul px-2.5 py-1 text-xs font-medium text-white hover:bg-azul-escuro"
                      >
                        Editar
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </Shell>
  );
}
