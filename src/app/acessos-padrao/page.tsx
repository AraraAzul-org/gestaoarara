import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { Shell } from "@/components/Shell";
import { Voltar } from "@/components/Voltar";
import { FormAcessosPadrao } from "@/components/FormAcessosPadrao";

export const instant = false;

export default async function AcessosPadrao({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erro?: string; perfil?: string; idcargo?: string }>;
}) {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("acessospadrao") && !eu.acessos.has("usuarios")) redirect("/");

  const [{ data: cargos }, { data: linhas }] = await Promise.all([
    supabase.from("cargo").select("idcargo, descricao").order("descricao"),
    supabase.from("acesso_padrao").select("perfil, idcargo, chave, permitido").eq("permitido", true),
  ]);

  const listaCargos = (cargos ?? []).map((c) => ({ id: Number(c.idcargo), descricao: String(c.descricao) }));
  const jovem: string[] = [];
  const responsavel: string[] = [];
  const funcoes: Record<number, string[]> = {};
  for (const linha of linhas ?? []) {
    if (!linha.permitido) continue;
    if (linha.perfil === "jovem") jovem.push(String(linha.chave));
    else if (linha.perfil === "responsavel") responsavel.push(String(linha.chave));
    else if (linha.perfil === "funcao" && linha.idcargo) {
      const id = Number(linha.idcargo);
      (funcoes[id] ??= []).push(String(linha.chave));
    }
  }

  const { erro, ok, perfil, idcargo } = await searchParams;
  const perfilInicial: "jovem" | "responsavel" | "funcao" =
    perfil === "responsavel" || perfil === "funcao" ? perfil : "jovem";
  const idcargoParam = Number(idcargo);
  const idcargoInicial =
    Number.isInteger(idcargoParam) && listaCargos.some((c) => c.id === idcargoParam)
      ? idcargoParam
      : listaCargos[0]?.id ?? 0;

  return (
    <Shell>
      <main className="max-w-4xl p-4">
        <Voltar href="/usuarios" />
        <h1 className="mt-2 text-xl font-semibold text-azul">Acessos padrão</h1>
        <p className="mt-1 text-sm text-gray-600">
          Defina os menus liberados automaticamente ao criar usuário a partir de <strong>Jovem</strong> ou <strong>Pessoa</strong>
          (Responsável ou Voluntário, conforme a função). Pessoa com mais de um tipo ou função recebe a união dos padrões.
          A liberação final continua ajustável na tela de Acessos do usuário.
        </p>
        {erro && <p className="mt-3 rounded bg-red-50 p-2 text-sm text-red-700">{erro}</p>}
        {ok && <p className="mt-3 rounded bg-green-50 p-2 text-sm text-green-800">{ok}</p>}

        <FormAcessosPadrao
          key={`${perfilInicial}-${idcargoInicial}`}
          cargos={listaCargos}
          jovem={jovem}
          responsavel={responsavel}
          funcoes={funcoes}
          perfilInicial={perfilInicial}
          idcargoInicial={idcargoInicial}
        />
      </main>
    </Shell>
  );
}
