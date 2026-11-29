import {
  BoltIcon,
  CalendarDaysIcon,
  ExclamationTriangleIcon,
  HeartIcon,
} from "@heroicons/react/24/outline";

// Card de indicador padrão: fundo branco, borda fina, ícone discreto
function CardIndicador({ titulo, icone, corIcone = "text-marca-600 bg-marca-50", children }) {
  const Icone = icone;
  return (
    <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between">
        <h3 className="text-sm font-medium text-slate-500">{titulo}</h3>
        <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${corIcone}`}>
          <Icone className="h-5 w-5" />
        </span>
      </div>
      {children}
    </div>
  );
}

export default function DashboardCards() {
  return (
    <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      <CardIndicador titulo="Saúde global dos ativos" icone={HeartIcon}>
        <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">87,4%</p>
        <p className="mt-4 text-sm text-slate-500">
          <span className="font-medium text-green-600">↑ 2,1%</span> vs mês anterior
        </p>
      </CardIndicador>

      <CardIndicador titulo="Eficiência do PCM" icone={BoltIcon}>
        <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">92%</p>
        <div className="mt-5 h-1.5 w-full rounded-full bg-slate-100">
          <div className="h-1.5 rounded-full bg-marca-600" style={{ width: "92%" }} />
        </div>
      </CardIndicador>

      <CardIndicador titulo="OS atrasadas" icone={ExclamationTriangleIcon} corIcone="text-red-600 bg-red-50">
        <p className="mt-3 text-3xl font-semibold tracking-tight text-red-600">3</p>
        <p className="mt-4 text-sm text-slate-500">Risco crítico no plano principal</p>
      </CardIndicador>

      <CardIndicador titulo="Programação automática" icone={CalendarDaysIcon}>
        <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">12 OS geradas</p>
        <p className="mt-4 text-sm text-slate-500">Pelo tempo de uso e pelas falhas previstas para a semana.</p>
      </CardIndicador>
    </div>
  );
}
