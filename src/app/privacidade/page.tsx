import type { Metadata } from "next";
import { PaginaPublica } from "@/components/PaginaPublica";

export const metadata: Metadata = { title: "Política de Privacidade · Gestão do Grupo" };

const CONTATO = process.env.NEXT_PUBLIC_CONTATO_EMAIL;
const POLITICA_FICHA_ESPERA = "https://sitearara.vercel.app/ficha-espera-arara-azul/politica-de-privacidade";

export default function Privacidade() {
  return (
    <PaginaPublica titulo="Política de Privacidade" atualizacao="3 de dezembro de 2026">
      <p>
        Este aplicativo é o sistema de gestão do Grupo Escoteiro Arara Azul (15º GO). Ele reúne a avaliação e o
        acompanhamento da formação dos adultos do grupo e demais rotinas administrativas: cadastros, lenços, campanhas,
        fornecedores, promessas, entrega de blocos e a gestão da Ficha de Espera. Esta política explica quais dados são
        tratados e para quê, conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).
      </p>

      <h2>Quais dados tratamos</h2>
      <ul>
        <li>
          Nome e e-mail do adulto, cadastrados pela diretoria do grupo, e a senha de acesso — esta é guardada de forma
          criptografada pelo serviço de autenticação e não é visível para a diretoria nem para os gestores.
        </li>
        <li>Linha de atuação (Escotista ou Dirigente), ramo, cargo, situação de formação e o APF responsável.</li>
        <li>Questionários, respostas e notas das avaliações, Planejamento Pessoal de Formação (PPF) e pareceres.</li>
        <li>
          Cadastros administrados no sistema: associados, jovens, promessas, lenços, campanhas e entrega de blocos,
          fornecedores, ramos, funções e situações.
        </li>
        <li>
          Dados da Ficha de Espera recebidos pelo formulário público do site — tratados também aqui para consulta,
          chamadas e mensagens, conforme a política específica indicada abaixo.
        </li>
        <li>
          Registros de segurança: log de acesso (quem entrou, quando) e log de backup, usados para auditoria e
          recuperação de dados.
        </li>
      </ul>

      <h2>Para que usamos</h2>
      <ul>
        <li>Identificar quem está acessando e liberar o acesso somente a adultos cadastrados e autorizados.</li>
        <li>Registrar a avaliação e acompanhar a formação de cada adulto.</li>
        <li>Manter o histórico das avaliações realizadas ao longo dos anos.</li>
        <li>Administrar os cadastros e as rotinas operacionais do grupo.</li>
        <li>Gerenciar a lista de espera e o contato com as famílias interessadas.</li>
        <li>Garantir a segurança do sistema por meio dos registros de acesso e de backup.</li>
      </ul>

      <h2>Como é feito o acesso</h2>
      <p>
        O acesso é por e-mail e senha. A recuperação de senha é feita por um link enviado ao e-mail cadastrado, válido
        por tempo limitado. Usamos apenas cookies essenciais para manter a sessão de login — não usamos cookies de
        publicidade nem rastreamento.
      </p>

      <h2>Quem pode ver</h2>
      <ul>
        <li>
          Cada pessoa vê apenas as telas liberadas para ela. O APF (assessor pessoal de formação) vê os seus
          assessorados; a diretoria tem as permissões de avaliação, cadastros e log que julgar necessárias.
        </li>
        <li>Não vendemos nem compartilhamos os dados com terceiros para fins comerciais ou de publicidade.</li>
      </ul>

      <h2>Ficha de Espera</h2>
      <p>
        A Ficha de Espera é preenchida por famílias externas ao sistema, em formulário público. Os dados chegam a este
        aplicativo para que a equipe faça o contato e o acompanhamento. O tratamento desses dados — incluindo dados de
        crianças e adolescentes — é descrito em uma política própria:{" "}
        <a
          className="text-azul underline"
          href={POLITICA_FICHA_ESPERA}
          target="_blank"
          rel="noreferrer"
        >
          Política de Privacidade da Ficha de Espera
        </a>
        .
      </p>

      <h2>Onde os dados ficam</h2>
      <p>
        Os dados são armazenados em serviços de nuvem contratados pelo grupo (Supabase, para o banco de dados e a
        autenticação, e Vercel, para a hospedagem do aplicativo), cujos servidores podem estar fora do Brasil. O e-mail
        de recuperação de senha é enviado pelo serviço de autenticação do Supabase; os e-mails de confirmação da Ficha
        de Espera são enviados pelo Resend. Usamos apenas cookies essenciais para manter a sessão de login.
      </p>

      <h2>Por quanto tempo</h2>
      <p>
        Mantemos os dados enquanto forem necessários ao acompanhamento da formação e à administração do grupo. Cadastros
        podem ser marcados como inativos, preservando o histórico das avaliações já realizadas.
      </p>

      <h2>Seus direitos</h2>
      <p>
        Você pode pedir à diretoria do grupo a confirmação do tratamento, o acesso, a correção ou a eliminação de seus
        dados, nos termos da LGPD.
      </p>

      <h2>Contato</h2>
      <p>
        Dúvidas ou pedidos sobre seus dados devem ser feitos à diretoria do Grupo Escoteiro Arara Azul
        {CONTATO ? <> pelo e-mail <a className="text-azul underline" href={`mailto:${CONTATO}`}>{CONTATO}</a></> : " pelos canais oficiais do grupo"}.
      </p>
    </PaginaPublica>
  );
}
