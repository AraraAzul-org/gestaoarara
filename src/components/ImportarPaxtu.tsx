"use client";

import { useActionState } from "react";
import { dataBR } from "@/lib/data";
import { mascaraCpf } from "@/lib/assinatura";
import {
  buscarCandidatos,
  buscarDetalhes,
  importarPessoas,
  type EstadoCandidatos,
  type EstadoDetalhes,
} from "@/app/assinatura/pessoas/importar/actions";

const campo =
  "w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:border-azul focus:outline-none focus:ring-2 focus:ring-azul/20";
const rotulo = "text-[11px] font-medium uppercase tracking-wide text-gray-600";
const btn = "rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro disabled:cursor-not-allowed disabled:opacity-50";

const LIMITE = 15;

export function ImportarPaxtu() {
  const [estadoCandidatos, acaoCandidatos, pendCandidatos] = useActionState<EstadoCandidatos, FormData>(
    buscarCandidatos,
    null,
  );
  const [estadoDetalhes, acaoDetalhes, pendDetalhes] = useActionState<EstadoDetalhes, FormData>(
    buscarDetalhes,
    null,
  );

  const candidatos = estadoCandidatos?.candidatos ?? [];
  const detalhes = estadoDetalhes?.detalhes ?? [];
  const novos = candidatos.filter((c) => !c.cadastrado).length;

  return (
    <div className="mt-4 space-y-5">
      {/* Passo 1: credenciais */}
      <form action={acaoCandidatos} className="rounded-lg border border-azul/20 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-azul">1. Credenciais do Paxtu</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <label className="flex flex-col gap-1">
            <span className={rotulo}>Usuário do Paxtu *</span>
            <input name="usuario" required autoComplete="new-password" className={campo} />
          </label>
          <label className="flex flex-col gap-1">
            <span className={rotulo}>Senha do Paxtu *</span>
            <input name="senha" type="password" required autoComplete="new-password" className={campo} />
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button className={btn} disabled={pendCandidatos}>
            {pendCandidatos ? "Consultando o Paxtu..." : "Consultar associados"}
          </button>
          <span className="text-xs text-gray-600">
            Usuário e senha são usados somente nesta consulta: nada é gravado no sistema e os campos são limpos após o envio.
          </span>
        </div>
        {estadoCandidatos?.erro && (
          <p className="mt-3 rounded bg-red-50 p-2 text-sm text-red-700">{estadoCandidatos.erro}</p>
        )}
      </form>

      {/* Passo 2: seleção */}
      {candidatos.length > 0 && (
        <form action={acaoDetalhes} className="rounded-lg border border-azul/20 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-semibold text-azul">
            2. Associados adultos lidos do Paxtu ({candidatos.length}) — {novos} sem cadastro em Pessoas
          </h2>
          <p className="mt-1 text-xs text-gray-600">
            Marque quem será importado (máximo {LIMITE} por vez). Somente associados ativos e que não são beneficiários;
            quem já está em Pessoas aparece marcado e não pode ser selecionado.
          </p>
          <div className="mt-3 max-h-80 overflow-y-auto rounded border border-gray-200">
            <table className="min-w-full text-sm">
              <thead className="sticky top-0 bg-gray-50 text-left text-gray-700">
                <tr>
                  <th className="px-3 py-2">Importar</th>
                  <th className="px-3 py-2">Nome</th>
                  <th className="px-3 py-2">Categoria/Ramo</th>
                  <th className="px-3 py-2">Registro</th>
                  <th className="px-3 py-2">Situação</th>
                </tr>
              </thead>
              <tbody>
                {candidatos.map((c) => (
                  <tr key={c.id} className={`border-t ${c.cadastrado ? "bg-gray-50 text-gray-500" : ""}`}>
                    <td className="px-3 py-2">
                      <input
                        type="checkbox"
                        name="ids"
                        value={c.id}
                        disabled={c.cadastrado}
                        className="h-4 w-4 accent-azul disabled:cursor-not-allowed"
                      />
                    </td>
                    <td className="px-3 py-2 font-medium">{c.nome}</td>
                    <td className="px-3 py-2">{c.ramo || "—"}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{c.registro || "—"}</td>
                    <td className="px-3 py-2">
                      {c.cadastrado ? (
                        <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800">já cadastrado em Pessoas</span>
                      ) : (
                        <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-800">novo</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button className={`${btn} mt-3`} disabled={pendDetalhes || novos === 0}>
            {pendDetalhes ? "Lendo os dados no Paxtu..." : "Buscar dados dos selecionados"}
          </button>
          {estadoDetalhes?.erro && (
            <p className="mt-3 rounded bg-red-50 p-2 text-sm text-red-700">{estadoDetalhes.erro}</p>
          )}
        </form>
      )}

      {/* Passo 3: conferência e importação */}
      {detalhes.length > 0 && (
        <div className="rounded-lg border border-azul/20 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-semibold text-azul">3. Conferência ({detalhes.length})</h2>
          <p className="mt-1 text-xs text-gray-600">
            Confira os dados lidos do Paxtu. Todos serão importados como <strong>ativos</strong>.
          </p>
          <div className="mt-3 overflow-x-auto rounded border border-gray-200">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-left text-gray-700">
                <tr>
                  <th className="px-3 py-2">Nome</th>
                  <th className="px-3 py-2">CPF</th>
                  <th className="px-3 py-2">E-mail</th>
                  <th className="px-3 py-2">Nascimento</th>
                  <th className="px-3 py-2">Sexo</th>
                  <th className="px-3 py-2">Naturalidade</th>
                  <th className="px-3 py-2">Fone</th>
                  <th className="px-3 py-2">Nº registro</th>
                  <th className="px-3 py-2">Endereço</th>
                  <th className="px-3 py-2">Profissão</th>
                </tr>
              </thead>
              <tbody>
                {detalhes.map((d) => (
                  <tr key={d.id} className="border-t align-top">
                    <td className="px-3 py-2 font-medium text-gray-900">{d.nome}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{d.cpf ? mascaraCpf(d.cpf) : "—"}</td>
                    <td className="px-3 py-2">{d.email ?? "—"}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{dataBR(d.nascimento)}</td>
                    <td className="px-3 py-2">{d.sexo ?? "—"}</td>
                    <td className="px-3 py-2">{d.naturalidade ?? "—"}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{d.fone ?? "—"}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{d.registro ?? "—"}</td>
                    <td className="px-3 py-2">{d.endereco ?? "—"}</td>
                    <td className="px-3 py-2">{d.profissao ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <form action={importarPessoas} className="mt-3">
            <input type="hidden" name="detalhes" value={JSON.stringify(detalhes)} />
            <button className={btn}>Importar {detalhes.length} pessoa(s) para Pessoas</button>
          </form>
        </div>
      )}
    </div>
  );
}
