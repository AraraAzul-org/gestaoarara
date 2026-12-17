import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { Shell } from "@/components/Shell";
import { FormTemplateAssinatura } from "@/components/FormTemplateAssinatura";
import { salvarTemplate } from "../actions";
import type { AssinaturaTemplateSignatario } from "@/lib/assinatura-templates";
import { botaoCompacto, IconeVoltar } from "@/components/Botoes";

export const instant = false;

export default async function EditarTemplateAssinaturaPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; erro?: string }>;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("assinatura_templates")) redirect("/");

  const { id: idStr } = await params;
  const id = Number(idStr);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const sp = await searchParams;

  const [{ data: tpl }, { data: sigs }, { data: pessoas }, { data: tipos }] = await Promise.all([
    supabase.from("assinatura_template").select("id, nome, conteudo, cabecalho, ativo, updated_at").eq("id", id).maybeSingle(),
    supabase
      .from("assinatura_template_signatario")
      .select("id, template_id, ordem, tipo, pessoa_id, tipo_pessoa_id, quantidade, rotulo, obrigatorio")
      .eq("template_id", id)
      .order("ordem")
      .order("id"),
    supabase.from("assinatura_pessoa").select("id, nome, cpf").eq("ativo", true).order("nome"),
    supabase.from("assinatura_tipo_pessoa").select("id, nome, ativo").order("nome"),
  ]);

  if (!tpl) notFound();

  return (
    <Shell>
      <main className="p-4">
                <div className="mb-4 flex items-center gap-3">
          <Link href="/assinatura/templates" className={botaoCompacto}>
            <IconeVoltar />
            Voltar
          </Link>
          <h1 className="text-xl font-semibold text-azul">Editar template</h1>
        </div>
        {sp.erro && <p className="mb-4 rounded bg-red-50 p-2 text-sm text-red-700">{sp.erro}</p>}
        {sp.ok && <p className="mb-4 rounded bg-green-50 p-2 text-sm text-green-800">{sp.ok}</p>}
        <FormTemplateAssinatura
          key={`${tpl.id}-${tpl.updated_at ?? ""}`}
          action={salvarTemplate}
          rotuloBotao="Salvar template"
          valores={{ id: tpl.id, nome: tpl.nome, conteudo: tpl.conteudo, cabecalho: tpl.cabecalho, ativo: tpl.ativo }}
          signatarios={(sigs ?? []) as AssinaturaTemplateSignatario[]}
          pessoas={(pessoas ?? []) as { id: number; nome: string; cpf: string | null }[]}
          tiposPessoa={(tipos ?? []) as { id: number; nome: string; ativo: boolean }[]}
        />
      </main>
    </Shell>
  );
}
