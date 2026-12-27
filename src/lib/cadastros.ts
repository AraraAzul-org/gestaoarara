export type CampoCadastro =
  | { nome: string; rotulo: string; tipo: "texto" | "bool" | "imagem"; opcional?: boolean }
  | {
      nome: string;
      rotulo: string;
      tipo: "selecao";
      // Tabela de onde vÃªm as opÃ§Ãµes do select.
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
    titulo: "Se??es",
    ajuda: "Se??es do grupo escoteiro. Cada se??o deve estar vinculada a um ramo.",
    campos: [
      { nome: "nome", rotulo: "Nome da se??o", tipo: "texto" },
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
        rotulo: "Respons?vel pela se??o",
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
    ajuda: "Funções do adulto no grupo. Funções que avaliam (diretores) podem ver e avaliar todos os adultos do grupo.",
    campos: [
      { nome: "descricao", rotulo: "Descrição", tipo: "texto" },
      { nome: "avalia", rotulo: "Avalia (diretor)", tipo: "bool" },
    ],
  },
  situacao: {
    chave: "idsituacao",
    rota: "/situacoes",
    chaveMenu: "situacoes",
    titulo: "Situações",
    ajuda: "Situações da formação do adulto, na ordem em que foram cadastradas.",
    campos: [{ nome: "situacao", rotulo: "Situação", tipo: "texto" }],
  },
  categoria: {
    chave: "id_categoria",
    rota: "/loja/categorias",
    chaveMenu: "loja_categorias",
    titulo: "Categorias (Loja)",
    ajuda: "Categorias dos produtos da loja. Não é possível excluir uma categoria com produtos vinculados.",
    campos: [{ nome: "descricao", rotulo: "Descrição", tipo: "texto" }],
  },
};

