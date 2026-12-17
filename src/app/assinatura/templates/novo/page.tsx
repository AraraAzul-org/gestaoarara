import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { Shell } from "@/components/Shell";
import { FormTemplateAssinatura } from "@/components/FormTemplateAssinatura";
import { criarTemplate } from "../actions";
import { botaoCompacto, IconeVoltar } from "@/components/Botoes";

export const instant = false;

export default async function NovoTemplateAssinaturaPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("assinatura_templates")) redirect("/");

  const params = await searchParams;
  const [{ data: pessoas }, { data: tipos }] = await Promise.all([
    supabase.from("assinatura_pessoa").select("id, nome, cpf").eq("ativo", true).order("nome"),
    supabase.from("assinatura_tipo_pessoa").select("id, nome, ativo").order("nome"),
  ]);

  return (
    <Shell>
      <main className="p-4">
                <div className="mb-4 flex items-center gap-3">
          <Link href="/assinatura/templates" className={botaoCompacto}>
            <IconeVoltar />
            Voltar
          </Link>
          <h1 className="text-xl font-semibold text-azul">Novo template</h1>
        </div>
        {params.erro && <p className="mb-4 rounded bg-red-50 p-2 text-sm text-red-700">{params.erro}</p>}
        <FormTemplateAssinatura
          action={criarTemplate}
          rotuloBotao="Criar template"
          signatarios={[]}
          pessoas={(pessoas ?? []) as { id: number; nome: string; cpf: string | null }[]}
          tiposPessoa={(tipos ?? []) as { id: number; nome: string; ativo: boolean }[]}
        />
      </main>
    </Shell>
  );
}
