import type { ChangeEvent, FocusEvent } from "react";

// Partículas que permanecem em minúsculas quando não iniciam o nome.
// Mesma lista usada no banco (private.normalizar_nome).
const PARTICULAS = new Set([
  "de",
  "da",
  "do",
  "dos",
  "das",
  "e",
  "em",
  "no",
  "na",
  "nos",
  "nas",
  "a",
  "o",
  "os",
  "as",
  "di",
  "du",
  "del",
  "della",
  "van",
  "von",
  "y",
]);

// Capitaliza a palavra (e cada trecho após hífen/apóstrofo).
function capitalizar(palavra: string): string {
  return palavra.replace(/(^|[-'’])(\p{L})/gu, (_, separador: string, letra: string) =>
    separador + letra.toLocaleUpperCase("pt-BR"),
  );
}

/**
 * Title Case inteligente para nomes em português: a primeira letra de cada
 * palavra fica maiúscula, o restante minúsculo, e as partículas continuam
 * minúsculas quando não são a primeira palavra.
 *
 * Ex.: "maria da SILVA e souza" -> "Maria da Silva e Souza".
 */
export function tituloInteligente(nome: string): string {
  return formatarNomeProprio(nome, true);
}

/**
 * Formata o nome mantendo o padrão. Com `formatarUltima = false`, a última
 * palavra (a que está sendo digitada) é preservada como está, para não
 * atrapalhar a digitação.
 */
export function formatarNomeProprio(valor: string, formatarUltima = true): string {
  const texto = valor ?? "";
  const terminaComEspaco = /\s$/.test(texto);
  const palavras = texto.trim().split(/\s+/).filter(Boolean);
  if (!palavras.length) return "";

  const formatadas = palavras.map((palavra, indice) => {
    const ultima = indice === palavras.length - 1 && !terminaComEspaco;
    if (ultima && !formatarUltima) return palavra;
    const minuscula = palavra.toLocaleLowerCase("pt-BR");
    if (indice > 0 && PARTICULAS.has(minuscula)) return minuscula;
    return capitalizar(minuscula);
  });

  return formatadas.join(" ") + (terminaComEspaco ? " " : "");
}

// Handlers prontos para inputs de nome (a pessoa vê o padrão enquanto digita).
export function aoDigitarNome(e: ChangeEvent<HTMLInputElement>) {
  const el = e.currentTarget;
  const posicao = el.selectionStart;
  const novo = formatarNomeProprio(el.value, false);
  if (novo === el.value) return;
  el.value = novo;
  // A formatação só muda maiúsculas/minúsculas: o cursor pode ser mantido.
  if (posicao !== null && novo.length === el.value.length) {
    el.setSelectionRange(posicao, posicao);
  }
}

export function aoSairNome(e: FocusEvent<HTMLInputElement>) {
  e.currentTarget.value = formatarNomeProprio(e.currentTarget.value, true);
}
