"use client";

import { Fragment, Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useFormStatus } from "react-dom";
import { mascaraCpf } from "@/lib/assinatura";
import {
  buscarCandidatos,
  buscarDetalhes,
  importarJovens,
  type CandidatoJovemPaxtu,
  type DetalheJovemImportacao,
  type EstadoCandidatos,
} from "./actions";

const campo =
  "w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:border-azul focus:outline-none focus:ring-2 focus:ring-azul/20";
const rotulo = "text-[11px] font-medium uppercase tracking-wide text-gray-600";
const btn =
  "rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro disabled:cursor-not-allowed disabled:opacity-60";
const btnSec =
  "rounded border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50";

function BotaoEnviar({ modo, quantidade }: { modo: "importar" | "atualizar"; quantidade: number }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={btn} disabled={pending || quantidade === 0}>
      {pending
        ? modo === "atualizar"
          ? "Atualizando..."
          : "Importando..."
        : `${modo === "atualizar" ? "Atualizar" : "Importar"} ${quantidade} jovem(ns)`}
    </button>
  );
}

function ImportarPaxtuJovemConteudo() {
  const searchParams = useSearchParams();
  const okMsg = searchParams.get("ok");
  const erroMsg = searchParams.get("erro");
  const [modo, setModo] = useState<"importar" | "atualizar">("importar");
  const [usuario, setUsuario] = useState("");
  const [senha, setSenha] = useState("");
  const [registro, setRegistro] = useState("");
  const [etapa, setEtapa] = useState<"credenciais" | "selecao" | "conferencia">("credenciais");
  const [selecionados, setSelecionados] = useState<Set<number>>(new Set());
  const [detalhes, setDetalhes] = useState<DetalheJovemImportacao[]>([]);
  const [msg, setMsg] = useState<{ tipo: "erro" | "ok"; texto: string } | null>(null);
  const [consultando, setConsultando] = useState(false);
  const [erroCandidatos, setErroCandidatos] = useState<string | null>(null);

  async function consultar(formData: FormData) {
    setConsultando(true);
    setErroCandidatos(null);
    setMsg(null);
    try {
      const res: EstadoCandidatos = await buscarCandidatos(formData);
      if (res?.erro) {
        setErroCandidatos(res.erro);
        return;
      }

      const lista = res?.candidatos ?? [];
      const filtrados =
        modo === "atualizar"
          ? lista.filter((c) => c.jaCadastrado)
          : lista.filter((c) => !c.jaCadastrado);

      if (!filtrados.length) {
        setMsg({
          tipo: "erro",
          texto:
            modo === "atualizar"
              ? "Não há jovens cadastrados com dados para atualizar."
              : "Não há novos jovens no Paxtu para importar.",
        });
        return;
      }

      const paraDetalhes = (c: CandidatoJovemPaxtu): DetalheJovemImportacao => ({
        id: c.id,
        nome: c.nome,
        cpf: c.cpf ?? null,
        email: c.email ?? null,
        data_nascimento: c.data_nascimento ?? null,
        sexo: c.sexo ?? null,
        fone: c.fone ?? null,
        endereco_completo: c.endereco_completo ?? null,
        profissao: c.profissao ?? null,
        numero_registro: c.numero_registro ?? null,
        ramo: c.ramo ?? null,
        secaoCorrespondente: c.secaoCorrespondente ?? null,
        responsavelNome: c.responsavelNome ?? null,
        responsavelCpf: c.responsavelCpf ?? null,
        responsavelDados: c.responsavelDados ?? null,
        responsavel2Nome: c.responsavel2Nome ?? null,
        responsavel2Cpf: c.responsavel2Cpf ?? null,
        responsavel2Dados: c.responsavel2Dados ?? null,
        ativo: c.ativo,
        jaCadastrado: c.jaCadastrado,
        temDiferenca: false,
      });

      if (modo === "importar") {
        setDetalhes(filtrados.map(paraDetalhes));
        setSelecionados(new Set());
        setEtapa("selecao");
        return;
      }

      const entrada = filtrados.map(paraDetalhes);
      const fd = new FormData();
      fd.append("detalhes", JSON.stringify(entrada));
      filtrados.forEach((c) => fd.append("ids", String(c.id)));
      const det = await buscarDetalhes(fd);
      if (det?.erro) {
        setMsg({ tipo: "erro", texto: det.erro });
        return;
      }
      setDetalhes(det?.detalhes ?? []);
      setSelecionados(new Set());
      setEtapa("conferencia");
    } catch {
      setErroCandidatos("Não foi possível consultar o Paxtu.");
    } finally {
      setConsultando(false);
      setUsuario("");
      setSenha("");
    }
  }

  const listaParaExibir =
    modo === "atualizar" ? detalhes.filter((d) => d.temDiferenca) : detalhes;

  return (
    <main className="w-full p-4">
      <div className="mb-4">
        <Link href="/jovens" className={btn}>Voltar</Link>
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
          <div className="mt-3 flex flex-wrap gap-4">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
              <input
                type="radio"
                name="modo"
                value="importar"
                checked={modo === "importar"}
                onChange={() => setModo("importar")}
                className="h-4 w-4 accent-azul"
              />
              Importar novos Jovens
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
              <input
                type="radio"
                name="modo"
                value="atualizar"
                checked={modo === "atualizar"}
                onChange={() => setModo("atualizar")}
                className="h-4 w-4 accent-azul"
              />
              Atualizar dados
            </label>
          </div>
          <p className="mt-2 text-xs text-gray-500">
            Importar: traz jovens que ainda não estão cadastrados. Atualizar: compara os jovens já
            cadastrados com o Paxtu e permite corrigir nome, CPF, registro, nascimento, e-mail, seção
            (pelo ramo do Paxtu) e os dois responsáveis.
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
            <label className="flex flex-col gap-1">
              <span className={rotulo}>Registro (opcional)</span>
              <input
                name="registro"
                autoComplete="off"
                value={registro}
                onChange={(e) => setRegistro(e.target.value)}
                className={campo}
                placeholder="Só este jovem"
              />
            </label>
            <button type="submit" className={btn} disabled={consultando}>
              {consultando ? "Consultando o Paxtu..." : "Consultar beneficiários"}
            </button>
            <span className="text-xs text-gray-600">
              Usuário e senha são usados somente nesta consulta: nada é gravado no sistema e os
              campos são limpos após o envio. Se informar o registro, a busca traz só esse jovem.
            </span>
          </form>
          {erroCandidatos && (
            <p className="mt-3 rounded bg-red-50 p-2 text-sm text-red-700">{erroCandidatos}</p>
          )}
        </div>
      ) : null}

      {(etapa === "conferencia" || etapa === "selecao") ? (
        <>
          <h2 className="mt-6 text-xl font-semibold text-azul">
            {modo === "atualizar" ? "2. Conferência de diferenças" : "2. Novos jovens do Paxtu"}
          </h2>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button type="button" className={btn} onClick={() => setEtapa("credenciais")}>
              ← Voltar para credenciais
            </button>
            <button
              type="button"
              className={btnSec}
              onClick={() => {
                const todos = new Set(listaParaExibir.map((d) => d.id));
                const todosSelecionados =
                  listaParaExibir.length > 0 && listaParaExibir.every((d) => selecionados.has(d.id));
                setSelecionados(todosSelecionados ? new Set() : todos);
              }}
              disabled={listaParaExibir.length === 0}
            >
              {listaParaExibir.length > 0 && listaParaExibir.every((d) => selecionados.has(d.id))
                ? "Desmarcar todos"
                : "Marcar todos"}
            </button>
            <form action={importarJovens} className="ml-auto flex flex-wrap gap-2">
              <input type="hidden" name="ids" value={JSON.stringify(Array.from(selecionados))} />
              <input type="hidden" name="detalhes" value={JSON.stringify(detalhes)} />
              <BotaoEnviar modo={modo} quantidade={selecionados.size} />
            </form>
          </div>
          <div className="mt-3 overflow-x-auto rounded border border-gray-200 bg-white">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-left text-gray-700">
                <tr>
                  <th className="px-3 py-2">Selecionar</th>
                  <th className="px-3 py-2">Nome</th>
                  <th className="px-3 py-2">CPF</th>
                  <th className="px-3 py-2">Registro</th>
                  <th className="px-3 py-2">Nascimento</th>
                  <th className="px-3 py-2">E-mail</th>
                  <th className="px-3 py-2">Seção (pelo ramo)</th>
                  <th className="px-3 py-2">1º Responsável</th>
                  <th className="px-3 py-2">2º Responsável</th>
                </tr>
              </thead>
              <tbody>
                {listaParaExibir.map((d) => (
                  <Fragment key={d.id}>
                    {modo === "atualizar" && (
                      <tr className="border-t bg-gray-50/50">
                        <td className="px-3 py-2 text-[10px] font-semibold uppercase text-gray-500">
                          Sistema
                        </td>
                        <td className="px-3 py-2 text-xs text-gray-600">
                          {d.dadosSistema?.nome ?? "—"}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap text-xs text-gray-600">
                          {d.dadosSistema?.cpf ? mascaraCpf(d.dadosSistema.cpf) : "—"}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap text-xs text-gray-600">
                          {d.dadosSistema?.registro ?? "—"}
                        </td>
                        <td className="px-3 py-2 text-xs text-gray-600">
                          {d.dadosSistema?.data_nascimento ?? "—"}
                        </td>
                        <td className="px-3 py-2 text-xs text-gray-600">
                          {d.dadosSistema?.email ?? "—"}
                        </td>
                        <td className="px-3 py-2 text-xs text-gray-600">
                          {d.dadosSistema?.secaoNome ?? "—"}
                        </td>
                        <td className="px-3 py-2 text-xs text-gray-600">
                          {d.dadosSistema?.responsavelNome ?? "—"}
                          {d.dadosSistema?.responsavelCpf && (
                            <span className="block whitespace-nowrap">
                              {mascaraCpf(d.dadosSistema.responsavelCpf)}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-xs text-gray-600">
                          {d.dadosSistema?.responsavel2Nome ?? "—"}
                          {d.dadosSistema?.responsavel2Cpf && (
                            <span className="block whitespace-nowrap">
                              {mascaraCpf(d.dadosSistema.responsavel2Cpf)}
                            </span>
                          )}
                        </td>
                      </tr>
                    )}
                    <tr className="border-t">
                      <td className="px-3 py-2">
                        <input
                          type="checkbox"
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
                      <td className="px-3 py-2 whitespace-nowrap">
                        {d.cpf ? mascaraCpf(d.cpf) : "—"}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">{d.numero_registro || "—"}</td>
                      <td className="px-3 py-2">{d.data_nascimento ?? "—"}</td>
                      <td className="px-3 py-2">{d.email ?? "—"}</td>
                      <td className="px-3 py-2">{d.secaoCorrespondente?.nome ?? "—"}</td>
                      <td className="px-3 py-2">
                        {d.responsavelNome ?? "—"}
                        {d.responsavelCpf && (
                          <span className="block whitespace-nowrap">
                            {mascaraCpf(d.responsavelCpf)}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        {d.responsavel2Nome ?? "—"}
                        {d.responsavel2Cpf && (
                          <span className="block whitespace-nowrap">
                            {mascaraCpf(d.responsavel2Cpf)}
                          </span>
                        )}
                      </td>
                    </tr>
                  </Fragment>
                ))}
                {!listaParaExibir.length && (
                  <tr>
                    <td className="px-3 py-4 text-gray-500" colSpan={9}>
                      {modo === "atualizar"
                        ? "Nenhuma diferença encontrada para atualizar."
                        : "Nenhum novo jovem encontrado no Paxtu."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : null}

      {(msg || okMsg || erroMsg) && (
        <div className={`mt-4 rounded border px-3 py-2 text-sm ${
          (msg?.tipo === "erro" || erroMsg)
            ? "border-red-200 bg-red-50 text-red-700"
            : "border-green-200 bg-green-50 text-green-800"
        }`}>
          {erroMsg || okMsg || msg?.texto}
        </div>
      )}
    </main>
  );
}

export function ImportarPaxtuJovemClient() {
  return (
    <Suspense fallback={<div className="p-4 text-sm text-gray-600">Carregando...</div>}>
      <ImportarPaxtuJovemConteudo />
    </Suspense>
  );
}


