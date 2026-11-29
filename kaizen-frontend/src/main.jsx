import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import Agenda from "./Agenda/AgendaCalendario.jsx";
import App from "./App.jsx";
import CadastroUser from "./CadastroUsuario/CadastrarUsuario.jsx";
import Home from "./DashbordHome/Home.jsx";
import "./index.css";
import Login from "./login/Login.jsx";
import RotaMapa from "./MapaAoVivo/RotaMapa.jsx";
import GerarOrdemServico from "./OrdensDeServico/GerarOrdemServico.jsx";
import ListaOrdensServico from "./OrdensDeServico/ListaOrdensServico.jsx";
import OrdemServico from "./OrdensDeServico/OrdemServico.jsx";
import Layout from "./SideBarMain/Layout.jsx";
("");

const router = createBrowserRouter([
  // Tela de entrada fica fora do layout com menu
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "/",
    element: <Layout />, // O Layout abraça todo mundo
    children: [
      {
        path: "/",
        element: <Home />,
      },
      {
        // Movido para DENTRO do children!
        // Agora o App vai ser injetado no Outlet lá do Layout
        path: "/equipamentos",
        element: <App />,
      },
      {
        path: "/mapa",
        element: <RotaMapa />,
      },
      {
        path: "/ordenservico",
        element: <OrdemServico />,
      },
      {
        path: "/gerarordemservico",
        element: <GerarOrdemServico />,
      },
      {
        path: "/agenda",
        element: <Agenda />,
      },
      {
        path: "/preventiva",
        element: <ListaOrdensServico tipo="PREVENTIVA" />,
      },
      {
        path: "/corretiva",
        element: <ListaOrdensServico tipo="CORRETIVA" />,
      },
      {
        path: "/cadastrouser",
        element: <CadastroUser />,
      },
    ],
  },
]);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
