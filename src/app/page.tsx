import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarSessao } from "@/lib/eu";
import { primeiraRota } from "@/lib/menu";
import { Shell } from "@/components/Shell";
import { GraficoDistribuicao, type ItemDistribuicao } from "@/components/GraficoDistribuicao";
import { GraficoBarrasFichaEspera } from "@/components/GraficoBarrasFichaEspera";
import { GraficoPizzaCampanha, type DadosPizzaCampanha } from "@/components/GraficoPizzaCampanha";
import {
  metricasCampanha,
  type BlocoCampanha,
  type Campanha,
  type DistribuicaoCampanha,
} from "@/lib/campanhas";
import { tempoDesde, tempoMedioDesde } from "@/lib/tempo";
import { anosPromessa, fimMesAtualBR, MESES, mesAtualBR } from "@/lib/promessa";
import { dataBR } from "@/lib/data";
import { calcularJovem, dataPromessaOuAcolhida, RAMO_JOVEM } from "@/lib/jovem";
import {
  RAMOS_FICHA_ESPERA,
  ramoDaSecaoFichaEspera,
} from "@/lib/ficha-espera";

export const instant = false;

const SEM_SITUACAO = "Sem situaÃ§Ã£o";
const SEM_RAMO = "Sem ramo";

type ClienteSupabase = Awaited<ReturnType<typeof createClient>>;

async function carregarCampanhaIniciada(supabase: ClienteSupabase) {
  // Quando hÃ¡ mais de uma campanha iniciada, usa a de data inicial mais recente.
  const { data: campanhaData } = await supabase
    .from("campanha")
    .select("*")
    .eq("status", "iniciada")
    .order("datainicial", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!campanhaData) return null;

  const campanha = campanhaData as Campanha;
  const idcampanha = Number(campanha.idcampanha);
  const [blocos, distribuicoes] = await Promise.all([
    supabase.from("campanha_bloco").select("*").eq("idcampanha", idcampanha),
    supabase.from("campanha_distribuicao").select("*").eq("idcampanha", idcampanha),
  ]);

  return {
    campanha,
    blocos: (blocos.data ?? []) as BlocoCampanha[],
    distribuicoes: (distribuicoes.data ?? []) as DistribuicaoCampanha[],
  };
}

function dadosPizzaCampanha({
  campanha,
  blocos,
  distribuicoes,
}: NonNullable<Awaited<ReturnType<typeof carregarCampanhaIniciada>>>): DadosPizzaCampanha {
  const metricas = metricasCampanha(campanha, blocos, distribuicoes);
  const total = Math.max(0, metricas.total, metricas.entregues, metricas.vendidos);
  const entregues = Math.min(total, Math.max(0, metricas.entregues));
  // Acertados sÃ£o os bilhetes vendidos; entregues pendentes sÃ£o os recebidos
  // pelo responsÃ¡vel e ainda nÃ£o vendidos. "Aguardando" sÃ£o os nÃ£o entregues.
  const acertados = Math.min(entregues, Math.max(0, metricas.vendidos));

  return {
    titulo: campanha.titulo,
    total,
    acertados,
    entreguesPendentes: entregues - acertados,
    aguardando: total - entregues,
  };
}

// Ramos juvenis sÃ£o fixos, independentemente do cadastro da tabela public.ramo.
const RAMOS_JOVENS: Array<{ id: number; rotulo: string }> = [
  { id: RAMO_JOVEM.filhotes, rotulo: "Filhotes" },
  { id: RAMO_JOVEM.lobinho, rotulo: "Lobinho" },
  { id: RAMO_JOVEM.escoteiro, rotulo: "Escoteiro" },
  { id: RAMO_JOVEM.senior, rotulo: "SÃªnior" },
  { id: RAMO_JOVEM.pioneiro, rotulo: "Pioneiro" },
];

// Ordem fixa das situaÃ§Ãµes no grÃ¡fico da Home. SituaÃ§Ãµes fora desta lista
// (e "Sem situaÃ§Ã£o") vÃ£o para o fim, em ordem alfabÃ©tica.
const ORDEM_SITUACOES = [
  "FormaÃ§Ã£o nÃ£o iniciada",
  "Curso Preliminar",
  "NÃ­vel Preliminar",
  "Curso IntermediÃ¡rio",
  "NÃ­vel IntermediÃ¡rio",
  "Curso AvanÃ§ado",
  "NÃ­vel AvanÃ§ado",
];

const posicaoSituacao = (rotulo: string) => {
  const indice = ORDEM_SITUACOES.findIndex(
    (s) => s.localeCompare(rotulo, "pt-BR", { sensitivity: "base" }) === 0,
  );
  if (indice >= 0) return indice;
  return rotulo === SEM_SITUACAO ? ORDEM_SITUACOES.length : ORDEM_SITUACOES.length + 1;
};

type PessoaBruta = {
  idusuario: number;
  nome: string;
  idramo: number | null;
  idsituacao: number | null;
  datasituacao: string | null;
};
type Pessoa = { idusuario: number; nome: string; situacao: string; datasituacao: string | null };
type Ramo = { idramo: number; nome: string };
type RegistroRamo = { idramo: number | null };
type JovemRegistro = { idsecao: number | null };

type PromessaAdulto = {
  idusuario: number;
  nome: string;
  registro: string | null;
  idramo: number | null;
  datapromessa: string | null;
  deducaopromessa: number | null;
  datasituacao: string | null;
};

type PromessaJovem = {
  idjovem: number;
  nome: string;
  registro: string | null;
  idsecao: number | null;
  dataregistro: string | null;
  dataacolhida: string | null;
  datapassagemlobinho: string | null;
  datapromessalobinho: string | null;
  deducaolobinho: number | null;
  datapassagemescoteiro: string | null;
  datapromessaescoteiro: string | null;
  deducaoescoteiro: number | null;
  datapassagemsenior: string | null;
  datapromessasenior: string | null;
  deducaosenior: number | null;
  datapassagempioneiro: string | null;
  datapromessapioneiro: string | null;
  deducaopioneiro: number | null;
};

type LinhaPromessa = {
  tipo: "Adulto" | "Jovem";
  nome: string;
  registro: string | null;
  idramo: number | null;
  data: string | null;
  deducao: number | null;
  anosPromessa: number | null;
  anosNoRamo: number | null;
};

type SemPromessa = {
  tipo: "Adulto" | "Jovem";
  nome: string;
  registro: string | null;
  dataRegistro: string | null;
  situacao: string;
};

const mesDaData = (iso: string | null) => (iso ? Number(String(iso).slice(5, 7)) : null);

const anos = (valor: number | null) =>
  valor === null ? "â€”" : `${valor} ${valor === 1 ? "ano" : "anos"}`;

export default async function Home() {
  const supabase = await createClient();
  const sessao = await carregarSessao(supabase);
  if (!sessao) redirect("/login");
  const { eu, email } = sessao;

  if (!eu) {
    return (
      <Shell>
        <main className="max-w-xl p-6">
          <h1 className="text-xl font-semibold text-azul">Acesso nÃ£o liberado</h1>
          <p className="mt-2 text-sm">O e-mail {email} nÃ£o estÃ¡ cadastrado ou estÃ¡ inativo. Fale com a diretoria do grupo.</p>
        </main>
      </Shell>
    );
  }

  if (!eu.acessos.has("inicio")) redirect(primeiraRota(eu.acessos));

  const verResultados = eu.dirigente || eu.podeResultados;
  // Escotistas acompanham o grÃ¡fico de jovens do prÃ³prio ramo. Dirigentes e os
  // demais perfis veem todos os ramos, sem filtro.
  const verJovens = eu.escotista || verResultados;
  const ramoEscolhido = eu.escotista ? eu.idramo : null;
  const verFichaEspera = eu.acessos.has("fichaespera");

  const [pessoasBrutas, situacoes, avaliacao, ramos, jovensBruto, secoesBruto, campanhaIniciada, fichaEsperaBruta, fichaEsperaStatusNome] = await Promise.all([
    verResultados
      ? supabase
          .from("assinatura_pessoa")
          .select("idusuario, nome, idramo, idsituacao, datasituacao, membrogrupo")
          .eq("ativo", true)
          .eq("membrogrupo", true)
      : Promise.resolve({ data: [] as PessoaBruta[] }),
    verResultados
      ? supabase.from("situacao").select("idsituacao, situacao")
      : Promise.resolve({ data: [] as { idsituacao: number; situacao: string }[] }),
    supabase
      .from("avaliacao")
      .select("idavaliacao, descricao")
      .eq("status", "aberta")
      .order("prazo", { ascending: false })
      .limit(1)
      .maybeSingle(),
    eu.dirigente || verJovens
      ? supabase.from("ramo").select("idramo, nome").order("nome")
      : Promise.resolve({ data: [] as Ramo[] }),
    verJovens
      ? supabase.from("jovem").select("idsecao").eq("ativo", true)
      : Promise.resolve({ data: [] as JovemRegistro[] }),
    verJovens
      ? supabase.from("secao").select("idsecao, idramo")
      : Promise.resolve({ data: [] as { idsecao: number; idramo: number }[] }),
    eu.dirigente ? carregarCampanhaIniciada(supabase) : Promise.resolve(null),
    verFichaEspera
      ? supabase
          .from("ficha_espera_inscricao")
          .select("secao_ingresso")
          .eq("status", "lista_espera")
      : Promise.resolve({ data: [] as { secao_ingresso: string | null }[] }),
    verFichaEspera
      ? supabase
          .from("ficha_espera_status")
          .select("nome")
          .eq("codigo", "lista_espera")
          .eq("tipo", "inscricao")
          .maybeSingle()
      : Promise.resolve({ data: null as { nome: string } | null }),
  ]);

  const pizzaCampanha = campanhaIniciada ? dadosPizzaCampanha(campanhaIniciada) : null;

  const nomeSituacao = new Map((situacoes.data ?? []).map((s) => [s.idsituacao, s.situacao]));

  const pessoas: Pessoa[] = ((pessoasBrutas.data ?? []) as PessoaBruta[])
    .map((p) => ({
      idusuario: p.idusuario,
      nome: p.nome,
      situacao: (p.idsituacao != null ? nomeSituacao.get(p.idsituacao) : "") ?? "",
      datasituacao: p.datasituacao,
    }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" }));

  const contagem = new Map<string, { quantidade: number; datas: string[] }>();
  pessoas.forEach((p) => {
    const rotulo = p.situacao || SEM_SITUACAO;
    const dados = contagem.get(rotulo) ?? { quantidade: 0, datas: [] };
    dados.quantidade += 1;
    if (p.datasituacao) dados.datas.push(p.datasituacao);
    contagem.set(rotulo, dados);
  });
  const itens: ItemDistribuicao[] = [...contagem.entries()]
    .map(([rotulo, dados]) => ({
      rotulo,
      quantidade: dados.quantidade,
      tempoMedio: tempoMedioDesde(dados.datas) ?? "â€”",
    }))
    .sort(
      (a, b) =>
        posicaoSituacao(a.rotulo) - posicaoSituacao(b.rotulo) ||
        a.rotulo.localeCompare(b.rotulo, "pt-BR", { sensitivity: "base" }),
    );

  const listaRamos = ((ramos.data ?? []) as Ramo[])
    .slice()
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" }));

  const distribuirPorRamo = (registros: RegistroRamo[]): ItemDistribuicao[] => {
    const contagemRamo = new Map<number | null, number>();
    registros.forEach((registro) => {
      contagemRamo.set(registro.idramo, (contagemRamo.get(registro.idramo) ?? 0) + 1);
    });
    const itensRamo = listaRamos.map((ramo) => ({
      rotulo: ramo.nome,
      quantidade: contagemRamo.get(ramo.idramo) ?? 0,
    }));
    const semRamo = contagemRamo.get(null) ?? 0;
    if (semRamo > 0) itensRamo.push({ rotulo: SEM_RAMO, quantidade: semRamo });
    return itensRamo;
  };

  const adultosPorRamo = distribuirPorRamo((pessoasBrutas.data ?? []) as RegistroRamo[]);

  const contagemJovens = new Map<number, number>();
  const secaoRamo = new Map(
    ((secoesBruto.data ?? []) as { idsecao: number; idramo: number }[]).map((s) => [s.idsecao, s.idramo]),
  );
  const secoesDoRamoEscolhido =
    ramoEscolhido !== null
      ? new Set(
          ((secoesBruto.data ?? []) as { idsecao: number; idramo: number }[])
            .filter((s) => s.idramo === ramoEscolhido)
            .map((s) => s.idsecao),
        )
      : null;
  ((jovensBruto.data ?? []) as JovemRegistro[]).forEach((jovem) => {
    if (jovem.idsecao == null) return;
    if (secoesDoRamoEscolhido && !secoesDoRamoEscolhido.has(jovem.idsecao)) return;
    const ramoDoJovem = secaoRamo.get(jovem.idsecao);
    if (ramoDoJovem != null) {
      contagemJovens.set(ramoDoJovem, (contagemJovens.get(ramoDoJovem) ?? 0) + 1);
    }
  });
  const rotuloRamoEscolhido =
    RAMOS_JOVENS.find((ramo) => ramo.id === ramoEscolhido)?.rotulo ??
    listaRamos.find((ramo) => ramo.idramo === ramoEscolhido)?.nome ??
    "Ramo selecionado";
  const jovensPorRamo: ItemDistribuicao[] =
    ramoEscolhido !== null
      ? [{ rotulo: rotuloRamoEscolhido, quantidade: contagemJovens.get(ramoEscolhido) ?? 0 }]
      : RAMOS_JOVENS.map((ramo) => ({
          rotulo: ramo.rotulo,
          quantidade: contagemJovens.get(ramo.id) ?? 0,
        }));

  const contagemFichaEspera = new Map<string, number>();
  let semRamoFichaEspera = 0;
  ((fichaEsperaBruta.data ?? []) as { secao_ingresso: string | null }[]).forEach((inscricao) => {
    const ramo = ramoDaSecaoFichaEspera(inscricao.secao_ingresso);
    if (ramo) contagemFichaEspera.set(ramo, (contagemFichaEspera.get(ramo) ?? 0) + 1);
    else semRamoFichaEspera += 1;
  });
  const fichaEsperaPorRamo: ItemDistribuicao[] = RAMOS_FICHA_ESPERA.map((ramo) => ({
    rotulo: ramo.nome,
    quantidade: contagemFichaEspera.get(ramo.nome) ?? 0,
  }));
  if (semRamoFichaEspera > 0) {
    fichaEsperaPorRamo.push({ rotulo: SEM_RAMO, quantidade: semRamoFichaEspera });
  }

  const total = (itensRamo: ItemDistribuicao[]) =>
    itensRamo.reduce((soma, item) => soma + item.quantidade, 0);

  // Escotistas do grupo veem, na home, quem completa anos de promessa no mÃªs
  // atual no mesmo ramo. Sem filtro de situaÃ§Ã£o: apenas mÃªs e ramo.
  let promessas: LinhaPromessa[] = [];
  let semPromessa: SemPromessa[] = [];
  let nomeRamoEscotista = "â€”";
  if (eu.escotista) {
    const idramo = eu.idramo ?? -1;
    const mes = mesAtualBR();
    const fim = fimMesAtualBR();
    const { data: secoesRamoData } = await supabase.from("secao").select("idsecao").eq("idramo", idramo);
    const secoesRamo = (secoesRamoData ?? []).map((s: { idsecao: number }) => s.idsecao);
    const [adultosBruto, jovensBruto, ramo] = await Promise.all([
      supabase
        .from("assinatura_pessoa")
        .select("idusuario, nome, registro, idramo, datapromessa, deducaopromessa, datasituacao")
        .eq("ativo", true)
        .eq("membrogrupo", true)
        .eq("idramo", idramo),
      supabase
        .from("jovem")
        .select(
          "idjovem, nome, registro, idsecao, dataregistro, dataacolhida, datapassagemlobinho, datapromessalobinho, deducaolobinho, datapassagemescoteiro, datapromessaescoteiro, deducaoescoteiro, datapassagemsenior, datapromessasenior, deducaosenior, datapassagempioneiro, datapromessapioneiro, deducaopioneiro",
        )
        .eq("ativo", true)
        .in("idsecao", secoesRamo.length ? secoesRamo : [-1]),
      eu.idramo
        ? supabase.from("ramo").select("nome").eq("idramo", eu.idramo).maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

    nomeRamoEscotista = ramo.data?.nome ?? "â€”";

    const linhasAdultos: LinhaPromessa[] = ((adultosBruto.data ?? []) as PromessaAdulto[])
      .filter((a) => mesDaData(a.datapromessa) === mes)
      .map((a) => ({
        tipo: "Adulto",
        nome: a.nome,
        registro: a.registro,
        idramo: a.idramo,
        data: a.datapromessa,
        deducao: a.deducaopromessa,
        anosPromessa: anosPromessa(a.datapromessa, a.deducaopromessa),
        anosNoRamo: null,
      }));

    const linhasJovens: LinhaPromessa[] = ((jovensBruto.data ?? []) as PromessaJovem[])
      .map((j) => ({
        j,
        calculo: calcularJovem({ ...j, idramo }, fim),
        data: dataPromessaOuAcolhida({ ...j, idramo }),
      }))
      .filter(({ data }) => !!data && mesDaData(data) === mes)
      .map(({ j, calculo, data }) => ({
        tipo: "Jovem",
        nome: j.nome,
        registro: j.registro,
        idramo,
        data,
        deducao: calculo.deducaoTotal,
        anosPromessa: calculo.anosPromessa,
        anosNoRamo: calculo.anosNoRamo,
      }));

    promessas = [...linhasAdultos, ...linhasJovens].sort((a, b) =>
      a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" }),
    );

    // Mesma regra da tela Promessas: quem nÃ£o tem promessa (ou acolhida, no
    // caso dos filhotes), independentemente do mÃªs.
    semPromessa = [
      ...((adultosBruto.data ?? []) as PromessaAdulto[])
        .filter((a) => !a.datapromessa)
        .map((a) => ({
          tipo: "Adulto" as const,
          nome: a.nome,
          registro: a.registro,
          dataRegistro: a.datasituacao,
          situacao: "Sem promessa",
        })),
      ...((jovensBruto.data ?? []) as PromessaJovem[])
        .filter((j) => !dataPromessaOuAcolhida({ ...j, idramo }))
        .map((j) => ({
          tipo: "Jovem" as const,
          nome: j.nome,
          registro: j.registro,
          dataRegistro: j.dataregistro,
          situacao: idramo === RAMO_JOVEM.filhotes ? "Sem acolhida" : "Sem promessa",
        })),
    ].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" }));
  }

  return (
    <Shell>
      <main className="w-full p-4 lg:p-6">
        <h1 className="text-xl font-semibold text-azul">{eu.nome}</h1>
        <p className="text-sm text-gray-600">
          {eu.cargo?.descricao} Â· {avaliacao.data ? `AvaliaÃ§Ã£o ${avaliacao.data.descricao}` : "Nenhuma avaliaÃ§Ã£o aberta"}
        </p>

        {pizzaCampanha && <GraficoPizzaCampanha dados={pizzaCampanha} />}

        {!eu.membrogrupo && (
          <p className="mt-6 rounded border border-gray-200 bg-white p-4 text-sm text-gray-700">
            Seu acesso estÃ¡ limitado a <strong>Meus Assessorados</strong>, no menu lateral.
          </p>
        )}

        {verJovens && (
          <div className="mt-6 grid items-start gap-6 md:grid-cols-2 xl:grid-cols-3">
            {verResultados && (
              <section className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
                <div className="flex flex-wrap items-center gap-2 border-b-2 border-amarelo bg-azul p-3 text-white">
                  <h2 className="flex-1 text-sm font-semibold">Pessoas por situaÃ§Ã£o</h2>
                  <span className="rounded bg-white/90 px-2 py-0.5 text-xs font-medium text-gray-800">
                    {pessoas.length} {pessoas.length === 1 ? "pessoa" : "pessoas"}
                  </span>
                </div>
                <div className="p-4">
                  {!itens.length ? (
                    <p className="text-sm text-gray-600">Nenhuma pessoa cadastrada.</p>
                  ) : (
                    <GraficoDistribuicao itens={itens} />
                  )}
                </div>
              </section>
            )}

            {eu.dirigente && (
              <section className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
                <div className="flex flex-wrap items-center gap-2 border-b-2 border-amarelo bg-azul p-3 text-white">
                  <h2 className="flex-1 text-sm font-semibold">Pessoas por Ramos</h2>
                  <span className="rounded bg-white/90 px-2 py-0.5 text-xs font-medium text-gray-800">
                    {total(adultosPorRamo)} {total(adultosPorRamo) === 1 ? "adulto" : "adultos"}
                  </span>
                </div>
                <div className="p-4">
                  <GraficoDistribuicao itens={adultosPorRamo} unidade="adulto" unidadePlural="adultos" />
                </div>
              </section>
            )}

            <section className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center gap-2 border-b-2 border-amarelo bg-azul p-3 text-white">
                <h2 className="flex-1 text-sm font-semibold">Jovens por ramo</h2>
                <span className="rounded bg-white/90 px-2 py-0.5 text-xs font-medium text-gray-800">
                  {total(jovensPorRamo)} {total(jovensPorRamo) === 1 ? "jovem" : "jovens"}
                </span>
              </div>
              <div className="p-4">
                {eu.escotista && (
                  <p className="mb-3 text-xs text-gray-600">
                    Ramo do seu usuÃ¡rio: <strong>{rotuloRamoEscolhido}</strong>
                  </p>
                )}
                <GraficoDistribuicao itens={jovensPorRamo} unidade="jovem" unidadePlural="jovens" />
              </div>
            </section>
          </div>
        )}

        {verFichaEspera && (
          <section className="mt-6 overflow-hidden rounded-lg border border-gray-200 border-l-4 border-l-amarelo bg-white shadow-sm">
            <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 bg-gray-50/60 px-4 py-2.5">
              <h2 className="flex-1 text-sm font-semibold text-gray-800">Lista de Espera por ramo</h2>
              <span className="text-xs text-gray-500">Somente status â€œ{fichaEsperaStatusNome.data?.nome ?? "Aguardando"}â€</span>
              <span className="rounded bg-white px-2 py-0.5 text-xs font-medium text-gray-700 ring-1 ring-gray-200">
                {total(fichaEsperaPorRamo)} {total(fichaEsperaPorRamo) === 1 ? "inscriÃ§Ã£o" : "inscriÃ§Ãµes"}
              </span>
            </div>
            <div className="p-4">
              <p className="mb-3 text-xs text-gray-600">
                Alcateia = Lobinho Â· Tropa Escoteira = Escoteiro Â· Tropa SÃªnior = SÃªnior.
              </p>
              <GraficoBarrasFichaEspera itens={fichaEsperaPorRamo} />
            </div>
          </section>
        )}

        {eu.escotista && (
          <section className="mt-6 overflow-hidden rounded-lg border border-gray-200 border-l-4 border-l-amarelo bg-white shadow-sm">
            <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 bg-gray-50/60 px-4 py-2.5">
              <h2 className="flex-1 text-sm font-semibold text-gray-800">Promessas do ramo</h2>
              <span className="text-xs text-gray-500">{MESES[mesAtualBR() - 1]}</span>
              <span className="text-xs text-gray-500">{nomeRamoEscotista}</span>
              <span className="rounded bg-white px-2 py-0.5 text-xs font-medium text-gray-700 ring-1 ring-gray-200">
                {promessas.length} {promessas.length === 1 ? "pessoa" : "pessoas"}
              </span>
            </div>
            {!promessas.length ? (
              <p className="px-4 py-8 text-center text-sm text-gray-500">
                Nenhuma promessa registrada neste mÃªs no ramo {nomeRamoEscotista}.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                      <th className="px-4 py-2 font-medium">Nome</th>
                      <th className="px-4 py-2 font-medium">Tipo</th>
                      <th className="px-4 py-2 font-medium">Registro</th>
                      <th className="px-4 py-2 font-medium">Data</th>
                      <th className="px-4 py-2 font-medium">DeduÃ§Ã£o</th>
                      <th className="px-4 py-2 text-right font-medium">Anos de promessa</th>
                      <th className="px-4 py-2 text-right font-medium">Anos no ramo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {promessas.map((p, indice) => (
                      <tr key={`${p.tipo}-${p.registro ?? p.nome}-${indice}`}>
                        <td className="px-4 py-2 font-medium text-gray-900">{p.nome}</td>
                        <td className="whitespace-nowrap px-4 py-2 text-gray-600">{p.tipo}</td>
                        <td className="whitespace-nowrap px-4 py-2 text-gray-600">{p.registro ?? "â€”"}</td>
                        <td className="whitespace-nowrap px-4 py-2 text-gray-600">{dataBR(p.data)}</td>
                        <td className="whitespace-nowrap px-4 py-2 text-gray-600">{anos(p.deducao)}</td>
                        <td className="whitespace-nowrap px-4 py-2 text-right text-gray-700">{anos(p.anosPromessa)}</td>
                        <td className="whitespace-nowrap px-4 py-2 text-right text-gray-700">{anos(p.anosNoRamo)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {eu.escotista && (
          <section className="mt-6 overflow-hidden rounded-lg border border-gray-200 border-l-4 border-l-azul bg-white shadow-sm">
            <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 bg-gray-50/60 px-4 py-2.5">
              <h2 className="flex-1 text-sm font-semibold text-azul">Sem promessa / acolhida</h2>
              <span className="text-xs text-gray-500">{nomeRamoEscotista}</span>
              <span className="rounded bg-white px-2 py-0.5 text-xs font-medium text-gray-700 ring-1 ring-gray-200">
                {semPromessa.length} {semPromessa.length === 1 ? "pessoa" : "pessoas"}
              </span>
            </div>
            <p className="px-4 pt-2 text-xs text-gray-600">
              Adultos e jovens ativos do seu ramo sem promessa registrada; para filhotes, sem acolhida. Esta lista nÃ£o Ã©
              afetada pelo mÃªs.
            </p>
            {!semPromessa.length ? (
              <p className="px-4 py-8 text-center text-sm text-gray-500">
                NinguÃ©m do ramo {nomeRamoEscotista} estÃ¡ sem promessa ou acolhida.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                      <th className="px-4 py-2 font-medium">Nome</th>
                      <th className="px-4 py-2 font-medium">Tipo</th>
                      <th className="px-4 py-2 font-medium">Registro</th>
                      <th className="px-4 py-2 font-medium">Data do registro</th>
                      <th className="px-4 py-2 font-medium">Tempo atÃ© hoje</th>
                      <th className="px-4 py-2 font-medium">SituaÃ§Ã£o</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {semPromessa.map((p, indice) => (
                      <tr key={`${p.tipo}-${p.registro ?? p.nome}-${indice}`}>
                        <td className="px-4 py-2 font-medium text-gray-900">{p.nome}</td>
                        <td className="whitespace-nowrap px-4 py-2 text-gray-600">{p.tipo}</td>
                        <td className="whitespace-nowrap px-4 py-2 text-gray-600">{p.registro ?? "â€”"}</td>
                        <td className="whitespace-nowrap px-4 py-2 text-gray-600">{dataBR(p.dataRegistro)}</td>
                        <td className="whitespace-nowrap px-4 py-2 text-gray-700">{tempoDesde(p.dataRegistro)}</td>
                        <td className="whitespace-nowrap px-4 py-2 text-amber-700">{p.situacao}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>
    </Shell>
  );
}

