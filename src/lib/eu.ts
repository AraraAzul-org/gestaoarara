import type { SupabaseClient } from "@supabase/supabase-js";

type CargoInfo = { descricao: string; avalia: boolean } | null;

type PessoaPerfil = {
  linha: string | null;
  idramo: number | null;
  idsecao: number | null;
  membrogrupo: boolean | null;
};

function pickCargo(cargos: unknown): CargoInfo {
  const lista = Array.isArray(cargos)
    ? cargos
        .map((c) => (c && typeof c === "object" && "cargo" in (c as Record<string, unknown>) ? (c as { cargo: unknown }).cargo : c))
        .flatMap((c) => (Array.isArray(c) ? c : [c]))
    : [cargos];
  const validos = lista.filter((c): c is { descricao: string; avalia: boolean } => !!c && typeof c === "object" && "avalia" in (c as Record<string, unknown>));
  if (!validos.length) return null;
  // Prioriza uma função com avalia=true (regra: qualquer função com avalia=true conta).
  const avaliador = validos.find((c) => !!c.avalia);
  return avaliador ?? validos[0];
}

export async function carregarSessao(supabase: SupabaseClient) {
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) return null;
  const email = String(claims.email ?? "").toLowerCase();
  const { data: usuario } = await supabase
    .from("usuario")
    .select("idusuario, nome, linha, idramo, idsecao, membrogrupo, ativo, cargo:cargo(descricao, avalia)")
    .eq("auth_user_id", claims.sub)
    .eq("ativo", true)
    .maybeSingle();
  if (!usuario) return { email, eu: null };

  // Perfil vem da pessoa vinculada (fonte principal); fallback para usuario (legado/sem vínculo).
  const { data: pessoa } = await supabase
    .from("assinatura_pessoa")
    .select("linha, idramo, idsecao, membrogrupo, cargos:assinatura_pessoa_cargo(cargo:cargo(descricao, avalia))")
    .eq("idusuario", usuario.idusuario)
    .maybeSingle();
  const p = (pessoa ?? null) as (PessoaPerfil & { cargos?: unknown }) | null;

  // A tabela de acessos Ǹ a ǧnica fonte de verdade para menus e rotas.
  const { data: menus } = await supabase
    .from("usuario_menu")
    .select("chave")
    .eq("idusuario", usuario.idusuario)
    .eq("liberado", true);
  const acessos = new Set((menus ?? []).map((m) => String(m.chave)));

  const cargoUsuario = (Array.isArray(usuario.cargo) ? usuario.cargo[0] : usuario.cargo) as CargoInfo;
  const cargoPessoa = pickCargo(p?.cargos);
  // Função passa a vir da pessoa; fallback para usuario quando não houver pessoa/vínculo de função.
  const cargo = cargoPessoa ?? cargoUsuario;
  const linha = String((p?.linha ?? usuario.linha) ?? "");
  const dirigente = !!cargo?.avalia && linha === "Dirigente";
  const membrogrupo = !!(p?.membrogrupo ?? usuario.membrogrupo);

  return {
    email,
    eu: {
      idusuario: usuario.idusuario as number,
      nome: usuario.nome as string,
      linha,
      idramo: ((p?.idramo ?? usuario.idramo) as number | null) ?? null,
      idsecao: ((p?.idsecao ?? usuario.idsecao) as number | null) ?? null,
      cargo,
      diretor: !!cargo?.avalia,
      // Dirigente de verdade: usado por regras de promessas, nǜo pelo menu.
      dirigente,
      // membrogrupo continua existindo para os demais tratamentos do sistema.
      membrogrupo,
      acessos,
      // Cada item de menu, inclusive os pessoais, vem da tabela de liberações.
      podeJovens: acessos.has("jovens"),
      podeCadastros: acessos.has("usuarios"),
      podeParecer: acessos.has("parecer"),
      podeResultados: acessos.has("resultados"),
      podeLogAcesso: acessos.has("acessolog"),
      escotista: membrogrupo && !acessos.has("resultados"),
    },
  };
}

export async function carregarEu(supabase: SupabaseClient) {
  const sessao = await carregarSessao(supabase);
  return sessao?.eu ?? null;
}
