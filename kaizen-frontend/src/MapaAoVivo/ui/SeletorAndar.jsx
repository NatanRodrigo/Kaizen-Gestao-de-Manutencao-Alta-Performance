import { BuildingOffice2Icon } from "@heroicons/react/24/outline";
import { ANDARES, MAQUINA_POR_ID } from "../dados/planta";
import { Cartao } from "./Comuns";

// Lista de andares de cima para baixo, com técnicos e OS ativas em cada um
export default function SeletorAndar({ snap, modo, onModo }) {
  const ativas = snap.ordens.filter((o) => o.etapa !== "CONCLUIDA");
  const contar = (andar) => ({
    tecnicos: snap.tecnicos.filter((t) => !t.emEscada && t.andarAtual === andar).length,
    os: ativas.filter((o) => MAQUINA_POR_ID[o.maquinaId]?.andar === andar).length,
    corretivaAguardando: ativas.some(
      (o) => o.tipo === "CORRETIVA" && o.etapa === "ABERTA" && MAQUINA_POR_ID[o.maquinaId]?.andar === andar,
    ),
  });
  const naEscada = snap.tecnicos.filter((t) => t.emEscada).length;

  const item = (ativo) =>
    `flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left transition-colors ${
      ativo ? "bg-marca-50 text-marca-700" : "text-slate-600 hover:bg-slate-50"
    }`;

  return (
    <Cartao className="absolute left-4 top-[168px] z-20 max-h-[calc(100%-168px-190px)] w-[220px] overflow-auto p-1.5">
      <button type="button" className={item(modo === "todos")} onClick={() => onModo("todos")}>
        <BuildingOffice2Icon className="h-5 w-5 shrink-0" />
        <span className="flex-1 text-sm font-semibold">Complexo inteiro</span>
        {naEscada > 0 && (
          <span className="text-[11px] text-slate-400" title="Técnicos na escada">
            {naEscada} na escada
          </span>
        )}
      </button>
      <div className="my-1 h-px bg-slate-100" />
      {[...ANDARES].reverse().map((a) => {
        const c = contar(a.id);
        const ativo = modo === a.id;
        return (
          <button key={a.id} type="button" className={item(ativo)} onClick={() => onModo(a.id)}>
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold ${
                ativo ? "bg-marca-600 text-white" : "bg-slate-100 text-slate-600"
              }`}
            >
              {a.curto}
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="flex items-baseline justify-between gap-2">
                <span className="text-[13px] font-semibold">{a.nome}</span>
                <span className="text-[11px] tabular-nums text-slate-400">
                  {c.tecnicos} téc · {c.os} OS
                </span>
              </span>
              <span className="block truncate text-[11px] text-slate-400">{a.descricao}</span>
            </span>
            {c.corretivaAguardando && (
              <span className="h-2 w-2 shrink-0 rounded-full bg-red-500" title="Corretiva aguardando técnico" />
            )}
          </button>
        );
      })}
    </Cartao>
  );
}
