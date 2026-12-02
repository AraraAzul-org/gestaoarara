// Lista canônica dos itens de menu. A chave é o que fica gravada em
// public.usuario_menu e é usada tanto no menu quanto nos guards das rotas.
// Ordem dos grupos na tela de liberações. Na barra lateral o Dashboard vem
// primeiro e os grupos recolhíveis seguem em Avaliação, Cadastros e Log.
export const MENU_GRUPOS = ["Avaliação", "Cadastros", "Lista de Espera", "Log", "Geral"] as const;

export type ItemMenu = {
  chave: string;
  rotulo: string;
  href: string;
  grupo: (typeof MENU_GRUPOS)[number];
  // A chave continua existindo para permissão e rota, mas não aparece no menu:
  // a entrega é acessada de dentro da tela de campanhas.
  ocultoNoMenu?: boolean;
};

export const ITENS_MENU: ItemMenu[] = [
  { chave: "inicio", rotulo: "Dashboard", href: "/", grupo: "Geral" },
  { chave: "jovens", rotulo: "Jovens", href: "/jovens", grupo: "Cadastros" },
  { chave: "promessas", rotulo: "Promessas", href: "/promessas", grupo: "Geral" },
  { chave: "lencos", rotulo: "Lenços", href: "/lencos", grupo: "Geral" },
  { chave: "campanhas", rotulo: "Campanhas", href: "/campanhas", grupo: "Geral" },
  { chave: "fichaespera", rotulo: "Ficha de Espera", href: "/ficha-espera", grupo: "Lista de Espera" },
  {
    chave: "fichaespera_dashboard",
    rotulo: "Dashboard",
    href: "/ficha-espera/dashboard",
    grupo: "Lista de Espera",
  },
  {
    chave: "fichaespera_mensagens",
    rotulo: "Mensagens",
    href: "/ficha-espera/mensagens",
    grupo: "Lista de Espera",
  },
  {
    chave: "fichaespera_config",
    rotulo: "Configuração",
    href: "/ficha-espera/configuracao",
    grupo: "Lista de Espera",
  },
  {
    chave: "entregablocos",
    rotulo: "Entrega de blocos",
    href: "/entrega-blocos",
    grupo: "Geral",
    ocultoNoMenu: true,
  },
  {
    chave: "fornecedoresconsulta",
    rotulo: "Fornecedores",
    href: "/consulta-fornecedores",
    grupo: "Geral",
  },
  { chave: "usuarios", rotulo: "Associados", href: "/usuarios", grupo: "Cadastros" },
  { chave: "ramos", rotulo: "Ramos", href: "/ramos", grupo: "Cadastros" },
  { chave: "funcoes", rotulo: "Funções", href: "/funcoes", grupo: "Cadastros" },
  { chave: "situacoes", rotulo: "Situações", href: "/situacoes", grupo: "Cadastros" },
  { chave: "fornecedores", rotulo: "Fornecedores", href: "/fornecedores", grupo: "Cadastros" },
  {
    chave: "campanha",
    rotulo: "Campanha",
    href: "/campanha",
    grupo: "Cadastros",
  },
  { chave: "avaliacoes", rotulo: "Avaliações", href: "/avaliacoes", grupo: "Cadastros" },
  { chave: "perguntas", rotulo: "Questionários", href: "/perguntas", grupo: "Cadastros" },
  { chave: "lencoscadastro", rotulo: "Lenços", href: "/lencos/cadastro", grupo: "Cadastros" },
  {
    chave: "minhas-avaliacoes",
    rotulo: "Minhas Avaliações",
    href: "/minhas-avaliacoes",
    grupo: "Avaliação",
  },
  { chave: "meu-ppf", rotulo: "Meu PPF", href: "/meu-ppf", grupo: "Avaliação" },
  {
    chave: "meus-assessorados",
    rotulo: "Meus Assessorados",
    href: "/meus-assessorados",
    grupo: "Avaliação",
  },
  { chave: "parecer", rotulo: "Parecer", href: "/parecer", grupo: "Avaliação" },
  { chave: "resultados", rotulo: "Resultados", href: "/resultados", grupo: "Avaliação" },
  { chave: "acessolog", rotulo: "Log de Acesso", href: "/acessolog", grupo: "Log" },
  { chave: "logbackup", rotulo: "Log de Backup", href: "/log-backup", grupo: "Log" },
];

// Ordem de exibição: o Dashboard geral vem primeiro, o Dashboard da Ficha de
// Espera abre o grupo "Lista de Espera" e os demais ficam em ordem alfabética
// por rótulo dentro de cada grupo.
export function itensMenuOrdenados(itens: ItemMenu[] = ITENS_MENU): ItemMenu[] {
  const prioridade = (chave: string) =>
    chave === "inicio" ? 0 : chave === "fichaespera_dashboard" ? 1 : 2;
  return [...itens].sort((a, b) => {
    const pa = prioridade(a.chave);
    const pb = prioridade(b.chave);
    if (pa !== pb) return pa - pb;
    return a.rotulo.localeCompare(b.rotulo, "pt-BR", { sensitivity: "base" });
  });
}

export const CHAVES_MENU = ITENS_MENU.map((item) => item.chave);

export const ROTULO_CHAVE = new Map(ITENS_MENU.map((item) => [item.chave, item.rotulo]));

export function primeiraRota(acessos: Set<string>) {
  return ITENS_MENU.find((item) => item.chave !== "inicio" && acessos.has(item.chave))?.href ?? "/sem-acesso";
}

// As chaves de cadastro que passaram a existir como itens separados na tela de acessos.
export const CHAVES_CADASTRO = ITENS_MENU.filter((item) => item.grupo === "Cadastros").map((item) => item.chave);

// Chaves básicas usadas quando um associado é criado. A tela de acessos abre
// em seguida para que a direção ajuste antes de usar o cadastro.
export const CHAVES_PADRAO = [
  "inicio",
  "jovens",
  "promessas",
  "lencos",
  "lencoscadastro",
  "minhas-avaliacoes",
  "meu-ppf",
  "meus-assessorados",
];

// Liberação inicial de um associado recém-criado: equivale às regras antigas.
// A tela de acessos abre logo depois para que a direção ajuste se precisar.
export function acessosIniciais(d: {
  membrogrupo: boolean;
  cargoAvalia: boolean;
  linha: string;
  acessocadastros: boolean;
}) {
  const chaves = new Set<string>();
  if (!d.membrogrupo) {
    chaves.add("meus-assessorados");
    return [...chaves];
  }
  CHAVES_PADRAO.forEach((chave) => chaves.add(chave));
  if (d.cargoAvalia || d.acessocadastros) {
    CHAVES_CADASTRO.forEach((chave) => chaves.add(chave));
  }
  if (d.cargoAvalia && d.linha === "Dirigente") {
    ["parecer", "resultados", "acessolog", "logbackup"].forEach((chave) => chaves.add(chave));
  }
  return [...chaves];
}
