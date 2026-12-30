// Cliente da FeriadosAPI (https://feriadosapi.com) — somente leitura.
// Uma chamada por ano resolve tudo: /feriados/cidade/{ibge} traz municipais,
// estaduais e nacionais do município. Plano Free cobre capitais (ex.: Goiânia).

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

export async function buscarFeriadosApi(opcoes: {
  chave: string;
  ibge: string;
  ano: number;
  facultativos: boolean;
}): Promise<ResultadoFeriados> {
  const { chave, ibge, ano, facultativos } = opcoes;
  if (!chave) return { erro: "Informe a chave da FeriadosAPI nos parâmetros." };
  if (!/^\d{7}$/.test(ibge)) return { erro: "Informe um código IBGE válido (7 dígitos) nos parâmetros." };

  let res: Response;
  try {
    res = await fetch(
      `${BASE}/api/v1/feriados/cidade/${ibge}?ano=${ano}${facultativos ? "&facultativos=true" : ""}`,
      { headers: { "X-API-Key": chave, accept: "application/json" }, cache: "no-store" },
    );
  } catch {
    return { erro: "Não foi possível conectar à FeriadosAPI." };
  }

  if (res.status === 401 || res.status === 403) {
    return { erro: "Chave da FeriadosAPI inválida ou sem permissão. Confira no painel da FeriadosAPI." };
  }
  if (res.status === 429) {
    return { erro: "Limite de requisições da FeriadosAPI atingido. Tente de novo em alguns minutos." };
  }
  if (!res.ok) {
    return { erro: `A FeriadosAPI respondeu com erro (HTTP ${res.status}).` };
  }

  const json = (await res.json().catch(() => null)) as
    | { cidade?: { nome?: string; uf?: string }; feriados?: unknown }
    | null;
  if (!json || !Array.isArray(json.feriados)) {
    return { erro: "Resposta inesperada da FeriadosAPI." };
  }

  const feriados: FeriadoApi[] = [];
  for (const bruto of json.feriados) {
    const f = bruto as Record<string, unknown>;
    const data = paraIso(f.data);
    const nome = String(f.nome ?? "").trim();
    if (!data || !nome) continue;
    feriados.push({ data, nome, tipo: String(f.tipo ?? "").trim() || "FERIADO" });
  }
  feriados.sort((a, b) => (a.data === b.data ? a.nome.localeCompare(b.nome, "pt-BR") : a.data.localeCompare(b.data)));

  const cidade = json.cidade ?? {};
  return {
    municipio: cidade.nome ? { nome: String(cidade.nome), uf: String(cidade.uf ?? "") } : null,
    ano,
    feriados,
  };
}
