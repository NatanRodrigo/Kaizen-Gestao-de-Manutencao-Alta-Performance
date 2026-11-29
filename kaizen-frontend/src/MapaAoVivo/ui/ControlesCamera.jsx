import { ArrowUturnLeftIcon, ArrowUturnRightIcon, ArrowsPointingOutIcon, MinusIcon, PlusIcon } from "@heroicons/react/24/outline";
import { Cartao } from "./Comuns";

const BOTOES = [
  { acao: "aproximar", rotulo: "Aproximar", icone: PlusIcon },
  { acao: "afastar", rotulo: "Afastar", icone: MinusIcon },
  { acao: "girarEsquerda", rotulo: "Girar à esquerda", icone: ArrowUturnLeftIcon },
  { acao: "girarDireita", rotulo: "Girar à direita", icone: ArrowUturnRightIcon },
  { acao: "visaoGeral", rotulo: "Visão geral", icone: ArrowsPointingOutIcon },
];

export default function ControlesCamera({ onAcao, painelAberto }) {
  return (
    <Cartao className={`absolute top-[80px] z-20 flex flex-col p-1 ${painelAberto ? "right-[358px]" : "right-4"}`}>
      {BOTOES.map((b) => {
        const Icone = b.icone;
        return (
          <button
            key={b.acao}
            type="button"
            onClick={() => onAcao(b.acao)}
            title={b.rotulo}
            aria-label={b.rotulo}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
          >
            <Icone className="h-4 w-4" />
          </button>
        );
      })}
    </Cartao>
  );
}
