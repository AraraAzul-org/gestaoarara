import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Shell } from "@/components/Shell";
import { FormUsuario } from "@/components/FormUsuario";
import { carregarEu } from "@/lib/eu";
import { criarUsuario } from "./actions";
import { botaoIcone, IconeAbrir, IconeEditar } from "@/components/Botoes";

export const instant = false;

export default async function Usuarios({
  searchParams,
}: {
  searchParams: Promise<{
    erro?: string;
    ok?: string;
  }>;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("usuarios")) redirect("/");

  const { erro, ok } = await searchParams;
  const { data } = await supabase
    .from("usuario")
    .select("idusuario, nome, email, ativo, acessocadastros, datainativacao")
    .order("nome");
  const usuarios = data ?? [];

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
        />

        <p className="mt-4 text-xs text-gray-600">{usuarios.length} {usuarios.length === 1 ? "usuário" : "usuários"}.</p>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-azul text-white">
              <tr>
                {["Nome", "E-mail", "Cadastros", "Status", "Ações"].map((h) => (
                  <th key={h} className="p-2 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {!usuarios.length ? (
                <tr>
                  <td colSpan={6} className="p-4 text-sm text-gray-600">Nenhum usuário cadastrado.</td>
                </tr>
              ) : (
                usuarios.map((x) => (
                  <tr key={x.idusuario}>
                    <td className="p-2">{x.nome}</td>
                    <td className="p-2 text-gray-600">{x.email}</td>
                    <td className="p-2">{x.acessocadastros ? "Sim" : "Não"}</td>
                    <td className="p-2">
                      <span className={x.ativo ? "text-green-700" : "text-gray-500"}>{x.ativo ? "Ativo" : "Inativo"}</span>
                      {!x.ativo && x.datainativacao && <div className="text-xs text-gray-500">desde {String(x.datainativacao).slice(0, 10)}</div>}
                    </td>
                    <td className="p-2">
                      <div className="flex items-center gap-1.5">
                        <Link
                          href={`/usuarios/${x.idusuario}/acessos`}
                          className={botaoIcone}
                          title="Gerenciar acessos"
                          aria-label={`Gerenciar acessos de ${x.nome}`}
                        >
                          <IconeAbrir className="icone-acao" />
                        </Link>
                        <Link
                          href={`/usuarios/${x.idusuario}`}
                          className={botaoIcone}
                          title="Editar"
                          aria-label={`Editar ${x.nome}`}
                        >
                          <IconeEditar className="icone-acao" />
                        </Link>
                      </div>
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
