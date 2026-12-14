import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { Shell } from "@/components/Shell";
import { Voltar } from "@/components/Voltar";
import { FormUsuario } from "@/components/FormUsuario";
import { atualizarUsuario, redefinirSenha } from "../actions";

export const instant = false;

export default async function EditarUsuario({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ erro?: string; ok?: string }>;
}) {
  const { id: idTexto } = await params;
  const id = Number(idTexto);
  if (!Number.isInteger(id)) notFound();

  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("usuarios")) redirect("/");

  const [alvo, u, r, c, s] = await Promise.all([
    supabase.from("usuario").select("*").eq("idusuario", id).maybeSingle(),
    supabase.from("usuario").select("idusuario, nome").neq("idusuario", id).order("nome"),
    supabase.from("secao").select("idsecao, nome, idramo, ramo:idramo(nome)").order("nome"),
    supabase.from("cargo").select("idcargo, descricao").order("descricao"),
    supabase.from("situacao").select("idsituacao, situacao").order("idsituacao"),
  ]);
  if (!alvo.data) notFound();
  const { erro, ok } = await searchParams;
  const temAcesso = !!alvo.data.auth_user_id;
  const secoes = ((r.data ?? []) as Array<{ idsecao: number; nome: string; idramo: number; ramo: { nome: string } | { nome: string }[] | null }>).map((x) => ({
    id: x.idsecao,
    rotulo: x.nome,
    idramo: x.idramo,
    ramo: Array.isArray(x.ramo) ? (x.ramo[0]?.nome ?? "") : (x.ramo?.nome ?? ""),
  }));

  return (
    <Shell>
      <main className="max-w-4xl p-4">
        <Voltar href="/usuarios" />
        <h1 className="mt-2 text-xl font-semibold text-azul">Editar usuário</h1>
        {erro && <p className="mt-3 rounded bg-red-50 p-2 text-sm text-red-700">{erro}</p>}
        {ok && <p className="mt-3 rounded bg-green-50 p-2 text-sm text-green-800">{ok}</p>}
        <FormUsuario
          action={atualizarUsuario.bind(null, id)}
          botao="Salvar alteraÃ§Ãµes"
          valores={alvo.data}
          secoes={secoes}
          cargos={(c.data ?? []).map((x) => ({ id: x.idcargo, rotulo: x.descricao }))}
          situacoes={(s.data ?? []).map((x) => ({ id: x.idsituacao, rotulo: x.situacao }))}
          apfs={(u.data ?? []).map((x) => ({ id: x.idusuario, rotulo: x.nome }))}
        />

        <div className="mt-4 flex flex-wrap items-center gap-3 rounded border border-gray-200 bg-white p-4">
          <div className="flex-1 text-sm">
            <strong>Menus liberados:</strong> defina quais telas este associado pode acessar.
          </div>
          <Link
            href={`/usuarios/${id}/acessos`}
            className="rounded bg-azul px-3 py-2 text-sm text-white hover:bg-azul-escuro"
          >
            Definir acessos
          </Link>
        </div>

        <form action={redefinirSenha.bind(null, id)} className="mt-6 flex flex-wrap items-end gap-2 rounded border border-gray-200 bg-white p-4">
          <div className="w-full text-sm">
            <strong>Acesso ao app:</strong> {temAcesso ? "criado" : "ainda nÃ£o criado"}
          </div>
          <label className="flex-1 text-sm">{temAcesso ? "Nova senha temporÃ¡ria" : "Senha inicial"} (mÃ­nimo 8 caracteres)
            <input name="senha" type="text" required minLength={8} autoComplete="off" className="w-full rounded border border-gray-300 p-2 text-sm" />
          </label>
          <button className="rounded bg-azul px-3 py-2 text-sm text-white hover:bg-azul-escuro">
            {temAcesso ? "Redefinir senha" : "Criar acesso"}
          </button>
          <p className="w-full text-xs text-gray-500">A pessoa serÃ¡ obrigada a trocar essa senha no prÃ³ximo acesso.</p>
        </form>
      </main>
    </Shell>
  );
}

