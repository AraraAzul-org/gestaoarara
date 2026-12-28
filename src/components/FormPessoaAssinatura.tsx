"use client";

import Link from "next/link";
import { useState } from "react";
import { SEXOS, mascaraCpf, type AssinaturaFuncao, type AssinaturaTipoPessoa } from "@/lib/assinatura";
import { anosPromessa } from "@/lib/promessa";
import { aoDigitarNome, aoSairNome } from "@/lib/nome";
import { botao, IconeAdicionar, IconeLimpar, IconeSalvar } from "@/components/Botoes";

const campo =
  "w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:border-azul focus:outline-none focus:ring-2 focus:ring-azul/20";
const rotulo = "text-[11px] font-medium uppercase tracking-wide text-gray-600";

type SecaoOpcao = { id: number; rotulo: string; idramo: number; ramo: string };
type Opcao = { id: number; rotulo: string };

export type PessoaFormValores = {
  id?: number;
  cpf?: string | null;
  nome?: string | null;
  email?: string | null;
  data_nascimento?: string | null;
  sexo?: string | null;
  fone?: string | null;
  endereco_completo?: string | null;
  profissao?: string | null;
  numero_registro?: string | null;
  idusuario?: number | null;
  ativo?: boolean;
  linha?: string | null;
  idsecao?: number | null;
  idramo?: number | null;
  idsituacao?: number | null;
  idapf?: number | null;
  datasituacao?: string | null;
  datapromessa?: string | null;
  deducaopromessa?: number | null;
  membrogrupo?: boolean;
  tipos?: number[];
  funcoes?: number[];
};

export function FormPessoaAssinatura({
  action,
  criarUsuarioAction,
  valores,
  tipos,
  funcoes,
  usuarios,
  secoes,
  situacoes,
  apfs,
  rotuloBotao = "Salvar pessoa",
  filtroTipo,
  filtroQ,
}: {
  action: (formData: FormData) => Promise<void>;
  criarUsuarioAction?: (formData: FormData) => Promise<void>;
  valores?: PessoaFormValores;
  tipos: AssinaturaTipoPessoa[];
  funcoes: AssinaturaFuncao[];
  usuarios: { id: number; nome: string }[];
  secoes: SecaoOpcao[];
  situacoes: Opcao[];
  apfs: Opcao[];
  rotuloBotao?: string;
  filtroTipo?: number;
  filtroQ?: string;
}) {
  const [cpf, setCpf] = useState(mascaraCpf(valores?.cpf ?? ""));
  const [idsecao, setIdsecao] = useState(String(valores?.idsecao ?? ""));
  const secaoAtual = secoes.find((s) => String(s.id) === idsecao);
  const ramoAtual = secaoAtual?.ramo ?? "";
  const [promessa, setPromessa] = useState(valores?.datapromessa?.slice(0, 10) ?? "");
  const [deducao, setDeducao] = useState(
    valores?.deducaopromessa === null || valores?.deducaopromessa === undefined ? "" : String(valores.deducaopromessa),
  );
  const anos = anosPromessa(promessa || null, deducao === "" ? null : Number(deducao));

  return (
    <>
    <form action={action} className="mt-3">
      {filtroTipo ? <input type="hidden" name="filtro_tipo" value={filtroTipo} /> : null}
      {filtroQ ? <input type="hidden" name="filtro_q" value={filtroQ} /> : null}
      {valores?.id ? <input type="hidden" name="id" value={valores.id} /> : null}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <label className="flex flex-col gap-1">
          <span className={rotulo}>Nome *</span>
          <input name="nome" required defaultValue={valores?.nome ?? ""} className={campo} onChange={aoDigitarNome} onBlur={aoSairNome} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={rotulo}>CPF</span>
          <input
            name="cpf"
            value={cpf}
            onChange={(e) => setCpf(mascaraCpf(e.target.value))}
            placeholder="000.000.000-00"
            className={campo}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className={rotulo}>E-mail *</span>
          <input name="email" required type="email" defaultValue={valores?.email ?? ""} className={campo} placeholder="exemplo@dominio.com" />
        </label>
        <label className="flex flex-col gap-1">
          <span className={rotulo}>Data de nascimento</span>
          <input type="date" name="data_nascimento" defaultValue={valores?.data_nascimento ?? ""} className={campo} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={rotulo}>Sexo</span>
          <select name="sexo" defaultValue={valores?.sexo ?? ""} className={campo}>
            <option value="">(não informado)</option>
            {SEXOS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className={rotulo}>Fone</span>
          <input name="fone" defaultValue={valores?.fone ?? ""} className={campo} placeholder="(00) 00000-0000" />
        </label>
        <label className="flex flex-col gap-1">
          <span className={rotulo}>Número de registro</span>
          <input name="numero_registro" defaultValue={valores?.numero_registro ?? ""} className={campo} />
        </label>
        <label className="flex flex-col gap-1 md:col-span-2 xl:col-span-2">
          <span className={rotulo}>Endereço completo</span>
          <input name="endereco_completo" defaultValue={valores?.endereco_completo ?? ""} className={campo} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={rotulo}>Profissão</span>
          <input name="profissao" defaultValue={valores?.profissao ?? ""} className={campo} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={rotulo}>Vínculo com usuário do sistema (opcional)</span>
          <select name="idusuario" defaultValue={valores?.idusuario ?? ""} className={campo}>
            <option value="">Sem vínculo</option>
            {usuarios.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className={rotulo}>Status</span>
          <select name="ativo" defaultValue={valores?.ativo === false ? "false" : "true"} className={campo}>
            <option value="true">Ativo</option>
            <option value="false">Inativo</option>
          </select>
        </label>
      </div>

      <div className="mt-4 border-t border-gray-200 pt-4">
        <p className={rotulo}>Dados de atuação no grupo</p>
        <div className="mt-2 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <label className="flex flex-col gap-1">
            <span className={rotulo}>Linha de atuação</span>
            <select name="linha" defaultValue={valores?.linha ?? ""} className={campo}>
              <option value="">(não informado)</option>
              <option>Escotista</option>
              <option>Dirigente</option>
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className={rotulo}>Seção</span>
            <select name="idsecao" value={idsecao} onChange={(e) => setIdsecao(e.target.value)} className={campo}>
              <option value="">—</option>
              {secoes.map((s) => <option key={s.id} value={s.id}>{s.rotulo}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className={rotulo}>Ramo (definido pela seção)</span>
            <input value={ramoAtual} readOnly tabIndex={-1} aria-readonly="true" placeholder="—" className={`${campo} cursor-default bg-gray-50 text-gray-700`} />
          </label>
          <label className="flex flex-col gap-1">
            <span className={rotulo}>Situação</span>
            <select name="idsituacao" defaultValue={valores?.idsituacao ?? ""} className={campo}>
              <option value="">—</option>
              {situacoes.map((s) => <option key={s.id} value={s.id}>{s.rotulo}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className={rotulo}>APF (assessor pessoal de formação)</span>
            <select name="idapf" defaultValue={valores?.idapf ?? ""} className={campo}>
              <option value="">—</option>
              {apfs.filter((a) => a.id !== valores?.id).map((a) => <option key={a.id} value={a.id}>{a.rotulo}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className={rotulo}>Data da situação</span>
            <input name="datasituacao" type="date" defaultValue={valores?.datasituacao?.slice(0, 10) ?? ""} className={campo} />
          </label>
          <label className="flex flex-col gap-1">
            <span className={rotulo}>Data da promessa</span>
            <input name="datapromessa" type="date" value={promessa} onChange={(e) => setPromessa(e.target.value)} className={campo} />
          </label>
          <label className="flex flex-col gap-1">
            <span className={rotulo}>Dedução (anos)</span>
            <input name="deducaopromessa" type="number" min={0} step={1} inputMode="numeric" placeholder="0" value={deducao} onChange={(e) => setDeducao(e.target.value)} className={campo} />
          </label>
          <label className="flex flex-col gap-1">
            <span className={rotulo}>Anos de promessa</span>
            <input value={anos === null ? "" : String(anos)} readOnly tabIndex={-1} aria-readonly="true" placeholder="—" className={`${campo} cursor-default bg-gray-50 text-gray-700`} />
          </label>
          <label className="flex flex-col gap-1">
            <span className={rotulo}>Faz parte do grupo</span>
            <select name="membrogrupo" defaultValue={valores?.membrogrupo === false ? "false" : "true"} className={campo}>
              <option value="true">Sim</option>
              <option value="false">Não</option>
            </select>
          </label>
        </div>
        <p className="mt-2 text-xs text-gray-600">APF lista pessoas com a função “Assessor Pessoal de Formação”.</p>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <fieldset className="rounded border border-gray-200 p-3">
          <legend className={rotulo}>Tipos de pessoa (pode marcar vários)</legend>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
            {tipos.map((t) => (
              <label key={t.id} className="inline-flex items-center gap-2 text-sm text-gray-800">
                <input type="checkbox" name="tipos" value={t.id} defaultChecked={valores?.tipos?.includes(t.id)} className="h-4 w-4 accent-azul" />
                <span>{t.nome}{!t.ativo ? " (inativo)" : ""}</span>
              </label>
            ))}
            {!tipos.length && <span className="text-sm text-gray-500">Nenhum tipo cadastrado.</span>}
          </div>
        </fieldset>
        <fieldset className="rounded border border-gray-200 p-3">
          <legend className={rotulo}>Funções (opcional, pode marcar várias)</legend>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
            {funcoes.map((f) => (
              <label key={f.idcargo} className="inline-flex items-center gap-2 text-sm text-gray-800">
                <input type="checkbox" name="funcoes" value={f.idcargo} defaultChecked={valores?.funcoes?.includes(f.idcargo)} className="h-4 w-4 accent-azul" />
                <span>{f.descricao}</span>
              </label>
            ))}
            {!funcoes.length && <span className="text-sm text-gray-500">Nenhuma função cadastrada.</span>}
          </div>
        </fieldset>
      </div>

      <p className="mt-2 text-xs text-gray-600">
        * Nome e e-mail obrigatórios. CPF opcional (quando informado, deve ter 11 dígitos). Vínculo com usuário é opcional e é o único ponto de contato com o controle de acesso do sistema.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button className={botao}>
          <IconeSalvar />
          {rotuloBotao}
        </button>
        <Link href="/assinatura/pessoas" className={botao}>
          <IconeLimpar />
          Cancelar
        </Link>
      </div>
    </form>

      {valores?.id && criarUsuarioAction ? (
        <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50/40 p-4">
          <h3 className="text-sm font-semibold text-azul">Acesso ao sistema (usu?rio)</h3>
          {valores.idusuario ? (
            <p className="mt-2 text-sm text-gray-700">
              Usu?rio vinculado: <strong>{usuarios.find((u) => u.id === valores.idusuario)?.nome ?? `#${valores.idusuario}`}</strong>
            </p>
          ) : (
            <form action={criarUsuarioAction} className="mt-2 flex flex-wrap items-end gap-3">
              <input type="hidden" name="pessoa_id" value={valores.id} />
              {filtroTipo ? <input type="hidden" name="filtro_tipo" value={filtroTipo} /> : null}
              {filtroQ ? <input type="hidden" name="filtro_q" value={filtroQ} /> : null}
              <p className="text-sm text-gray-700">
                Sem usu?rio vinculado. A senha provis?ria padr?o ser? <strong>arara12345</strong> (troca obrigat?ria no primeiro acesso).
              </p>
              <button className={botao} type="submit">
                <IconeAdicionar />
                Criar usu?rio
              </button>
            </form>
          )}
          <p className="mt-2 text-xs text-gray-500">A libera??o de menus continua no cadastro de Usu?rios.</p>
        </div>
      ) : null}
    </>
  );
}
