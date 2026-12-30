import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarSessao } from "@/lib/eu";
import { Shell } from "@/components/Shell";

export const metadata: Metadata = { title: "Ajuda · Gestão do Grupo" };
export const instant = false;

const INDICE = [
  ["primeiros-passos", "Primeiros passos"],
  ["dashboard", "Dashboard"],
  ["jovens", "Jovens"],
  ["promessas", "Promessas"],
  ["lencos", "Lenços"],
  ["cadastros", "Cadastros"],
  ["calendario", "Calendário"],
  ["pessoas", "Pessoas"],
  ["assinaturas-govbr", "Assinaturas (GOV.br)"],
  ["campanhas", "Campanhas e rifas"],
  ["loja", "Loja: pedidos, compras e estoque"],
  ["minhas-avaliacoes", "Minhas Avaliações"],
  ["meu-ppf", "Meu PPF"],
  ["meus-assessorados", "Meus Assessorados"],
  ["parecer", "Parecer"],
  ["resultados", "Resultados"],
  ["acessolog", "Log de Acesso"],
  ["logbackup", "Log de Backup"],
  ["permissoes", "Permissões"],
  ["faq", "Perguntas frequentes"],
] as const;

function Secao({
  id,
  titulo,
  rota,
  children,
}: {
  id: string;
  titulo: string;
  rota?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="mt-6 scroll-mt-4 overflow-hidden rounded-lg border border-gray-200 border-l-4 border-l-amarelo bg-white p-4 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-azul">{titulo}</h2>
        {rota && (
          <Link href={rota} className="text-xs font-medium text-azul underline">
            Abrir módulo
          </Link>
        )}
      </div>
      <div className="mt-2 space-y-2 text-sm text-gray-700">{children}</div>
    </section>
  );
}

function Passos({ children }: { children: React.ReactNode }) {
  return <ol className="ml-5 list-decimal space-y-1">{children}</ol>;
}

function Itens({ children }: { children: React.ReactNode }) {
  return <ul className="ml-5 list-disc space-y-1">{children}</ul>;
}

function Nota({ titulo = "Dica", children }: { titulo?: string; children: React.ReactNode }) {
  return (
    <p className="rounded border border-amarelo/40 bg-amarelo/10 px-3 py-2 text-xs text-gray-700">
      <strong>{titulo}:</strong> {children}
    </p>
  );
}

export default async function Ajuda() {
  const supabase = await createClient();
  const sessao = await carregarSessao(supabase);
  if (!sessao) redirect("/login");

  return (
    <Shell>
      <main className="max-w-5xl p-4">
        <h1 className="text-xl font-semibold text-azul">Ajuda — Guia do sistema</h1>
        <p className="mt-1 text-sm text-gray-600">
          Guia completo da Gestão do Grupo do Grupo Escoteiro Arara Azul. Aqui você encontra para que serve cada
          tela, como preencher os formulários e quais regras de acesso se aplicam.
        </p>
        <p className="mt-2 text-sm text-gray-600">
          O menu lateral mostra somente os módulos liberados para o seu usuário. Se algum item faltar, peça à direção
          para liberá-lo na tela de acessos — não é possível liberar o próprio menu por aqui.
        </p>

        <nav className="mt-4 rounded-lg border border-gray-200 bg-white p-4 shadow-sm" aria-label="Índice da ajuda">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Neste guia</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {INDICE.map(([id, rotulo]) => (
              <a
                key={id}
                href={`#${id}`}
                className="rounded bg-azul/5 px-2 py-1 text-xs font-medium text-azul hover:bg-azul/10"
              >
                {rotulo}
              </a>
            ))}
          </div>
        </nav>

        <Secao id="primeiros-passos" titulo="Primeiros passos">
          <Passos>
            <li>
              Entre com o e-mail cadastrado pela direção e a sua senha. Se a senha ainda for temporária, o sistema vai
              pedir para criar uma nova em <strong>Minha senha</strong> antes de liberar as outras telas.
            </li>
            <li>
              No topo da tela: <strong>Minha senha</strong> altera a senha (mínimo de 8 caracteres),{" "}
              <strong>Ajuda</strong> abre este guia, <strong>Doc. Técnica</strong> abre a documentação para dirigentes e{" "}
              <strong>Sair</strong> encerra a sessão.
            </li>
            <li>
              Use o menu lateral para navegar. O <strong>Dashboard</strong> é fixo na primeira posição. Depois vêm as
              pastas recolhíveis em <strong>ordem alfabética</strong>: <strong>Acessos</strong> (Acessos padrão e
              Usuários), <strong>Assinaturas</strong> (Documentos, Lote de
              documentos e Templates), <strong>Avaliação</strong> (Avaliações, Meu PPF, Meus Assessorados, Minhas
              Avaliações, Parecer, Questionários e Resultados), <strong>Cadastros</strong> (Fornecedores,
                            Jovens e Lenços), <strong>Calendário</strong> (Calendários, Consulta, Eventos e Parâmetro), <strong>Campanha</strong> (Cadastro de Campanha e Gestão de Campanha),{" "}
              <strong>Lista de Espera</strong> (Configuração, Ficha de Espera e Mensagens), <strong>Log</strong> (Log de
              Acesso e Log de Backup), <strong>Loja</strong> (Categorias, Compras, Consulta de pedidos, Estoque,
              Faltantes, Pedidos e Produtos) e <strong>Pessoas</strong> (Funções, Pessoas, Ramos, Seções, Situações e
              Tipos de pessoa). No fim ficam os links soltos, também em ordem alfabética: <strong>Fornecedores</strong>{" "}
              (consulta somente leitura), <strong>Lenços</strong> e <strong>Promessas</strong>. No celular, a folha do
              menu (☰) segue a mesma ordem e reúne os links soltos no bloco “Geral” ao final. Clique no ▶ para abrir uma
              pasta. A <strong>Entrega de blocos</strong> não aparece no menu nem nos cartões ou no detalhe da campanha.
              O item com fundo branco e texto azul indica a tela atual.
            </li>
            <li>
              Se aparecer “Nenhum menu liberado” ou “Acesso não liberado”, seu cadastro ainda não tem liberações ou está
              inativo. Procure a direção do grupo.
            </li>
          </Passos>
          <Nota>
            Este guia é livre para qualquer pessoa logada: ele fica no cabeçalho, não ocupa o menu lateral e não depende
            das liberações da tabela de acessos.
          </Nota>
        </Secao>

        <Secao id="dashboard" titulo="Dashboard" rota="/">
          <p>
            É a página inicial. Se o seu usuário tiver a chave do Dashboard, você cai nela ao entrar; se não tiver, o
            sistema abre a primeira tela liberada. No topo aparecem seu nome, cargo e a avaliação aberta mais recente
            (ou “Nenhuma avaliação aberta”).
          </p>
          <Itens>
            <li>
              <strong>Pizza da campanha:</strong> para dirigentes, é o primeiro bloco do Dashboard quando existe uma
              campanha com status <strong>iniciada</strong>. Mostra a campanha mais recente com três partes exclusivas:
              acertados (bilhetes vendidos), entregues pendentes (recebidos e ainda não vendidos) e aguardando (os que
              ainda não foram entregues). Se não houver campanha iniciada, esse bloco não aparece.
            </li>
            <li>
              <strong>Associados por situação:</strong> gráfico de barras com a quantidade de associados e o tempo médio
              na situação. Só entram associados ativos e que fazem parte do grupo. A ordem das situações é fixa:
              Formação não iniciada, Curso Preliminar, Nível Preliminar, Curso Intermediário, Nível Intermediário, Curso
              Avançado e Nível Avançado; quem está sem situação fica por último. Esse bloco exige a liberação de
              Resultados. A antiga tabela de associados não é mais exibida.
            </li>
            <li>
              <strong>Associados por Ramos e Jovens por ramo:</strong> para dirigentes, dois gráficos adicionais mostram o
              total de adultos ativos do grupo em cada ramo (inclusive “Sem ramo”) e de jovens ativos somente em
              Filhotes, Lobinho, Escoteiro, Sênior e Pioneiro — ramos fixos, independentemente do cadastro da tabela de
              ramos. Esses são os três gráficos de associados e jovens do Dashboard. O gráfico de jovens tem filtro por ramo: o dirigente
              pode escolher um ramo ou ver todos; o escotista vê automaticamente somente o ramo do próprio usuário, sem
              possibilidade de trocar.
            </li>
            <li>
              <strong>Promessas do ramo:</strong> para escotistas, mostra quem completa anos de promessa no mês atual,
              no mesmo ramo do usuário, com Nome, Tipo, Registro, Data, Dedução, Anos de promessa e Anos no ramo. Quem
              tem liberação de Resultados não vê esse bloco, pois já acompanha os resultados gerais.
            </li>
            <li>
              <strong>Sem promessa / acolhida:</strong> logo abaixo, para escotistas, lista os adultos e jovens ativos
              do próprio ramo que ainda não têm promessa registrada — ou acolhida, no caso dos filhotes — com Nome,
              Tipo, Registro, Data do registro, Tempo até hoje e Situação. A lista não depende do mês.
            </li>
            <li>
              Associados que não fazem parte do grupo veem o aviso de que seu acesso está limitado a Meus Assessorados.
            </li>
          </Itens>
        </Secao>

        <Secao id="jovens" titulo="Jovens" rota="/jovens">
          <p>Cadastro e acompanhamento dos jovens, com cálculo automático de anos de promessa e de tempo no ramo.</p>
          <Itens>
            <li>
              <strong>Busca:</strong> informe parte do nome (acentos e maiúsculas são ignorados) e clique em{" "}
              <strong>Pesquisar</strong>. A lista só aparece depois da pesquisa. Use <strong>Mostra Inativos</strong> para
              incluir jovens inativados e <strong>Limpar filtro</strong> para recomeçar.
            </li>
            <li>
              <strong>Ramo:</strong> dirigentes (função que avalia e linha Dirigente) podem escolher um ramo ou{" "}
              <strong>Todos os ramos</strong>, tanto na listagem quanto no gráfico do Dashboard. Quem não é dirigente fica
              limitado ao próprio ramo: na listagem não recebe o filtro e no Dashboard vê o ramo fixado. Qualquer pessoa
              com acesso a Jovens pode cadastrar ou editar jovens de qualquer ramo.
            </li>
            <li>
              <strong>Cadastrar:</strong> abre o formulário na própria tela. Registro (alfanumérico), Nome, CPF,
              E-mail, Seção (que define o Ramo), Primeiro responsável e Segundo responsável (ambos opcionais),
              Data de registro, Data de nascimento e Data da medalha Bons Serviços.
            </li>
            <li>
              Depois do campo <strong>Ativo</strong> vêm os blocos por ramo. Em Filhotes vale a data de acolhida; em
              Lobinho, Escoteiro, Sênior e Pioneiro informe data de passagem, data da promessa e dedução em anos. A
              prévia mostra os anos calculados até o fim do mês, o total de deduções e os anos em cada ramo.
            </li>
            <li>
              Ao desmarcar Ativo, o sistema registra a data e quem inativou. Na linha de um jovem use{" "}
              <strong>Editar</strong> para corrigir os dados. Registro duplicado é recusado.
            </li>
            <li>
              <strong>Importar do Paxtu:</strong> a importação é feita nesta tela, com o login do Paxtu informado na
              hora. Em <strong>Importar novos Jovens</strong>, o sistema traz Registro, Nome, CPF, Nascimento, E-mail,
              a Seção correspondente ao ramo do Paxtu e os dois responsáveis (procura pelo CPF no cadastro de Pessoas e
              cria se não existir; responsável sem CPF não é importado e não gera aviso). Em <strong>Atualizar
              dados</strong>, o sistema compara jovem a jovem e corrige o que estiver diferente — inclusive a Seção,
              quando o ramo do Paxtu apontar para outra.
            </li>
          </Itens>
        </Secao>

        <Secao id="promessas" titulo="Promessas" rota="/promessas">
          <p>
            Acompanha as promessas (e a acolhida dos filhotes). A tela abre sempre no mês atual e mostra duas visões
            separadas.
          </p>
          <Itens>
            <li>
              <strong>Filtros:</strong> Seletor de mês e, para dirigentes, o campo <strong>Ramo</strong> com o botão{" "}
              <strong>Filtrar</strong>. A opção <strong>Todos</strong>, selecionada por padrão, mostra os registros de
              todos os ramos no mês escolhido. Quem não é dirigente fica preso ao próprio ramo.
            </li>
            <li>
              <strong>Tabela principal:</strong> pessoas com promessa/acolhida no mês escolhido. Colunas: Nome, Tipo,
              Ramo, Registro, Data, Dedução, Anos de promessa e Anos no ramo.
            </li>
            <li>
              <strong>Sem promessa / acolhida:</strong> quem ainda não tem o registro — acolhida para filhotes, promessa
              para os demais. Mostra Nome, Tipo, Ramo, Registro, Data do registro, Tempo até hoje e Situação.
            </li>
          </Itens>
          <Nota>
            A lista “Sem promessa / acolhida” não é afetada pelo mês. Para não dirigentes ela usa o ramo do próprio
            usuário; para dirigentes ela acompanha o ramo escolhido no filtro da tela — ou todos os ramos, quando a
            opção <strong>Todos</strong> está selecionada.
          </Nota>
        </Secao>

        <Secao id="lencos" titulo="Lenços" rota="/lencos">
          <p>Registro dos lenços trocados pelo grupo, com consulta por UF e fotos do lenço e da entrega.</p>
          <Itens>
            <li>
              <strong>Consulta:</strong> mostra o último lenço trocado (com fotos), o gráfico <strong>Lenços por UF</strong>{" "}
              e a tabela de todos os lenços. Clique em uma UF no gráfico para filtrar; use{" "}
              <strong>Limpar filtro (UF)</strong> para voltar. Não há botão de cadastro nesta tela.
            </li>
            <li>
              <strong>Cadastro:</strong> fica em <strong>Cadastros › Lenços</strong>. Informe grupo escoteiro, número do
              lenço (até 4 casas), UF, data, nome do escoteiro, nome no Arara Azul, nome da atividade em uma linha e
              observação. As datas usam o campo de data do navegador.
            </li>
            <li>
              As fotos aceitas são JPG, PNG e WEBP, de até 5 MB cada. Ficam armazenadas de forma privada e são exibidas
              por links temporários válidos por 1 hora. Na consulta individual é possível editar o cadastro; a exclusão
              não pede confirmação, então tenha cuidado.
            </li>
          </Itens>
        </Secao>

        <Secao id="cadastros" titulo="Cadastros">
          <p>
            O submenu <strong>Cadastros</strong> reúne Fornecedores, Jovens e Lenços (cadastro). <strong>Acessos
            padrão</strong> e <strong>Usuários</strong> (cadastro de Associados) ficam no submenu <strong>Acessos</strong>.
            Ramos, Seções, Funções, Situações, Pessoas e Tipos de pessoa ficam no
            submenu <strong>Pessoas</strong>. Avaliações e Questionários ficam no submenu <strong>Avaliação</strong>, e
            Cadastro de Campanha e Gestão de Campanha ficam no submenu <strong>Campanha</strong>. Cada item pode ser
            liberado separadamente na tela de acessos.
          </p>
          <ul className="ml-5 list-disc space-y-2">
            <li>
              <strong>Jovens:</strong> cadastro e acompanhamento dos jovens. Ficou aqui junto aos demais cadastros; a
              consulta de lenços continua no item “Lenços”. A liberação usa a chave <code>jovens</code>.
            </li>
            <li>
              <strong>Associados:</strong> o formulário cria o login e o cadastro de adultos. Campos principais: Nome,
              Registro (até 15 caracteres), E-mail de login, Linha de atuação, Função, Ramo, Situação, APF, datas de
              situação e promessa, dedução e a prévia de anos de promessa. A senha inicial tem no mínimo 8 caracteres e
              o adulto é obrigado a trocá-la no primeiro acesso. Os checkboxes definem se a pessoa faz parte do grupo,
              se pode acessar Cadastros e se está ativa. O botão <strong>Salvar e ir aos acessos</strong> grava e abre
              direto a tela de liberações. Na lista, use <strong>Filtrar</strong>, <strong>Definir</strong> (acessos) e{" "}
              <strong>Editar</strong>; na edição há também <strong>Redefinir senha</strong> /{" "}
              <strong>Criar acesso</strong>. Não é possível inativar a si mesmo.
            </li>
            <li>
              <strong>Acessos:</strong> tela “Liberação de menus”. Marque uma a uma as telas que o associado pode usar e
              clique em <strong>Salvar liberações</strong>. Em <strong>Copiar permissões de</strong>, escolha o associado
              de origem e clique em <strong>Copiar permissões</strong>: as marcas dele substituem as do associado atual e
              já ficam gravadas. Ao editar o próprio usuário, Associados, Log de Acesso e Log de Backup ficam protegidos
              (“mantido”).
            </li>
            <li>
              <strong>Fornecedores:</strong> cadastro de serviços, materiais e locações. Campos: Nome, Tipo (Serviço,
              Material ou Locação), Endereço, Localização, Telefone, Celular, Nome do contato, E-mail e Descrição dos
              serviços/materiais. Nome é obrigatório e é preciso informar telefone ou celular: telefone com máscara{" "}
              <code>(99) 9999-9999</code> e celular com máscara <code>(99) 99999-9999</code>. Em <strong>Consultar</strong>,
              digite uma palavra do nome ou da descrição (por exemplo, <code>cisal</code>) e clique em{" "}
              <strong>Buscar</strong>: a busca ignora acentos, ordena por relevância e aceita aspas para frase exata,{" "}
              <code>OR</code> e <code>-</code>. Use <strong>Novo fornecedor</strong> para incluir e, em cada registro,{" "}
              <strong>Editar</strong> ou <strong>Excluir</strong>. O cadastro só aparece para quem tem a liberação específica
              “Fornecedores”. Em <strong>Fornecedores</strong>, fora de Cadastros, a mesma busca funciona sem botões de
               alteração; essa liberação pode ser dada só a quem deve consultar. Em cada resultado da consulta há o botão{" "}
              <strong>WhatsApp</strong>: ele abre o aplicativo com os dados do fornecedor já escritos na mensagem para
               você escolher o contato e enviar. Nada é enviado automaticamente.
            </li>
            <li>
              <strong>Cadastro de Campanha:</strong> cria a campanha com título, período, data do sorteio,
              bilhete em reais, prêmios e descritivo. Escolha o <strong>Tipo de controle</strong>:
              <strong>Bloco</strong> (rifa tradicional com blocos, folhas e numeração) ou
              <strong>Ingresso</strong> (quantidade total planejada, sem blocos nem numeração). No modo
              Bloco, na lista editável informe as <strong>folhas</strong> por bloco e clique em
              <strong>Gerar blocos</strong> (em branco gera 1 bloco). A folha inicial e a final ficam
              gravadas; o total de folhas e o valor total aparecem no rodapé. Depois de gerar, blocos
              novos entram pelo detalhe da campanha e não recalculam os anteriores. No modo Ingresso,
              informe a <strong>Quantidade total planejada</strong> de ingressos. Para
              <strong>finalizar</strong>, descreva os ganhadores.
            </li>
            <li>
              <strong>Avaliações:</strong> uma avaliação nasce como <strong>Rascunho</strong> e passa a{" "}
              <strong>Aberta</strong> quando você gera as avaliações individuais. Crie com Descrição, Questionário, Prazo
              e a opção de gerar PPF ao concluir a etapa do APF. Use <strong>Gerar avaliações</strong> ou{" "}
              <strong>Incluir novos adultos</strong> para selecionar os participantes. Em avaliações abertas é possível
              editar a opção de PPF e <strong>Cancelar avaliação</strong> (quando há respostas, é preciso digitar
              CANCELAR). Excluir só é permitido quando não há respostas.
            </li>
            <li>
              <strong>Questionários:</strong> cadastre o questionário e suas etapas. Cada etapa define quem responde (
              <strong>Associado</strong>, <strong>APF</strong> ou <strong>Diretor</strong>), se pontua (
              <strong>Pontua</strong> ou <strong>Não Pontua</strong>), a nota mínima e as perguntas. Perguntas podem ser <strong>Pontuada</strong> (com opções e notas) ou{" "}
              <strong>Descritiva</strong> (texto livre, com limite de 2000 caracteres na resposta). Perguntas com
              respostas não mudam de tipo e não podem ser excluídas.
            </li>
            <li>
              <strong>Lenços:</strong> cadastro e edição dos registros de lenços. Número e UF ficam na mesma linha; a
              observação ocupa uma linha e, abaixo dela, vêm a foto do lenço e a foto da entrega, uma por linha. A
              consulta fica no item separado “Lenços”, nos links soltos no fim do menu.
            </li>
          </ul>
        </Secao>

        <Secao id="calendario" titulo="Calendário">
          <p>
            O submenu <strong>Calendário</strong> reúne <strong>Calendários</strong> e <strong>Eventos</strong>. Um
            calendário pode ficar vinculado a uma seção (o calendário da seção) ou ser geral, e tem uma cor que o
            identifica nos eventos.
          </p>
          <Itens>
            <li>
              <strong>Calendários:</strong> informe a Descrição, a Seção (opcional — sem seção vale como calendário
              geral) e a Cor, e clique em <strong>Salvar calendário</strong>. Calendário com eventos cadastrados não
              pode ser excluído.
            </li>
            <li>
              <strong>Eventos:</strong> informe o Calendário, o Título, a Data inicial (a Hora inicial é opcional —
              campos separados), a Data final e a Hora final (também opcionais), o Nome do local, o Endereço e a
              Localização (link do mapa). O sistema valida que o fim do evento não vem antes do início.
            </li>
            <li>
              <strong>Quem escolhe o calendário:</strong> diretores (função que avalia) escolhem qualquer calendário.
              Os demais recebem automaticamente o calendário da própria seção; se a seção não tiver calendário
              cadastrado, o evento não pode ser salvo até a direção criar um em Calendários.
            </li>
            <li>
            <li>
              <strong>Consulta:</strong> a agenda mensal do Grupo, somente leitura. Diretores podem exibir todos os
              calendários; os demais veem os calendários gerais e o da própria seção. Em ambos os casos, cada calendário
              pode ser marcado/desmarcado a qualquer momento (clique em <strong>Atualizar</strong> para aplicar) e a
              navegação entre meses (◀, ▶ e Hoje) preserva a sua seleção. Eventos com data final aparecem em todos os
              dias que ocupam.
            </li>
            <li>
              <strong>Parâmetro:</strong> registro único usado pelos processos do sistema. Hoje guarda o{" "}
              <strong>código IBGE do município</strong>, a <strong>chave da FeriadosAPI</strong>, o{" "}
              <strong>calendário da importação</strong> e o <strong>ano</strong>. O formulário fica sempre preenchido —
              salvar atualiza o registro, não cria outro. O botão <strong>Buscar feriados</strong> consulta a{" "}
              FeriadosAPI (feriadosapi.com — nacionais, estaduais da UF do IBGE e municipais; Goiânia é capital, então
              é grátis no plano Free) e mostra a prévia com “novo” ou “já existe”; ao confirmar, cada feriado é gravado
              como evento com <strong>horário 00:00 (dia inteiro)</strong> e aparece na Consulta com o marcador{" "}
              <strong>★</strong> (borda tracejada). Feriados já existentes no calendário (mesma data e nome) nunca são
              duplicados.
            </li>
            <li>
              <strong>Liberações:</strong> as chaves são <code>calendarios</code> (Calendários),{" "}
              <code>calendario_eventos</code> (Eventos), <code>calendario_consulta</code> (Consulta) e{" "}
              <code>parametro</code> (Parâmetro), configuradas na tela de Acessos como qualquer módulo.
            </li>
            </li>
          </Itens>
        </Secao>

        <Secao id="pessoas" titulo="Pessoas" rota="/assinatura/pessoas">
          <p>
            O submenu <strong>Pessoas</strong> reúne Funções, Pessoas, Ramos, Seções, Situações e Tipos de pessoa. Antes
            estavam espalhados entre <strong>Cadastros</strong> e <strong>Assinaturas</strong>; agora ficam juntos neste
            único grupo, que também organiza o bloco correspondente nas telas de <strong>Acessos</strong> e{" "}
            <strong>Acessos padrão</strong>.
          </p>
          <Itens>
            <li>
              <strong>Pessoas:</strong> cadastro de pessoas com Nome, CPF, E-mail, Data de nascimento, Fone, Número de
              registro, Endereço, Profissão, Seção (que define o Ramo), Situação, APF, Tipos de pessoa e Funções. Serve
              de base para os signatários/envios de assinatura e para os padrões de acesso de Responsável e Voluntário.
              Possui botão <strong>Importar Paxtu</strong>. A chave de liberação é <code>assinatura_pessoas</code>.
            </li>
            <li>
              <strong>Ramos, Seções, Funções e Situações:</strong> tabelas básicas usadas em filtros e cadastros. Adicione
              com <strong>Adicionar</strong>, edite no próprio registro e confirme com <strong>Salvar</strong>. Para
              excluir, clique na lixeira e depois em <strong>Confirmar exclusão</strong>. Em Funções, o checkbox{" "}
              <strong>Avalia (diretor)</strong> identifica quem pode avaliar; itens em uso não podem ser excluídos.
            </li>
            <li>
              <strong>Tipos de pessoa:</strong> tipos usados para classificar as pessoas (ex.: Responsável, Voluntário) e
              para definir signatários por tipo no template. Informe <strong>Nome do tipo</strong> e <strong>Ativo</strong>{" "}
              e clique em <strong>Adicionar tipo</strong>. Nome repetido é recusado e tipos com pessoas vinculadas não
              podem ser excluídos. A chave de liberação é <code>assinatura_tipos_pessoa</code>.
            </li>
          </Itens>
          <Nota titulo="Importante">
            As chaves de permissão não mudaram. Quem já tinha acesso continua acessando normalmente — muda só a pasta
            onde o item aparece.
          </Nota>
        </Secao>

        <Secao id="assinaturas-govbr" titulo="Assinaturas (GOV.br)" rota="/assinatura/templates">
          <p>
            O submenu <strong>Assinaturas</strong> reúne <strong>Templates</strong>, <strong>Lote de documentos</strong>{" "}
            e <strong>Documentos</strong>. O cadastro de <strong>Pessoas</strong> e de <strong>Tipos de pessoa</strong>{" "}
            agora fica no menu <strong>Pessoas</strong>.
          </p>
          <Itens>
            <li>
              <strong>Template:</strong> defina Nome, Cabeçalho (opcional), Conteúdo com placeholders e os{" "}
              <strong>Signatários do template</strong>.
            </li>
            <li>
              <strong>Sem local de assinatura no texto:</strong> como a assinatura é feita no <strong>GOV.br</strong>,
              não existe mais o botão “+ Local de assinatura”, nem marcadores{" "}
              <code>{"{{assinatura_1}}"}</code>, nem a coluna “Local”. No GOV.br você marca visualmente onde cada
              pessoa assina. Tags antigas <code>{"{{assinatura_N}}"}</code> são removidas automaticamente ao salvar o
              template e ao gerar os documentos, para não aparecerem no PDF.
            </li>
            <li>
              <strong>Signatários continuam no template:</strong> informe Tipo (Pessoa fixa ou Tipo de pessoa),
              Pessoa/Tipo, Quantidade, Ordem (sequência), Rótulo e Obrigatório. Eles são usados para{" "}
              <strong>gerar os envios</strong>.
            </li>
            <li>
              <strong>Geração de lote liberada:</strong> em <strong>Assinaturas › Lote de documentos</strong>, basta
              escolher template ativo, datas e pessoas. O sistema preenche os placeholders e gera os documentos com os
              signatários, <strong>sem exigir local de assinatura marcado no texto</strong>.
            </li>
          </Itens>
        </Secao>

        <Secao id="campanhas" titulo="Campanhas e rifas" rota="/campanhas">
          <p>
            Três telas complementares: <strong>Cadastro de Campanha</strong> e
            <strong>Gestão de Campanha</strong> (ambas no submenu Campanha) e
            <strong>Entrega de blocos</strong> (tela própria, sem botão nas telas de campanhas). Cada
            campanha pode ser do tipo <strong>Bloco</strong> (com blocos e numeração) ou
            <strong>Ingresso</strong> (quantidade total planejada, entregas avulsas por quantidade).
          </p>
          <Itens>
            <li>
              <strong>Cadastro:</strong> o valor do bilhete é obrigatório e aparece com máscara
              <code>R$ ...</code>. No modo Bloco,
              <strong>Valor do bloco = valor do bilhete × folhas do bloco</strong>. Cada bloco tem sua
              própria quantidade de folhas e sua numeração inicial/final. A lista permite editar folhas
              e numeração antes de gerar; após gerar, use o detalhe da campanha para incluir, editar ou
              excluir blocos disponíveis. No modo Ingresso, o valor total é
              <strong>valor do bilhete × quantidade total planejada</strong>.
            </li>
            <li>
              <strong>Consulta:</strong> campanhas em aberto vêm primeiro e finalizadas depois. Os
              cartões mostram bilhetes, entregues, aguardando acerto, acertados, valor acertado e
              devolvidos. Abra <strong>Movimento</strong> para o detalhe da campanha.
            </li>
            <li>
              <strong>Movimento (Bloco):</strong> no detalhe, para cada bloco use
              <strong>Retirar</strong> (sempre do bloco inteiro) ou <strong>Acertar</strong>: o
              formulário abre em uma tela própria e fecha ao concluir; a lista de blocos só atualiza
              as informações das linhas. Depois do acerto o botão fica <strong>Encerrado</strong>. A
              situação <strong>Aguardando</strong> indica bloco retirado e ainda não acertado.
            </li>
            <li>
              <strong>Movimento (Ingresso):</strong> no detalhe, use
              <strong>Registrar entrega</strong> para informar a quantidade entregue, a pessoa e a
              data; cada confirmação gera uma nova linha na grade. Depois use
              <strong>Acertar</strong> para informar a quantidade vendida e o valor acertado. A
              situação <strong>Aguardando</strong> indica entrega registrada e ainda não acertada.
            </li>
            <li>
              <strong>Quando pode distribuir:</strong> Retirar/Acertar/Registrar entrega só é
              permitido quando a campanha está com status <strong>iniciada</strong>. Com campanha em{" "}
              <strong>rascunho</strong> (antes de iniciar) ou <strong>finalizada</strong>, a
              distribuição fica bloqueada.
            </li>
            <li>
              <strong>Entrega de blocos (tela própria):</strong> escolha a campanha no seletor. No modo
              Bloco, para cada bloco use <strong>Retirar</strong> ou <strong>Acertar</strong>. No modo
              Ingresso, use <strong>Registrar entrega</strong> e depois <strong>Acertar</strong> nas
              entregas registradas.
            </li>
            <li>
              No campo de pessoa, digite ou escolha um nome da lista: o tipo vem entre parênteses, como{" "}
              <code>Nome (Associado)</code> ou <code>Nome (Jovem)</code>. O nome do terceiro vai em uma linha separada.
            </li>
            <li>
              O acerto pode ser parcial: informe <strong>Quantidade acertada / vendida</strong> e a data.{" "}
              <strong>Valor do acerto = quantidade vendida × valor do bilhete</strong>; após o acerto, o restante volta
              como <strong>Devolvido</strong>. Enquanto o bloco está <strong>Disponível</strong> ou{" "}
              <strong>Aguardando</strong>, o Devolvido é <strong>0</strong>. Os totais aparecem no rodapé da tabela.
            </li>
          </Itens>
          <Nota>
            A liberação <code>campanha</code> permite cadastrar e alterar em Cadastro de Campanha; <code>campanhas</code>{" "}
            dá acesso somente leitura à tela Gestão de Campanha; <code>entregablocos</code> permite retirar e acertar na
            tela própria de entrega, sem mexer no cadastro.
          </Nota>
        </Secao>

        <Secao id="minhas-avaliacoes" titulo="Minhas Avaliações" rota="/minhas-avaliacoes">
          <p>Avaliações atribuídas a você. Na lista aparecem descrição, prazo, selo de situação e barra de progresso.</p>
          <Itens>
            <li>
              Situações possíveis: <strong>Não iniciada</strong>, <strong>Em andamento</strong>,{" "}
              <strong>Prazo vencido</strong> e <strong>Concluída</strong>. No dia do prazo ainda dá para responder.
            </li>
            <li>
              Abra com <strong>Responder</strong>, <strong>Continuar</strong> ou <strong>Ver respostas</strong>. Cada
              etapa mostra o código e a pergunta; assinale uma opção ou escreva a resposta descritiva.
            </li>
            <li>
              Use <strong>Salvar respostas</strong> para gravar parcialmente e voltar depois.{" "}
              <strong>Concluir avaliação</strong> só é habilitado quando todas as perguntas da sua etapa foram
              respondidas; depois de concluída, a etapa fica somente leitura.
            </li>
            <li>
              A conclusão segue a ordem: <strong>associado → APF → direção</strong>. Você não consegue concluir a sua
              parte novamente após o envio, e a nota só aparece quando a avaliação está concluída.
            </li>
          </Itens>
        </Secao>

        <Secao id="meu-ppf" titulo="Meu PPF" rota="/meu-ppf">
          <p>
            O Plano Pessoal de Formação é gerado automaticamente quando o seu APF conclui uma avaliação marcada com
            “Gerar PPF”. Ele reúne as perguntas em que a resposta ficou abaixo da nota mínima.
          </p>
          <Itens>
            <li>
              Na lista, planos <strong>Abertos</strong> aparecem primeiro. Abra com <strong>Abrir PPF</strong>.
            </li>
            <li>
              Para cada item gerado, preencha <strong>Ação que será realizada</strong> e{" "}
              <strong>Data prevista</strong> e clique em <strong>Salvar PPF</strong>. Esses itens não podem ser
              excluídos.
            </li>
            <li>
              Em <strong>Itens adicionados por mim</strong> você pode incluir, editar e excluir itens próprios com
              Descrição e Data prevista.
            </li>
            <li>
              Com o plano pronto, use <strong>Gerar relatório em PDF</strong> — o arquivo é baixado no formato usado
              para envio no paxtu100. Quando o PPF é fechado, tudo fica somente leitura.
            </li>
          </Itens>
        </Secao>

        <Secao id="meus-assessorados" titulo="Meus Assessorados" rota="/meus-assessorados">
          <p>
            Área do APF (assessor pessoal de formação). A lista mostra os adultos vinculados a você no campo “APF” do
            cadastro; clique em <strong>Ver avaliações</strong> para acompanhar cada um.
          </p>
          <Itens>
            <li>
              Por avaliação, veja a nota do associado, o prazo, as barras de progresso <strong>Associado</strong> e{" "}
              <strong>APF</strong> e os selos de conclusão.
            </li>
            <li>
              Com <strong>Ver respostas e responder</strong> você lê as respostas do associado e preenche a sua etapa de
              APF. O botão <strong>Concluir avaliação</strong> fica bloqueado enquanto o associado não concluir a dele.
            </li>
            <li>
              <strong>PPF (somente leitura)</strong> mostra o plano do assessorado como subsídio para a conversa com
              ele. Quem preenche ações e datas é o próprio associado.
            </li>
          </Itens>
        </Secao>

        <Secao id="parecer" titulo="Parecer" rota="/parecer">
          <p>
            Área da direção para registrar o parecer final. Só aparecem avaliações cujo questionário tenha uma etapa de
            nível <strong>Diretor</strong>.
          </p>
          <Itens>
            <li>
              A lista mostra prazo, situação e, para cada pessoa, se Associado, APF e Direção já concluíram. Use{" "}
              <strong>Dar parecer</strong> ou <strong>Ver parecer</strong>.
            </li>
            <li>
              Na tela de parecer você lê as respostas do associado e do APF (somente leitura) e responde à etapa da
              direção com <strong>Salvar respostas</strong> e <strong>Concluir avaliação</strong>.
            </li>
            <li>
              A conclusão da direção só é liberada depois que o associado e o APF concluíram as etapas anteriores.
            </li>
          </Itens>
        </Secao>

        <Secao id="resultados" titulo="Resultados" rota="/resultados">
          <p>Relatórios consolidados das avaliações por questionário, com radar de notas e situação dos participantes.</p>
          <Itens>
            <li>
              A tela abre vazia. Preencha <strong>Avaliação</strong> (parte do nome), <strong>De</strong> e/ou{" "}
              <strong>Até</strong> e clique em <strong>Consultar</strong>. O período considera a data de geração e o
              prazo de cada avaliação. Use <strong>Limpar filtro</strong> para recomeçar.
            </li>
            <li>
              Em <strong>Ver radar</strong>, o gráfico traz um polígono por associado e a média da avaliação. A legenda
              permite mostrar/ocultar pessoas, com atalhos <strong>Ocultar todos</strong> e <strong>Mostrar todos</strong>.
              São necessárias pelo menos três etapas pontuadas para desenhar o radar.
            </li>
            <li>
              O cartão <strong>Média da avaliação</strong> traz o percentual e a média por etapa; a tabela{" "}
              <strong>Associados e notas</strong> mostra Ramo, Associado, Situação e Nota.
            </li>
          </Itens>
        </Secao>

        <Secao id="acessolog" titulo="Log de Acesso" rota="/acessolog">
          <p>Consulta restrita à direção: registra quais telas foram visitadas, por quem e quando.</p>
          <Itens>
            <li>
              A tela abre vazia. Filtre por <strong>De</strong>, <strong>Até</strong> e, se quiser, por{" "}
              <strong>Usuário</strong>, depois clique em <strong>Consultar</strong>. Há também{" "}
              <strong>Limpar filtro</strong>.
            </li>
            <li>
              O resultado traz Data e hora, Usuário, Registro e Opção consultada, do mais recente para o mais antigo,
              limitado a 1000 registros. Cada mudança de tela gera uma entrada automaticamente.
            </li>
          </Itens>
          <Nota titulo="Importante">
            A liberação do Log de Acesso vale no menu e também na regra de leitura do banco: marcá-la ou desmarcá-la na
            tela de acessos altera os dois lados.
          </Nota>
        </Secao>

        <Secao id="logbackup" titulo="Log de Backup" rota="/log-backup">
          <p>Consulta restrita à direção: mostra o resultado de cada execução do backup diário.</p>
          <Itens>
            <li>
              A tabela já vem carregada, do mais recente para o mais antigo; não há filtro de período, porque só os
              últimos 30 dias ficam gravados.
            </li>
            <li>
              Cada linha traz Data e hora, Status (Sucesso ou Erro) e o Retorno do erro. Em caso de sucesso o campo de
              erro fica vazio; em caso de falha ele traz a mensagem capturada da execução.
            </li>
            <li>
              A cada gravação o sistema remove automaticamente os registros com mais de 30 dias. Não é preciso limpar
              nada manualmente.
            </li>
          </Itens>
          <Nota titulo="Importante">
            A liberação <strong>Log de Backup</strong> vale no menu, na rota e na leitura da tabela no banco. Quem já
            tinha Log de Acesso recebeu essa liberação automaticamente na atualização.
          </Nota>
        </Secao>

        <Secao id="loja" titulo="Loja: pedidos, compras e estoque" rota="/loja/pedidos">
          <p>
            Controla o estoque dos produtos, os pedidos dos ramos e as compras que repõem o estoque. O valor dos
            itens serve só para saber quanto cada ramo consumiu: não há pagamento no sistema.
          </p>
          <Itens>
            <li>
              <strong>Categorias e Produtos</strong>: cadastros da loja. A imagem do produto é opcional (JPG/PNG,
              até 1 MB) e o estoque nunca é editado por ali: só muda por compra, atendimento ou estorno.
            </li>
            <li>
              <strong>Pedidos</strong>: monte o pedido com os produtos e as quantidades. Pode pedir mais do que o
              estoque. Dirigente escolhe a seção do pedido; os demais pedem para a própria seção.
            </li>
            <li>
              <strong>Consulta de pedidos</strong>: abre com os pedidos abertos e permite filtrar por status,
              período e ramo (dirigente). Ao abrir um pedido, o dirigente pode atender, cancelar ou estornar cada
              item; o pedido encerra sozinho quando não há mais pendência e reabre se houver estorno.
            </li>
            <li>
              <strong>Compras</strong>: a compra nasce como rascunho (não mexe no estoque). Ao atualizar, as
              quantidades entram no estoque. Só dirigente pode reabrir ou excluir, e o estoque é recomposto com
              bloqueio se ficar negativo.
            </li>
            <li>
              <strong>Faltantes</strong>: mostra produtos cujo pendente nos pedidos abertos supera o estoque,
              para apoiar as compras. É só consulta.
            </li>
          </Itens>
          <Nota titulo="Importante">
            As permissões da Loja são separadas por menu (Categorias, Produtos, Pedidos, Consulta de pedidos, Compras
            e Faltantes) e são liberadas em Usuário → acessos. Dirigente atende, cancela e estorna; usuário comum
            vê apenas os pedidos do seu ramo.
          </Nota>
        </Secao>

        <Secao id="permissoes" titulo="Permissões: como funcionam">
          <p>
            O controle de acesso é feito pela tabela de liberações do usuário: <strong>só a tabela manda</strong>. Cada
            módulo corresponde a uma chave; se a chave não estiver liberada, o item não aparece no menu e a rota é
            bloqueada.
          </p>
          <Itens>
            <li>
              Ser membro do grupo ou ocupar determinado cargo <strong>não libera menus por si só</strong>. Esses dados
              apenas definem as liberações iniciais no momento em que o associado é criado. Depois disso, a tela de
              acessos é a fonte da verdade.
            </li>
            <li>
              Na criação de um usuário manual, a semeadura inicial libera somente as consultas de <strong>Lenços</strong>{" "}
              e de <strong>Fornecedores</strong>; para Jovens e Pessoas (Responsável/Voluntário), as liberações iniciais
              vêm da tela <strong>Acessos padrão</strong>, quando configurada. O antigo campo “Permite acesso aos
              Cadastros” saiu do cadastro de usuário; as liberações ficam todas na tela de acessos.
            </li>
            <li>
              A condição de dirigente continua valendo para filtros de dados (ramo em Jovens e Promessas), mas não
              substitui a liberação da chave do menu. O mesmo vale para a função que avalia em relação às avaliações.
            </li>
            <li>
              Na barra lateral, somente o <strong>Dashboard</strong> é fixo na primeira posição. As pastas recolhíveis
              vêm em seguida em <strong>ordem alfabética</strong>: <strong>Acessos</strong>, <strong>Assinaturas</strong>, <strong>Avaliação</strong>,{" "}
              <strong>Cadastros</strong>, <strong>Calendário</strong>, <strong>Campanha</strong>, <strong>Lista de Espera</strong>, <strong>Log</strong>,{" "}
              <strong>Loja</strong> e <strong>Pessoas</strong>. Por último ficam os links soltos{" "}
              <strong>Fornecedores</strong> (consulta), <strong>Lenços</strong> e <strong>Promessas</strong>, também em
              ordem alfabética. No celular, a folha do menu segue a mesma ordem e reúne esses links soltos no bloco
              “Geral” no fim. Dentro de cada pasta, os itens também aparecem em ordem alfabética.
            </li>
          </Itens>
        </Secao>

        <Secao id="faq" titulo="Perguntas frequentes">
          <Itens>
            <li>
              <strong>Por que não vejo um módulo no menu?</strong> Porque a chave correspondente não está liberada para
              o seu usuário. Peça à direção para ajustar em Acessos.
            </li>
            <li>
              <strong>Por que a Ajuda não aparece no menu?</strong> Porque ela fica no cabeçalho, ao lado de Minha senha
              e Sair, e é livre para todos os usuários logados.
            </li>
            <li>
              <strong>Não encontro o cadastro de lenços.</strong> Ele está dentro de Cadastros; a consulta é o item
              “Lenços” no menu lateral.
            </li>
            <li>
              <strong>Onde fica o cadastro de jovens?</strong> Dentro de <strong>Cadastros › Jovens</strong>. Ele usa a
              mesma chave de liberação de antes (<code>jovens</code>), então não é preciso ajustar os acessos por causa
              da mudança de lugar.
            </li>
            <li>
              <strong>Onde ficam Pessoas, Ramos, Seções, Tipos de pessoa, Situações e Funções?</strong> No menu{" "}
              <strong>Pessoas</strong>. Eles saíram de Cadastros e Assinaturas para ficar reunidos, mas as chaves de
              permissão são as mesmas: quem já tinha acesso continua acessando sem precisar de nova liberação.
            </li>
            <li>
              <strong>O que é “Não Pontua”?</strong> É o estado de uma etapa do questionário cujas respostas são
              registradas, mas não entram na nota. Aparece um único selo com esse texto; quando a etapa pontua, o selo
              mostra “Pontua”.
            </li>
            <li>
              <strong>Não vejo “Doc. Técnica” no topo.</strong> Esse link aparece somente para usuários da linha
              Dirigente com função que avalia. Ele abre a documentação técnica do sistema.
            </li>
            <li>
              <strong>Esqueci a senha.</strong> Se você ainda consegue entrar, use Minha senha no topo. Caso contrário,
              peça uma senha temporária à direção; ela será trocada no primeiro acesso.
            </li>
            <li>
              <strong>Uma data aparece como “—”.</strong> Significa que o campo não foi preenchido no cadastro da pessoa
              ou do jovem; edite o registro para completar.
            </li>
            <li>
              <strong>Concluí minha avaliação e agora?</strong> A etapa seguinte é do APF e depois da direção. Você pode
              acompanhar o andamento em Minhas Avaliações e, quando houver PPF, preencher as ações em Meu PPF.
            </li>
          </Itens>
        </Secao>

        <p className="mt-6 text-center text-xs text-gray-500">
          Gestão do Grupo · Grupo Escoteiro Arara Azul — em caso de dúvida, procure a direção do grupo.
        </p>
      </main>
    </Shell>
  );
}
