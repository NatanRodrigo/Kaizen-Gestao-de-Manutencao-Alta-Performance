import { CheckCircleIcon, InformationCircleIcon } from "@heroicons/react/24/outline";
import { useState } from "react";
import LogoKaizen from "../marca/LogoKaizen";

const DESTAQUES = [
  "Ordens de serviço do pedido ao fechamento",
  "Equipe rastreada em tempo real no mapa da planta",
  "Indicadores de MTTR, backlog e plano preventivo",
];

export default function Login() {
  const [login, setLogin] = useState("");
  const [senha, setSenha] = useState("");
  const [mensagemTI, setMensagemTI] = useState(false);

  const handleEntrar = (e) => {
    e.preventDefault();
    console.log("Tentando logar com:", login, senha);
  };

  const handleEsqueciSenha = () => {
    setMensagemTI(true);
    setTimeout(() => setMensagemTI(false), 5000);
  };

  const campo =
    "w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-marca-500 focus:outline-none focus:ring-4 focus:ring-marca-100";

  return (
    <div className="flex min-h-screen bg-white">
      {/* Painel de apresentação */}
      <div className="relative hidden flex-col justify-between border-r border-slate-200 bg-fundo p-12 lg:flex lg:w-1/2">
        <LogoKaizen />

        <div className="max-w-md">
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            Manutenção industrial sob controle, do chão de fábrica à gestão.
          </h1>
          <ul className="mt-8 space-y-3">
            {DESTAQUES.map((texto) => (
              <li key={texto} className="flex items-start gap-3 text-[15px] text-slate-600">
                <CheckCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-marca-600" />
                {texto}
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-slate-400">© {new Date().getFullYear()} Kaizen · Gestão de Manutenção</p>
      </div>

      {/* Formulário */}
      <div className="flex w-full items-center justify-center p-8 md:p-12 lg:w-1/2">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <LogoKaizen />
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Entrar</h2>
          <p className="mt-1.5 text-sm text-slate-500">Use seu usuário e senha da empresa.</p>

          <form onSubmit={handleEntrar} className="mt-8 space-y-5">
            <div>
              <label htmlFor="login-usuario" className="mb-1.5 block text-sm font-medium text-slate-700">
                Usuário
              </label>
              <input
                id="login-usuario"
                type="text"
                value={login}
                onChange={(e) => setLogin(e.target.value)}
                placeholder="nome.sobrenome"
                autoComplete="username"
                className={campo}
                required
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="login-senha" className="block text-sm font-medium text-slate-700">
                  Senha
                </label>
                <button
                  type="button"
                  onClick={handleEsqueciSenha}
                  className="text-sm font-medium text-marca-600 hover:text-marca-700"
                >
                  Esqueceu a senha?
                </button>
              </div>
              <input
                id="login-senha"
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                className={campo}
                required
              />
            </div>

            {mensagemTI && (
              <div className="flex items-start gap-2.5 rounded-lg border border-marca-200 bg-marca-50 p-3 text-sm text-marca-800">
                <InformationCircleIcon className="mt-0.5 h-5 w-5 shrink-0" />
                O administrador foi avisado e vai redefinir sua senha.
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-lg bg-marca-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-marca-700 focus:outline-none focus:ring-4 focus:ring-marca-200"
            >
              Entrar
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
