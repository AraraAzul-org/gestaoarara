import type { SupabaseClient } from "@supabase/supabase-js";
import { CHAVES_MENU, acessosIniciais } from "@/lib/menu";

type PadraoLinha = {
  perfil: string;
  idcargo: number | null;
  chave: string;
  permitido: boolean;
};

// Junta os menus de todos os padrões aplicáveis (união, sem sobrescrever).
export function unirPadroes(linhas: PadraoLinha[]): string[] {
  const chaves = new Set<string>();
  for (const linha of linhas) {
    if (linha.permitido) chaves.add(linha.chave);
  }
  return [...chaves];
}

// Grava a liberação de menus de um usuário a partir de um conjunto de chaves.
export async function gravarAcessos(
  supabase: SupabaseClient,
  idusuario: number,
  chaves: string[],
) {
  const permitidas = new Set(chaves);
  return supabase.from("usuario_menu").upsert(
    CHAVES_MENU.map((chave) => ({
      idusuario,
      chave,
      liberado: permitidas.has(chave),
    })),
    { onConflict: "idusuario,chave" },
  );
}

// Padrão para Jovem.
export async function chavesPadraoJovem(supabase: SupabaseClient): Promise<string[]> {
  const { data } = await supabase
    .from("acesso_padrao")
    .select("perfil, idcargo, chave, permitido")
    .eq("perfil", "jovem")
    .is("idcargo", null);
  const linhas = (data ?? []) as PadraoLinha[];
  if (!linhas.length) {
    return acessosIniciais({ membrogrupo: true, cargoAvalia: false, linha: "", acessocadastros: false });
  }
  return unirPadroes(linhas);
}

// Padrão para Pessoa: Responsável + Voluntário (união das funções/cargos).
export async function chavesPadraoPessoa(
  supabase: SupabaseClient,
  pessoaId: number,
): Promise<string[]> {
  const [{ data: tipos }, { data: cargos }] = await Promise.all([
    supabase
      .from("assinatura_pessoa_tipo")
      .select("tipo_pessoa_id")
      .eq("pessoa_id", pessoaId),
    supabase
      .from("assinatura_pessoa_cargo")
      .select("idcargo")
      .eq("pessoa_id", pessoaId),
  ]);
  const idsTipos = (tipos ?? []).map((t) => Number(t.tipo_pessoa_id));
  const idsCargos = (cargos ?? []).map((c) => Number(c.idcargo));

  const { data: nomesTipos } = idsTipos.length
    ? await supabase.from("assinatura_tipo_pessoa").select("id, nome").in("id", idsTipos)
    : { data: [] };
  const tipoResponsavel = (nomesTipos ?? []).some(
    (t) => String(t.nome).trim().toLowerCase() === "responsável",
  );
  const tipoVoluntario = (nomesTipos ?? []).some(
    (t) => String(t.nome).trim().toLowerCase() === "voluntário",
  );

  const consultas: Promise<PadraoLinha[] | null>[] = [];
  if (tipoResponsavel) {
    consultas.push(
      Promise.resolve(
        supabase
          .from("acesso_padrao")
          .select("perfil, idcargo, chave, permitido")
          .eq("perfil", "responsavel")
          .is("idcargo", null),
      ).then((r) => (r.data ?? []) as PadraoLinha[]),
    );
  }
  if (tipoVoluntario && idsCargos.length) {
    consultas.push(
      Promise.resolve(
        supabase
          .from("acesso_padrao")
          .select("perfil, idcargo, chave, permitido")
          .eq("perfil", "funcao")
          .in("idcargo", idsCargos),
      ).then((r) => (r.data ?? []) as PadraoLinha[]),
    );
  }
  if (!consultas.length) {
    return acessosIniciais({ membrogrupo: true, cargoAvalia: false, linha: "", acessocadastros: false });
  }

  const respostas = await Promise.all(consultas);
  const linhas = respostas.flatMap((l) => l ?? []);
  if (!linhas.length) {
    return acessosIniciais({ membrogrupo: true, cargoAvalia: false, linha: "", acessocadastros: false });
  }
  return unirPadroes(linhas);
}
