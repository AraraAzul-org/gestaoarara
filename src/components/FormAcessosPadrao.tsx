"use client";

import { useState } from "react";
import { ITENS_MENU, MENU_GRUPOS, itensMenuOrdenados } from "@/lib/menu";
import { botao, IconeSalvar } from "@/components/Botoes";
import { salvarAcessoPadrao } from "@/app/acessos-padrao/actions";

type Perfil = "jovem" | "responsavel" | "funcao";

type Props = {
  cargos: { id: number; descricao: string }[];
  jovem: string[];
  responsavel: string[];
  funcoes: Record<number, string[]>;
  perfilInicial?: Perfil;
  idcargoInicial?: number;
};

export function FormAcessosPadrao({
  cargos,
  jovem,
  responsavel,
  funcoes,
  perfilInicial = "jovem",
  idcargoInicial,
}: Props) {
  const [perfil, setPerfil] = useState<Perfil>(perfilInicial);
  const [idcargo, setIdcargo] = useState<number>(
    idcargoInicial && cargos.some((c) => c.id === idcargoInicial) ? idcargoInicial : (cargos[0]?.id ?? 0),
  );
  const [selecao, setSelecao] = useState<Record<string, string[]>>({
    jovem,
    responsavel,
    ...Object.fromEntries(cargos.map((c) => [`funcao:${c.id}`, funcoes[c.id] ?? []])),
  });

  const chaveAtual = perfil === "funcao" ? `funcao:${idcargo}` : perfil;
  const marcados = selecao[chaveAtual] ?? [];
  const campo = "w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:border-azul focus:outline-none";

  function sincronizarUrl(novoPerfil: Perfil, novoIdcargo: number) {
    const params = new URLSearchParams(window.location.search);
    params.delete("ok");
    params.delete("erro");
    params.set("perfil", novoPerfil);
    if (novoPerfil === "funcao" && novoIdcargo > 0) params.set("idcargo", String(novoIdcargo));
    else params.delete("idcargo");
    window.history.replaceState(null, "", `/acessos-padrao?${params.toString()}`);
  }

  function trocarPerfil(novo: Perfil) {
    setPerfil(novo);
    sincronizarUrl(novo, idcargo);
  }

  function trocarFuncao(id: number) {
    setIdcargo(id);
    sincronizarUrl("funcao", id);
  }

  function marcar(chave: string, checked: boolean) {
    const atual = new Set(selecao[chaveAtual] ?? []);
    if (checked) atual.add(chave);
    else atual.delete(chave);
    setSelecao({ ...selecao, [chaveAtual]: [...atual] });
  }

  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-2">
        {([
          ["jovem", "Jovem"],
          ["responsavel", "Responsável"],
          ["funcao", "Voluntário (por função)"],
        ] as [Perfil, string][]).map(([valor, rotulo]) => (
          <button
            key={valor}
            type="button"
            onClick={() => trocarPerfil(valor)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${
              perfil === valor
                ? "bg-azul text-white shadow-sm"
                : "border border-gray-300 bg-white text-azul hover:bg-azul/5"
            }`}
          >
            {rotulo}
          </button>
        ))}
      </div>

      {perfil === "funcao" && (
        <label className="mt-4 block max-w-md text-sm text-gray-700">
          Função
          <select
            value={idcargo}
            onChange={(e) => trocarFuncao(Number(e.target.value))}
            className={`${campo} mt-1`}
          >
            {cargos.map((c) => (
              <option key={c.id} value={c.id}>
                {c.descricao}
              </option>
            ))}
          </select>
        </label>
      )}

      <form
        action={salvarAcessoPadrao}
        className="mt-4 rounded-lg border border-gray-200 border-l-4 border-l-amarelo bg-white p-4 shadow-sm"
      >
        <input type="hidden" name="perfil" value={perfil} />
        {perfil === "funcao" && <input type="hidden" name="idcargo" value={idcargo} />}

        {MENU_GRUPOS.map((grupo) => {
          // Acesso padrão espelha o menu: itens ocultos no menu não aparecem aqui.
          const itens = itensMenuOrdenados(
            ITENS_MENU.filter((item) => item.grupo === grupo && !item.ocultoNoMenu),
          );
          if (!itens.length) return null;
          return (
            <fieldset
              key={grupo}
              className="mt-4 border-t border-gray-100 pt-4 first:mt-0 first:border-0 first:pt-0"
            >
              <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-azul">
                {grupo}
              </legend>
              <div className="mt-1 grid gap-1 sm:grid-cols-2">
                {itens.map((item) => (
                  <label
                    key={item.chave}
                    className="flex items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-azul/5"
                  >
                    <input
                      type="checkbox"
                      name="acessos"
                      value={item.chave}
                      checked={marcados.includes(item.chave)}
                      onChange={(e) => marcar(item.chave, e.target.checked)}
                      className="size-4 rounded border-gray-300 accent-azul"
                    />
                    <span>{item.rotulo}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          );
        })}

        <div className="mt-5">
          <button className={botao} type="submit">
            <IconeSalvar />
            Salvar padrão
          </button>
        </div>
      </form>
    </div>
  );
}
