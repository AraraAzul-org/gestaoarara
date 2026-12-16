"use client";

import { useState } from "react";
import type { PessoaSugestao } from "@/lib/campanhas";
import { semAcento } from "@/lib/texto";

const campo =
  "w-full rounded border border-gray-300 px-2.5 py-1.5 text-sm focus:border-azul focus:outline-none focus:ring-2 focus:ring-azul/20";
const rotulo =
  "flex flex-col gap-1 text-[11px] font-semibold uppercase tracking-wide text-gray-600";
const btn = "rounded bg-azul px-3 py-1.5 text-sm font-medium text-white hover:bg-azul-escuro";

export function FormEntregaAvulsa({
  action,
  idcampanha,
  pessoas,
  hoje,
}: {
  action: (formData: FormData) => Promise<void>;
  idcampanha: number;
  pessoas: PessoaSugestao[];
  hoje: string;
}) {
  const [texto, setTexto] = useState("");
  const [idpessoa, setIdpessoa] = useState(0);
  const [tipo, setTipo] = useState("");
  const [quantidade, setQuantidade] = useState("1");
  const listaId = `pessoas-entrega-avulsa-${idcampanha}`;

  function resolver(valor: string) {
    const alvo = semAcento(valor.trim());
    const encontrada = pessoas.find(
      (p) => semAcento(`${p.nome} (${p.tipo})`) === alvo,
    );
    if (!encontrada) {
      setIdpessoa(0);
      setTipo("");
      return;
    }
    setIdpessoa(encontrada.id);
    setTipo(encontrada.tipo);
  }

  return (
    <form action={action} className="mt-2 grid gap-3 rounded-lg border border-gray-200 bg-gray-50/60 p-3">
      <input type="hidden" name="idcampanha" value={idcampanha} />
      <p className="text-xs text-gray-600">
        Informe a quantidade de ingressos entregues, a pessoa responsável e a data.
      </p>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className={rotulo}>
          Quantidade entregue *
          <input
            name="quantrifas"
            type="number"
            min={1}
            required
            value={quantidade}
            onChange={(e) => setQuantidade(e.target.value)}
            placeholder="Ex.: 10"
            className={`${campo} text-right tabular-nums`}
          />
        </label>
        <label className={rotulo}>
          Associado / jovem *
          <input
            list={listaId}
            name="pessoa"
            required
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onBlur={(e) => resolver(e.target.value)}
            placeholder="Digite ou selecione o nome"
            className={campo}
          />
          <datalist id={listaId}>
            {pessoas.map((p) => (
              <option key={p.id} value={`${p.nome} (${p.tipo})`}>
                {p.nome} ({p.tipo})
              </option>
            ))}
          </datalist>
          <input type="hidden" name="idpessoa" value={idpessoa} />
          <input type="hidden" name="tipo" value={tipo} />
        </label>
        <label className={rotulo}>
          Data da entrega *
          <input
            name="dataretirada"
            type="date"
            required
            defaultValue={hoje}
            className={`${campo} max-w-[150px]`}
          />
        </label>
      </div>
      <label className={rotulo}>
        Terceiro / observação
        <input
          name="descricao"
          placeholder="Ex.: entrega para venda na reunião"
          className={campo}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={btn}>
          Confirmar entrega
        </button>
      </div>
    </form>
  );
}
