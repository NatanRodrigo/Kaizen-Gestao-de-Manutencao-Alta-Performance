import { CalendarDaysIcon, ClockIcon, UserGroupIcon, WrenchScrewdriverIcon } from "@heroicons/react/24/outline";
import { Cartao } from "./Comuns";

function Kpi({ icone, rotulo, valor, detalhe }) {
  const Icone = icone;
  return (
    <Cartao className="flex min-w-[170px] items-center gap-3 px-3.5 py-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-marca-50 text-marca-600">
        <Icone className="h-5 w-5" />
      </span>
      <span className="leading-tight">
        <span className="block text-[12px] font-medium text-slate-500">{rotulo}</span>
        <span className="block text-xl font-semibold tabular-nums tracking-tight text-slate-900">{valor}</span>
        {detalhe && <span className="block text-[11px] text-slate-400">{detalhe}</span>}
      </span>
    </Cartao>
  );
}

export default function CardsKpi({ indicadores }) {
  const i = indicadores;
  return (
    <div className="pointer-events-none absolute left-4 top-[80px] z-20 flex flex-wrap gap-3 pr-[380px]">
      <Kpi icone={WrenchScrewdriverIcon} rotulo="Em manutenção" valor={i.emManutencao} detalhe={`${i.fila} OS na fila`} />
      <Kpi
        icone={UserGroupIcon}
        rotulo="Técnicos em campo"
        valor={`${i.tecnicosEmCampo}/${i.tecnicosTotal}`}
        detalhe="pulseiras online"
      />
      <Kpi
        icone={ClockIcon}
        rotulo="MTTR medido"
        valor={`${Math.round(i.mttrMin)} min`}
        detalhe={`deslocamento ${Math.round(i.deslocamentoMedioMin)} min`}
      />
      <Kpi
        icone={CalendarDaysIcon}
        rotulo="Plano preventivo"
        valor={`${i.planoPreventivo.toLocaleString("pt-BR", { maximumFractionDigits: 1, minimumFractionDigits: 1 })}%`}
        detalhe="cumprimento no mês"
      />
    </div>
  );
}
