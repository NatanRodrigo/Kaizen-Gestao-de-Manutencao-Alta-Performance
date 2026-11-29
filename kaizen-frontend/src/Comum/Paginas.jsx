import { ArrowLeftIcon, WrenchScrewdriverIcon } from "@heroicons/react/24/outline";
import { Link, isRouteErrorResponse, useRouteError } from "react-router-dom";
import { SimboloKaizen } from "../marca/LogoKaizen";

// Tela honesta para o que ainda não foi construído
export function EmConstrucao({ titulo, descricao, itens = [] }) {
  return (
    <div className="mx-auto w-full max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{titulo}</h1>
      <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-8">
        <div className="flex items-start gap-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-marca-50 text-marca-600">
            <WrenchScrewdriverIcon className="h-5 w-5" />
          </span>
          <div>
            <p className="font-semibold text-slate-900">Em construção</p>
            <p className="mt-1 text-sm text-slate-500">{descricao}</p>
            {itens.length > 0 && (
              <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-slate-600">
                {itens.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Página de erro / rota inexistente
export function PaginaErro() {
  const erro = useRouteError();
  const naoExiste = isRouteErrorResponse(erro) && erro.status === 404;
  return (
    <div className="flex min-h-screen items-center justify-center bg-fundo p-6">
      <div className="w-full max-w-md text-center">
        <SimboloKaizen className="mx-auto h-12 w-12" />
        <p className="mt-6 text-sm font-semibold text-marca-600">{naoExiste ? "404" : "Erro"}</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
          {naoExiste ? "Página não encontrada" : "Algo deu errado nesta tela"}
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          {naoExiste
            ? "O endereço não existe ou ainda não foi construído."
            : "Tente recarregar. Se continuar, avise o suporte com o horário do erro."}
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-marca-600 px-4 py-2 text-sm font-semibold text-white hover:bg-marca-700"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          Voltar ao início
        </Link>
      </div>
    </div>
  );
}
