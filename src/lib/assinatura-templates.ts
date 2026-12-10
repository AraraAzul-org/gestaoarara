export type AssinaturaTemplate = {
  id: number;
  nome: string;
  conteudo: string;
  cabecalho?: string | null;
  ativo: boolean;
  created_at?: string;
  updated_at?: string;
};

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

/** Extrai os números dos marcadores de local de assinatura (data-assinatura="N"). */
export function extrairMarcadoresAssinatura(
  ...htmls: (string | null | undefined)[]
): number[] {
  const nums = new Set<number>();
  for (const html of htmls) {
    if (!html) continue;
    const re = /data-assinatura\s*=\s*["']?(\d+)/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(html))) {
      const n = Number(m[1]);
      if (Number.isInteger(n) && n > 0) nums.add(n);
    }
  }
  return [...nums].sort((a, b) => a - b);
}

/**
 * Valida se o documento indica o local da assinatura de todos os signatários.
 * Cada signatário (na ordem 1..total) precisa do marcador "Assinatura N".
 * Retorna uma mensagem de erro ou null se estiver tudo certo.
 */
export function validarMarcadoresAssinatura(
  totalSignatarios: number,
  ...htmls: (string | null | undefined)[]
): string | null {
  const marcadores = extrairMarcadoresAssinatura(...htmls);

  if (totalSignatarios <= 0) {
    if (marcadores.length) {
      return "Há marcadores de local de assinatura no documento, mas nenhum signatário definido. Adicione os signatários ou remova os marcadores.";
    }
    return null;
  }

  const faltando: number[] = [];
  for (let n = 1; n <= totalSignatarios; n++) {
    if (!marcadores.includes(n)) faltando.push(n);
  }
  const semSignatario = marcadores.filter((n) => n < 1 || n > totalSignatarios);

  if (faltando.length) {
    const lista = faltando.map((n) => `Assinatura ${n}`).join(", ");
    return `Falta indicar o local da assinatura para: ${lista}. Clique em “+ Local de assinatura” no editor para cada signatário antes de salvar.`;
  }
  if (semSignatario.length) {
    const lista = semSignatario.map((n) => `Assinatura ${n}`).join(", ");
    return `Há marcador(es) de assinatura sem signatário correspondente: ${lista}. Ajuste a lista de signatários ou remova o marcador do documento.`;
  }
  return null;
}
