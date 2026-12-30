// Lista canônica dos itens de menu. A chave é o que fica gravada em
// public.usuario_menu e é usada tanto no menu quanto nos guards das rotas.
// Ordem dos grupos na tela de liberações. Na barra lateral o Dashboard vem
// primeiro e os grupos recolhíveis seguem em ordem alfabética.
export const MENU_GRUPOS = ["Acessos", "Avaliação", "Cadastros", "Calendário", "Pessoas", "Campanha", "Lista de Espera", "Assinaturas", "Loja", "Log", "Geral"] as const;

// Grupos recolhíveis em ordem alfabética, exibidos após o Dashboard no menu
// desktop e na folha do celular. Os links soltos vêm depois das pastas.
export const GRUPOS_RECOLHEIS = ["Acessos", "Assinaturas", "Avaliação", "Cadastros", "Calendário", "Campanha", "Lista de Espera", "Log", "Loja", "Pessoas"] as const;

export const IDS_GRUPO: Record<string, string> = {
  Acessos: "acessos",
  "Avaliação": "avaliacao",
  Log: "log",
  Cadastros: "cadastros",
  "Calendário": "calendario",
  Pessoas: "pessoas",
  Campanha: "campanha",
  "Lista de Espera": "lista-espera",
  Assinaturas: "assinaturas",
  Loja: "loja",
};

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
  { chave: "campanhas", rotulo: "Gestão de Campanha", href: "/campanhas", grupo: "Campanha" },
  { chave: "fichaespera", rotulo: "Ficha de Espera", href: "/ficha-espera", grupo: "Lista de Espera" },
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
  { chave: "assinatura_pessoas", rotulo: "Pessoas", href: "/assinatura/pessoas", grupo: "Pessoas" },
  {
    chave: "assinatura_tipos_pessoa",
    rotulo: "Tipos de pessoa",
    href: "/assinatura/tipos-pessoa",
    grupo: "Pessoas",
  },
  { chave: "assinatura_templates", rotulo: "Templates", href: "/assinatura/templates", grupo: "Assinaturas" },
  { chave: "assinatura_lotes", rotulo: "Lote de documentos", href: "/assinatura/lotes", grupo: "Assinaturas" },
  { chave: "assinatura_documentos", rotulo: "Documentos", href: "/assinatura/documentos", grupo: "Assinaturas" },
  { chave: "loja_categorias", rotulo: "Categorias", href: "/loja/categorias", grupo: "Loja" },
  { chave: "loja_produtos", rotulo: "Produtos", href: "/loja/produtos", grupo: "Loja" },
  { chave: "loja_pedidos", rotulo: "Pedidos", href: "/loja/pedidos", grupo: "Loja" },
  { chave: "loja_consulta", rotulo: "Consulta de pedidos", href: "/loja/consulta", grupo: "Loja" },
  { chave: "loja_compras", rotulo: "Compras", href: "/loja/compras", grupo: "Loja" },
  { chave: "loja_faltantes", rotulo: "Faltantes", href: "/loja/faltantes", grupo: "Loja" },
  {
    chave: "estoque",
    rotulo: "Estoque",
    href: "/estoque",
    grupo: "Loja",
    // Fora do menu e do Acesso padrão: a página fica acessível a quem já
    // tiver a chave liberada manualmente, mas o menu da Loja fica com 6 itens.
    ocultoNoMenu: true,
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
  { chave: "acessospadrao", rotulo: "Acessos padrão", href: "/acessos-padrao", grupo: "Acessos" },
  { chave: "usuarios", rotulo: "Usuários", href: "/usuarios", grupo: "Acessos" },
  { chave: "calendarios", rotulo: "Calendários", href: "/calendarios", grupo: "Calendário" },
  { chave: "calendario_eventos", rotulo: "Eventos", href: "/calendarios/eventos", grupo: "Calendário" },
  { chave: "calendario_consulta", rotulo: "Consulta", href: "/calendarios/consulta", grupo: "Calendário" },
  { chave: "parametro", rotulo: "Parâmetro", href: "/calendarios/parametro", grupo: "Calendário" },
  { chave: "ramos", rotulo: "Ramos", href: "/ramos", grupo: "Pessoas" },
  { chave: "secoes", rotulo: "Seções", href: "/secoes", grupo: "Pessoas" },
  { chave: "funcoes", rotulo: "Funções", href: "/funcoes", grupo: "Pessoas" },
  { chave: "situacoes", rotulo: "Situações", href: "/situacoes", grupo: "Pessoas" },
  { chave: "fornecedores", rotulo: "Fornecedores", href: "/fornecedores", grupo: "Cadastros" },
  {
    chave: "campanha",
    rotulo: "Cadastro de Campanha",
    href: "/campanha",
    grupo: "Campanha",
  },
  { chave: "avaliacoes", rotulo: "Avaliações", href: "/avaliacoes", grupo: "Avaliação" },
  { chave: "perguntas", rotulo: "Questionários", href: "/perguntas", grupo: "Avaliação" },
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

// Ordem de exibição: Dashboard primeiro e os demais itens em ordem alfabética
// por rótulo; o agrupamento nas pastas é feito no MenuItens e no MenuMobile.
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

export function primeiraRota(acessos: Set<string>) {
  return ITENS_MENU.find((item) => item.chave !== "inicio" && acessos.has(item.chave))?.href ?? "/sem-acesso";
}

// As chaves de cadastro que passaram a existir como itens separados na tela de acessos.
// "campanha" saiu de Cadastros, mas continua sendo liberada por padrão junto
// das chaves de cadastro, como era antes da criação do grupo Campanha.
export const CHAVES_CADASTRO = [
  ...ITENS_MENU.filter((item) => item.grupo === "Cadastros").map((item) => item.chave),
  "campanha",
];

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

// Semeadura padrão: apenas consulta de Lenços e de Fornecedores.
// Vale na criação manual de usuário e como fallback quando não há padrão
// configurado na tela "Acessos padrão" (Pessoa/Jovem). O antigo campo
// "acessocadastros" saiu: a tela de acessos é a fonte da verdade.
export function acessosIniciais() {
  return ["lencos", "fornecedoresconsulta"];
}
