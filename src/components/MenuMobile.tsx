"use client";

import { createContext, useContext, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { GRUPOS_RECOLHEIS, IDS_GRUPO, type ItemMenu } from "@/lib/menu";

type ContextoMenuMobile = {
  aberto: boolean;
  alternar: () => void;
  fechar: () => void;
};

const Contexto = createContext<ContextoMenuMobile | null>(null);

export function MenuMobileProvider({ children }: { children: React.ReactNode }) {
  const [aberto, setAberto] = useState(false);
  return (
    <Contexto.Provider
      value={{
        aberto,
        alternar: () => setAberto((atual) => !atual),
        fechar: () => setAberto(false),
      }}
    >
      {children}
    </Contexto.Provider>
  );
}

function useMenuMobile() {
  const contexto = useContext(Contexto);
  if (!contexto) throw new Error("MenuMobileProvider não encontrado.");
  return contexto;
}

/** Botão de três linhas, exibido no canto superior esquerdo apenas no celular. */
export function BotaoMenuMobile() {
  const { aberto, alternar } = useMenuMobile();
  return (
    <button
      type="button"
      onClick={alternar}
      aria-label={aberto ? "Fechar menu" : "Abrir menu"}
      aria-expanded={aberto}
      aria-controls="menu-mobile-folha"
      className="flex h-9 w-9 shrink-0 flex-col items-center justify-center gap-[4px] rounded-lg border border-white/30 bg-white/10 md:hidden"
    >
      <span aria-hidden="true" className="block h-[2px] w-[18px] rounded bg-white" />
      <span aria-hidden="true" className="block h-[2px] w-[18px] rounded bg-white" />
      <span aria-hidden="true" className="block h-[2px] w-[18px] rounded bg-white" />
    </button>
  );
}

type Props = {
  liberados: ItemMenu[];
  dashboard: ItemMenu | undefined;
  grupos: string[];
  itensSoltos: ItemMenu[];
  ativo: (item: ItemMenu) => boolean;
  abertoGrupo: (grupo: string, itens: ItemMenu[]) => boolean;
  alternarGrupo: (grupo: string, itens: ItemMenu[]) => void;
};

type ConfigAtalho = {
  rotulo: string;
  icone: string;
  chaves: string[];
  grupo?: string;
  imagem?: string;
  neutro?: boolean;
  classeIcone?: string;
};

const ATALHOS: ConfigAtalho[] = [
  { rotulo: "Início", icone: "⌂", chaves: ["inicio"] },
  {
    rotulo: "Loja",
    icone: "▣",
    chaves: ["loja_pedidos", "loja_consulta", "loja_produtos"],
    grupo: "Loja",
  },
  {
    rotulo: "Avaliação",
    icone: "✓",
    chaves: ["minhas-avaliacoes", "avaliacoes"],
    grupo: "Avaliação",
  },
  {
    rotulo: "Campanha",
    icone: "R$",
    chaves: ["campanhas", "campanha"],
    grupo: "Campanha",
    neutro: true,
    classeIcone: "text-[13px] font-semibold",
  },
  {
    rotulo: "Promessas",
    icone: "",
    imagem: "/icone-promessas.png",
    chaves: ["promessas"],
  },
];

const itemBase = "whitespace-nowrap rounded-lg px-3 py-2 text-sm";

export function MenuMobile({
  liberados,
  dashboard,
  grupos,
  itensSoltos,
  ativo,
  abertoGrupo,
  alternarGrupo,
}: Props) {
  const { aberto, fechar } = useMenuMobile();

  const itemDoAtalho = (atalho: ConfigAtalho) => {
    for (const chave of atalho.chaves) {
      const encontrado = liberados.find((item) => item.chave === chave);
      if (encontrado) return encontrado;
    }
    return atalho.grupo
      ? liberados.find((item) => item.grupo === atalho.grupo)
      : undefined;
  };

  const atalhos = ATALHOS.map((atalho) => ({ atalho, item: itemDoAtalho(atalho) })).filter(
    (entrada): entrada is { atalho: ConfigAtalho; item: ItemMenu } => Boolean(entrada.item),
  );

  const ativoAtalho = (atalho: ConfigAtalho, item: ItemMenu) =>
    atalho.grupo
      ? liberados.some((outro) => outro.grupo === atalho.grupo && ativo(outro))
      : ativo(item);

  const linkFolha = (item: ItemMenu, extra = "") => (
    <Link
      key={`movel-${item.chave}`}
      href={item.href}
      onClick={fechar}
      aria-current={ativo(item) ? "page" : undefined}
      className={`${itemBase} block ${
        ativo(item) ? "bg-white font-semibold text-azul" : "text-white hover:bg-white/15"
      } ${extra}`}
    >
      {item.rotulo}
    </Link>
  );

  const blocoFolha = (grupo: string) => {
    const itens = liberados.filter((item) => item.grupo === grupo);
    if (!itens.length) return null;
    const aberto = abertoGrupo(grupo, itens);
    const id = `menu-mobile-${IDS_GRUPO[grupo] ?? grupo.toLowerCase()}`;
    return (
      <div key={`movel-${grupo}`}>
        <button
          type="button"
          onClick={() => alternarGrupo(grupo, itens)}
          aria-expanded={aberto}
          aria-controls={id}
          className={`${itemBase} flex w-full items-center gap-2 text-white hover:bg-white/15 ${
            itens.some(ativo) ? "font-semibold" : ""
          }`}
        >
          <span
            aria-hidden="true"
            className={`text-[10px] transition-transform ${aberto ? "rotate-90" : ""}`}
          >
            ▶
          </span>
          {grupo}
        </button>
        {aberto && (
          <div id={id} className="ml-3 mt-0.5 space-y-0.5">
            {itens.map((item) => linkFolha(item))}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {aberto && (
        <>
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={fechar}
            className="fixed inset-0 z-40 bg-black/40 md:hidden"
          />
          <div
            id="menu-mobile-folha"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="fixed inset-x-0 bottom-0 z-50 max-h-[78vh] overflow-y-auto rounded-t-2xl bg-azul shadow-2xl md:hidden"
          >
            <div aria-hidden="true" className="mx-auto mt-3 h-1 w-10 rounded-full bg-white/40" />
            <div className="sticky top-0 flex items-center justify-between border-b border-white/15 bg-azul px-4 py-3">
              <span className="font-semibold text-white">Menu</span>
              <button
                type="button"
                onClick={fechar}
                aria-label="Fechar menu"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/30 bg-white/10 text-white"
              >
                ✕
              </button>
            </div>
            <nav className="space-y-0.5 px-3 pb-8 pt-2" aria-label="Menu completo">
              {dashboard && linkFolha(dashboard)}
              <div className="my-2 h-px bg-white/15" />
              {grupos
                .filter((grupo) => (GRUPOS_RECOLHEIS as readonly string[]).includes(grupo))
                .map((grupo) => blocoFolha(grupo))}
              <div className="my-2 h-px bg-white/15" />
              <div className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wider text-white/60">
                Geral
              </div>
              {itensSoltos.map((item) => linkFolha(item))}
              {!liberados.length && (
                <span className="block px-3 py-2 text-sm text-white/80">Nenhum menu liberado.</span>
              )}
            </nav>
          </div>
        </>
      )}

      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 z-30 flex h-16 border-t border-gray-200 bg-white shadow-[0_-2px_8px_rgba(0,0,0,0.05)] md:hidden"
      >
        {atalhos.map(({ atalho, item }) => {
          const atual = ativoAtalho(atalho, item);
          return (
            <Link
              key={`atalho-${item.chave}`}
              href={item.href}
              onClick={fechar}
              aria-current={atual ? "page" : undefined}
              className={`flex flex-1 flex-col items-center justify-center gap-1 px-1 text-center text-[10px] font-semibold leading-tight ${
                atual ? "text-azul" : "text-gray-600"
              }`}
            >
              <span
                aria-hidden="true"
                className={`flex h-7 min-w-9 items-center justify-center rounded-lg px-2 text-lg leading-none ${
                  atual ? "bg-azul/10" : ""
                } ${atalho.neutro ? "text-gray-600" : ""}`}
              >
                {atalho.imagem ? (
                  <Image
                    src={atalho.imagem}
                    alt=""
                    width={24}
                    height={24}
                    className="object-contain"
                  />
                ) : (
                  <span className={atalho.classeIcone}>{atalho.icone}</span>
                )}
              </span>
              <span>{atalho.rotulo}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
