import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { Shell } from "@/components/Shell";
import { Voltar } from "@/components/Voltar";
import { FormJovem } from "@/components/FormJovem";
import { atualizarJovem, criarUsuarioParaJovem } from "../actions";

export const instant = false;

export default async function EditarJovem({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ erro?: string; ok?: string; retorno?: string }>;
}) {
  const { id: idTexto } = await params;
  const id = Number(idTexto);
  if (!Number.isInteger(id)) notFound();

  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("jovens")) redirect("/");

  const [alvo, r, pRes] = await Promise.all([
    supabase.from("jovem").select("*").eq("idjovem", id).maybeSingle(),
    supabase.from("secao").select("idsecao, nome, idramo, ramo:idramo(nome)").order("nome"),
    supabase.from("assinatura_pessoa").select("id, nome").eq("ativo", true).order("nome"),
  ]);
  if (!alvo.data) notFound();
  const { erro, ok, retorno } = await searchParams;
  const secoes = ((r.data ?? []) as Array<{ idsecao: number; nome: string; idramo: number; ramo: { nome: string } | { nome: string }[] | null }>).map((s) => ({
    id: s.idsecao,
    rotulo: s.nome,
    idramo: s.idramo,
    ramo: Array.isArray(s.ramo) ? (s.ramo[0]?.nome ?? "") : (s.ramo?.nome ?? ""),
  }));

  return (
    <Shell>
      <main className="max-w-4xl p-4">
        <Voltar href="/jovens" />
        <h1 className="mt-2 text-xl font-semibold text-azul">Editar jovem</h1>
        {erro && <p className="mt-3 rounded bg-red-50 p-2 text-sm text-red-700">{erro}</p>}
        {ok && <p className="mt-3 rounded bg-green-50 p-2 text-sm text-green-800">{ok === "1" ? "Dados salvos." : ok}</p>}
        <FormJovem
          action={atualizarJovem.bind(null, id)}
          botao="Salvar alterações"
          valores={alvo.data}
          secoes={secoes}
          retorno={retorno}
          pessoas={((pRes.data ?? []) as Array<{ id: number; nome: string }>).map((p) => ({ id: p.id, nome: p.nome }))}
        />
      </main>
    </Shell>
  );
}
