"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { botao, IconeAbrir } from "@/components/Botoes";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg("");
    const cliente = createClient();
    const { error } = await cliente.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password: senha,
    });
    if (error) {
      setLoading(false);
      setMsg("E-mail ou senha incorretos.");
      return;
    }

    const { data: autenticado } = await cliente.auth.getUser();
    const uid = autenticado.user?.id;
    const { data: cadastro } = uid
      ? await cliente
          .from("usuario")
          .select("idusuario")
          .eq("auth_user_id", uid)
          .eq("ativo", true)
          .maybeSingle()
      : { data: null };

    if (!cadastro) {
      await cliente.auth.signOut();
      setLoading(false);
      setMsg("Usuário inativo. Procure a diretoria do grupo.");
      return;
    }
    router.push("/");
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#d7e5c8] p-4">
      <Image
        src="/login-bg.png"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-[center_20%]"
      />
      <div aria-hidden="true" className="absolute inset-0 bg-white/10" />

      <div className="relative z-10 w-full max-w-sm rounded-2xl border border-white/70 bg-white/90 p-6 shadow-xl backdrop-blur-sm">
        <div className="flex flex-col gap-4">
          <Image
            src="/logo.png"
            alt="Grupo Escoteiro Arara Azul"
            width={120}
            height={139}
            priority
            className="mx-auto"
          />
          <h1 className="text-center text-2xl font-semibold text-azul">Gestão do Grupo</h1>
          <form onSubmit={entrar} className="flex flex-col gap-3">
            <input
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="E-mail cadastrado"
              className="rounded border border-gray-300 bg-white p-2"
            />
            <input
              type="password"
              required
              autoComplete="current-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="Senha"
              className="rounded border border-gray-300 bg-white p-2"
            />
            <button disabled={loading} className={`${botao} w-full disabled:opacity-50`}>
              <IconeAbrir />
              {loading ? "Entrando..." : "Entrar"}
            </button>
          </form>
          {msg && <p className="text-sm text-red-700">{msg}</p>}
          <p className="text-center text-sm text-gray-600">
            <Link href="/esqueci-senha" className="font-medium text-azul underline">
              Esqueci minha senha
            </Link>
          </p>
          <p className="text-center text-xs text-gray-500">
            <Link href="/privacidade" className="underline">Privacidade</Link>
            {" · "}
            <Link href="/termos" className="underline">Termos</Link>
          </p>
        </div>
      </div>
    </main>
  );
}
