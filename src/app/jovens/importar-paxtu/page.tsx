"use client";

import { useState } from "react";
import Link from "next/link";
import { mascaraCpf } from "@/lib/assinatura";
import { buscarCandidatos, buscarDetalhes, importarJovens } from "./actions";

const campo =
  "w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:border-azul focus:outline-none focus:ring-2 focus:ring-azul/20";
const rotulo = "text-[11px] font-medium uppercase tracking-wide text-gray-600";
const btn =
  "rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro";
const btnSec =
  "rounded border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50";

export type CandidatoJovemPaxtu = {
  id: number;
  nome: string;
  cpf: string | null;
  data_nascimento: string | null;
  sexo: string | null;
  fone: string | null;
  endereco_completo: string | null;
  profissao: string | null;
  numero_registro: string | null;
  ramo: string | null;
  ativo: boolean;
  jaCadastrado: boolean;
};

export type DetalheJovemImportacao = {
  id: number;
  nome: string;
  cpf: string | null;
  data_nascimento: string | null;
  sexo: string | null;
  fone: string | null;
  endereco_completo: string | null;
  profissao: string | null;
  numero_registro: string | null;
  ramo: string | null;
  ativo: boolean;
  jaCadastrado: boolean;
  temDiferenca: boolean;
  dadosSistema?: {
    nome: string | null;
    registro: string | null;
    cpf: string | null;
    data_nascimento: string | null;
    sexo: string | null;
    idsecao: number | null;
    idramo: number | null;
  };
};

export type EstadoCandidatos = { erro?: string; candidatos?: CandidatoJovemPaxtu[] } | null;

export function ImportarPaxtuJovem() {
  const [usuario, setUsuario] = useState("");
  const [senha, setSenha] = useState("");
  const [etapa, setEtapa] = useState<"credenciais" | "selecao" | "conferencia">("credenciais");
  const [candidatos, setCandidatos] = useState<CandidatoJovemPaxtu[]>([]);
  const [selecionados, setSelecionados] = useState<Set<number>>(new Set());
  const [detalhes, setDetalhes] = useState<DetalheJovemImportacao[]>([]);
  const [msg, setMsg] = useState<{ tipo: "erro" | "ok"; texto: string } | null>(null);
  const [consultando, setConsultando] = useState(false);
  const [erroCandidatos, setErroCandidatos] = useState<string | null>(null);

  const selecionadosCount = selecionados.size;

  async function consultar(formData: FormData) {
    setConsultando(true);
    setErroCandidatos(null);
    try {
      const res: EstadoCandidatos = await buscarCandidatos(formData);
      if (res?.erro) {
        setErroCandidatos(res.erro);
        setCandidatos([]);
      } else {
        const lista = res?.candidatos ?? [];
        setCandidatos(lista);

        const jaCadastrados = lista.filter((c) => c.jaCadastrado);
        if (!jaCadastrados.length) {
          setMsg({
            tipo: "erro",
            texto: "Não há beneficiários já cadastrados para atualizar.",
          });
          setCandidatos([]);
          return;
        }
        setSelecionados(new Set(jaCadastrados.map((c) => c.id)));

        const entrada: DetalheJovemImportacao[] = jaCadastrados.map((c) => ({
          id: c.id,
          nome: c.nome,
          email: null,
          cpf: c.cpf ?? null,
          data_nascimento: c.data_nascimento ?? null,
          sexo: c.sexo ?? null,
          fone: c.fone ?? null,
          endereco_completo: c.endereco_completo ?? null,
          profissao: c.profissao ?? null,
          numero_registro: c.numero_registro ?? null,
          ramo: c.ramo ?? null,
          ativo: c.ativo,
          jaCadastrado: c.jaCadastrado,
          temDiferenca: false,
        }));

        const formData = new FormData();
        formData.append("detalhes", JSON.stringify(entrada));
        jaCadastrados.forEach((c) => formData.append("ids", String(c.id)));

        try {
          const res = await buscarDetalhes(formData);
          if (res?.erro) {
            setMsg({ tipo: "erro", texto: res.erro });
            return;
          }
          setDetalhes(res?.detalhes ?? []);
          setEtapa("conferencia");
        } catch {
          setMsg({ tipo: "erro", texto: "Não foi possível comparar com os cadastros existentes." });
        }
      }
    } catch {
      setErroCandidatos("Não foi possível consultar o Paxtu.");
    } finally {
      setConsultando(false);
      setUsuario("");
      setSenha("");
    }
  }

  async function carregarDetalhesComComparacao() {
    const ids = Array.from(selecionados);
    if (!ids.length) return;
    const entrada: DetalheJovemImportacao[] = ids.map((id) => {
      const c = candidatos.find((x) => x.id === id);
      return {
        id: c?.id ?? id,
        nome: c?.nome ?? "",
        email: null,
        cpf: c?.cpf ?? null,
        data_nascimento: c?.data_nascimento ?? null,
        sexo: c?.sexo ?? null,
        fone: c?.fone ?? null,
        endereco_completo: c?.endereco_completo ?? null,
        profissao: c?.profissao ?? null,
        numero_registro: c?.numero_registro ?? null,
        ramo: c?.ramo ?? null,
        ativo: c?.ativo ?? true,
        jaCadastrado: c?.jaCadastrado ?? false,
        temDiferenca: false,
      };
    });
    const formData = new FormData();
    formData.append("detalhes", JSON.stringify(entrada));
    ids.forEach((id) => formData.append("ids", String(id)));
    try {
      const res = await buscarDetalhes(formData);
      if (res?.erro) {
        setMsg({ tipo: "erro", texto: res.erro });
        return;
      }
      setDetalhes(res?.detalhes ?? []);
      setEtapa("conferencia");
    } catch {
      setMsg({ tipo: "erro", texto: "Não foi possível comparar com os cadastros existentes." });
    }
  }

  const listaParaExibir = detalhes.filter((d) => d.temDiferenca);

  return (
    <div className="max-w-7xl mx-auto p-4">
      <div className="mb-4">
        <Link href="/jovens" className={btnSec}>Voltar</Link>
      </div>

      {consultando && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-4 rounded bg-white p-6 shadow-lg">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
            <p className="text-sm font-medium text-gray-900">Consultando o Paxtu</p>
            <p className="text-xs text-gray-500">Isso pode demorar alguns instantes.</p>
          </div>
        </div>
      )}

      {!etapa || etapa === "credenciais" ? (
        <div className="rounded-lg border border-azul/20 bg-white p-4 shadow-sm">
          <h2 className="text-xl font-semibold text-azul">1. Credenciais do Paxtu</h2>
          <p className="mt-1 text-sm text-gray-600">
            Informe suas credenciais do Paxtu para acessar a lista de beneficiários.
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              await consultar(formData);
            }}
            className="mt-3 flex flex-wrap items-end gap-2"
          >
            <label className="flex flex-col gap-1">
              <span className={rotulo}>Usuário do Paxtu *</span>
              <input
                name="usuario"
                required
                autoComplete="off"
                value={usuario}
                onChange={(e) => setUsuario(e.target.value)}
                className={campo}
                placeholder="Usuário do Paxtu"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className={rotulo}>Senha do Paxtu *</span>
              <input
                name="senha"
                required
                type="password"
                autoComplete="new-password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                className={campo}
              />
            </label>
            <button type="submit" className={btn} disabled={consultando}>
              {consultando ? "Consultando o Paxtu..." : "Consultar beneficiários"}
            </button>
            <span className="text-xs text-gray-600">
              Usuário e senha são usados somente nesta consulta: nada é gravado no sistema e os
              campos são limpos após o envio.
            </span>
          </form>
          {erroCandidatos && (
            <p className="mt-3 rounded bg-red-50 p-2 text-sm text-red-700">{erroCandidatos}</p>
          )}
        </div>
      ) : null}

      {etapa === "conferencia" ? (
        <>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button type="button" className={btnSec} onClick={() => setEtapa("credenciais")}>
              ← Voltar para credenciais
            </button>
            <div className="flex-1"></div>
            <button
              type="button"
              className={btnSec}
              onClick={() => {
                const todos = new Set(listaParaExibir.map((d) => d.id));
                const todosSelecionados = listaParaExibir.every((d) => selecionados.has(d.id));
                setSelecionados(todosSelecionados ? new Set() : todos);
              }}
            >
              {listaParaExibir.every((d) => selecionados.has(d.id)) ? "Desmarcar todos" : "Marcar todos"}
            </button>
            <form action={importarJovens} className="flex flex-wrap gap-2 ml-auto">
              <input type="hidden" name="ids" value={JSON.stringify(Array.from(selecionados))} />
              <input type="hidden" name="detalhes" value={JSON.stringify(detalhes)} />
              <button type="submit" className={btn} disabled={selecionados.size === 0}>
                Importar {selecionados.size} jovem(ns)
              </button>
            </form>
          </div>
          <div className="mt-3 overflow-x-auto rounded border border-gray-200 bg-white">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-left text-gray-700">
                <tr>
                  <th className="px-3 py-2">Selecionar</th>
                  <th className="px-3 py-2">Nome</th>
                  <th className="px-3 py-2">CPF</th>
                  <th className="px-3 py-2">Nascimento</th>
                  <th className="px-3 py-2">Sexo</th>
                  <th className="px-3 py-2">Fone</th>
                  <th className="px-3 py-2">Registro</th>
                  <th className="px-3 py-2">Ação</th>
                </tr>
              </thead>
              <tbody>
                {listaParaExibir.map((d) => (
                  <>
                    <tr key={`sistema-${d.id}`} className="border-t bg-gray-50/50">
                      <td className="px-3 py-2"></td>
                      <td className="px-3 py-2 text-xs text-gray-500 font-medium">Sistema</td>
                      <td className="px-3 py-2 whitespace-nowrap text-xs text-gray-600">
                        {d.dadosSistema?.cpf || "—"}
                      </td>
                      <td className="px-3 py-2 text-xs text-gray-600">
                        {d.dadosSistema?.data_nascimento ?? "—"}
                      </td>
                      <td className="px-3 py-2 text-xs text-gray-600">{d.dadosSistema?.sexo ?? "—"}</td>
                      <td className="px-3 py-2 text-xs text-gray-600">
                        {d.dadosSistema?.registro ?? "—"}
                      </td>
                      <td className="px-3 py-2"></td>
                    </tr>
                    <tr key={`paxtu-${d.id}`} className="border-t">
                      <td className="px-3 py-2">
                        <input
                          type="checkbox"
                          name="ids"
                          value={String(d.id)}
                          checked={selecionados.has(d.id)}
                          onChange={() => {
                            const novo = new Set(selecionados);
                            if (novo.has(d.id)) novo.delete(d.id);
                            else novo.add(d.id);
                            setSelecionados(novo);
                          }}
                          className="h-4 w-4 accent-azul"
                        />
                      </td>
                      <td className="px-3 py-2 font-medium text-gray-900">{d.nome}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{d.cpf || "—"}</td>
                      <td className="px-3 py-2">{d.data_nascimento ?? "—"}</td>
                      <td className="px-3 py-2">{d.sexo ?? "—"}</td>
                      <td className="px-3 py-2">{d.fone ?? "—"}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{d.numero_registro || "—"}</td>
                      <td className="px-3 py-2">
                        {d.jaCadastrado ? (
                          <span className="rounded bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">
                            {d.temDiferenca ? "Atualizar (diferença)" : "Atualizar"}
                          </span>
                        ) : (
                          <span className="rounded bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                            Criar novo
                          </span>
                        )}
                      </td>
                    </tr>
                  </>
                ))}
                {!listaParaExibir.length && (
                  <tr>
                    <td className="px-3 py-4 text-gray-500" colSpan={8}>
                      Nenhuma diferença encontrada para atualizar.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : null}

      {msg && (
        <div className={`mt-4 rounded px-3 py-2 text-sm ${msg.tipo === "erro" ? "bg-red-50 text-red-700 border border-red-200" : "bg-green-50 text-green-800 border border-green-200"}`}>
          {msg.texto}
        </div>
      )}
    </div>
  );
}

export default ImportarPaxtuJovem;
