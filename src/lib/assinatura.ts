export type AssinaturaTipoPessoa = {
  id: number;
  nome: string;
  ativo: boolean;
};

export type AssinaturaFuncao = {
  id: number;
  nome: string;
  ativo: boolean;
};

export type AssinaturaPessoa = {
  id: number;
  cpf: string | null;
  nome: string;
  parentesco: string | null;
  data_nascimento: string | null;
  sexo: string | null;
  naturalidade: string | null;
  estado_civil: string | null;
  contato: string | null;
  endereco_completo: string | null;
  escolaridade: string | null;
  profissao: string | null;
  local_trabalho: string | null;
  numero_registro: string | null;
  idusuario: number | null;
  ativo: boolean;
};

export type AssinaturaPessoaTipo = { pessoa_id: number; tipo_pessoa_id: number };
export type AssinaturaPessoaFuncao = { pessoa_id: number; funcao_id: number };

export const SEXOS = ["Feminino", "Masculino", "Outro", "Prefere n?o informar"] as const;
export const ESTADOS_CIVIS = [
  "Solteiro(a)",
  "Casado(a)",
  "Uni?o est?vel",
  "Divorciado(a)",
  "Vi?vo(a)",
  "Outro",
] as const;

export function somenteDigitos(valor: string) {
  return (valor ?? "").replace(/\D/g, "");
}

export function mascaraCpf(valor: string) {
  const d = somenteDigitos(valor).slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

export function normalizarTexto(valor: FormDataEntryValue | null) {
  const v = String(valor ?? "").trim();
  return v || null;
}

export function normalizarCpf(valor: FormDataEntryValue | null) {
  const d = somenteDigitos(String(valor ?? ""));
  return d || null;
}
