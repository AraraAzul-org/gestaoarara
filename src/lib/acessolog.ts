// Rótulos usados no log de acesso. Cada consulta do menu vira uma opção gravada.
const ROTULOS: Array<{ prefixo: string; rotulo: string }> = [
  { prefixo: "/jovens", rotulo: "Jovens" },
  { prefixo: "/usuarios", rotulo: "Associados" },
  { prefixo: "/ramos", rotulo: "Ramos" },
  { prefixo: "/funcoes", rotulo: "Funções" },
  { prefixo: "/situacoes", rotulo: "Situações" },
  { prefixo: "/consulta-fornecedores", rotulo: "Consulta de fornecedores" },
  { prefixo: "/fornecedores", rotulo: "Fornecedores" },
  { prefixo: "/campanha/form", rotulo: "Cadastro de campanha" },
  { prefixo: "/campanha", rotulo: "Campanhas cadastradas" },
  { prefixo: "/campanhas", rotulo: "Campanhas" },
  { prefixo: "/entrega-blocos", rotulo: "Entrega de blocos" },
  { prefixo: "/avaliacoes", rotulo: "Avaliações" },
  { prefixo: "/perguntas", rotulo: "Questionários" },
  { prefixo: "/promessas", rotulo: "Promessas" },
  { prefixo: "/lencos", rotulo: "Lenços" },
  { prefixo: "/resultados", rotulo: "Resultados" },
  { prefixo: "/minhas-avaliacoes", rotulo: "Minhas Avaliações" },
  { prefixo: "/meu-ppf", rotulo: "Meu PPF" },
  { prefixo: "/meus-assessorados", rotulo: "Meus Assessorados" },
  { prefixo: "/parecer", rotulo: "Parecer" },
  { prefixo: "/acessolog", rotulo: "Log de Acesso" },
  { prefixo: "/log-backup", rotulo: "Log de Backup" },
];

export function rotuloAcesso(caminho: string): string {
  if (caminho === "/") return "Dashboard";
  const encontrado = ROTULOS.find(
    ({ prefixo }) => caminho === prefixo || caminho.startsWith(`${prefixo}/`),
  );
  return encontrado?.rotulo ?? "Outro";
}
