"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomUUID } from "crypto";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { aplicarPlaceholders, formatarDataBr, templateUsaJovem, validarMarcadoresAssinatura } from "@/lib/assinatura-templates";
import { mascaraCpf } from "@/lib/assinatura";

const ROTA = "/assinatura/lotes";

function voltar(tipo: "ok" | "erro", msg: string): never {
  revalidatePath(ROTA);
  redirect(`${ROTA}?${tipo}=${encodeURIComponent(msg)}`);
}

function ids(formData: FormData, campo: string) {
  return [...new Set(formData.getAll(campo).map((v) => Number(v)).filter((n) => Number.isInteger(n) && n > 0))];
}

type PessoaRow = {
  id: number;
  nome: string;
  cpf: string | null;
  data_nascimento: string | null;
  endereco_completo: string | null;
  fone: string | null;
  numero_registro: string | null;
  profissao: string | null;
};

type JovemRow = { idjovem: number; nome: string; cpf: string | null; datanascimento: string | null; idpessoa: number | null };

export async function gerarLote(formData: FormData) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("assinatura_lotes")) redirect("/");

  const templateId = Number(formData.get("template_id") ?? 0);
  const dataDocumento = String(formData.get("data_documento") ?? "").trim();
  const dataFinal = String(formData.get("data_final") ?? "").trim() || null;
  const descricao = String(formData.get("descricao") ?? "").trim() || null;
  const pessoaIds = ids(formData, "pessoas");

  if (!Number.isInteger(templateId) || templateId <= 0) voltar("erro", "Selecione um template.");
  if (!dataDocumento) voltar("erro", "Informe a data do documento.");
  if (!pessoaIds.length) voltar("erro", "Selecione ao menos uma pessoa.");

  const [{ data: tpl, error: tplErr }, { data: sigTpl }, { data: pessoas }, { data: funcoesRows }, { data: pfRows }] = await Promise.all([
    supabase.from("assinatura_template").select("id, nome, conteudo, cabecalho, ativo").eq("id", templateId).maybeSingle(),
    supabase
      .from("assinatura_template_signatario")
      .select("id, ordem, tipo, pessoa_id, tipo_pessoa_id, quantidade, rotulo, obrigatorio")
      .eq("template_id", templateId)
      .order("ordem")
      .order("id"),
    supabase
      .from("assinatura_pessoa")
      .select("id, nome, cpf, data_nascimento, endereco_completo, fone, numero_registro, profissao")
      .in("id", pessoaIds),
    supabase.from("assinatura_pessoa_cargo").select("pessoa_id, idcargo").in("pessoa_id", pessoaIds),
    supabase.from("cargo").select("idcargo, descricao").eq("avalia", false),
  ]);

  if (tplErr || !tpl) voltar("erro", "Template não encontrado.");
  if (!tpl.ativo) voltar("erro", "O template selecionado está inativo.");

  const erroMarcadores = validarMarcadoresAssinatura((sigTpl ?? []).length, tpl.cabecalho, tpl.conteudo);
  if (erroMarcadores) {
    voltar("erro", `Template incompleto: ${erroMarcadores} Marque os locais de assinatura no template antes de gerar documentos.`);
  }

  const pessoasMap = new Map<number, PessoaRow>();
  for (const p of (pessoas ?? []) as PessoaRow[]) pessoasMap.set(p.id, p);
  const faltando = pessoaIds.filter((id) => !pessoasMap.has(id));
  if (faltando.length) voltar("erro", "Alguma pessoa selecionada não foi encontrada.");

  const funcaoNome = new Map<number, string>();
  for (const f of (pfRows ?? []) as { idcargo: number; descricao: string }[]) funcaoNome.set(f.idcargo, f.descricao);
  const funcoesPorPessoa = new Map<number, string[]>();
  for (const v of (funcoesRows ?? []) as { pessoa_id: number; idcargo: number }[]) {
    const nome = funcaoNome.get(v.idcargo);
    if (!nome) continue;
    const arr = funcoesPorPessoa.get(v.pessoa_id) ?? [];
    arr.push(nome);
    funcoesPorPessoa.set(v.pessoa_id, arr);
  }

  const usaJovem = templateUsaJovem(tpl.conteudo, tpl.cabecalho);
  const jovensPorPessoa = new Map<number, JovemRow[]>();
  if (usaJovem) {
    const { data: jovens } = await supabase
      .from("jovem")
      .select("idjovem, nome, cpf, datanascimento, idpessoa")
      .in("idpessoa", pessoaIds)
      .eq("ativo", true)
      .order("nome");
    for (const j of (jovens ?? []) as JovemRow[]) {
      if (!j.idpessoa) continue;
      const arr = jovensPorPessoa.get(j.idpessoa) ?? [];
      arr.push(j);
      jovensPorPessoa.set(j.idpessoa, arr);
    }
  }

  // resolve signatários do template
  const signatariosTpl = (sigTpl ?? []) as {
    id: number; ordem: number; tipo: "pessoa" | "tipo_pessoa"; pessoa_id: number | null;
    tipo_pessoa_id: number | null; quantidade: number; rotulo: string | null; obrigatorio: boolean;
  }[];

  // pré-carrega pessoas por tipo para signatários tipo_pessoa
  const tiposNecessarios = [...new Set(signatariosTpl.filter((s) => s.tipo === "tipo_pessoa" && s.tipo_pessoa_id).map((s) => s.tipo_pessoa_id as number))];
  const pessoasPorTipo = new Map<number, number[]>();
  if (tiposNecessarios.length) {
    const { data: vinc } = await supabase
      .from("assinatura_pessoa_tipo")
      .select("pessoa_id, tipo_pessoa_id")
      .in("tipo_pessoa_id", tiposNecessarios);
    // limitar a pessoas ativas
    const idsVinc = [...new Set(((vinc ?? []) as { pessoa_id: number; tipo_pessoa_id: number }[]).map((v) => v.pessoa_id))];
    const ativas = new Set<number>();
    if (idsVinc.length) {
      const { data: at } = await supabase.from("assinatura_pessoa").select("id").in("id", idsVinc).eq("ativo", true);
      for (const a of (at ?? []) as { id: number }[]) ativas.add(a.id);
    }
    for (const v of (vinc ?? []) as { pessoa_id: number; tipo_pessoa_id: number }[]) {
      if (!ativas.has(v.pessoa_id)) continue;
      const arr = pessoasPorTipo.get(v.tipo_pessoa_id) ?? [];
      if (!arr.includes(v.pessoa_id)) arr.push(v.pessoa_id);
      pessoasPorTipo.set(v.tipo_pessoa_id, arr);
    }
  }

  function resolverSignatarios() {
    const out: { ordem: number; tipo_origem: "pessoa" | "tipo_pessoa"; pessoa_id: number | null; tipo_pessoa_id: number | null; rotulo: string | null; obrigatorio: boolean; token: string }[] = [];
    for (const s of signatariosTpl) {
      if (s.tipo === "pessoa") {
        if (!s.pessoa_id) continue;
        out.push({ ordem: s.ordem, tipo_origem: "pessoa", pessoa_id: s.pessoa_id, tipo_pessoa_id: null, rotulo: s.rotulo, obrigatorio: s.obrigatorio, token: randomUUID() });
      } else {
        const candidatos = (s.tipo_pessoa_id ? pessoasPorTipo.get(s.tipo_pessoa_id) ?? [] : []).slice(0, Math.max(1, s.quantidade || 1));
        for (const pid of candidatos) {
          out.push({ ordem: s.ordem, tipo_origem: "tipo_pessoa", pessoa_id: pid, tipo_pessoa_id: s.tipo_pessoa_id, rotulo: s.rotulo, obrigatorio: s.obrigatorio, token: randomUUID() });
        }
      }
    }
    return out;
  }

  // cria lote com numeração ano-sequência (ex.: 2026-001)
  const ano = new Intl.DateTimeFormat("pt-BR", { year: "numeric", timeZone: "America/Sao_Paulo" }).format(new Date());
  const { data: ultimoLote } = await supabase
    .from("assinatura_lote")
    .select("numero")
    .like("numero", `${ano}-%`)
    .order("numero", { ascending: false })
    .limit(1)
    .maybeSingle();
  const sequencia = ultimoLote?.numero ? Number(String(ultimoLote.numero).split("-")[1]) + 1 : 1;
  const numero = `${ano}-${String(sequencia).padStart(3, "0")}`;

  const { data: lote, error: loteErr } = await supabase
    .from("assinatura_lote")
    .insert({ numero, template_id: templateId, descricao, data_documento: dataDocumento, data_final: dataFinal, created_by: eu.idusuario })
    .select("id")
    .single();
  if (loteErr || !lote) voltar("erro", "Não foi possível criar o lote.");
  const loteId = Number(lote.id);

  const { error: lpErr } = await supabase.from("assinatura_lote_pessoa").insert(pessoaIds.map((pessoa_id) => ({ lote_id: loteId, pessoa_id })));
  if (lpErr) voltar("erro", "Lote criado, mas falhou ao vincular pessoas.");

  const docsParaInserir: {
    lote_id: number; template_id: number; pessoa_id: number; jovem_id: number | null;
    nome_snapshot: string; cabecalho_html: string | null; conteudo_html: string; status: string;
  }[] = [];
  let semJovem = 0;

  for (const pessoaId of pessoaIds) {
    const pessoa = pessoasMap.get(pessoaId)!;
    const jovens = usaJovem ? (jovensPorPessoa.get(pessoaId) ?? []) : [null];
    if (usaJovem && !jovens.length) {
      semJovem += 1;
      continue;
    }
    for (const j of jovens) {
      const valores: Record<string, string> = {
        nome: pessoa.nome ?? "",
        cpf: pessoa.cpf ? mascaraCpf(pessoa.cpf) : "",
        data_nascimento: formatarDataBr(pessoa.data_nascimento),
        endereco_completo: pessoa.endereco_completo ?? "",
        fone: pessoa.fone ?? "",
        numero_registro: pessoa.numero_registro ?? "",
        profissao: pessoa.profissao ?? "",
        funcoes: (funcoesPorPessoa.get(pessoaId) ?? []).join(", "),
        data_documento: formatarDataBr(dataDocumento),
        data_final: formatarDataBr(dataFinal),
        data_encerramento: formatarDataBr(dataFinal),
        jovem_nome: j?.nome ?? "",
        jovem_cpf: j?.cpf ? mascaraCpf(j.cpf) : "",
        jovem_data_nascimento: formatarDataBr(j?.datanascimento ?? null),
      };
      const conteudoHtml = aplicarPlaceholders(tpl.conteudo ?? "", valores);
      const cabecalhoHtml = tpl.cabecalho ? aplicarPlaceholders(tpl.cabecalho, valores) : null;
      const nomeSnapshot = j ? `${pessoa.nome} - ${j.nome}` : pessoa.nome;
      docsParaInserir.push({
        lote_id: loteId,
        template_id: templateId,
        pessoa_id: pessoaId,
        jovem_id: j ? j.idjovem : null,
        nome_snapshot: nomeSnapshot,
        cabecalho_html: cabecalhoHtml,
        conteudo_html: conteudoHtml,
        status: "pendente",
      });
    }
  }

  if (!docsParaInserir.length) {
    // remove lote vazio
    await supabase.from("assinatura_lote_pessoa").delete().eq("lote_id", loteId);
    await supabase.from("assinatura_lote").delete().eq("id", loteId);
    if (usaJovem && semJovem > 0) {
      voltar("erro", "Nenhum documento gerado: o template usa campos de jovem, mas as pessoas selecionadas não possuem jovem vinculado.");
    }
    voltar("erro", "Nenhum documento foi gerado.");
  }

  const { data: docsInseridos, error: docErr } = await supabase
    .from("assinatura_documento")
    .insert(docsParaInserir)
    .select("id");
  if (docErr || !docsInseridos) voltar("erro", "Lote criado, mas falhou ao gerar os documentos.");

  const signatariosResolvidos = resolverSignatarios();
  let avisoSignatarios = "";
  if (signatariosResolvidos.length) {
    const linhasSig = (docsInseridos as { id: number }[]).flatMap((doc) =>
      signatariosResolvidos.map((s) => ({
        documento_id: doc.id,
        ordem: s.ordem,
        tipo_origem: s.tipo_origem,
        pessoa_id: s.pessoa_id,
        tipo_pessoa_id: s.tipo_pessoa_id,
        rotulo: s.rotulo,
        obrigatorio: s.obrigatorio,
        status: "pendente",
        // token precisa ser único por linha (índice único em token);
        // cada documento × signatário gera o seu próprio.
        token: randomUUID(),
      })),
    );
    for (let i = 0; i < linhasSig.length; i += 500) {
      const chunk = linhasSig.slice(i, i + 500);
      const { error: sigErr } = await supabase.from("assinatura_documento_signatario").insert(chunk);
      if (sigErr) {
        console.error("Erro ao criar signatários do lote", { loteId, message: sigErr.message, details: sigErr.details, code: sigErr.code, hint: sigErr.hint });
        avisoSignatarios = ` Os documentos foram gerados, mas houve falha ao criar os signatários automáticos (${sigErr.code || "erro"}). Revise o lote.`;
        break;
      }
    }
  }

  const avisoSemJovem = usaJovem && semJovem > 0 ? ` (${semJovem} pessoa(s) sem jovem vinculado foram ignoradas)` : "";
  revalidatePath(ROTA);
  redirect(`${ROTA}/${loteId}?${avisoSignatarios ? "erro" : "ok"}=${encodeURIComponent(`Lote ${numero} gerado: ${docsInseridos.length} documento(s).${avisoSemJovem}${avisoSignatarios}`)}`);
}

// Exclusão do lote: só os documentos NÃO assinados podem sair; assinados
// permanecem no lote (e o lote é mantido caso exista algum assinado).
export async function excluirLote(formData: FormData) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("assinatura_lotes")) redirect("/");

  const loteId = Number(formData.get("idlote") ?? 0);
  const confirmacao = String(formData.get("confirmacao") ?? "").trim().toUpperCase();
  if (!Number.isInteger(loteId) || loteId <= 0) voltar("erro", "Pedido inválido.");
  if (confirmacao !== "CANCELAR") voltar("erro", "Digite CANCELAR para confirmar a exclusão.");

  const { data: lote, error: loteErr } = await supabase
    .from("assinatura_lote")
    .select("id")
    .eq("id", loteId)
    .maybeSingle();
  if (loteErr || !lote) voltar("erro", "Lote não encontrado.");

  const { data: docs, error: docsErr } = await supabase
    .from("assinatura_documento")
    .select("id, status")
    .eq("lote_id", loteId);
  if (docsErr) voltar("erro", "Não foi possível ler os documentos do lote.");

  const lista = (docs ?? []) as { id: number; status: string }[];
  const assinados = lista.filter((d) => d.status === "assinado");
  const naoAssinados = lista.filter((d) => d.status !== "assinado");

  // Nenhum assinado: o lote inteiro pode ser removido (documentos em cascata).
  if (!assinados.length) {
    const { error } = await supabase.from("assinatura_lote").delete().eq("id", loteId);
    if (error) voltar("erro", `Não foi possível excluir o lote: ${error.message}`);
    revalidatePath(ROTA);
    voltar(
      "ok",
      `Lote #${loteId} excluído, junto com ${lista.length} documento(s) não assinado(s).`,
    );
  }

  // Existe documento assinado: remove apenas os não assinados e mantém o lote.
  if (naoAssinados.length) {
    const { error } = await supabase
      .from("assinatura_documento")
      .delete()
      .in(
        "id",
        naoAssinados.map((d) => d.id),
      );
    if (error) voltar("erro", `Não foi possível cancelar os documentos não assinados: ${error.message}`);
  }

  revalidatePath(ROTA);
  voltar(
    "ok",
    `Lote #${loteId}: ${naoAssinados.length} documento(s) não assinado(s) excluído(s). ` +
      `${assinados.length} documento(s) já assinado(s) permanecem no lote e não foram alterados.`,
  );
}
