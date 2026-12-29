// Conector do Paxtu (somente leitura).
// - Login pelo Keycloak (usuário/senha informados na hora, nunca gravados).
// - Lista de associados por categoria (somente ativos: status=S).
// - Perfil do associado (POST /associado/perfil com associate_code).
const BASE = "https://paxtu100.escoteiros.org.br";
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

export type SessaoPaxtu = { cookies: Map<string, string> };

const decodificar = (v: string) =>
  v
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&nbsp;/g, " ");

function cabecalhoCookies(s: SessaoPaxtu) {
  return [...s.cookies.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
}

function absorverCookies(res: Response, s: SessaoPaxtu) {
  for (const bruto of res.headers.getSetCookie()) {
    const par = bruto.split(";")[0];
    const i = par.indexOf("=");
    if (i <= 0) continue;
    const nome = par.slice(0, i).trim();
    const valor = par.slice(i + 1).trim();
    if (/expires|max-age/i.test(bruto) && /(^|=)deleted?/i.test(valor)) s.cookies.delete(nome);
    else s.cookies.set(nome, valor);
  }
}

async function seguir(
  s: SessaoPaxtu,
  url: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string },
  saltos = 0,
): Promise<Response> {
  if (saltos > 10) throw new Error("Muitos redirecionamentos no Paxtu.");
  const res = await fetch(url, {
    method: init?.method ?? "GET",
    headers: {
      "user-agent": UA,
      accept: "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
      "accept-language": "pt-BR,pt;q=0.9",
      cookie: cabecalhoCookies(s),
      ...(init?.headers ?? {}),
    },
    body: init?.body,
    redirect: "manual",
  });
  absorverCookies(res, s);
  if (res.status >= 300 && res.status < 400) {
    const destino = res.headers.get("location");
    if (destino) {
      const prox = new URL(destino, url).toString();
      // Depois de POST, o redirecionamento normal é GET (302).
      return seguir(s, prox, undefined, saltos + 1);
    }
  }
  return res;
}

/** Entra no Paxtu com as credenciais informadas na hora. */
export async function entrarPaxtu(usuario: string, senha: string): Promise<SessaoPaxtu> {
  const s: SessaoPaxtu = { cookies: new Map() };
  const inicio = await seguir(s, `${BASE}/`);
  const html = await inicio.text();

  const form = html.match(/<form[^>]*id="kc-form-login"[^>]*action="([^"]+)"/i);
  if (!form) {
    if (/paxtu/i.test(inicio.url) && !/login/i.test(inicio.url)) return s; // já logado
    throw new Error("Não foi possível localizar a tela de login do Paxtu.");
  }
  const action = decodificar(form[1]);
  const corpo = new URLSearchParams({
    username: usuario,
    password: senha,
    credentialId: "",
    login: "Entrar",
  }).toString();
  const res = await seguir(s, action, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: corpo,
  });
  const finalHtml = await res.text();
  if (/id="kc-form-login"/i.test(finalHtml)) {
    throw new Error("Usuário ou senha do Paxtu inválidos.");
  }
  if (!/paxtu100\.escoteiros\.org\.br/i.test(res.url)) {
    throw new Error("O login do Paxtu não concluiu. Verifique usuário/senha e tente novamente.");
  }
  return s;
}

export type AssociadoPaxtu = {
  id: number;
  nome: string;
  ramo: string;
  registro: string;
};

/** Lista os associados ATIVOS de uma categoria (1 = Beneficiário; 2..11 = adultos). */
export async function listarCategoria(s: SessaoPaxtu, categoria: number): Promise<AssociadoPaxtu[]> {
  const porId = new Map<number, AssociadoPaxtu>();
  for (let pagina = 1; pagina <= 30; pagina++) {
    const url = `${BASE}/associado/associado/lista/carregar?section=Selecione&category=${categoria}&function=Selecione&branch_id=Selecione&status=S&page=${pagina}`;
    const res = await seguir(s, url, { headers: { "x-requested-with": "XMLHttpRequest", accept: "application/json" } });
    if (!res.ok) break;
    const json = (await res.json().catch(() => null)) as { html?: string; pagination?: string } | null;
    const html = json?.html ?? "";
    const pedacos = html.split(/<div data-bs-associate="/).slice(1);
    let achou = 0;
    for (const p of pedacos) {
      const id = Number((p.match(/^(\d+)/) || [])[1]);
      if (!id) continue;
      const nome = decodificar((p.match(/<p class="fs-6 fw-bold"[^>]*>([^<]+)<\/p>/) || [])[1] ?? "").trim();
      const ramo = (p.match(/<span class="badge[^"]*">([^<]+)<\/span>/) || [])[1] ?? "";
      const registro = (p.match(/Registro:\s*(\d+)/) || [])[1] ?? "";
      achou++;
      if (!nome) continue;
      porId.set(id, { id, nome, ramo, registro });
    }
    if (!achou || !/page=/.test(json?.pagination ?? "")) break;
  }
  return [...porId.values()];
}

export type ResponsavelPaxtu = {
  nome: string | null;
  cpf: string | null;
  registro: string | null;
  nascimento: string | null;
  sexo: string | null;
  email: string | null;
  fone: string | null;
  endereco: string | null;
  profissao: string | null;
  parentesco: string | null;
};

export type PerfilPaxtu = {
  id: number;
  nome: string;
  registro: string;
  cpf: string | null;
  email: string | null;
  nascimento: string | null;
  sexo: string | null;
  fone: string | null;
  endereco: string | null;
  profissao: string | null;
  responsavel: ResponsavelPaxtu | null;
  responsavel2: ResponsavelPaxtu | null;
};

function valoresDeInputs(html: string) {
  const valores = new Map<string, string>();
  for (const tag of html.match(/<input\b[^>]*>/gi) ?? []) {
    const nome = (tag.match(/name="([^"]+)"/) || [])[1];
    if (!nome || nome.startsWith("_")) continue;
    const valor = decodificar((tag.match(/value="([^"]*)"/) || [])[1] ?? "");
    if (!valor) continue;
    if (!valores.has(nome)) valores.set(nome, valor);
  }
  return valores;
}

function opcaoSelecionada(html: string, nome: string): string | null {
  const bloco = html.match(new RegExp(`<select[^>]*name="${nome}"[\\s\\S]*?</select>`))?.[0];
  if (!bloco) return null;
  const opt = bloco.match(/<option[^>]*selected[^>]*>([^<]+)<\/option>/);
  return opt ? decodificar(opt[1]).trim() : null;
}

// Valor (code) da opção selecionada de um select.
function valorSelecionado(html: string, nome: string): string | null {
  const bloco = html.match(new RegExp(`<select[^>]*name="${nome}"[\\s\\S]*?</select>`))?.[0];
  if (!bloco) return null;
  const opt = bloco.match(/<option[^>]*selected[^>]*>/);
  return opt ? (opt[0].match(/value="([^"]*)"/) || [])[1] ?? null : null;
}

// As cidades são carregadas por AJAX: resolve o código pelo endpoint do Paxtu.
async function nomeCidade(s: SessaoPaxtu, uf: string | null, codigo: string | null) {
  if (!uf || !codigo) return null;
  const res = await seguir(s, `${BASE}/associado/novo/cidade/${encodeURIComponent(uf)}`, {
    headers: { "x-requested-with": "XMLHttpRequest", accept: "application/json" },
  });
  if (!res.ok) return null;
  const lista = (await res.json().catch(() => [])) as { cd_cidade: number; ds_cidade: string }[];
  return lista.find((c) => String(c.cd_cidade) === String(codigo))?.ds_cidade ?? null;
}

// A aba "Responsáveis" vem no mesmo HTML do perfil; não exige outro request.
// O Paxtu usa o mesmo conjunto de campos para o primeiro (prefixo "primary")
// e para o segundo responsável (prefixo "secondary").
async function lerResponsavelPaxtu(
  html: string,
  v: Map<string, string>,
  prefixo: string,
  rotuloRegistro: string,
): Promise<ResponsavelPaxtu | null> {
  const nome = v.get(`${prefixo}-responsible-name`) ?? null;
  if (!nome) return null;

  const uf =
    valorSelecionado(html, `${prefixo}-responsible-region`) ??
    v.get(`${prefixo}-responsible-region`) ??
    null;
  const cidade = opcaoSelecionada(html, `${prefixo}-responsible-city`);
  const enderecoPartes = [
    v.get(`${prefixo}-responsible-address`),
    v.get(`${prefixo}-responsible-address-number`)
      ? `nº ${v.get(`${prefixo}-responsible-address-number`)}`
      : null,
    v.get(`${prefixo}-responsible-address-complement`),
    v.get(`${prefixo}-responsible-address-district`),
    cidade ? `${cidade}/${uf ?? ""}` : uf,
    v.get(`${prefixo}-responsible-postal-code`)
      ? `CEP ${v.get(`${prefixo}-responsible-postal-code`)}`
      : null,
  ].filter(Boolean);

  const profissao = (
    opcaoSelecionada(html, `${prefixo}-responsible-occupation`) ??
    v.get(`search-${prefixo}-responsible-occupation`) ??
    ""
  )
    .replace(/\*/g, "")
    .trim();
  const sexoBruto = (
    valorSelecionado(html, `${prefixo}-responsible-gender`) ??
    v.get(`${prefixo}-responsible-gender`) ??
    ""
  ).toUpperCase();
  const registro =
    (html.match(new RegExp(`${rotuloRegistro}[\\s\\S]{0,100}?Registro:\\s*(\\d+)`)) || [])[1] ?? null;

  return {
    nome,
    cpf: v.get(`${prefixo}-responsible-cpf-number`) ?? null,
    registro,
    nascimento: v.get(`${prefixo}-responsible-birthdate`) ?? null,
    sexo: sexoBruto === "F" ? "Feminino" : sexoBruto === "M" ? "Masculino" : null,
    email: v.get(`${prefixo}-responsible-main-email`) ?? null,
    fone: v.get(`${prefixo}-responsible-cellphone`) ?? null,
    endereco: enderecoPartes.length ? enderecoPartes.join(" - ") : null,
    profissao: profissao || null,
    parentesco: opcaoSelecionada(html, `${prefixo}-responsible-type`) ?? null,
  };
}

/** Carrega e extrai os campos do perfil do associado. */
export async function carregarPerfil(s: SessaoPaxtu, id: number): Promise<PerfilPaxtu> {
  const listaRes = await seguir(s, `${BASE}/associado/lista`);
  const listaHtml = await listaRes.text();
  const token =
    (listaHtml.match(/<meta name="csrf-token" content="([^"]+)"/) || [])[1] ||
    (listaHtml.match(/name="_token"[^>]*value="([^"]+)"/) || [])[1];
  if (!token) throw new Error("Não foi possível obter o token da sessão do Paxtu.");

  const res = await seguir(s, `${BASE}/associado/perfil`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ _token: token, associate_code: String(id) }).toString(),
  });
  const html = await res.text();
  const v = valoresDeInputs(html);

  const uf = v.get("region") ?? null;
  const ufNasc = v.get("birth-region") ?? null;
  const [cidade] = await Promise.all([
    nomeCidade(s, uf, valorSelecionado(html, "city") ?? v.get("city") ?? null),
    nomeCidade(s, ufNasc, valorSelecionado(html, "birth-city") ?? v.get("birth-city") ?? null),
  ]);

  const enderecoPartes = [
    v.get("address"),
    v.get("address-number") ? `nº ${v.get("address-number")}` : null,
    v.get("address-complement"),
    v.get("address-district"),
    cidade ? `${cidade}/${uf ?? ""}` : uf,
    v.get("postal-code") ? `CEP ${v.get("postal-code")}` : null,
  ].filter(Boolean);

  const profissao = (opcaoSelecionada(html, "occupation") ?? v.get("search-occupation") ?? "")
    .replace(/\*/g, "")
    .trim();

  const sexoBruto = (valorSelecionado(html, "gender") ?? v.get("gender") ?? "").toUpperCase();

  // A aba "Responsáveis" vem no mesmo HTML do perfil; não exige outro request.
  const responsavel = await lerResponsavelPaxtu(html, v, "primary", "Primeiro Responsável");
  const responsavel2 = await lerResponsavelPaxtu(html, v, "secondary", "Segundo Responsável");

  return {
    id,
    nome: v.get("associate-name") ?? "",
    registro: v.get("associate-register-number") ?? "",
    cpf: v.get("cpf-number") ?? null,
    email: v.get("main-email") ?? null,
    nascimento: v.get("birthdate") ?? null,
    sexo: sexoBruto === "F" ? "Feminino" : sexoBruto === "M" ? "Masculino" : null,
    fone: v.get("cellphone") ?? null,
    endereco: enderecoPartes.length ? enderecoPartes.join(" - ") : null,
    profissao: profissao || null,
    responsavel,
    responsavel2,
  };
}
