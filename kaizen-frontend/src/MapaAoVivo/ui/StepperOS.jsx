import {
  ArrowLongRightIcon,
  CheckIcon,
  ClipboardDocumentListIcon,
  MapPinIcon,
  WrenchIcon,
} from "@heroicons/react/24/outline";
import { MAQUINA_POR_ID, nomeAndar } from "../dados/planta";
import { ETAPAS_OS } from "../simulador/motorSimulacao";
import { ETAPA_OS, TIPO_OS, duracao, hora, nomeMaquina } from "../formatos";
import { Cartao } from "./Comuns";

const ICONES = {
  ABERTA: ClipboardDocumentListIcon,
  DESLOCAMENTO: ArrowLongRightIcon,
  NO_LOCAL: MapPinIcon,
  EXECUCAO: WrenchIcon,
  CONCLUIDA: CheckIcon,
};

export default function StepperOS({ os, relogio }) {
  return (
    <Cartao className="absolute bottom-4 left-4 z-20 w-[min(600px,calc(100%-400px))] px-5 py-4">
      {!os ? (
        <div className="py-3 text-sm text-slate-500">
          <div className="font-bold text-slate-800">Acompanhamento da OS</div>
          Selecione um técnico ou uma máquina com OS para ver as etapas.
        </div>
      ) : (
        <Conteudo os={os} relogio={relogio} />
      )}
    </Cartao>
  );
}

function Conteudo({ os, relogio }) {
  const atual = ETAPAS_OS.indexOf(os.etapa);
  const maquina = MAQUINA_POR_ID[os.maquinaId];
  const tipo = TIPO_OS[os.tipo];
  const progresso = (atual / (ETAPAS_OS.length - 1)) * 100;
  const desdeEtapa = os.tempos[os.etapa] ? relogio - os.tempos[os.etapa] : 0;

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="text-sm font-bold text-slate-800">Acompanhamento da OS</span>
        <span className="text-sm font-semibold text-marca-600">#{os.numero}</span>
        <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ background: `${tipo.cor}1a`, color: tipo.cor }}>
          {tipo.rotulo}
        </span>
        <span className="truncate text-xs text-slate-500">
          {nomeMaquina(maquina)} {maquina.tag} · {nomeAndar(maquina.andar)}
        </span>
        {os.etapa !== "CONCLUIDA" && (
          <span className="ml-auto text-xs text-slate-500">
            {ETAPA_OS[os.etapa].rotulo} há <b className="tabular-nums text-slate-700">{duracao(desdeEtapa)}</b>
          </span>
        )}
      </div>

      <div className="relative mt-4">
        <div className="absolute left-[10%] right-[10%] top-[17px] h-1 rounded-full bg-slate-200">
          <div className="h-full rounded-full bg-marca-600 transition-all duration-700" style={{ width: `${progresso}%` }} />
        </div>
        <ol className="relative grid grid-cols-5">
          {ETAPAS_OS.map((etapa, i) => {
            const Icone = ICONES[etapa];
            const feita = i < atual || os.etapa === "CONCLUIDA";
            const corrente = i === atual && os.etapa !== "CONCLUIDA";
            const t = os.tempos[etapa];
            return (
              <li key={etapa} className="flex flex-col items-center text-center">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-full border-2 transition ${
                    corrente
                      ? "border-marca-600 bg-marca-600 text-white ring-4 ring-marca-100"
                      : feita
                        ? "border-marca-600 bg-marca-600 text-white"
                        : "border-slate-200 bg-white text-slate-400"
                  }`}
                >
                  {feita && !corrente ? <CheckIcon className="h-4 w-4" /> : <Icone className="h-4 w-4" />}
                </span>
                <span className={`mt-1.5 text-[12px] ${corrente ? "font-bold text-slate-900" : "text-slate-600"}`}>
                  {ETAPA_OS[etapa].curto}
                </span>
                <span className="text-[11px] tabular-nums text-slate-400">{t ? hora(t) : "—"}</span>
              </li>
            );
          })}
        </ol>
      </div>
      <p className="mt-2 truncate text-xs text-slate-500">
        {os.descricao}
        {os.etapa === "NO_LOCAL" && " · chegada registrada pela geofence da pulseira"}
      </p>
    </>
  );
}
