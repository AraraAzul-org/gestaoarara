import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { Shell } from "@/components/Shell";
import { dataBR } from "@/lib/data";
import { mascaraCpf } from "@/lib/assinatura";
import React from "react";

export const instant = false;

const campo =
  "w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:border-azul focus:outline-none focus:ring-2 focus:ring-azul/20";
const btn =
  "rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro";
const btnSec =
  "rounded border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50";

type JovemComPessoa = {
  idjovem: number;
  nome: string;
  registro: string;
  datanascimento: string | null;
  sexo: string | null;
  ativo: boolean;
  idpessoa: number | null;
  pessoaNome: string | null;
  pessoaCpf: string | null;
  pessoaEmail: string | null;
};

export default async function VinculoPessoaPage() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("jovens")) redirect("/");

  const { data: jovensData, error } = await supabase
    .from("jovem")
    .select("idjovem, nome, registro, datanascimento, sexo, ativo, idpessoa")
    .eq("ativo", true)
    .order("nome");

  if (error) {
    return (
      <Shell>
        <main className="p-4">
          <h1 className="text-xl font-semibold text-azul">Vínculo Jovem - Pessoa</h1>
          <p className="mt-3 rounded bg-red-50 p-2 text-sm text-red-700">
            Erro ao carregar jovens: {error.message}
          </p>
        </main>
      </Shell>
    );
  }

  const jovens = ((jovensData ?? []) as JovemComPessoa[]).map((j) => ({
    ...j,
    pessoaNome: null as string | null,
    pessoaCpf: null as string | null,
    pessoaEmail: null as string | null,
  }));

  const { data: pessoasData } = await supabase
    .from("assinatura_pessoa")
    .select("id, nome, cpf, email, ativo")
    .eq("ativo", true)
    .order("nome");

  const pessoas = ((pessoasData ?? []) as Array<{
    id: number;
    nome: string;
    cpf: string | null;
    email: string | null;
    ativo: boolean;
  }>).map((p) => ({
    id: p.id,
    nome: p.nome,
    cpf: p.cpf,
    email: p.email,
    ativo: p.ativo,
  }));

  const pessoaIds = jovens
    .filter((j) => j.idpessoa)
    .map((j) => j.idpessoa);
  const pessoasVinculadas = new Map<number, { nome: string; cpf: string | null; email: string | null }>();
  if (pessoaIds.length) {
    const { data: vincData } = await supabase
      .from("assinatura_pessoa")
      .select("id, nome, cpf, email")
      .in("id", pessoaIds);
    for (const p of (vincData ?? []) as Array<{ id: number; nome: string; cpf: string | null; email: string | null }>) {
      pessoasVinculadas.set(p.id, { nome: p.nome, cpf: p.cpf, email: p.email });
    }
  }

  for (const j of jovens) {
    if (j.idpessoa && pessoasVinculadas.has(j.idpessoa)) {
      const p = pessoasVinculadas.get(j.idpessoa)!;
      j.pessoaNome = p.nome;
      j.pessoaCpf = p.cpf;
      j.pessoaEmail = p.email;
    }
  }

  return (
    <Shell>
      <main className="p-4">
        <h1 className="text-xl font-semibold text-azul">Vínculo Jovem - Pessoa</h1>
        <p className="mt-1 text-sm text-gray-600">
          Vincule jovens cadastrados às pessoas do módulo de Assinatura. Somente pessoas ativas podem ser vinculadas.
        </p>

        <form className="mt-4 flex flex-wrap items-end gap-2 rounded border border-gray-200 bg-white p-3">
          <label className="flex min-w-64 flex-1 flex-col gap-1">
            <span className="text-[11px] font-medium uppercase tracking-wide text-gray-600">Buscar jovem</span>
            <input
              name="q"
              className={campo}
              placeholder="Nome ou registro do jovem"
            />
          </label>
          <button className="rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro">
            Buscar
          </button>
          <Link href="/jovens/vinculo-pessoa" className="rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro">
            Limpar
          </Link>
        </form>

        <div className="mt-4 overflow-x-auto rounded border border-gray-200 bg-white">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-700">
              <tr>
                <th className="px-3 py-2">Jovem</th>
                <th className="px-3 py-2">Registro</th>
                <th className="px-3 py-2">Nascimento</th>
                <th className="px-3 py-2">Pessoa Vinculada</th>
                <th className="px-3 py-2">CPF Pessoa</th>
                <th className="px-3 py-2">Vincular Pessoa</th>
              </tr>
            </thead>
            <tbody>
              {jovens.length === 0 && (
                <tr>
                  <td className="px-3 py-4 text-gray-500" colSpan={6}>Nenhum jovem encontrado.</td>
                </tr>
              )}
              {jovens.map((j) => (
                <React.Fragment key={j.idjovem}>
                  <tr key={`jovem-${j.idjovem}`} className="border-t">
                    <td className="px-3 py-2 font-medium text-gray-900">{j.nome}</td>
                    <td className="px-3 py-2 whitespace-nowrap text-gray-600">{j.registro}</td>
                    <td className="px-3 py-2 text-gray-600">{j.datanascimento ? dataBR(j.datanascimento) : "—"}</td>
                    <td className="px-3 py-2">
                      {j.pessoaNome ? (
                        <span className="text-sm font-medium">{j.pessoaNome}</span>
                      ) : (
                        <span className="text-sm text-gray-500">Nenhuma pessoa vinculada</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-gray-600">{j.pessoaCpf ? mascaraCpf(j.pessoaCpf) : "—"}</td>
                    <td className="px-3 py-2">
                      <form action={vincularPessoa} className="flex items-center gap-1">
                        <input type="hidden" name="idjovem" value={String(j.idjovem)} />
                        <select
                          name="idpessoa"
                          defaultValue={String(j.idpessoa ?? "")}
                          className="rounded border border-gray-300 bg-white px-2 py-1 text-sm"
                          onChange={(e) => {
                            e.target.form?.requestSubmit();
                          }}
                        >
                          <option value="">Selecionar pessoa</option>
                          {pessoas
                            .filter((p) => p.id !== j.idpessoa)
                            .map((p) => (
                              <option key={p.id} value={String(p.id)}>
                                {p.nome} {p.cpf ? `(${mascaraCpf(p.cpf)})` : ""}
                              </option>
                            ))}
                        </select>
                        <button type="submit" className={btnSec}>Vincular</button>
                      </form>
                    </td>
                  </tr>
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs text-gray-600">
          {jovens.length} jovem(ns) cadastrado(s).
        </p>
      </main>
    </Shell>
  );
}

async function vincularPessoa(formData: FormData) {
  "use server";
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("jovens")) redirect("/");

  const idjovem = Number(formData.get("idjovem"));
  const idpessoa = Number(formData.get("idpessoa"));

  if (!idjovem || !idpessoa) {
    redirect("/jovens/vinculo-pessoa?erro=Dados inválidos");
  }

  await supabase.from("jovem").update({ idpessoa }).eq("idjovem", idjovem);

  revalidatePath("/jovens/vinculo-pessoa");
  redirect("/jovens/vinculo-pessoa?ok=Vínculo atualizado com sucesso.");
}
