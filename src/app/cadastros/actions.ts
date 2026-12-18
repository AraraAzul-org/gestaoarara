"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { CADASTROS } from "@/lib/cadastros";

function voltar(rota: string, tipo: "ok" | "erro", msg: string): never {
  redirect(`${rota}?${tipo}=${encodeURIComponent(msg)}`);
}

async function preparar(f: FormData) {
  const tabela = String(f.get("tabela") ?? "");
  const cfg = CADASTROS[tabela];
  if (!cfg) redirect("/");
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has(cfg.chaveMenu)) voltar(cfg.rota, "erro", "Sem permissão.");
  return { supabase, cfg, tabela };
}

export async function salvarSimples(f: FormData) {
  const { supabase, cfg, tabela } = await preparar(f);
  const dados: Record<string, string | boolean | null> = {};
  for (const c of cfg.campos) {
    if (c.tipo === "imagem") {
      const file = f.get(c.nome) as File | null;
      if (file && file.size > 0) {
        try {
          const bytes = new Uint8Array(await file.arrayBuffer());
          let hex = "";
          for (let i = 0; i < bytes.length; i++) {
            hex += bytes[i].toString(16).padStart(2, "0");
          }
          // Formato padrão do PostgreSQL para bytea: \x<hex>
          dados[c.nome] = `\\x${hex}`;
          // Armazena o tipo MIME na coluna <nome>_tipo se existir na tabela.
          dados[`${c.nome}_tipo`] = file.type || "image/png";
          // Limpa a coluna legado de URL/caminho quando grava imagem binária.
          dados[`${c.nome}_url`] = null;
        } catch {
          voltar(cfg.rota, "erro", "Não foi possível processar a imagem.");
        }
      } else if (!c.opcional) {
        voltar(cfg.rota, "erro", `Informe: ${c.rotulo}.`);
      }
      continue;
    }
    if (c.tipo === "bool") {
      dados[c.nome] = f.get(c.nome) === "on";
    } else {
      const v = String(f.get(c.nome) ?? "").trim();
      if (!v && c.opcional) continue;
      if (!v) voltar(cfg.rota, "erro", `Informe: ${c.rotulo}.`);
      dados[c.nome] = v;
    }
  }
  const idBruto = String(f.get("id") ?? "").trim();
  const id = idBruto ? (tabela === "categoria" ? idBruto : Number(idBruto)) : null;
  if (id !== null && id !== "" && !(typeof id === "number" && !Number.isInteger(id))) {
    const { error } = await supabase.from(tabela).update(dados).eq(cfg.chave, id);
    if (error) voltar(cfg.rota, "erro", "Não foi possível salvar. Confira os dados.");
  } else {
    if (tabela === "categoria") {
      dados[cfg.chave] = crypto.randomUUID();
    }
    const { error } = await supabase.from(tabela).insert(dados);
    if (error) voltar(cfg.rota, "erro", "Não foi possível salvar. Confira os dados.");
  }
  revalidatePath(cfg.rota);
  voltar(cfg.rota, "ok", "Registro salvo.");
}

export async function excluirSimples(f: FormData) {
  const { supabase, cfg, tabela } = await preparar(f);
  const idBruto = String(f.get("id") ?? "").trim();
  const id = tabela === "categoria" ? idBruto : Number(idBruto);
  if (tabela === "categoria") {
    const { count } = await supabase
      .from("produto")
      .select("id_produto", { count: "exact", head: true })
      .eq("id_categoria", idBruto);
    if ((count ?? 0) > 0) {
      voltar(cfg.rota, "erro", "Não é possível excluir categoria com produtos vinculados.");
    }
  }
  const { error } = await supabase.from(tabela).delete().eq(cfg.chave, id);
  if (error)
    voltar(cfg.rota, "erro", "Não foi possível excluir (pode estar em uso).");
  revalidatePath(cfg.rota);
  voltar(cfg.rota, "ok", "Registro excluído.");
}
