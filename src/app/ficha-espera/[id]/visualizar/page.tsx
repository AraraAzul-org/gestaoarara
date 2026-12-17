import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Voltar } from "@/components/Voltar";
import { carregarEu } from "@/lib/eu";
import { dataBR, dataHoraBR } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import {
  carregarStatusFichaEspera,
  mapaRotulos,
  nomeStatus,
  type InscricaoFichaEspera,
} from "@/lib/ficha-espera";
import { botao, botaoCompacto, botaoIcone, IconeSalvar, IconeEditar, IconeExcluir, IconeVoltar, IconeBuscar, IconeLimpar, IconeImportar, IconeVisualizar, IconeAdicionar, IconeAbrir, IconeConfirmar, IconeEnviar, IconeChamada } from "@/components/Botoes";

export const instant = false;

type CampoSchema = {
  secao_id: number;
  chave: string;
  rotulo: string;
  tipo: string;
  ordem: number;
};

type SecaoSchema = {
  id: number;
  titulo: string;
  subtitulo: string | null;
  descricao: string | null;
};

function valorDoCampo(chave: string, valor: unknown): string {
  if (Array.isArray(valor)) return valor.map(String).join(", ") || "—";
  if (typeof valor === "boolean") return valor ? "Sim" : "Não";
  if (valor === null || valor === undefined || String(valor).trim() === "") return "—";
  if (chave === "data_nascimento") return dataBR(String(valor));
  return String(valor);
}

export default async function FichaEsperaVisualizar({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ origem?: string }>;
}) {
  const { id: idTexto } = await params;
  const id = Number(idTexto);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("fichaespera")) redirect("/");

  const [{ data: insc }, { data: form }] = await Promise.all([
    supabase.from("ficha_espera_inscricao").select("*").eq("id", id).maybeSingle(),
    supabase.from("formulario").select("id").eq("slug", "ficha-espera-arara-azul").maybeSingle(),
  ]);
  if (!insc) notFound();
  const inscricao = insc as InscricaoFichaEspera & Record<string, unknown>;
  const rotuloInscricao = mapaRotulos(await carregarStatusFichaEspera(supabase, "inscricao", true), "inscricao");

  const [{ data: secoes }, { data: campos }] = form
    ? await Promise.all([
        supabase
          .from("formulario_secao")
          .select("id,titulo,subtitulo,descricao,ordem")
          .eq("formulario_id", form.id)
          .order("ordem"),
        supabase
          .from("formulario_campo")
          .select("secao_id,chave,rotulo,tipo,ordem")
          .eq("formulario_id", form.id)
          .eq("ativo", true)
          .order("ordem"),
      ])
    : [{ data: [] }, { data: [] }];

  const secoesList = (secoes ?? []) as SecaoSchema[];
  const camposList = (campos ?? []) as CampoSchema[];
  const { origem } = await searchParams;
  const voltarHref = origem === "inscricao" ? `/ficha-espera/${inscricao.id}` : "/ficha-espera";

  return (
    <Shell>
      <main className="max-w-4xl p-4 print:max-w-none">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Voltar href={voltarHref} />
          <Link
            href={`/ficha-espera/${inscricao.id}`}
            className={botaoCompacto}
          >
            Registrar chamada
          </Link>
        </div>

        <header className="mt-2 border-b border-gray-200 pb-4">
          <h1 className="text-xl font-semibold text-azul">Ficha de Espera — {inscricao.numero_inscricao}</h1>
          <p className="text-sm text-gray-600">
            {inscricao.nome_candidato} · {inscricao.secao_ingresso}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            {nomeStatus(rotuloInscricao, inscricao.status, inscricao.status)} · Inscrição criada em {dataHoraBR(inscricao.created_at)}
          </p>
        </header>

        <div className="mt-6 space-y-6">
          {secoesList.map((secao) => {
            const camposDaSecao = camposList.filter((c) => Number(c.secao_id) === Number(secao.id));
            if (!camposDaSecao.length) return null;
            return (
              <section key={secao.id}>
                <h2 className="font-[family-name:var(--font-montserrat)] text-base font-semibold text-azul">{secao.titulo}</h2>
                {secao.subtitulo ? <h3 className="mt-1 text-sm font-semibold text-gray-900">{secao.subtitulo}</h3> : null}
                {secao.descricao ? <p className="mt-1 text-xs text-gray-500">{secao.descricao}</p> : null}
                <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                  {camposDaSecao.map((campo) => (
                    <div key={campo.chave}>
                      <dt className="text-[11px] font-medium uppercase tracking-wide text-gray-500">{campo.rotulo}</dt>
                      <dd className="mt-0.5 whitespace-pre-wrap text-sm text-gray-900">{valorDoCampo(campo.chave, inscricao[campo.chave])}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            );
          })}
        </div>

        <footer className="mt-8 border-t border-gray-200 pt-4 text-xs text-gray-500">
          {inscricao.consentimento_lgpd
            ? `Consentimento LGPD aceito${inscricao.consentimento_em ? ` em ${dataHoraBR(String(inscricao.consentimento_em))}` : ""}.`
            : "Consentimento LGPD não registrado."}
        </footer>
      </main>
    </Shell>
  );
}
