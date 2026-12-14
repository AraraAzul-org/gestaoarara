import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Shell } from "@/components/Shell";
import { FormUsuario } from "@/components/FormUsuario";
import { carregarEu } from "@/lib/eu";
import { criarUsuario } from "./actions";
import { dataBR } from "@/lib/data";

export const instant = false;

const campo = "rounded border border-gray-300 bg-white p-1.5 text-sm";
const btn = "rounded bg-azul px-3 py-1.5 text-sm text-white hover:bg-azul-escuro";

export default async function Usuarios({
  searchParams,
}: {
  searchParams: Promise<{
    erro?: string;
    ok?: string;
    secao?: string;
    linha?: string;
    cargo?: string;
    situacao?: string;
  }>;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("usuarios")) redirect("/");

  const { erro, ok, secao, linha, cargo, situacao } = await searchParams;
  const [u, r, c, s] = await Promise.all([
    supabase.from("usuario").select("idusuario, nome, email, registro, linha, idramo, idsecao, idcargo, idsituacao, idapf, membrogrupo, ativo, acessocadastros, datainativacao, idusuarioinativacao").order("nome"),
    supabase.from("secao").select("idsecao, nome, idramo, ramo:idramo(nome)").order("nome"),
    supabase.from("cargo").select("idcargo, descricao").order("descricao"),
    supabase.from("situacao").select("idsituacao, situacao").order("idsituacao"),
  ]);
  const usuarios = u.data ?? [];
  const secoes = ((r.data ?? []) as Array<{ idsecao: number; nome: string; idramo: number; ramo: { nome: string } | { nome: string }[] | null }>).map((x) => ({
    id: x.idsecao,
    rotulo: x.nome,
    idramo: x.idramo,
    ramo: Array.isArray(x.ramo) ? (x.ramo[0]?.nome ?? "") : (x.ramo?.nome ?? ""),
  }));
  const cargos = c.data ?? [];
  const situacoes = s.data ?? [];
  const nomeUsuario = new Map(usuarios.map((x) => [x.idusuario, x.nome]));
  const nomeSecao = new Map(secoes.map((x) => [x.id, x.rotulo]));
  const nomeCargo = new Map(cargos.map((x) => [x.idcargo, x.descricao]));
  const nomeSit = new Map(situacoes.map((x) => [x.idsituacao, x.situacao]));

  // Filtros da lista: vazios mostram todos. São lidos da URL para a tela
  // continuar funcionando sem JavaScript.
  const secaoEscolhida = secao ? Number(secao) : null;
  const cargoEscolhido = cargo ? Number(cargo) : null;
  const situacaoEscolhida = situacao ? Number(situacao) : null;
  const linhaEscolhida = linha === "Escotista" || linha === "Dirigente" ? linha : null;
  const temFiltro = !!(secaoEscolhida || cargoEscolhido || situacaoEscolhida || linhaEscolhida);

  const filtrados = usuarios.filter(
    (x) =>
      (!secaoEscolhida || x.idsecao === secaoEscolhida) &&
      (!cargoEscolhido || x.idcargo === cargoEscolhido) &&
      (!situacaoEscolhida || x.idsituacao === situacaoEscolhida) &&
      (!linhaEscolhida || x.linha === linhaEscolhida),
  );

  return (
    <Shell>
      <main className="w-full p-4">
        <h1 className="text-xl font-semibold text-azul">Usuários (acesso ao sistema)</h1>
        <p className="mt-1 text-sm text-gray-600">
          Cadastro de usuários para login e permissões. Dados pessoais/escotistas ficam em Pessoas.
        </p>

        {erro && <p className="mt-3 rounded bg-red-50 p-2 text-sm text-red-700">{erro}</p>}
        {ok && (
          <p className="mt-3 rounded bg-green-50 p-2 text-sm text-green-800">
            {ok === "criado" ? "Usuário cadastrado." : "Dados salvos."}
          </p>
        )}

        <FormUsuario
          action={criarUsuario}
          botao="Salvar e ir aos acessos"
          pedirSenha
          secoes={secoes}
          cargos={cargos.map((x) => ({ id: x.idcargo, rotulo: x.descricao }))}
          situacoes={situacoes.map((x) => ({ id: x.idsituacao, rotulo: x.situacao }))}
          apfs={usuarios.map((x) => ({ id: x.idusuario, rotulo: x.nome }))}
        />

        <form className="mt-6 flex flex-wrap items-end gap-2 rounded border border-gray-200 bg-white p-3">
          <label className="flex flex-col text-sm">Seção
            <select name="secao" defaultValue={secao ?? ""} className={campo}>
              <option value="">Todas</option>
              {secoes.map((x) => (
                <option key={x.id} value={x.id}>{x.rotulo}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col text-sm">Linha de atuação
            <select name="linha" defaultValue={linha ?? ""} className={campo}>
              <option value="">Todas</option>
              <option>Escotista</option>
              <option>Dirigente</option>
            </select>
          </label>
          <label className="flex flex-col text-sm">Função
            <select name="cargo" defaultValue={cargo ?? ""} className={campo}>
              <option value="">Todas</option>
              {cargos.map((x) => (
                <option key={x.idcargo} value={x.idcargo}>{x.descricao}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col text-sm">Situação
            <select name="situacao" defaultValue={situacao ?? ""} className={campo}>
              <option value="">Todas</option>
              {situacoes.map((x) => (
                <option key={x.idsituacao} value={x.idsituacao}>{x.situacao}</option>
              ))}
            </select>
          </label>
          <button className={btn}>Filtrar</button>
          {temFiltro && (
            <Link
              href="/usuarios"
              className="rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro"
            >
              Limpar filtro
            </Link>
          )}
          <span className="ml-auto rounded bg-gray-50 px-2 py-1 text-xs font-medium text-gray-700 ring-1 ring-gray-200">
            {filtrados.length} de {usuarios.length} {usuarios.length === 1 ? "usuário" : "usuários"}
          </span>
        </form>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-azul text-white">
              <tr>
                {["Nome", "Registro", "Linha", "Seção", "Função", "Situação", "APF", "Grupo", "Status", "Acessos", ""].map((h) => (
                  <th key={h} className="p-2 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {!filtrados.length ? (
                <tr>
                  <td colSpan={11} className="p-4 text-sm text-gray-600">
                    {temFiltro ? "Nenhum usuário com esses filtros." : "Nenhum usuário cadastrado."}
                  </td>
                </tr>
              ) : (
                filtrados.map((x) => (
                  <tr key={x.idusuario}>
                    <td className="p-2">{x.nome}<div className="text-xs text-gray-500">{x.email}</div></td>
                    <td className="whitespace-nowrap p-2 text-gray-600">{x.registro ?? "—"}</td>
                    <td className="p-2">{x.linha}</td>
                    <td className="p-2">{nomeSecao.get(x.idsecao ?? 0) ?? "—"}</td>
                    <td className="p-2">{nomeCargo.get(x.idcargo) ?? "—"}</td>
                    <td className="p-2">{nomeSit.get(x.idsituacao) ?? "—"}</td>
                    <td className="p-2">{nomeUsuario.get(x.idapf) ?? "—"}</td>
                    <td className="p-2">{x.membrogrupo ? "Sim" : "Não"}</td>
                    <td className="p-2">
                      {x.ativo ? (
                        "Ativo"
                      ) : (
                        <span className="text-red-700">
                          Inativo
                          {x.datainativacao && (
                            <span className="block text-xs font-normal text-gray-600">
                              em {dataBR(x.datainativacao)} por{" "}
                              {nomeUsuario.get(x.idusuarioinativacao ?? 0) ?? "—"}
                            </span>
                          )}
                        </span>
                      )}
                    </td>
                    <td className="p-2">
                      <Link
                        href={`/usuarios/${x.idusuario}/acessos`}
                        className="rounded bg-azul px-2.5 py-1 text-xs font-medium text-white hover:bg-azul-escuro"
                      >
                        Definir
                      </Link>
                    </td>
                    <td className="p-2">
                      <Link
                        href={`/usuarios/${x.idusuario}`}
                        className="rounded bg-azul px-2.5 py-1 text-xs font-medium text-white hover:bg-azul-escuro"
                      >
                        Editar
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </main>
    </Shell>
  );
}
