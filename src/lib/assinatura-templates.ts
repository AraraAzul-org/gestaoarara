export type AssinaturaTemplate = {
  id: number;
  nome: string;
  conteudo: string;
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
  "{{contato}}",
  "{{numero_registro}}",
  "{{profissao}}",
  "{{local_trabalho}}",
  "{{data_documento}}",
  "{{data_final}}",
  "{{data_encerramento}}",
  "{{funcoes}}",
] as const;

export function normalizarTexto(valor: FormDataEntryValue | null) {
  const v = String(valor ?? "").trim();
  return v || null;
}
