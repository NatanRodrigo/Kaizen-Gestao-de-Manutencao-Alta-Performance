import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { registrar } from "../Cerebro/registro";
import { iniciarSimulacao } from "../MapaAoVivo/simulador/useRastreamento";
import Sidebar from "./sideBar";

// Telas que ocupam a área toda, sem margem nem rolagem (ex.: mapa 3D)
const TELAS_CHEIAS = ["/mapa", "/cerebro"];

export default function Layout() {
  const { pathname } = useLocation();
  const telaCheia = TELAS_CHEIAS.includes(pathname);

  // pulseiras simuladas rodam no app inteiro (o cérebro recebe os eventos de qualquer tela)
  useEffect(() => {
    iniciarSimulacao();
  }, []);

  useEffect(() => {
    registrar({ origem: "navegacao", tipo: "tela", texto: `Tela aberta: ${pathname}`, entidade: { tipo: "tela", nome: pathname } });
  }, [pathname]);
  return (
    <div className="flex h-screen w-full overflow-hidden bg-fundo">
      {/* A Sidebar fica fixa do lado esquerdo (some no modo TV: ?tv=1) */}
      {new URLSearchParams(window.location.search).get("tv") !== "1" && <Sidebar />}

      {/* O conteúdo dinâmico (Outlet) fica rolando solto do lado direito */}
      <main className={telaCheia ? "relative flex-1 overflow-hidden" : "flex-1 overflow-y-auto p-8"}>
        <Outlet />
      </main>
    </div>
  );
}
