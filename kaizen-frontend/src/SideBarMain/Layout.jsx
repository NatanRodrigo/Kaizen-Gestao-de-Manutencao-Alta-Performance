import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./sideBar";

// Telas que ocupam a área toda, sem margem nem rolagem (ex.: mapa 3D)
const TELAS_CHEIAS = ["/mapa"];

export default function Layout() {
  const { pathname } = useLocation();
  const telaCheia = TELAS_CHEIAS.includes(pathname);
  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-100">
      {/* A Sidebar fica fixa do lado esquerdo */}
      <Sidebar />

      {/* O conteúdo dinâmico (Outlet) fica rolando solto do lado direito */}
      <main className={telaCheia ? "relative flex-1 overflow-hidden" : "flex-1 overflow-y-auto p-8"}>
        <Outlet />
      </main>
    </div>
  );
}
