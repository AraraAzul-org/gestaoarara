// Utilitários da grade mensal compartilhados pelas telas de calendário
// (Consulta de calendário, Log de backup...).

export const NOMES_DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
export const NOME_MESES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

export const pad2 = (n: number) => String(n).padStart(2, "0");
export const iso = (ano: number, mes: number, dia: number) => `${ano}-${pad2(mes)}-${pad2(dia)}`;

// "YYYY-MM" do parâmetro; inválido/vazio cai no mês atual (fuso local).
export function mesDoParametro(bruto: string | undefined) {
  const hoje = new Date();
  const m = /^(\d{4})-(\d{2})$/.exec(bruto ?? "");
  if (!m) return { ano: hoje.getFullYear(), mes: hoje.getMonth() + 1 };
  const ano = Number(m[1]);
  const mes = Number(m[2]);
  if (mes < 1 || mes > 12 || ano < 2000 || ano > 2100) return { ano: hoje.getFullYear(), mes: hoje.getMonth() + 1 };
  return { ano, mes };
}

// Semana começa no domingo: desloca até o domingo anterior ao dia 1.
export function semanasDoMes(ano: number, mes: number) {
  const totalDias = new Date(ano, mes, 0).getDate();
  const primeiroDiaSemana = new Date(ano, mes - 1, 1).getDay();
  const celulas: { dia: number | null; iso: string }[] = [];
  for (let i = 0; i < primeiroDiaSemana; i++) celulas.push({ dia: null, iso: "" });
  for (let dia = 1; dia <= totalDias; dia++) celulas.push({ dia, iso: iso(ano, mes, dia) });
  while (celulas.length % 7 !== 0) celulas.push({ dia: null, iso: "" });
  const semanas: { dia: number | null; iso: string }[][] = [];
  for (let i = 0; i < celulas.length; i += 7) semanas.push(celulas.slice(i, i + 7));
  return semanas;
}
