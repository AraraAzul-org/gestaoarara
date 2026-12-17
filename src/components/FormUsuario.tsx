"use client";

import { aoDigitarNome, aoSairNome } from "@/lib/nome";
import { botao, botaoCompacto, botaoIcone, IconeSalvar, IconeEditar, IconeExcluir, IconeVoltar, IconeBuscar, IconeLimpar, IconeImportar, IconeVisualizar, IconeAdicionar, IconeAbrir, IconeConfirmar, IconeEnviar, IconeChamada } from "@/components/Botoes";

export type ValoresUsuario = {
  nome?: string;
  email?: string;
  ativo?: boolean;
  acessocadastros?: boolean;
};

const campo = "w-full rounded border border-gray-300 p-2 text-sm";

export function FormUsuario(props: {
  action: (formData: FormData) => Promise<void>;
  valores?: ValoresUsuario;
  botao: string;
  pedirSenha?: boolean;
}) {
  const v = props.valores ?? {};

  return (
    <form action={props.action} className="mt-4 grid gap-3 rounded border border-gray-200 border-l-4 border-l-amarelo bg-white p-4 sm:grid-cols-2">
      <label className="text-sm">Nome *
        <input name="nome" required defaultValue={v.nome ?? ""} className={campo} onChange={aoDigitarNome} onBlur={aoSairNome} />
      </label>
      <label className="text-sm sm:col-span-2">E-mail *
        <input name="email" type="email" required defaultValue={v.email ?? ""} className={campo} />
        <span className="block text-xs text-gray-500">O login do usuário usa este e-mail; ao alterar, o acesso também muda.</span>
      </label>

      {props.pedirSenha && (
        <label className="text-sm sm:col-span-2">Senha inicial * (mínimo 8 caracteres)
          <input
            name="senha"
            type="text"
            required
            minLength={8}
            autoComplete="off"
            className={`${campo} sm:max-w-44`}
          />
          <span className="block text-xs text-gray-500">Anote e repasse ao usuário. Ele será obrigado a trocá-la no primeiro acesso.</span>
        </label>
      )}
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input name="ativo" type="checkbox" defaultChecked={v.ativo ?? true} />
        Ativo (ao desmarcar, o sistema registra a data e quem inativou)
      </label>
      <button className={botao}>{props.botao}</button>
    </form>
  );
}
