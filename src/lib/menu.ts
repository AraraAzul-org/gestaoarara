// Lista can?nica dos itens de menu. A chave ? o que fica gravada em
// public.usuario_menu e ? usada tanto no menu quanto nos guards das rotas.
// Ordem dos grupos na tela de libera??es. Na barra lateral o Dashboard vem
// primeiro e os grupos recolh?veis seguem em Avalia??o, Cadastros, Lista de Espera, Assinaturas e Log.
export const MENU_GRUPOS = ["Avalia??o", "Cadastros", "Lista de Espera", "Assinaturas", "Log", "Geral"] as const;

export type ItemMenu = {
  chave: string;
  rotulo: string;
  href: string;
  grupo: (typeof MENU_GRUPOS)[number];
  // A chave continua existindo para permiss?o e rota, mas n?o aparece no menu:
  // a entrega ? acessada de dentro da tela de campanhas.
  ocultoNoMenu?: boolean;
};

export const ITENS_MENU: ItemMenu[] = [
  { chave: "inicio", rotulo: "Dashboard", href: "/", grupo: "Geral" },
  { chave: "jovens", rotulo: "Jovens", href: "/jovens", grupo: "Cadastros" },
  { chave: "promessas", rotulo: "Promessas", href: "/promessas", grupo: "Geral" },
  { chave: "lencos", rotulo: "Len?os", href: "/lencos", grupo: "Geral" },
  { chave: "campanhas", rotulo: "Campanhas", href: "/campanhas", grupo: "Geral" },
  { chave: "fichaespera", rotulo: "Ficha de Espera", href: "/ficha-espera", grupo: "Lista de Espera" },
  {
    chave: "fichaespera_mensagens",
    rotulo: "Mensagens",
    href: "/ficha-espera/mensagens",
    grupo: "Lista de Espera",
  },
  {
    chave: "fichaespera_config",
    rotulo: "Configura??o",
    href: "/ficha-espera/configuracao",
    grupo: "Lista de Espera",
  },
  { chave: "assinatura_pessoas", rotulo: "Pessoas", href: "/assinatura/pessoas", grupo: "Assinaturas" },
  { chave: "assinatura_funcoes", rotulo: "Fun??es", href: "/assinatura/funcoes", grupo: "Assinaturas" },
  {
    chave: "assinatura_tipos_pessoa",
    rotulo: "Tipos de pessoa",
    href: "/assinatura/tipos-pessoa",
    grupo: "Assinaturas",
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
  { chave: "funcoes", rotulo: "Fun??es", href: "/funcoes", grupo: "Cadastros" },
  { chave: "situacoes", rotulo: "Situa??es", href: "/situacoes", grupo: "Cadastros" },
  { chave: "fornecedores", rotulo: "Fornecedores", href: "/fornecedores", grupo: "Cadastros" },
  {
    chave: "campanha",
    rotulo: "Campanha",
    href: "/campanha",
    grupo: "Cadastros",
  },
  { chave: "avaliacoes", rotulo: "Avalia??es", href: "/avaliacoes", grupo: "Cadastros" },
  { chave: "perguntas", rotulo: "Question?rios", href: "/perguntas", grupo: "Cadastros" },
  { chave: "lencoscadastro", rotulo: "Len?os", href: "/lencos/cadastro", grupo: "Cadastros" },
  {
    chave: "minhas-avaliacoes",
    rotulo: "Minhas Avalia??es",
    href: "/minhas-avaliacoes",
    grupo: "Avalia??o",
  },
  { chave: "meu-ppf", rotulo: "Meu PPF", href: "/meu-ppf", grupo: "Avalia??o" },
  {
    chave: "meus-assessorados",
    rotulo: "Meus Assessorados",
    href: "/meus-assessorados",
    grupo: "Avalia??o",
  },
  { chave: "parecer", rotulo: "Parecer", href: "/parecer", grupo: "Avalia??o" },
  { chave: "resultados", rotulo: "Resultados", href: "/resultados", grupo: "Avalia??o" },
  { chave: "acessolog", rotulo: "Log de Acesso", href: "/acessolog", grupo: "Log" },
  { chave: "logbackup", rotulo: "Log de Backup", href: "/log-backup", grupo: "Log" },
];

// Ordem de exibi??o: alfab?tica por r?tulo dentro de cada grupo. Os grupos
// Avalia??o e Log s?o exibidos no topo pelo MenuItens; Dashboard vem em seguida.
export function itensMenuOrdenados(itens: ItemMenu[] = ITENS_MENU): ItemMenu[] {
  return [...itens].sort((a, b) => {
    if (a.chave === "inicio" || b.chave === "inicio") {
      if (a.chave === b.chave) return 0;
      return a.chave === "inicio" ? -1 : 1;
    }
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

// Chaves b?sicas usadas quando um associado ? criado. A tela de acessos abre
// em seguida para que a dire??o ajuste antes de usar o cadastro.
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

// Libera??o inicial de um associado rec?m-criado: equivale ?s regras antigas.
// A tela de acessos abre logo depois para que a dire??o ajuste se precisar.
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
