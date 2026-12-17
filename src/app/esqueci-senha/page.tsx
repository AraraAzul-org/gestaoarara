"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { botao, IconeEnviar } from "@/components/Botoes";

const MSG_GENERICA =
  "Se houver uma conta com este e-mail, enviamos um link para você criar uma nova senha. " +
  "Confira sua caixa de entrada (e o spam). O link expira em breve e só pode ser usado uma vez.";

export default function EsqueciSenha() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function solicitar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setMsg("");
    setErro("");

    const emailLimpo = email.trim().toLowerCase();
    const cliente = createClient();
    const { error } = await cliente.auth.resetPasswordForEmail(emailLimpo, {
      redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent("/trocar-senha")}`,
    });

    setEnviando(false);
    // Não revelamos se o e-mail existe: a mensagem é sempre a mesma.
    if (error) {
      setErro("Não foi possível enviar o link agora. Tente novamente em instantes.");
      return;
    }
    setMsg(MSG_GENERICA);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
      <Image src="/logo.png" alt="Grupo Escoteiro Arara Azul" width={140} height={163} priority className="mx-auto" />
      <h1 className="text-center text-2xl font-semibold text-azul">Esqueci minha senha</h1>
      <p className="text-center text-sm text-gray-600">
        Informe o e-mail cadastrado. Enviaremos um link para você cadastrar uma nova senha.
      </p>
      <form onSubmit={solicitar} className="flex flex-col gap-3">
        <input
          type="email"
          required
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="E-mail cadastrado"
          className="rounded border border-gray-300 p-2"
        />
        <button disabled={enviando} className={`${botao} w-full disabled:opacity-50`}>
          <IconeEnviar />
          {enviando ? "Enviando..." : "Enviar link para redefinir senha"}
        </button>
      </form>
      {msg && <p className="text-sm text-green-700">{msg}</p>}
      {erro && <p className="text-sm text-red-700">{erro}</p>}
      <p className="text-center text-xs text-gray-500">
        <Link href="/login" className="underline">Voltar ao login</Link>
      </p>
    </main>
  );
}
