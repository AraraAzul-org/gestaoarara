export const STATUS_INSCRICAO = [
  "lista_espera",
  "chamado",
  "convite_enviado",
  "confirmou",
  "compareceu",
  "nao_compareceu",
  "remarcado",
  "cancelado",
  "desistente",
  "matriculado",
] as const;

export type StatusInscricao = (typeof STATUS_INSCRICAO)[number];

export const STATUS_CHAMADA = [
  "agendado",
  "convite_enviado",
  "confirmou",
  "compareceu",
  "nao_compareceu",
  "remarcado",
  "cancelado",
] as const;

export type StatusChamada = (typeof STATUS_CHAMADA)[number];

export const ROTULO_STATUS_INSCRICAO: Record<StatusInscricao, string> = {
  lista_espera: "Lista de espera",
  chamado: "Chamado",
  convite_enviado: "Convite enviado",
  confirmou: "Confirmou",
  compareceu: "Compareceu",
  nao_compareceu: "Não compareceu",
  remarcado: "Remarcado",
  cancelado: "Cancelado",
  desistente: "Desistente",
  matriculado: "Matriculado",
};

export const ROTULO_STATUS_CHAMADA: Record<StatusChamada, string> = {
  agendado: "Agendado",
  convite_enviado: "Convite enviado",
  confirmou: "Confirmou",
  compareceu: "Compareceu",
  nao_compareceu: "Não compareceu",
  remarcado: "Remarcado",
  cancelado: "Cancelado",
};

export type InscricaoFichaEspera = {
  id: number;
  numero_inscricao: string;
  status: StatusInscricao;
  email: string;
  nome_candidato: string;
  data_nascimento: string;
  nome_contato: string | null;
  nome_mae: string | null;
  nome_pai: string | null;
  cep: string;
  endereco: string;
  telefone: string;
  secao_ingresso: string;
  possui_familiar: boolean;
  familiar_nome: string | null;
  familiar_secao: string | null;
  possui_amigo: boolean;
  amigo_nome: string | null;
  amigo_secao: string | null;
  uso_medicacao: boolean;
  medicacao_info: string | null;
  autismo: boolean;
  autismo_suporte: string | null;
  diagnosticos: string[] | string | null;
  outra_condicao: string | null;
  observacoes: string | null;
  confirmacao_email_status: "pendente" | "enviado" | "erro" | null;
  confirmacao_email_enviada_em: string | null;
  confirmacao_email_erro: string | null;
  created_at: string;
};

export type ChamadaFichaEspera = {
  id: number;
  inscricao_id: number;
  data_chamada: string | null;
  status: StatusChamada;
  responsavel_usuario_id: number | null;
  observacoes: string | null;
  created_at: string;
};

export function normalizarDiagnosticos(v: InscricaoFichaEspera["diagnosticos"]) {
  if (Array.isArray(v)) return v.map(String);
  if (typeof v === "string") {
    try { const p = JSON.parse(v); return Array.isArray(p) ? p.map(String) : []; } catch { return []; }
  }
  return [];
}

export function formatarDataHoraInput(v?: string | null) {
  if (!v) return "";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function aplicarTemplate(template: string, vars: Record<string, string>) {
  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, k) => vars[k] ?? "");
}

// Ramos usados no resumo da Ficha de Espera na home. As opções do formulário
// (Alcateia, Tropa Escoteira, Tropa Sênior) equivalem a estes ramos.
export const RAMOS_FICHA_ESPERA = [
  { nome: "Filhotes", secao: "Filhotes" },
  { nome: "Lobinho", secao: "Alcateia" },
  { nome: "Escoteiro", secao: "Tropa Escoteira" },
  { nome: "Sênior", secao: "Tropa Sênior" },
  { nome: "Pioneiro", secao: "Pioneiros" },
] as const;

export function ramoDaSecaoFichaEspera(valor: string | null | undefined): string | null {
  const v = String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  if (v.includes("filhote")) return "Filhotes";
  if (v.includes("alcateia") || v.includes("lobinho")) return "Lobinho";
  if (v.includes("tropa escoteira") || v.includes("escoteir")) return "Escoteiro";
  if (v.includes("tropa senior") || v.includes("senior")) return "Sênior";
  if (v.includes("pioneir")) return "Pioneiro";
  return null;
}
