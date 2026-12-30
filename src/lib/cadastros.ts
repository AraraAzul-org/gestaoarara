export type CampoCadastro =
  | { nome: string; rotulo: string; tipo: "texto" | "bool" | "imagem"; opcional?: boolean }
  | {
      nome: string;
      rotulo: string;
      tipo: "selecao";
      // Tabela de onde vêm as opções do select.
      opcoesTabela: string;
      opcoesChave: string;
      opcoesRotulo: string;
      opcional?: boolean;
    };

export type ConfigCadastro = {
  chave: string;
  rota: string;
  chaveMenu: string;
  titulo: string;
  ajuda: string;
  campos: CampoCadastro[];
};

export const CADASTROS: Record<string, ConfigCadastro> = {
  ramo: {
    chave: "idramo",
    rota: "/ramos",
    chaveMenu: "ramos",
    titulo: "Ramos",
    ajuda: "Ramos do grupo escoteiro (Filhotes, Lobinho, Escoteiro...).",
    campos: [
      { nome: "nome", rotulo: "Nome", tipo: "texto" },
      { nome: "logo", rotulo: "Imagem", tipo: "imagem", opcional: true },
    ],
  },
  secao: {
    chave: "idsecao",
    rota: "/secoes",
    chaveMenu: "secoes",
    titulo: "Seções",
    ajuda: "Seções do grupo escoteiro. Cada seção deve estar vinculada a um ramo.",
    campos: [
      { nome: "nome", rotulo: "Nome da seção", tipo: "texto" },
      {
        nome: "idramo",
        rotulo: "Ramo",
        tipo: "selecao",
        opcoesTabela: "ramo",
        opcoesChave: "idramo",
        opcoesRotulo: "nome",
      },
      {
        nome: "idresponsavel",
        rotulo: "Responsável pela seção",
        tipo: "selecao",
        opcoesTabela: "v_assinatura_pessoa_voluntaria",
        opcoesChave: "idpessoa",
        opcoesRotulo: "nome",
        opcional: true,
      },
      { nome: "logo", rotulo: "Imagem", tipo: "imagem", opcional: true },
    ],
  },
  cargo: {
    chave: "idcargo",
    rota: "/funcoes",
    chaveMenu: "funcoes",
    titulo: "Funções",
    ajuda: "Funções do grupo escoteiro (Escotista, Dirigente...).",
    campos: [
      { nome: "descricao", rotulo: "Nome da função", tipo: "texto" },
      { nome: "avalia", rotulo: "Avalia", tipo: "bool" },
    ],
  },
  tipo_estabelecimento: {
    chave: "idtipoestabelecimento",
    rota: "/tipos-estabelecimento",
    chaveMenu: "tipos_estabelecimento",
    titulo: "Tipos de estabelecimento",
    ajuda: "Tipos de fornecedor (padaria, mercado, gráfica...).",
    campos: [{ nome: "nome", rotulo: "Nome do tipo", tipo: "texto" }],
  },
  tipo_produto: {
    chave: "idtipoproduto",
    rota: "/tipos-produto",
    chaveMenu: "tipos_produto",
    titulo: "Tipos de produto",
    ajuda: "Classificação dos produtos (lanche, higiene, papelaria...).",
    campos: [{ nome: "nome", rotulo: "Nome do tipo", tipo: "texto" }],
  },
  situacao: {
    chave: "idsituacao",
    rota: "/situacoes",
    chaveMenu: "situacoes",
    titulo: "Situações",
    ajuda: "Situações cadastrais.",
    campos: [{ nome: "situacao", rotulo: "Situação", tipo: "texto" }],
  },
  categoria: {
    chave: "id_categoria",
    rota: "/loja/categorias",
    chaveMenu: "loja_categorias",
    titulo: "Categorias da loja",
    ajuda: "Categorias dos produtos da loja.",
    campos: [{ nome: "descricao", rotulo: "Nome", tipo: "texto" }],
  },
};
