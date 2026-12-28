export type AssinaturaTemplateSignatario = {
  id: number;
  template_id: number;
  ordem: number;
  tipo: "pessoa" | "tipo_pessoa";
  pessoa_id: number | null;
  tipo_pessoa_id: number | null;
  quantidade: number;
  rotulo: string | null;
  obrigatorio: boolean;
};

export const PLACEHOLDERS_TEMPLATE = [
  "{{nome}}",
  "{{cpf}}",
  "{{data_nascimento}}",
  "{{endereco_completo}}",
  "{{fone}}",
  "{{numero_registro}}",
  "{{profissao}}",
  "{{jovem_nome}}",
  "{{jovem_cpf}}",
  "{{jovem_data_nascimento}}",
  "{{data_documento}}",
  "{{data_final}}",
  "{{data_encerramento}}",
  "{{funcoes}}",
] as const;

export const PLACEHOLDERS_EXEMPLO: Record<string, string> = {
  "{{nome}}": "Nome da Pessoa",
  "{{cpf}}": "000.000.000-00",
  "{{data_nascimento}}": "01/01/2000",
  "{{endereco_completo}}": "Rua Exemplo, 123 - Bairro - Cidade/UF",
  "{{fone}}": "(61) 99999-9999",
  "{{numero_registro}}": "123456",
  "{{profissao}}": "Profissão",
  "{{jovem_nome}}": "Nome do Jovem",
  "{{jovem_cpf}}": "000.000.000-00",
  "{{jovem_data_nascimento}}": "01/01/2012",
  "{{data_documento}}": "09/12/2026",
  "{{data_final}}": "31/12/2026",
  "{{data_encerramento}}": "31/12/2026",
  "{{funcoes}}": "Função 1, Função 2",
  // compatibilidade com templates antigos
  "{{contato}}": "(61) 99999-9999",
  "{{local_trabalho}}": "Local de trabalho",
};

export function normalizarTexto(valor: FormDataEntryValue | null) {
  const v = String(valor ?? "").trim();
  return v || null;
}

export function aplicarPlaceholdersExemplo(html: string) {
  let out = html ?? "";
  for (const [k, v] of Object.entries(PLACEHOLDERS_EXEMPLO)) {
    out = out.split(k).join(v);
  }
  return out;
}

export function escaparHtml(valor: string) {
  return valor
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function templateUsaJovem(conteudo?: string | null, cabecalho?: string | null) {
  const txt = `${cabecalho ?? ""} ${conteudo ?? ""}`;
  return txt.includes("{{jovem_");
}

export function formatarDataBr(valor?: string | null) {
  if (!valor) return "";
  const m = String(valor).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return String(valor);
  return `${m[3]}/${m[2]}/${m[1]}`;
}

export function aplicarPlaceholders(
  html: string,
  valores: Record<string, string | null | undefined>,
) {
  let out = html ?? "";
  for (const [k, v] of Object.entries(valores)) {
    out = out.split(`{{${k}}}`).join(v ?? "");
  }
  return out;
}

/** Remove marcadores antigos de local de assinatura ({{assinatura_N}}) sem comer quebras de linha. */
export function limparMarcadoresAssinatura(html?: string | null): string {
  return (html ?? "").replace(/[ \t\u00a0]*\{\{\s*assinatura\s*_?\s*\d+\s*\}\}/gi, "");
}
