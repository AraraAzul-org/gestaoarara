"use client";

import { useEffect } from "react";

// Desativa as sugestões do navegador (autofill/autocomplete) em todos os campos
// do sistema, inclusive nos formulários abertos depois da navegação.
const IGNORAR_TIPOS = new Set([
  "hidden",
  "checkbox",
  "radio",
  "submit",
  "button",
  "reset",
  "file",
  "range",
  "color",
  "password",
]);

function desligar(raiz: ParentNode) {
  raiz.querySelectorAll("input, textarea, select").forEach((el) => {
    if (el instanceof HTMLInputElement && IGNORAR_TIPOS.has(el.type)) return;
    el.setAttribute("autocomplete", "off");
    el.setAttribute("autocorrect", "off");
    el.setAttribute("spellcheck", "false");
  });
  raiz.querySelectorAll("form").forEach((form) => form.setAttribute("autocomplete", "off"));
}

export function SemSugestoes() {
  useEffect(() => {
    desligar(document);
    const observador = new MutationObserver((mutacoes) => {
      for (const m of mutacoes) {
        m.addedNodes.forEach((n) => {
          if (n.nodeType === 1) desligar(n as Element);
        });
      }
    });
    observador.observe(document.body, { childList: true, subtree: true });
    return () => observador.disconnect();
  }, []);
  return null;
}
