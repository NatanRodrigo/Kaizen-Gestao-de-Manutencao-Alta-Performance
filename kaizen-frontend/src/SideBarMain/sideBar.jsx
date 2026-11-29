import {
  ArrowRightOnRectangleIcon,
  CalendarDaysIcon,
  ChartBarIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClipboardDocumentCheckIcon,
  Cog6ToothIcon,
  CpuChipIcon,
  CubeIcon,
  HomeIcon,
  MapIcon,
  UsersIcon,
  WrenchScrewdriverIcon,
} from "@heroicons/react/24/outline";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import LogoKaizen, { SimboloKaizen } from "../marca/LogoKaizen";
// Estrutura de dados remodelada com submenus
const navigation = [
  { name: "Início", href: "/", icon: HomeIcon },
  { name: "Mapa ao Vivo", href: "/mapa", icon: MapIcon },
  { name: "Cérebro Kaizen", href: "/cerebro", icon: CpuChipIcon },
  {
    name: "Ordens de Serviço",
    href: "/ordenservico",
    icon: WrenchScrewdriverIcon,
  },
  { name: "Equipamentos", href: "/equipamentos", icon: CubeIcon },
  { name: "Calendário", href: "/agenda", icon: CalendarDaysIcon },
  {
    name: "Manutenções",
    icon: ClipboardDocumentCheckIcon,
    subItems: [
      { name: "Preventivas", href: "/preventiva" },
      { name: "Corretivas", href: "/corretiva" },
    ],
  },
  {
    name: "Equipe",
    icon: UsersIcon,
    subItems: [
      { name: "Mecânicos", href: "/mecanicos" },
      { name: "Eletricistas", href: "/eletricistas" },
      { name: "Cadastrar Usuário", href: "/cadastrouser" },
    ],
  },
  {
    name: "Desempenho",
    icon: ChartBarIcon,
    subItems: [
      { name: "Relatório Geral", href: "/relatorios" },
      { name: "Equipamentos", href: "/desempenho-equipamentos" },
      { name: "Mecânicos", href: "/desempenho-mecanicos" },
      { name: "Eletricistas", href: "/desempenho-eletricistas" },
    ],
  },
  { name: "Configurações", href: "/configuracoes", icon: Cog6ToothIcon },
];

function classNames(...classes) {
  return classes.filter(Boolean).join(" ");
}

export default function Sidebar() {
  const [isExpanded, setIsExpanded] = useState(true);
  const [openGroups, setOpenGroups] = useState({});
  const location = useLocation(); // Lê a URL atual

  // Verifica se um item simples está ativo
  const isActive = (href) => location.pathname === href;

  // Verifica se algum sub-item do grupo está ativo
  const isGroupActive = (subItems) =>
    subItems.some((item) => isActive(item.href));

  // Abre automaticamente o grupo se o usuário recarregar a página numa rota filha
  useEffect(() => {
    const novosGruposAbertos = { ...openGroups };
    navigation.forEach((item) => {
      if (item.subItems && isGroupActive(item.subItems)) {
        novosGruposAbertos[item.name] = true;
      }
    });
    setOpenGroups(novosGruposAbertos);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  const toggleGroup = (name) => {
    if (!isExpanded) setIsExpanded(true); // Força a sidebar a abrir se clicar num grupo fechado
    setOpenGroups((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  const itemBase = "group flex items-center gap-x-3 rounded-lg py-2 text-sm font-medium transition-colors duration-150";
  const itemAtivo = "bg-marca-50 text-marca-700";
  const itemInativo = "text-slate-600 hover:bg-slate-100 hover:text-slate-900";

  return (
    <div
      className={classNames(
        isExpanded ? "w-64" : "w-[72px]",
        "relative flex h-screen flex-col border-r border-slate-200 bg-white transition-all duration-300 print:hidden",
      )}
    >
      {/* Botão de recolher/expandir */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        aria-label={isExpanded ? "Recolher menu" : "Expandir menu"}
        className="absolute -right-3 top-6 z-10 flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition-colors hover:text-slate-900"
      >
        {isExpanded ? (
          <ChevronLeftIcon className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <ChevronRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </button>

      {/* Logo */}
      <div
        className={classNames(
          "flex h-16 shrink-0 items-center border-b border-slate-100",
          isExpanded ? "px-5" : "justify-center px-0",
        )}
      >
        <Link to="/" aria-label="Kaizen - início">
          {isExpanded ? <LogoKaizen /> : <SimboloKaizen className="h-8 w-8" />}
        </Link>
      </div>

      {/* Navegação */}
      <nav className="flex flex-1 flex-col overflow-y-auto overflow-x-hidden px-3 py-4 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {isExpanded && (
          <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Menu</div>
        )}
        <ul role="list" className="flex flex-col gap-y-0.5">
          {navigation.map((item) => {
            const active = item.subItems ? isGroupActive(item.subItems) : isActive(item.href);

            return (
              <li key={item.name}>
                {item.subItems ? (
                  <div>
                    <button
                      onClick={() => toggleGroup(item.name)}
                      className={classNames(
                        itemBase,
                        "w-full justify-between",
                        active ? "text-slate-900" : itemInativo,
                        isExpanded ? "px-3" : "justify-center px-0",
                      )}
                      title={!isExpanded ? item.name : undefined}
                    >
                      <span className="flex items-center gap-x-3">
                        <item.icon
                          className={classNames(
                            active ? "text-marca-600" : "text-slate-400 group-hover:text-slate-600",
                            "h-5 w-5 shrink-0",
                          )}
                          aria-hidden="true"
                        />
                        {isExpanded && <span className="whitespace-nowrap">{item.name}</span>}
                      </span>
                      {isExpanded && (
                        <ChevronDownIcon
                          className={classNames(
                            openGroups[item.name] ? "rotate-180" : "",
                            "h-4 w-4 text-slate-400 transition-transform duration-200",
                          )}
                        />
                      )}
                    </button>

                    {isExpanded && openGroups[item.name] && (
                      <ul className="mb-1 ml-[22px] mt-0.5 space-y-0.5 border-l border-slate-200 pl-3">
                        {item.subItems.map((sub) => (
                          <li key={sub.name}>
                            <Link
                              to={sub.href}
                              className={classNames(
                                isActive(sub.href)
                                  ? "bg-marca-50 font-medium text-marca-700"
                                  : "text-slate-500 hover:bg-slate-100 hover:text-slate-900",
                                "block whitespace-nowrap rounded-md px-3 py-1.5 text-sm transition-colors",
                              )}
                            >
                              {sub.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : (
                  <Link
                    to={item.href}
                    title={!isExpanded ? item.name : undefined}
                    className={classNames(
                      itemBase,
                      active ? itemAtivo : itemInativo,
                      isExpanded ? "px-3" : "justify-center px-0",
                    )}
                  >
                    <item.icon
                      className={classNames(
                        active ? "text-marca-600" : "text-slate-400 group-hover:text-slate-600",
                        "h-5 w-5 shrink-0",
                      )}
                      aria-hidden="true"
                    />
                    {isExpanded && <span className="whitespace-nowrap">{item.name}</span>}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Rodapé: perfil */}
      <div className="mt-auto border-t border-slate-100 p-3">
        <div className={classNames("flex items-center justify-between gap-2", isExpanded ? "flex-row" : "flex-col")}>
          <div className="flex items-center gap-x-3 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-marca-50 text-xs font-semibold text-marca-700">
              NR
            </div>
            {isExpanded && (
              <div className="flex flex-col overflow-hidden leading-tight">
                <span className="truncate text-sm font-semibold text-slate-900">Natan Rodrigo</span>
                <span className="truncate text-xs text-slate-500">Administrador</span>
              </div>
            )}
          </div>
          <button
            title="Sair do sistema"
            aria-label="Sair do sistema"
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <ArrowRightOnRectangleIcon className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
