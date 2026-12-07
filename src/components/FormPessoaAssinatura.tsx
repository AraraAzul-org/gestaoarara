"use client";

import { useState } from "react";
import { ESTADOS_CIVIS, SEXOS, mascaraCpf, type AssinaturaFuncao, type AssinaturaTipoPessoa } from "@/lib/assinatura";

const campo =
  "w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:border-azul focus:outline-none focus:ring-2 focus:ring-azul/20";
const rotulo = "text-[11px] font-medium uppercase tracking-wide text-gray-600";
const btn =
  "rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul/40 focus-visible:ring-offset-1";

export type PessoaFormValores = {
  id?: number;
  cpf?: string | null;
  nome?: string | null;
  parentesco?: string | null;
  data_nascimento?: string | null;
  sexo?: string | null;
  naturalidade?: string | null;
  estado_civil?: string | null;
  contato?: string | null;
  endereco_completo?: string | null;
  escolaridade?: string | null;
  profissao?: string | null;
  local_trabalho?: string | null;
  numero_registro?: string | null;
  idusuario?: number | null;
  ativo?: boolean;
  tipos?: number[];
  funcoes?: number[];
};

export function FormPessoaAssinatura({
  action,
  valores,
  tipos,
  funcoes,
  usuarios,
  rotuloBotao = "Salvar pessoa",
}: {
  action: (formData: FormData) => Promise<void>;
  valores?: PessoaFormValores;
  tipos: AssinaturaTipoPessoa[];
  funcoes: AssinaturaFuncao[];
  usuarios: { id: number; nome: string }[];
  rotuloBotao?: string;
}) {
  const [cpf, setCpf] = useState(mascaraCpf(valores?.cpf ?? ""));

  return (
    <form action={action} className="mt-3">
      {valores?.id ? <input type="hidden" name="id" value={valores.id} /> : null}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <label className="flex flex-col gap-1">
          <span className={rotulo}>Nome *</span>
          <input name="nome" required defaultValue={valores?.nome ?? ""} className={campo} />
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
          <span className={rotulo}>Parentesco</span>
          <input name="parentesco" defaultValue={valores?.parentesco ?? ""} className={campo} />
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
          <span className={rotulo}>Naturalidade</span>
          <input name="naturalidade" defaultValue={valores?.naturalidade ?? ""} className={campo} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={rotulo}>Estado civil</span>
          <select name="estado_civil" defaultValue={valores?.estado_civil ?? ""} className={campo}>
            <option value="">(não informado)</option>
            {ESTADOS_CIVIS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className={rotulo}>Contato (telefone/e-mail)</span>
          <input name="contato" defaultValue={valores?.contato ?? ""} className={campo} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={rotulo}>Número de registro</span>
          <input name="numero_registro" defaultValue={valores?.numero_registro ?? ""} className={campo} />
        </label>
        <label className="flex flex-col gap-1 md:col-span-2 xl:col-span-3">
          <span className={rotulo}>Endereço completo</span>
          <input name="endereco_completo" defaultValue={valores?.endereco_completo ?? ""} className={campo} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={rotulo}>Escolaridade</span>
          <input name="escolaridade" defaultValue={valores?.escolaridade ?? ""} className={campo} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={rotulo}>Profissão</span>
          <input name="profissao" defaultValue={valores?.profissao ?? ""} className={campo} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={rotulo}>Local de trabalho</span>
          <input name="local_trabalho" defaultValue={valores?.local_trabalho ?? ""} className={campo} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={rotulo}>Vínculo com usuário do sistema (opcional)</span>
          <select name="idusuario" defaultValue={valores?.idusuario ?? ""} className={campo}>
            <option value="">Sem vínculo</option>
            {usuarios.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 self-end pb-2 text-sm text-gray-700">
          <input type="checkbox" name="ativo" defaultChecked={valores?.ativo ?? true} className="h-4 w-4 accent-azul" />
          Ativo
        </label>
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
              <label key={f.id} className="inline-flex items-center gap-2 text-sm text-gray-800">
                <input type="checkbox" name="funcoes" value={f.id} defaultChecked={valores?.funcoes?.includes(f.id)} className="h-4 w-4 accent-azul" />
                <span>{f.nome}{!f.ativo ? " (inativo)" : ""}</span>
              </label>
            ))}
            {!funcoes.length && <span className="text-sm text-gray-500">Nenhuma função cadastrada.</span>}
          </div>
        </fieldset>
      </div>

      <p className="mt-2 text-xs text-gray-600">
        * Nome obrigatório. CPF opcional (quando informado, deve ser válido em formato). Vínculo com usuário é opcional e é o único ponto de contato com o controle de acesso do sistema.
      </p>
      <button className={`${btn} mt-3`}>{rotuloBotao}</button>
    </form>
  );
}
