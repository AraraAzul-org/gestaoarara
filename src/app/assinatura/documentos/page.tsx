import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { Shell } from "@/components/Shell";
import { botaoCompacto, IconeBuscar, IconeLimpar, IconeVisualizar } from "@/components/Botoes";

export const instant = false;

const STATUS: Record<string, string> = {
  pendente: "Pendente",
  parcial: "Parcial",
  assinado: "Assinado",
  recusado: "Recusado",
  expirado: "Expirado",
  cancelado: "Cancelado",
};

function Selo({ status }: { status: string }) {
  const cor =
    status === "assinado"
      ? "bg-green-100 text-green-800"
      : status === "parcial"
        ? "bg-amber-100 text-amber-800"
        : status === "pendente"
          ? "bg-blue-100 text-blue-800"
          : "bg-gray-100 text-gray-700";
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${cor}`}>
      {STATUS[status] ?? status}
    </span>
  );
}

type DocumentoRow = {
  id: number;
  nome_snapshot: string;
  status: string;
  pessoa: { nome: string } | { nome: string }[] | null;
  template: { nome: string } | { nome: string }[] | null;
  lote: { numero: string | null; data_documento: string | null; data_final: string | null } | { numero: string | null; data_documento: string | null; data_final: string | null }[] | null;
};

function primeiro<T>(v: T | T[] | null): T | null {
  if (Array.isArray(v)) return v[0] ?? null;
  return v;
}

export default async function DocumentosAssinaturaPage({
  searchParams,
}: {
  searchParams: Promise<{ de?: string; ate?: string; template?: string; status?: string; pessoa?: string }>;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("assinatura_documentos")) redirect("/");

  const sp = await searchParams;
  const de = (sp.de ?? "").trim();
  const ate = (sp.ate ?? "").trim();
  const templateId = Number(sp.template ?? 0);
  const status = (sp.status ?? "").trim();
  const pessoaId = Number(sp.pessoa ?? 0);
  const temFiltro = !!(de || ate || (templateId > 0) || status || pessoaId > 0);

  const { data: templatesData } = await supabase
    .from("assinatura_template")
    .select("id, nome")
    .order("nome");
  const templates = (templatesData ?? []) as { id: number; nome: string }[];

  // Lista de pessoas para o filtro (apenas ativas, por nome).
  const { data: pessoasData } = await supabase
    .from("assinatura_pessoa")
    .select("id, nome")
    .eq("ativo", true)
    .order("nome");
  const pessoas = (pessoasData ?? []) as { id: number; nome: string }[];

  let rows: DocumentoRow[] = [];
  if (temFiltro) {
    // Período validado pela data final do documento (data final do lote).
    let loteIds: number[] | null = null;
    if (de || ate) {
      let q = supabase.from("assinatura_lote").select("id");
      if (de) q = q.gte("data_final", de);
      if (ate) q = q.lte("data_final", ate);
      const { data } = await q;
      loteIds = (data ?? []).map((l: { id: number }) => l.id);
    }

    if (!loteIds || loteIds.length) {
      let q = supabase
        .from("assinatura_documento")
        .select(
          "id, nome_snapshot, status, pessoa:pessoa_id(nome), template:template_id(nome), lote:lote_id(numero, data_documento, data_final)",
        )
        .order("id", { ascending: false })
        .limit(200);
      if (loteIds) q = q.in("lote_id", loteIds);
      if (templateId > 0) q = q.eq("template_id", templateId);
      if (status) q = q.eq("status", status);
      if (pessoaId > 0) q = q.eq("pessoa_id", pessoaId);
      const { data } = await q;
      rows = (data ?? []) as DocumentoRow[];
    }
  }

  return (
    <Shell>
      <main className="p-4">
        <h1 className="text-xl font-semibold text-azul">Documentos (Assinatura)</h1>
        <p className="mt-1 text-sm text-gray-600">
          Consulta dos documentos gerados nos lotes. Informe pelo menos um filtro: per——odo (pela data final),
          template, status ou pessoa.
        </p>

        <form className="mt-4 flex flex-wrap items-end gap-3 rounded border border-gray-200 bg-white p-3">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium uppercase tracking-wide text-gray-600">Pessoa</span>
            <select name="pessoa" defaultValue={pessoaId ? String(pessoaId) : ""} className="min-w-[220px] rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm">
              <option value="">Todas</option>
              {pessoas.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium uppercase tracking-wide text-gray-600">Data final &quot;de&quot;</span>
            <input type="date" name="de" defaultValue={de} className="rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium uppercase tracking-wide text-gray-600">Data final &quot;até&quot;</span>
            <input type="date" name="ate" defaultValue={ate} className="rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium uppercase tracking-wide text-gray-600">Template</span>
            <select name="template" defaultValue={templateId ? String(templateId) : ""} className="min-w-[220px] rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm">
              <option value="">Todos</option>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>{t.nome}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium uppercase tracking-wide text-gray-600">Status</span>
            <select name="status" defaultValue={status} className="min-w-[160px] rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm">
              <option value="">Todos</option>
              {Object.entries(STATUS).map(([valor, rotulo]) => (
                <option key={valor} value={valor}>{rotulo}</option>
              ))}
            </select>
          </label>
          <button className={botaoCompacto}>
            <IconeBuscar />
            Filtrar
          </button>
          {temFiltro && (
            <Link href="/assinatura/documentos" className={botaoCompacto}>
              <IconeLimpar />
              Limpar
            </Link>
          )}
        </form>

        {!temFiltro ? (
          <p className="mt-4 rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            Nenhum documento listado. Informe a data final, o template, o status ou a pessoa e clique em <strong>Filtrar</strong>.
          </p>
        ) : (
          <>
            <p className="mt-4 text-xs text-gray-600">{rows.length} documento(s) encontrado(s).</p>
            <div className="mt-2 overflow-x-auto rounded border border-gray-200 bg-white">
              <table className="min-w-full text-sm">
                <thead className="bg-gray-50 text-left text-gray-700">
                  <tr>
                    <th className="px-3 py-2">Responsǭvel</th>
                    <th className="px-3 py-2">Pessoa</th>
                    <th className="px-3 py-2">Template</th>
                    <th className="px-3 py-2">Data in——cio</th>
                    <th className="px-3 py-2">Data final</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">PDF</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((d) => {
                    const pessoa = primeiro(d.pessoa);
                    const template = primeiro(d.template);
                    const lote = primeiro(d.lote);
                    return (
                      <tr key={d.id} className="border-t">
                        <td className="px-3 py-2 font-medium text-gray-900">{pessoa?.nome ?? "—"}</td>
                        <td className="px-3 py-2">{pessoa?.nome ?? "—"}</td>
                        <td className="px-3 py-2">{template?.nome ?? "—"}</td>
                        <td className="px-3 py-2 whitespace-nowrap">
                          {lote?.data_documento ? new Date(lote.data_documento + "T00:00:00").toLocaleDateString("pt-BR") : "—"}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap">
                          {lote?.data_final ? new Date(lote.data_final + "T00:00:00").toLocaleDateString("pt-BR") : "—"}
                        </td>
                        <td className="px-3 py-2"><Selo status={d.status} /></td>
                        <td className="px-3 py-2">
                          <a
                            href={`/api/assinatura/documentos/${d.id}/preview`}
                            target="_blank"
                            rel="noreferrer"
                            className={botaoCompacto}
                          >
                            <IconeVisualizar />
                            PDF
                          </a>
                        </td>
                      </tr>
                    );
                  })}
                  {!rows.length && (
                    <tr><td className="px-3 py-4 text-gray-500" colSpan={7}>Nenhum documento encontrado com esses filtros.</td></tr>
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
