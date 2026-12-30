import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { Shell } from "@/components/Shell";
import { Voltar } from "@/components/Voltar";
import { ParametroClient } from "./ParametroClient";

export const instant = false;

export default async function ParametroPage() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("parametro")) redirect("/");

  const [{ data: parametro }, { data: calendariosData }] = await Promise.all([
    supabase.from("parametro").select("ibge, chave_feriadosapi, idcalendario, ano").limit(1).maybeSingle(),
    supabase.from("calendario").select("idcalendario, descricao").order("descricao"),
  ]);

  const calendarios = (calendariosData ?? []) as { idcalendario: number; descricao: string }[];
  const valoresIniciais = {
    ibge: parametro?.ibge ? String(parametro.ibge) : "",
    chave: String(parametro?.chave_feriadosapi ?? ""),
    idcalendario: parametro?.idcalendario ? String(parametro.idcalendario) : "",
    ano: String(parametro?.ano ?? new Date().getFullYear()),
  };

  return (
    <Shell>
      <main className="w-full p-4">
        <Voltar href="/calendarios" />
        <h1 className="mt-2 text-xl font-semibold text-azul">Parâmetro</h1>
        <p className="mt-1 text-sm text-gray-600">
          Registro único usado pelos processos do sistema. Hoje: importação de feriados da FeriadosAPI — busque a
          prévia e confirme a gravação no calendário escolhido.
        </p>

        <ParametroClient valoresIniciais={valoresIniciais} calendarios={calendarios} />
      </main>
    </Shell>
  );
}
