export type AssinaturaTipoPessoa = {
  id: number;
  nome: string;
  ativo: boolean;
};

export type AssinaturaFuncao = {
  idcargo: number;
  descricao: string;
};

export type AssinaturaPessoa = {
  id: number;
  cpf: string | null;
  nome: string;
  email: string | null;
  data_nascimento: string | null;
  sexo: string | null;
  naturalidade: string | null;
  fone: string | null;
  endereco_completo: string | null;
  profissao: string | null;
  numero_registro: string | null;
  idusuario: number | null;
  ativo: boolean;
  linha: string | null;
  idsecao: number | null;
  idramo: number | null;
  idsituacao: number | null;
  idapf: number | null;
  datasituacao: string | null;
  datapromessa: string | null;
  deducaopromessa: number | null;
  membrogrupo: boolean;
};

export type AssinaturaPessoaTipo = { pessoa_id: number; tipo_pessoa_id: number };
export type AssinaturaPessoaFuncao = { pessoa_id: number; idcargo: number };

export const SEXOS = ["Feminino", "Masculino", "Outro", "Prefere não informar"] as const;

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
