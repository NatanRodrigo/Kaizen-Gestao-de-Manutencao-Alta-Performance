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
import CerebroKaizen from "./Cerebro/CerebroKaizen.jsx";
import { EmConstrucao, PaginaErro } from "./Comum/Paginas.jsx";
import EquipePorCargo from "./Equipe/EquipePorCargo.jsx";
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
    errorElement: <PaginaErro />,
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
        path: "/cerebro",
        element: <CerebroKaizen />,
      },
      {
        path: "/mecanicos",
        element: (
          <EquipePorCargo titulo="Mecânicos" descricao="Equipe de manutenção mecânica e o que cada um concluiu." filtro={/mec[aâ]nic/i} />
        ),
      },
      {
        path: "/eletricistas",
        element: (
          <EquipePorCargo titulo="Eletricistas" descricao="Equipe de manutenção elétrica e o que cada um concluiu." filtro={/eletric/i} />
        ),
      },
      {
        path: "/desempenho-mecanicos",
        element: (
          <EquipePorCargo modo="ranking" titulo="Desempenho · Mecânicos" descricao="Ranking por OS concluídas e tempo em execução." filtro={/mec[aâ]nic/i} />
        ),
      },
      {
        path: "/desempenho-eletricistas",
        element: (
          <EquipePorCargo modo="ranking" titulo="Desempenho · Eletricistas" descricao="Ranking por OS concluídas e tempo em execução." filtro={/eletric/i} />
        ),
      },
      {
        path: "/relatorios",
        element: (
          <EmConstrucao
            titulo="Relatório Geral"
            descricao="O relatório consolidado da manutenção ainda não foi construído."
            itens={["MTTR e MTBF por setor e por andar", "Backlog de OS por tipo", "Cumprimento do plano preventivo", "Exportação em PDF e Excel"]}
          />
        ),
      },
      {
        path: "/desempenho-equipamentos",
        element: (
          <EmConstrucao
            titulo="Desempenho · Equipamentos"
            descricao="A análise de falhas por equipamento ainda não foi construída."
            itens={["Equipamentos com mais corretivas", "Tempo parado por equipamento", "Custo de peças por equipamento"]}
          />
        ),
      },
      {
        path: "/configuracoes",
        element: (
          <EmConstrucao
            titulo="Configurações"
            descricao="As configurações do sistema ainda não foram construídas."
            itens={["Planta, andares e setores", "Pulseiras e rastreadores", "Usuários, perfis e permissões"]}
          />
        ),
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
