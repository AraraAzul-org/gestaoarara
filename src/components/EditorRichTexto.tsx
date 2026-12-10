"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { PLACEHOLDERS_TEMPLATE } from "@/lib/assinatura-templates";

type OpcaoAssinatura = { numero: number; rotulo: string };

const btn =
  "rounded border border-gray-300 bg-white px-2 py-1 text-xs text-gray-700 hover:bg-gray-50";

function cmd(command: string, value?: string) {
  document.execCommand(command, false, value);
}

export function EditorRichTexto({
  name,
  defaultValue,
  placeholder,
  minHeightClass = "min-h-[320px]",
  showPlaceholders = true,
  extraPlaceholders = [],
  onTextoChange,
  opcoesAssinatura,
  totalSignatarios,
}: {
  name: string;
  defaultValue?: string;
  placeholder?: string;
  minHeightClass?: string;
  showPlaceholders?: boolean;
  extraPlaceholders?: string[];
  /** Chamado a cada alteração com o HTML atual do editor. */
  onTextoChange?: (html: string) => void;
  /** Signatários que ainda NÃO têm local indicado (para o menu de inserção). */
  opcoesAssinatura?: OpcaoAssinatura[];
  /** Total de signatários do template (para validar a inserção). */
  totalSignatarios?: number;
}) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const hiddenRef = useRef<HTMLInputElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [menuAssinatura, setMenuAssinatura] = useState(false);

  function sync() {
    if (hiddenRef.current && editorRef.current) {
      const html = editorRef.current.innerHTML;
      // Trata conteúdo "vazio" do contentEditable.
      const vazio =
        html === "<br>" ||
        html === "<div><br></div>" ||
        html === "<p><br></p>" ||
        html.trim() === "";
      hiddenRef.current.value = vazio ? "" : html;
      onTextoChange?.(hiddenRef.current.value);
    }
  }

  useEffect(() => {
    if (editorRef.current) {
      const v = defaultValue ?? "";
      // Se vier texto puro (sem tag), preserva quebras de linha.
      const pareceHtml = /<\/?[a-z][\s\S]*>/i.test(v);
      editorRef.current.innerHTML = pareceHtml
        ? v
        : v
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/\n/g, "<br>");
      sync();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Garante sincronização no submit (caso o blur não tenha ocorrido).
  useEffect(() => {
    const input = hiddenRef.current;
    const form = input?.closest("form");
    if (!form) return;
    const onSubmit = () => sync();
    form.addEventListener("submit", onSubmit);
    return () => form.removeEventListener("submit", onSubmit);
  });

  function inserirPlaceholder(token: string) {
    editorRef.current?.focus();
    document.execCommand("insertText", false, token);
    sync();
  }

  function inserirImagemPorUrl() {
    const url = window.prompt("Cole a URL da imagem (https://...):");
    if (!url) return;
    editorRef.current?.focus();
    cmd("insertImage", url);
    sync();
  }

  function onArquivoImagem(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      window.alert("Selecione um arquivo de imagem.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const src = String(reader.result ?? "");
      if (!src) return;
      editorRef.current?.focus();
      cmd("insertImage", src);
      sync();
    };
    reader.readAsDataURL(file);
  }

  // Fecha o menu de local de assinatura ao clicar fora dele.
  useEffect(() => {
    if (!menuAssinatura) return;
    function aoClicarFora(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuAssinatura(false);
      }
    }
    document.addEventListener("mousedown", aoClicarFora);
    return () => document.removeEventListener("mousedown", aoClicarFora);
  }, [menuAssinatura]);

  // Abre o menu com os signatários que ainda não têm local indicado.
  // Não insere nada automaticamente: o usuário escolhe qual signatário.
  function abrirMenuAssinatura() {
    const total = totalSignatarios ?? 0;
    if (total <= 0) {
      window.alert("Adicione os signatários do template antes de indicar o local de assinatura.");
      return;
    }
    const ops = opcoesAssinatura ?? [];
    if (!ops.length) {
      window.alert(
        `Todos os locais de assinatura já foram indicados para os ${total} signatário(s) deste documento.`,
      );
      return;
    }
    setMenuAssinatura((v) => !v);
  }

  // Insere o marcador do signatário escolhido (sem campo de texto e sem linha:
  // a assinatura eletrônica substituirá o marcador no PDF).
  function inserirMarcadorAssinatura(numero: number) {
    const editor = editorRef.current;
    if (!editor) return;
    setMenuAssinatura(false);

    if (editor.querySelector(`[data-assinatura="${numero}"]`)) {
      window.alert(`O local da assinatura ${numero} já está indicado neste documento.`);
      return;
    }

    const span = document.createElement("span");
    span.setAttribute("data-assinatura", String(numero));
    span.setAttribute("contenteditable", "false");
    span.textContent = `Assinatura ${numero}`;
    span.style.cssText =
      "display:inline-block;border:1px dashed #2563eb;background:#eff6ff;color:#1d4ed8;" +
      "font-size:11px;font-weight:600;padding:1px 8px;border-radius:4px;" +
      "margin:0 3px;white-space:nowrap;user-select:none;";

    editor.focus();
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && sel.anchorNode && editor.contains(sel.anchorNode)) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      range.insertNode(span);
      range.setStartAfter(span);
      range.collapse(true);
      sel.removeAllRanges();
      sel.addRange(range);
    } else {
      editor.appendChild(span);
    }
    sync();
  }

  const todosPlaceholders = [...PLACEHOLDERS_TEMPLATE, ...extraPlaceholders];

  return (
    <div className="space-y-2">
      <input ref={hiddenRef} type="hidden" name={name} defaultValue={defaultValue ?? ""} />
      <div className="flex flex-wrap items-center gap-1.5 rounded border border-gray-200 bg-gray-50 p-2">
        <button type="button" className={btn} onMouseDown={(e) => e.preventDefault()} onClick={() => { cmd("bold"); sync(); }}><b>N</b></button>
        <button type="button" className={btn} onMouseDown={(e) => e.preventDefault()} onClick={() => { cmd("italic"); sync(); }}><i>I</i></button>
        <button type="button" className={btn} onMouseDown={(e) => e.preventDefault()} onClick={() => { cmd("underline"); sync(); }}><u>S</u></button>
        <span className="mx-1 h-5 w-px bg-gray-300" />
        <select className="rounded border border-gray-300 bg-white px-2 py-1 text-xs" defaultValue="3" onChange={(e) => { cmd("fontSize", e.target.value); sync(); editorRef.current?.focus(); }}>
          <option value="2">Pequeno</option>
          <option value="3">Normal</option>
          <option value="4">Grande</option>
          <option value="5">Maior</option>
        </select>
        <label className="inline-flex items-center gap-1 text-xs text-gray-600">
          Cor
          <input type="color" defaultValue="#1f2937" className="h-7 w-8 cursor-pointer rounded border border-gray-300 bg-white p-0.5" onChange={(e) => { cmd("foreColor", e.target.value); sync(); }} />
        </label>
        <span className="mx-1 h-5 w-px bg-gray-300" />
        <button type="button" className={btn} onMouseDown={(e) => e.preventDefault()} onClick={() => { cmd("justifyLeft"); sync(); }}>Esq.</button>
        <button type="button" className={btn} onMouseDown={(e) => e.preventDefault()} onClick={() => { cmd("justifyCenter"); sync(); }}>Centro</button>
        <button type="button" className={btn} onMouseDown={(e) => e.preventDefault()} onClick={() => { cmd("justifyRight"); sync(); }}>Dir.</button>
        <button type="button" className={btn} onMouseDown={(e) => e.preventDefault()} onClick={() => { cmd("justifyFull"); sync(); }}>Justificar</button>
        <span className="mx-1 h-5 w-px bg-gray-300" />
        <button type="button" className={btn} onMouseDown={(e) => e.preventDefault()} onClick={() => { cmd("insertUnorderedList"); sync(); }}>• Lista</button>
        <button type="button" className={btn} onMouseDown={(e) => e.preventDefault()} onClick={() => { cmd("insertOrderedList"); sync(); }}>1. Lista</button>
        <button type="button" className={btn} onMouseDown={(e) => e.preventDefault()} onClick={() => { cmd("removeFormat"); sync(); }}>Limpar</button>
        <span className="mx-1 h-5 w-px bg-gray-300" />
        <button type="button" className={btn} onMouseDown={(e) => e.preventDefault()} onClick={inserirImagemPorUrl}>Imagem (URL)</button>
        <button type="button" className={btn} onMouseDown={(e) => e.preventDefault()} onClick={() => fileRef.current?.click()}>Imagem (arquivo)</button>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onArquivoImagem} />
        <span className="mx-1 h-5 w-px bg-gray-300" />
        <div className="relative" ref={menuRef}>
        <button type="button" className={btn} onMouseDown={(e) => e.preventDefault()} onClick={abrirMenuAssinatura}>+ Local de assinatura</button>
        {menuAssinatura && (opcoesAssinatura ?? []).length > 0 && (
          <div className="absolute left-0 top-full z-20 mt-1 min-w-[220px] rounded border border-gray-200 bg-white p-1 shadow-lg">
            {(opcoesAssinatura ?? []).map((o) => (
              <button
                key={o.numero}
                type="button"
                className="block w-full rounded px-2 py-1 text-left text-sm text-gray-700 hover:bg-gray-50"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => inserirMarcadorAssinatura(o.numero)}
              >
                {o.rotulo}
              </button>
            ))}
          </div>
        )}
      </div>
      </div>

      {showPlaceholders && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium uppercase tracking-wide text-gray-600">Inserir placeholder:</span>
          {todosPlaceholders.map((p) => (
            <button key={p} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => inserirPlaceholder(p)} className="rounded bg-amber-50 px-2 py-0.5 text-[11px] text-amber-900 ring-1 ring-amber-200 hover:bg-amber-100">
              {p}
            </button>
          ))}
        </div>
      )}

      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={sync}
        onBlur={sync}
        className={`${minHeightClass} w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm leading-6 text-gray-900 focus:border-azul focus:outline-none focus:ring-2 focus:ring-azul/20 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_img]:max-h-24 [&_img]:max-w-full`}
        data-placeholder={placeholder ?? ""}
      />
      <p className="text-xs text-gray-500">O conteúdo é salvo com formatação (rich text). Use “+ Local de assinatura” para escolher o local de assinatura de cada signatário; a assinatura eletrônica substituirá o marcador no PDF.</p>
    </div>
  );
}
