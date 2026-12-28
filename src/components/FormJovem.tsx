"use client";

import { useMemo, useState } from "react";
import { calcularJovem, RAMO_JOVEM } from "@/lib/jovem";
import { mascaraCpf } from "@/lib/assinatura";
import { aoDigitarNome, aoSairNome } from "@/lib/nome";
import { botao, IconeAdicionar } from "@/components/Botoes";

type Opcao = { id: number; rotulo: string };
type SecaoOpcao = Opcao & { idramo: number; ramo: string };
type PessoaOpcao = { id: number; nome: string };

export type ValoresJovem = {
  registro?: string | null;
  nome?: string | null;
  cpf?: string | null;
  email?: string | null;
  idusuario?: number | null;
  idsecao?: number | null;
  idpessoa?: number | null;
  idpessoa_responsavel2?: number | null;
  dataregistro?: string | null;
  datanascimento?: string | null;
  dataacolhida?: string | null;
  datapassagemlobinho?: string | null;
  datapromessalobinho?: string | null;
  deducaolobinho?: number | null;
  datapassagemescoteiro?: string | null;
  datapromessaescoteiro?: string | null;
  deducaoescoteiro?: number | null;
  datapassagemsenior?: string | null;
  datapromessasenior?: string | null;
  deducaosenior?: number | null;
  datapassagempioneiro?: string | null;
  datapromessapioneiro?: string | null;
  deducaopioneiro?: number | null;
  ativo?: boolean;
  datamedalhabonservicos?: string | null;
};

const campo = "w-full rounded border border-gray-300 p-2 text-sm";
const numero = (valor: string): number | null => (valor === "" ? null : Number(valor));
const data = (valor: string): string | null => (valor === "" ? null : valor);

function Data({ nome, rotulo, valor, obrigatoria = false }: { nome: string; rotulo: string; valor?: string | null; obrigatoria?: boolean }) {
  return (
    <label className="text-sm">{rotulo}{obrigatoria ? " *" : ""}
      <input
        name={nome}
        type="date"
        required={obrigatoria}
        defaultValue={valor?.slice(0, 10) ?? ""}
        className={`${campo} max-w-[170px]`}
      />
    </label>
  );
}

function RamoBloco({
  titulo,
  children,
}: {
  titulo: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="grid gap-3 rounded border border-gray-200 p-3 sm:grid-cols-2 [&_input[type=date]]:max-w-[170px] [&_input[type=number]]:max-w-24">
      <legend className="text-xs font-semibold uppercase tracking-wide text-gray-500">
        {titulo}
      </legend>
      {children}
    </fieldset>
  );
}

export function FormJovem(props: {
  action: (formData: FormData) => Promise<void>;
  criarUsuarioAction?: (formData: FormData) => Promise<void>;
  jovemId?: number;
  secoes: SecaoOpcao[];
  pessoas?: PessoaOpcao[];
  valores?: ValoresJovem;
  botao: string;
  /** Filtro da listagem que deve ser restaurado após salvar (ex.: nome=...&secao=...). */
  retorno?: string;
}) {
  const v = props.valores ?? {};
  const [idsecao, setIdsecao] = useState(String(v.idsecao ?? ""));
  const [idpessoa1, setIdpessoa1] = useState(String(v.idpessoa ?? ""));
  const [idpessoa2, setIdpessoa2] = useState(String(v.idpessoa_responsavel2 ?? ""));
  // Os dois vínculos são opcionais; quando preenchidos, não podem repetir a mesma pessoa.
  const erroResponsaveis = idpessoa1 !== "" && idpessoa2 !== "" && idpessoa1 === idpessoa2;
  const secaoAtual = props.secoes.find((s) => String(s.id) === idsecao);
  const idramo = secaoAtual ? String(secaoAtual.idramo) : "";
  const [cpf, setCpf] = useState(mascaraCpf(v.cpf ?? ""));
  const [datas, setDatas] = useState<Record<string, string>>({
    dataacolhida: v.dataacolhida?.slice(0, 10) ?? "",
    datapassagemlobinho: v.datapassagemlobinho?.slice(0, 10) ?? "",
    datapromessalobinho: v.datapromessalobinho?.slice(0, 10) ?? "",
    datapassagemescoteiro: v.datapassagemescoteiro?.slice(0, 10) ?? "",
    datapromessaescoteiro: v.datapromessaescoteiro?.slice(0, 10) ?? "",
    datapassagemsenior: v.datapassagemsenior?.slice(0, 10) ?? "",
    datapromessasenior: v.datapromessasenior?.slice(0, 10) ?? "",
    datapassagempioneiro: v.datapassagempioneiro?.slice(0, 10) ?? "",
    datapromessapioneiro: v.datapromessapioneiro?.slice(0, 10) ?? "",
  });
  const [deducoes, setDeducoes] = useState<Record<string, string>>({
    deducaolobinho: v.deducaolobinho === null || v.deducaolobinho === undefined ? "" : String(v.deducaolobinho),
    deducaoescoteiro: v.deducaoescoteiro === null || v.deducaoescoteiro === undefined ? "" : String(v.deducaoescoteiro),
    deducaosenior: v.deducaosenior === null || v.deducaosenior === undefined ? "" : String(v.deducaosenior),
    deducaopioneiro: v.deducaopioneiro === null || v.deducaopioneiro === undefined ? "" : String(v.deducaopioneiro),
  });

  const calculo = useMemo(
    () =>
      calcularJovem({
        dataacolhida: data(datas.dataacolhida),
        datapassagemlobinho: data(datas.datapassagemlobinho),
        datapromessalobinho: data(datas.datapromessalobinho),
        deducaolobinho: numero(deducoes.deducaolobinho),
        datapassagemescoteiro: data(datas.datapassagemescoteiro),
        datapromessaescoteiro: data(datas.datapromessaescoteiro),
        deducaoescoteiro: numero(deducoes.deducaoescoteiro),
        datapassagemsenior: data(datas.datapassagemsenior),
        datapromessasenior: data(datas.datapromessasenior),
        deducaosenior: numero(deducoes.deducaosenior),
        datapassagempioneiro: data(datas.datapassagempioneiro),
        datapromessapioneiro: data(datas.datapromessapioneiro),
        deducaopioneiro: numero(deducoes.deducaopioneiro),
        idramo: idramo ? Number(idramo) : null,
      }),
    [datas, deducoes, idramo],
  );

  const ramoAtual = secaoAtual?.ramo
    ? Object.entries(RAMO_JOVEM).find(([, id]) => id === secaoAtual.idramo)?.[0]
    : undefined;
  const somaRamos = (Object.keys(calculo.anosPorRamo) as Array<keyof typeof calculo.anosPorRamo>)
    .map((r) => `${r[0].toUpperCase()}${r.slice(1)}: ${calculo.anosPorRamo[r] ?? "—"}`)
    .join(" · ");

  return (
    <>
    <form
      action={props.action}
      onSubmit={(e) => {
        if (erroResponsaveis) e.preventDefault();
      }}
      className="mt-4 grid gap-3 rounded border border-gray-200 border-l-4 border-l-amarelo bg-white p-4 sm:grid-cols-2"
    >
      {props.retorno ? <input type="hidden" name="retorno" value={props.retorno} /> : null}
      <div className="grid gap-3 sm:col-span-2 sm:grid-cols-3">
        <label className="text-sm">Registro *
          <input
            name="registro"
            required
            maxLength={20}
            autoComplete="off"
            defaultValue={v.registro ?? ""}
            className={`${campo} max-w-40`}
          />
        </label>
        <label className="text-sm">Nome *
          <input name="nome" required defaultValue={v.nome ?? ""} className={campo} onChange={aoDigitarNome} onBlur={aoSairNome} />
        </label>
        <label className="text-sm">CPF
          <input
            name="cpf"
            value={cpf}
            onChange={(e) => setCpf(mascaraCpf(e.target.value))}
            placeholder="000.000.000-00"
            className={`${campo} max-w-44`}
          />
        </label>
        <label className="text-sm">E-mail (para acesso ao sistema)
          <input
            name="email"
            type="email"
            defaultValue={v.email ?? ""}
            placeholder="nome@exemplo.com"
            className={campo}
          />
        </label>
        <label className="text-sm">Seção *
          <select
            name="idsecao"
            required
            value={idsecao}
            onChange={(e) => setIdsecao(e.target.value)}
            className={campo}
          >
            <option value="" disabled>Selecione</option>
            {props.secoes.map((o) => (
              <option key={o.id} value={o.id}>{o.rotulo}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">Ramo (definido pela seção)
          <input
            value={secaoAtual?.ramo ?? ""}
            readOnly
            tabIndex={-1}
            aria-readonly="true"
            placeholder="—"
            maxLength={30}
            className={`${campo} max-w-[30ch] cursor-default bg-gray-50 text-gray-700`}
          />
        </label>
        <label className="text-sm">Primeiro responsável (opcional)
          <select
            name="idpessoa"
            value={idpessoa1}
            onChange={(e) => setIdpessoa1(e.target.value)}
            className={campo}
          >
            <option value="">Sem vínculo</option>
            {(props.pessoas ?? []).map((p) => (
              <option key={p.id} value={p.id}>{p.nome}</option>
            ))}
          </select>
          <span className="block text-xs text-gray-500">Usado no vínculo do Paxtu e nos acessos de Responsável.</span>
        </label>
        <label className="text-sm">Segundo responsável (opcional)
          <select
            name="idpessoa_responsavel2"
            value={idpessoa2}
            onChange={(e) => setIdpessoa2(e.target.value)}
            className={campo}
          >
            <option value="">Sem vínculo</option>
            {(props.pessoas ?? []).map((p) => (
              <option key={p.id} value={p.id}>{p.nome}</option>
            ))}
          </select>
          <span className="block text-xs text-gray-500">Também é opcional. Não pode ser igual ao primeiro.</span>
        </label>
        <Data nome="dataregistro" rotulo="Data de registro" valor={v.dataregistro} />
        <Data nome="datanascimento" rotulo="Data de nascimento" valor={v.datanascimento} obrigatoria />
        <label className="text-sm">Data da medalha Bons Serviços
          <input
            name="datamedalhabonservicos"
            type="date"
            defaultValue={v.datamedalhabonservicos?.slice(0, 10) ?? ""}
            className={`${campo} max-w-[170px]`}
          />
        </label>
        {erroResponsaveis && (
          <p className="rounded bg-red-50 p-2 text-sm text-red-700 sm:col-span-3">
            O segundo responsável deve ser diferente do primeiro.
          </p>
        )}
      </div>

      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input name="ativo" type="checkbox" defaultChecked={v.ativo ?? true} />
        Ativo (ao desmarcar, o sistema registra a data e quem inativou)
      </label>

      <div className="grid gap-3 sm:col-span-2 lg:grid-cols-2">
      <RamoBloco titulo="Filhotes">
        <label className="text-sm">Data de acolhida
          <input
            name="dataacolhida"
            type="date"
            value={datas.dataacolhida}
            onChange={(e) => setDatas({ ...datas, dataacolhida: e.target.value })}
            className={campo}
          />
        </label>
        <p className="text-xs text-gray-500 sm:col-span-2">
          Filhotes não tem promessa nem dedução: vale a data de acolhida.
        </p>
      </RamoBloco>

      <RamoBloco titulo="Lobinho">
        <label className="text-sm">Data de passagem
          <input
            name="datapassagemlobinho"
            type="date"
            value={datas.datapassagemlobinho}
            onChange={(e) => setDatas({ ...datas, datapassagemlobinho: e.target.value })}
            className={campo}
          />
        </label>
        <label className="text-sm">Data da promessa
          <input
            name="datapromessalobinho"
            type="date"
            value={datas.datapromessalobinho}
            onChange={(e) => setDatas({ ...datas, datapromessalobinho: e.target.value })}
            className={campo}
          />
        </label>
        <label className="text-sm">Dedução (anos)
          <input
            name="deducaolobinho"
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            placeholder="0"
            value={deducoes.deducaolobinho}
            onChange={(e) => setDeducoes({ ...deducoes, deducaolobinho: e.target.value })}
            className={campo}
          />
        </label>
      </RamoBloco>

      <RamoBloco titulo="Escoteiro">
        <label className="text-sm">Data de passagem
          <input
            name="datapassagemescoteiro"
            type="date"
            value={datas.datapassagemescoteiro}
            onChange={(e) => setDatas({ ...datas, datapassagemescoteiro: e.target.value })}
            className={campo}
          />
        </label>
        <label className="text-sm">Data da promessa
          <input
            name="datapromessaescoteiro"
            type="date"
            value={datas.datapromessaescoteiro}
            onChange={(e) => setDatas({ ...datas, datapromessaescoteiro: e.target.value })}
            className={campo}
          />
        </label>
        <label className="text-sm">Dedução (anos)
          <input
            name="deducaoescoteiro"
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            placeholder="0"
            value={deducoes.deducaoescoteiro}
            onChange={(e) => setDeducoes({ ...deducoes, deducaoescoteiro: e.target.value })}
            className={campo}
          />
        </label>
      </RamoBloco>

      <RamoBloco titulo="Sênior">
        <label className="text-sm">Data de passagem
          <input
            name="datapassagemsenior"
            type="date"
            value={datas.datapassagemsenior}
            onChange={(e) => setDatas({ ...datas, datapassagemsenior: e.target.value })}
            className={campo}
          />
        </label>
        <label className="text-sm">Data da promessa
          <input
            name="datapromessasenior"
            type="date"
            value={datas.datapromessasenior}
            onChange={(e) => setDatas({ ...datas, datapromessasenior: e.target.value })}
            className={campo}
          />
        </label>
        <label className="text-sm">Dedução (anos)
          <input
            name="deducaosenior"
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            placeholder="0"
            value={deducoes.deducaosenior}
            onChange={(e) => setDeducoes({ ...deducoes, deducaosenior: e.target.value })}
            className={campo}
          />
        </label>
      </RamoBloco>

      <RamoBloco titulo="Pioneiro">
        <label className="text-sm">Data de passagem
          <input
            name="datapassagempioneiro"
            type="date"
            value={datas.datapassagempioneiro}
            onChange={(e) => setDatas({ ...datas, datapassagempioneiro: e.target.value })}
            className={campo}
          />
        </label>
        <label className="text-sm">Data da promessa
          <input
            name="datapromessapioneiro"
            type="date"
            value={datas.datapromessapioneiro}
            onChange={(e) => setDatas({ ...datas, datapromessapioneiro: e.target.value })}
            className={campo}
          />
        </label>
        <label className="text-sm">Dedução (anos)
          <input
            name="deducaopioneiro"
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            placeholder="0"
            value={deducoes.deducaopioneiro}
            onChange={(e) => setDeducoes({ ...deducoes, deducaopioneiro: e.target.value })}
            className={campo}
          />
        </label>
      </RamoBloco>
      </div>

      <div className="grid gap-3 sm:col-span-2 sm:grid-cols-3">
        <label className="text-sm">Anos de promessa (prévia)
          <input
            value={calculo.anosPromessa === null ? "" : String(calculo.anosPromessa)}
            readOnly
            tabIndex={-1}
            aria-readonly="true"
            placeholder="—"
            className={`${campo} cursor-default bg-gray-50 text-gray-700`}
          />
        </label>
        <label className="text-sm">Anos no ramo ({ramoAtual ?? "—"}) (prévia)
          <input
            value={calculo.anosNoRamo === null ? "" : String(calculo.anosNoRamo)}
            readOnly
            tabIndex={-1}
            aria-readonly="true"
            placeholder="—"
            className={`${campo} cursor-default bg-gray-50 text-gray-700`}
          />
        </label>
        <div className="text-xs text-gray-500">
          <span className="block font-medium text-gray-600">Anos por ramo</span>
          {somaRamos}
          <span className="mt-1 block">
            Cálculo até o fim do mês; dedução total de {calculo.deducaoTotal}{" "}
            {calculo.deducaoTotal === 1 ? "ano" : "anos"}.
          </span>
        </div>
      </div>

      <button className={`${botao} sm:col-span-2`}>
        {props.botao}
      </button>
    </form>

      {props.jovemId && props.criarUsuarioAction ? (
        <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50/40 p-4">
          <h3 className="text-sm font-semibold text-azul">Acesso ao sistema (usuário)</h3>
          {v.idusuario ? (
            <p className="mt-2 text-sm text-gray-700">
              Usuário vinculado (id: {v.idusuario}).
            </p>
          ) : (
            <form action={props.criarUsuarioAction} className="mt-2 flex flex-wrap items-end gap-3">
              <input type="hidden" name="idjovem" value={props.jovemId} />
              <p className="text-sm text-gray-700">
                Sem usuário vinculado. A senha provisória padrão será <strong>arara12345</strong> (troca obrigatória no primeiro acesso).
              </p>
              <button className={botao} type="submit">
                <IconeAdicionar />
                Criar usuário
              </button>
            </form>
          )}
          <p className="mt-2 text-xs text-gray-500">A liberação de menus continua no cadastro de Usuários.</p>
        </div>
      ) : null}
    </>
  );
}
