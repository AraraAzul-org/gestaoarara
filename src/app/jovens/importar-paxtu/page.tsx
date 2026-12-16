import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { carregarEu } from "@/lib/eu";
import { ImportarPaxtuJovemClient } from "./ImportarPaxtuJovemClient";

export const instant = false;

export default async function ImportarPaxtuJovens() {
  const supabase = await createClient();
  const eu = await carregarEu(supabase);
  if (!eu) redirect("/login");
  if (!eu.acessos.has("jovens")) redirect("/");

  return <ImportarPaxtuJovemClient />;
}
