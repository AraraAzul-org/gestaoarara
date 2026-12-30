// Cliente da FeriadosAPI (https://feriadosapi.com) — somente leitura.
// Conforme a documentação, cada tipo de feriado tem seu próprio endpoint:
//   0) /municipio/{ibge}        → nome e UF do município (define a UF dos estaduais)
//   1) /feriados/nacionais      → feriados nacionais
//   2) /feriados/estado/{uf}    → feriados estaduais da UF
//   3) /feriados/cidade/{ibge}  → feriados municipais (capitais grátis no plano Free)
// O resultado é unificado por data + nome, então nada duplica.

const BASE = "https://feriadosapi.com";

export type FeriadoApi = {
  data: string; // ISO (YYYY-MM-DD), normalizado de DD/MM/YYYY ou YYYY-MM-DD
  nome: string;
  tipo: string; // NACIONAL | ESTADUAL | MUNICIPAL | FACULTATIVO
};

export type ResultadoFeriados =
  | { erro: string }
  | {
      municipio: { nome: string; uf: string } | null;
      ano: number;
      feriados: FeriadoApi[];
    };

// A API documenta datas em DD/MM/YYYY e exemplos em YYYY-MM-DD; aceita os dois.
function paraIso(bruto: unknown): string | null {
  const t = String(bruto ?? "").trim();
  let m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  m = /^(\d{4})-(\d{2})-(\d{2})/.exec(t);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  return null;
}

async function chamar(caminho: string, chave: string) {
  try {
    const res = await fetch(`${BASE}${caminho}`, {
      headers: { "X-API-Key": chave, accept: "application/json" },
      cache: "no-store",
    });
    const json = await res.json().catch(() => null);
    return { status: res.status, json };
  } catch {
    return { status: 0, json: null };
  }
}

function mensagemErro(status: number): string {
  if (status === 401 || status === 403) return "chave da FeriadosAPI inválida ou sem permissão";
  if (status === 429) return "limite de requisições da FeriadosAPI atingido (tente mais tarde)";
  if (status === 404) return "não encontrado na base da FeriadosAPI";
  if (status === 402) return "recurso não incluído no plano Free da FeriadosAPI";
  if (status === 0) return "não foi possível conectar à FeriadosAPI";
  return `a FeriadosAPI respondeu com erro (HTTP ${status})`;
}

function coletar(brutos: unknown, unificados: Map<string, FeriadoApi>) {
  if (!Array.isArray(brutos)) return;
  for (const bruto of brutos) {
    const f = bruto as Record<string, unknown>;
    const data = paraIso(f.data);
    const nome = String(f.nome ?? "").trim();
    if (!data || !nome) continue;
    unificados.set(`${data}|${nome.toLowerCase()}`, { data, nome, tipo: String(f.tipo ?? "").trim() || "FERIADO" });
  }
}

export async function buscarFeriadosApi(opcoes: {
  chave: string;
  ibge: string;
  ano: number;
  facultativos: boolean;
}): Promise<ResultadoFeriados> {
  const { chave, ibge, ano, facultativos } = opcoes;
  if (!chave) return { erro: "Informe a chave da FeriadosAPI nos parâmetros." };
  if (!/^\d{7}$/.test(ibge)) return { erro: "Informe um código IBGE válido (7 dígitos) nos parâmetros." };

  const qs = `ano=${ano}${facultativos ? "&facultativos=true" : ""}`;

  // 0) Município: nome e UF (a UF define a chamada dos estaduais).
  const munRes = await chamar(`/api/v1/municipio/${ibge}`, chave);
  if (munRes.status !== 200 || !munRes.json) {
    return { erro: `Município IBGE ${ibge}: ${mensagemErro(munRes.status)}. Confira o código nos parâmetros.` };
  }
  const municipioJson = munRes.json as Record<string, unknown>;
  const nomeMunicipio = String(municipioJson.nome ?? "").trim();
  const uf = String(municipioJson.uf ?? "").trim();

  const unificados = new Map<string, FeriadoApi>();

  // 1) Nacionais
  const nacRes = await chamar(`/api/v1/feriados/nacionais?${qs}`, chave);
  if (nacRes.status !== 200 || !nacRes.json) {
    return { erro: `Feriados nacionais: ${mensagemErro(nacRes.status)}.` };
  }
  coletar(nacRes.json.feriados, unificados);

  // 2) Estaduais da UF
  if (uf) {
    const estRes = await chamar(`/api/v1/feriados/estado/${uf}?${qs}`, chave);
    if (estRes.status !== 200 || !estRes.json) {
      return { erro: `Feriados estaduais de ${uf}: ${mensagemErro(estRes.status)}.` };
    }
    coletar(estRes.json.feriados, unificados);
  }

  // 3) Municipais do IBGE (capitais são grátis no plano Free)
  const cidRes = await chamar(`/api/v1/feriados/cidade/${ibge}?${qs}`, chave);
  if (cidRes.status !== 200 || !cidRes.json) {
    return {
      erro: `Feriados municipais do IBGE ${ibge}: ${mensagemErro(cidRes.status)}. Somente capitais estão no plano Free.`,
    };
  }
  coletar(cidRes.json.feriados, unificados);

  const feriados = [...unificados.values()].sort((a, b) =>
    a.data === b.data ? a.nome.localeCompare(b.nome, "pt-BR") : a.data.localeCompare(b.data),
  );

  return {
    municipio: nomeMunicipio ? { nome: nomeMunicipio, uf } : null,
    ano,
    feriados,
  };
}
