import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { Shell } from "@/components/Shell";
import { FormPessoaAssinatura } from "@/components/FormPessoaAssinatura";
import { criarUsuarioParaPessoa, excluirPessoa, salvarPessoa } from "./actions";
import type {
  AssinaturaFuncao,
  AssinaturaPessoa,
  AssinaturaPessoaFuncao,
  AssinaturaPessoaTipo,
  AssinaturaTipoPessoa,
} from "@/lib/assinatura";
import { mascaraCpf } from "@/lib/assinatura";
import {
  botaoCompacto,
  botaoIcone,
  IconeBuscar,
  IconeEditar,
  IconeExcluir,
  IconeImportar,
  IconeLimpar,
  IconeVoltar,
} from "@/components/Botoes";

export const instant = false;

export default async function PessoasAssinaturaPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    tipo?: string;
    ok?: string;
    erro?: string;
    editar?: string;
  }>;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("assinatura_pessoas")) redirect("/");

  const params = await searchParams;
  const termo = (params.q ?? "").trim().slice(0, 120);
  const editarId = Number(params.editar ?? 0);

  // Carrega tipos de pessoa para o filtro e default "Voluntário".
  const { data: tiposData } = await supabase
    .from("assinatura_tipo_pessoa")
    .select("id, nome, ativo")
    .order("nome");
  const tipos = (tiposData ?? []) as AssinaturaTipoPessoa[];
  const tipoVoluntario = tipos.find((t) => t.nome === "Voluntário");
  const tipoSelecionado = Number(params.tipo ?? tipoVoluntario?.id ?? 0);

  // IDs das pessoas vinculadas ao tipo selecionado.
  const { data: vincTiposFiltrados } = await supabase
    .from("assinatura_pessoa_tipo")
    .select("pessoa_id")
    .eq("tipo_pessoa_id", tipoSelecionado || 0);
  const idsTipo = new Set((vincTiposFiltrados ?? []).map((v) => v.pessoa_id));

  let pessoasQuery = supabase
    .from("assinatura_pessoa")
    .select(
      "id, cpf, nome, email, data_nascimento, sexo, naturalidade, fone, endereco_completo, profissao, numero_registro, idusuario, ativo, linha, idsecao, idramo, idsituacao, idapf, datasituacao, datapromessa, deducaopromessa, membrogrupo",
    )
    .order("nome");
  if (termo) pessoasQuery = pessoasQuery.ilike("nome", `%${termo}%`);
  if (tipoSelecionado > 0 && idsTipo.size > 0) {
    pessoasQuery = pessoasQuery.in("id", Array.from(idsTipo));
  }

  const [
    { data: pessoasData },
    { data: funcoesData },
    { data: vincFuncoes },
    { data: usuariosData },
    { data: secoesData },
    { data: ramosData },
    { data: situacoesData },
  ] = await Promise.all([
    pessoasQuery,
    supabase.from("cargo").select("idcargo, descricao").order("descricao"),
    supabase.from("assinatura_pessoa_cargo").select("pessoa_id, idcargo"),
    supabase.from("usuario").select("idusuario, nome").eq("ativo", true).order("nome"),
    supabase.from("secao").select("idsecao, nome, idramo, ramo:idramo(nome)").order("nome"),
    supabase.from("ramo").select("idramo, nome").order("nome"),
    supabase.from("situacao").select("idsituacao, situacao").order("idsituacao"),
  ]);

  const pessoas = (pessoasData ?? []) as AssinaturaPessoa[];
  const funcoes = (funcoesData ?? []) as AssinaturaFuncao[];

  const tiposPorPessoa = new Map<number, number[]>();
  // Vinculos de tipo apenas para exibir na tabela (todos os tipos da pessoa).
  const { data: vincTipos } = await supabase.from("assinatura_pessoa_tipo").select("pessoa_id, tipo_pessoa_id");
  for (const v of (vincTipos ?? []) as AssinaturaPessoaTipo[]) {
    const arr = tiposPorPessoa.get(v.pessoa_id) ?? [];
    arr.push(v.tipo_pessoa_id);
    tiposPorPessoa.set(v.pessoa_id, arr);
  }
  const funcoesPorPessoa = new Map<number, number[]>();
  for (const v of (vincFuncoes ?? []) as AssinaturaPessoaFuncao[]) {
    const arr = funcoesPorPessoa.get(v.pessoa_id) ?? [];
    arr.push(v.idcargo);
    funcoesPorPessoa.set(v.pessoa_id, arr);
  }

  const tipoNome = new Map(tipos.map((t) => [t.id, t.nome]));
  const funcaoNome = new Map(funcoes.map((f) => [f.idcargo, f.descricao]));
  const ramoNome = new Map((ramosData ?? []).map((r) => [Number(r.idramo), String(r.nome)]));
  const usuarios = (usuariosData ?? []).map((u) => ({ id: Number(u.idusuario), nome: String(u.nome) }));

  const secoes = ((secoesData ?? []) as Array<{
    idsecao: number;
    nome: string;
    idramo: number;
    ramo: { nome: string } | { nome: string }[] | null;
  }>).map((s) => ({
    id: s.idsecao,
    rotulo: s.nome,
    idramo: s.idramo,
    ramo: Array.isArray(s.ramo) ? (s.ramo[0]?.nome ?? "") : (s.ramo?.nome ?? ""),
  }));
  const situacoes = (situacoesData ?? []).map((s) => ({
    id: Number((s as { idsituacao: number }).idsituacao),
    rotulo: String((s as { situacao: string }).situacao),
  }));

  // APF: pessoas que possuem a função "Assessor Pessoal de Formação"
  const idsApfCargo = new Set(
    funcoes
      .filter((f) => f.descricao.trim().toLowerCase() === "assessor pessoal de formação")
      .map((f) => f.idcargo),
  );
  const pessoaIdsApf = new Set<number>();
  for (const v of (vincFuncoes ?? []) as AssinaturaPessoaFuncao[]) {
    if (idsApfCargo.has(v.idcargo)) pessoaIdsApf.add(v.pessoa_id);
  }
  const apfs = pessoas
    .filter((p) => pessoaIdsApf.has(p.id))
    .map((p) => ({ id: p.id, rotulo: p.nome }));

  const pessoaEditar = editarId > 0 ? pessoas.find((p) => p.id === editarId) : undefined;

  return (
    <Shell>
      <main className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-azul">Pessoas (Assinatura)</h1>
            <p className="mt-1 text-sm text-gray-600">
              Cadastro isolado do módulo de assinatura. Sem vínculo com Ficha de Espera ou cadastros existentes.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/assinatura/pessoas/importar" className={botaoCompacto}>
              <IconeImportar />
              Importar Paxtu
            </Link>
            <Link href="/" className={botaoCompacto}>
              <IconeVoltar />
              Voltar
            </Link>
          </div>
        </div>

        {params.erro && <p className="mt-3 rounded bg-red-50 p-2 text-sm text-red-700">{params.erro}</p>}
        {params.ok && <p className="mt-3 rounded bg-green-50 p-2 text-sm text-green-800">{params.ok}</p>}

        <details className="mt-4 rounded-lg border border-gray-200 border-l-4 border-l-amarelo bg-white shadow-sm" open={!!pessoaEditar}>
          <summary className="cursor-pointer list-none px-4 py-3 text-sm font-semibold text-azul [&::-webkit-details-marker]:hidden">
            {pessoaEditar ? `Editar pessoa #${pessoaEditar.id}` : "Nova pessoa"}
          </summary>
          <div className="border-t border-gray-200 px-4 pb-4">
            {pessoaEditar && (
              <p className="mt-3 text-xs text-gray-600">
                Editando <strong>{pessoaEditar.nome}</strong>.{" "}
                <Link
                  href={`/assinatura/pessoas?${new URLSearchParams({
                    ...(tipoSelecionado > 0 ? { tipo: String(tipoSelecionado) } : {}),
                    ...(termo ? { q: termo } : {}),
                  }).toString()}`}
                  className={botaoCompacto}
                >
                  <IconeLimpar />
                  Cancelar edição
                </Link>
              </p>
            )}
            <FormPessoaAssinatura
              key={pessoaEditar?.id ?? "nova"}
              action={salvarPessoa}
              rotuloBotao={pessoaEditar ? "Salvar alterações" : "Adicionar pessoa"}
              tipos={tipos}
              funcoes={funcoes}
              usuarios={usuarios}
              secoes={secoes}
              situacoes={situacoes}
              apfs={apfs}
              filtroTipo={tipoSelecionado > 0 ? tipoSelecionado : undefined}
              filtroQ={termo || undefined}
              valores={
                pessoaEditar
                  ? {
                      ...pessoaEditar,
                      tipos: tiposPorPessoa.get(pessoaEditar.id) ?? [],
                      funcoes: funcoesPorPessoa.get(pessoaEditar.id) ?? [],
                    }
                  : undefined
              }
            />
          </div>
        </details>

        <form className="mt-4 flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium uppercase tracking-wide text-gray-600">Tipo de pessoal</span>
            <select name="tipo" defaultValue={tipoSelecionado ? String(tipoSelecionado) : ""} className="rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm min-w-[200px]">
              <option value="">Todos</option>
              {tipos.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nome}{!t.ativo ? " (inativo)" : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium uppercase tracking-wide text-gray-600">Buscar por nome</span>
            <input
              name="q"
              defaultValue={termo}
              className="w-72 rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm"
              placeholder="Nome..."
            />
          </label>
          <button className={botaoCompacto}>
            <IconeBuscar />
            Buscar
          </button>
          {(termo || tipoSelecionado > 0) && (
            <Link href="/assinatura/pessoas" className={botaoCompacto}>
              <IconeLimpar />
              Limpar
            </Link>
          )}
        </form>

        <p className="mt-4 text-xs text-gray-600">{pessoas.length} pessoa(s).</p>
        <div className="mt-2 overflow-x-auto rounded border border-gray-200 bg-white">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-700">
              <tr>
                <th className="px-3 py-2">Nome</th>
                <th className="px-3 py-2">E-mail</th>
                <th className="px-3 py-2">CPF</th>
                <th className="px-3 py-2">Fone</th>
                <th className="px-3 py-2">Tipos</th>
                <th className="px-3 py-2">Funções</th>
                <th className="px-3 py-2">Ramo</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Ações</th>
              </tr>
            </thead>
            <tbody>
              {pessoas.map((p) => (
                <tr key={p.id} className="border-t align-top">
                  <td className="px-3 py-2 font-medium text-gray-900">{p.nome}</td>
                  <td className="px-3 py-2">{p.email || "—"}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{p.cpf ? mascaraCpf(p.cpf) : "—"}</td>
                  <td className="px-3 py-2">{p.fone || "—"}</td>
                  <td className="px-3 py-2">
                    {(tiposPorPessoa.get(p.id) ?? []).map((id) => tipoNome.get(id)).filter(Boolean).join(", ") || "—"}
                  </td>
                  <td className="px-3 py-2">
                    {(funcoesPorPessoa.get(p.id) ?? []).map((id) => funcaoNome.get(id)).filter(Boolean).join(", ") || "—"}
                  </td>
                  <td className="px-3 py-2">{p.idramo ? (ramoNome.get(p.idramo) ?? "—") : "—"}</td>
                  <td className="px-3 py-2">{p.ativo ? "Ativo" : "Inativo"}</td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-1.5">
                      <Link
                        href={`/assinatura/pessoas?${new URLSearchParams({
                          ...(tipoSelecionado > 0 ? { tipo: String(tipoSelecionado) } : {}),
                          ...(termo ? { q: termo } : {}),
                          editar: String(p.id),
                        }).toString()}`}
                        className={botaoIcone}
                        title={`Editar ${p.nome}`}
                        aria-label={`Editar ${p.nome}`}
                      >
                        <IconeEditar className="icone-acao" />
                      </Link>
                      <details className="relative">
                        <summary
                          className={botaoIcone}
                          title={`Desativar ${p.nome}`}
                          aria-label={`Desativar ${p.nome}`}
                        >
                          <IconeExcluir className="icone-acao" />
                        </summary>
                        <div className="absolute right-0 z-10 mt-1 w-64 rounded-lg border border-gray-200 bg-white p-3 text-xs text-gray-700 shadow-lg">
                          <p>Desativar <strong>{p.nome}</strong>?</p>
                          <form action={excluirPessoa} className="mt-2">
                            <input type="hidden" name="id" value={p.id} />
                            <button className={botaoCompacto}>
                              <IconeExcluir />
                              Desativar
                            </button>
                          </form>
                        </div>
                      </details>
                    </div>
                  </td>
                </tr>
              ))}
              {!pessoas.length && (
                <tr>
                  <td className="px-3 py-4 text-gray-500" colSpan={9}>
                    Nenhuma pessoa encontrada.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </Shell>
  );
}
