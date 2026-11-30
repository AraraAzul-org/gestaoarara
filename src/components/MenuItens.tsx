"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ITENS_MENU, itensMenuOrdenados, type ItemMenu } from "@/lib/menu";

// Grupos recolhíveis exibidos no topo, na ordem pedida pelo usuário.
const GRUPOS_TOPO = ["Avaliação", "Log"] as const;
const IDS_GRUPO: Record<string, string> = {
  Avaliação: "avaliacao",
  Log: "log",
  Cadastros: "cadastros",
};

export function MenuItens({ acessos }: { acessos: string[] }) {
  const caminho = usePathname();
  // A cor do texto é definida por estado. Se `text-white` ficasse na base, a
  // ordem das utilidades do Tailwind poderia sobrepor o `text-azul` do item
  // ativo e deixar o fundo e a letra brancos.
  const base = "whitespace-nowrap rounded px-3 py-2 text-sm";
  const liberados = itensMenuOrdenados(
    ITENS_MENU.filter((item) => acessos.includes(item.chave) && !item.ocultoNoMenu),
  );

  // Quando duas rotas se sobrepõem (ex.: /lencos e /lencos/cadastro), só a
  // mais específica deve aparecer como selecionada.
  const ativo = (item: ItemMenu) => {
    if (item.href === "/") return caminho === "/";
    const correspondentes = liberados.filter(
      (outro) =>
        outro.href !== "/" &&
        (caminho === outro.href || caminho.startsWith(`${outro.href}/`)),
    );
    if (!correspondentes.length) return false;
    const maisEspecifico = correspondentes.reduce((melhor, atual) =>
      atual.href.length > melhor.href.length ? atual : melhor,
    );
    return maisEspecifico.chave === item.chave;
  };

  const ligacao = (item: ItemMenu, extra = "") => (
    <Link
      key={item.chave}
      href={item.href}
      aria-current={ativo(item) ? "page" : undefined}
      className={`${base} ${extra} ${ativo(item) ? "bg-white font-semibold text-azul" : "text-white hover:bg-white/15"}`}
    >
      {item.rotulo}
    </Link>
  );

  const itensDoGrupo = (grupo: string) => liberados.filter((item) => item.grupo === grupo);
  const dentroDoGrupo = (itens: ItemMenu[]) =>
    itens.some(
      (item) =>
        item.href !== "/" &&
        (caminho === item.href || caminho.startsWith(`${item.href}/`)),
    );

  // Cada grupo nasce fechado e abre sozinho quando a pessoa está em uma de
  // suas rotas. Clicar no título abre e fecha apenas aquele grupo.
  const [escolha, setEscolha] = useState<Record<string, boolean>>({});
  const aberto = (grupo: string, itens: ItemMenu[]) => escolha[grupo] ?? dentroDoGrupo(itens);
  const alternar = (grupo: string, itens: ItemMenu[]) =>
    setEscolha((atual) => ({ ...atual, [grupo]: !aberto(grupo, itens) }));

  const blocoGrupo = (grupo: string) => {
    const itens = itensDoGrupo(grupo);
    if (!itens.length) return null;
    const grupoAberto = aberto(grupo, itens);
    const id = `menu-${IDS_GRUPO[grupo] ?? grupo.toLowerCase()}`;
    return (
      <div
        key={grupo}
        className="flex items-center gap-1 md:flex-col md:items-stretch md:gap-0.5"
      >
        <button
          type="button"
          onClick={() => alternar(grupo, itens)}
          aria-expanded={grupoAberto}
          aria-controls={id}
          className={`${base} flex shrink-0 items-center gap-1.5 text-white hover:bg-white/15 ${
            dentroDoGrupo(itens) ? "font-semibold" : ""
          }`}
        >
          <span
            aria-hidden="true"
            className={`text-[10px] transition-transform ${grupoAberto ? "rotate-90" : ""}`}
          >
            ▶
          </span>
          {grupo}
        </button>
        {grupoAberto && (
          <div id={id} className="flex gap-1 md:flex-col md:gap-0.5">
            {itens.map((item) => ligacao(item, "md:pl-5"))}
          </div>
        )}
      </div>
    );
  };

  const gruposTopo = GRUPOS_TOPO.filter((grupo) => itensDoGrupo(grupo).length > 0);
  const cadastros = itensDoGrupo("Cadastros");

  // Depois dos grupos do topo, os demais itens e o bloco "Cadastros" seguem
  // em ordem alfabética, com Dashboard fixado em primeiro lugar.
  type Entrada = { tipo: "item"; item: ItemMenu } | { tipo: "cadastros" };
  const entradas: Entrada[] = [
    ...liberados
      .filter(
        (item) =>
          !(GRUPOS_TOPO as readonly string[]).includes(item.grupo) &&
          item.grupo !== "Cadastros",
      )
      .map((item): Entrada => ({ tipo: "item", item })),
    ...(cadastros.length ? ([{ tipo: "cadastros" }] as Entrada[]) : []),
  ].sort((a, b) => {
    if (a.tipo === "item" && a.item.chave === "inicio") return -1;
    if (b.tipo === "item" && b.item.chave === "inicio") return 1;
    const rotuloA = a.tipo === "cadastros" ? "Cadastros" : a.item.rotulo;
    const rotuloB = b.tipo === "cadastros" ? "Cadastros" : b.item.rotulo;
    return rotuloA.localeCompare(rotuloB, "pt-BR", { sensitivity: "base" });
  });

  return (
    <nav className="flex gap-1 overflow-x-auto border-b border-azul-escuro bg-azul p-2 md:w-60 md:shrink-0 md:flex-col md:overflow-visible md:border-b-0 md:border-r md:p-3">
      <div className="flex gap-1 md:mt-2 md:flex-col md:gap-0.5">
        {gruposTopo.map((grupo) => blocoGrupo(grupo))}
        {entradas.map((entrada) =>
          entrada.tipo === "cadastros" ? blocoGrupo("Cadastros") : ligacao(entrada.item),
        )}
      </div>
      {!liberados.length && (
        <span className="px-3 py-2 text-sm text-white/80">Nenhum menu liberado.</span>
      )}
    </nav>
  );
}
