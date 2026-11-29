import { Canvas } from "@react-three/fiber";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import CenaPlanta from "./cena/CenaPlanta";
import { MAQUINA_POR_ID } from "./dados/planta";
import { useRastreamento } from "./simulador/useRastreamento";
import BarraTopo from "./ui/BarraTopo";
import CardsKpi from "./ui/CardsKpi";
import ControlesCamera from "./ui/ControlesCamera";
import ListaAbas from "./ui/ListaAbas";
import PainelDetalhes from "./ui/PainelDetalhes";
import SeletorAndar from "./ui/SeletorAndar";
import StepperOS from "./ui/StepperOS";

const INICIO_HOJE = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export default function MapaAoVivo() {
  const { motor, snap, setVelocidade, alternarPausa } = useRastreamento();
  const cenaRef = useRef();
  const [selecao, setSelecao] = useState({ tipo: "tecnico", id: 1 });
  const [seguirId, setSeguirId] = useState(null);
  // "todos" = prédio inteiro; 0, 1, 2 = um andar
  const [modo, setModo] = useState("todos");
  const modoRef = useRef("todos");
  const vooPendente = useRef(null);

  const mudarModo = useCallback((novo) => {
    modoRef.current = novo;
    setModo(novo);
  }, []);

  const onSelecionar = useCallback(
    (nova, { voar = false } = {}) => {
      setSelecao(nova);
      setSeguirId((atual) => (nova.tipo === "tecnico" && atual === nova.id ? atual : null));
      let ponto = null;
      if (nova.tipo === "tecnico") ponto = motor.estado.tecnicos.find((t) => t.id === nova.id);
      if (nova.tipo === "maquina") ponto = MAQUINA_POR_ID[nova.id];
      if (!ponto) return;
      const andar = Math.round(ponto.andar ?? 0);
      const zoom = voar ? 13 : 0;
      // se o item está em outro andar, troca o andar mostrado e voa depois do reenquadramento
      if (modoRef.current !== "todos" && modoRef.current !== andar) {
        vooPendente.current = { x: ponto.x, z: ponto.z, andar, zoom };
        mudarModo(andar);
        return;
      }
      cenaRef.current?.voarPara(ponto.x, ponto.z, andar, zoom);
    },
    [motor, mudarModo],
  );

  const acaoCamera = useCallback((acao) => {
    const cena = cenaRef.current;
    if (!cena) return;
    if (acao === "aproximar") cena.zoom(2);
    if (acao === "afastar") cena.zoom(-2);
    if (acao === "girarEsquerda") cena.girar(Math.PI / 4);
    if (acao === "girarDireita") cena.girar(-Math.PI / 4);
    if (acao === "visaoGeral") cena.visaoGeral();
  }, []);

  // em desenvolvimento, roteiros de gravação comandam câmera, seleção e andar
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    window.__kaizen = {
      ...(window.__kaizen ?? {}),
      cena: () => cenaRef.current,
      selecionar: onSelecionar,
      mudarModo,
      seguir: setSeguirId,
      velocidade: setVelocidade,
    };
  }, [onSelecionar, mudarModo, setVelocidade]);

  useEffect(() => {
    const tecla = (e) => {
      if (e.key === "Escape") {
        setSelecao(null);
        setSeguirId(null);
      }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, []);

  // dados do item selecionado
  const tecnico = selecao?.tipo === "tecnico" ? snap.tecnicos.find((t) => t.id === selecao.id) : null;
  const maquina =
    selecao?.tipo === "maquina"
      ? MAQUINA_POR_ID[selecao.id]
      : tecnico?.osId
        ? MAQUINA_POR_ID[snap.ordens.find((o) => o.id === tecnico.osId)?.maquinaId]
        : null;
  // técnico sem OS em andamento: mostra a última que ele concluiu (o stepper termina em "Concluído")
  const ultimaDoTecnico = (id) =>
    snap.ordens
      .filter((o) => o.tecnicoId === id && o.etapa === "CONCLUIDA")
      .sort((a, b) => b.tempos.CONCLUIDA - a.tempos.CONCLUIDA)[0] ?? null;
  const os = tecnico
    ? (snap.ordens.find((o) => o.id === tecnico.osId) ?? ultimaDoTecnico(tecnico.id))
    : maquina
      ? ([...snap.ordens].reverse().find((o) => o.maquinaId === maquina.id && o.etapa !== "CONCLUIDA") ?? null)
      : null;
  const tecnicoDaOs = os?.tecnicoId ? snap.tecnicos.find((t) => t.id === os.tecnicoId) : null;
  const hoje = INICIO_HOJE();
  const concluidasHoje = maquina
    ? snap.ordens.filter((o) => o.maquinaId === maquina.id && o.etapa === "CONCLUIDA" && o.tempos.CONCLUIDA >= hoje).length
    : 0;

  // ?tv=1 mostra só a planta (telão, apresentação)
  const tv = new URLSearchParams(window.location.search).get("tv") === "1";

  return (
    <div className="relative h-full w-full overflow-hidden bg-fundo">
      <Canvas
        shadows
        orthographic
        flat
        dpr={[1, 2]}
        camera={{ position: [62, 60, 74], zoom: 6, near: 0.1, far: 1000 }}
        className="!absolute inset-0"
      >
        <Suspense fallback={null}>
          <CenaPlanta
            ref={cenaRef}
            motor={motor}
            snap={snap}
            selecao={selecao}
            seguirId={seguirId}
            onSelecionar={onSelecionar}
            modo={modo}
            vooPendente={vooPendente}
            onTrocarAndar={mudarModo}
          />
        </Suspense>
      </Canvas>

      {!tv && (
        <>
      <BarraTopo snap={snap} onSelecionar={onSelecionar} onVelocidade={setVelocidade} onPausa={alternarPausa} />
      <CardsKpi indicadores={snap.indicadores} />
      <SeletorAndar snap={snap} modo={modo} onModo={mudarModo} />
      <ControlesCamera onAcao={acaoCamera} painelAberto={Boolean(selecao)} />
      <PainelDetalhes
        selecao={selecao}
        tecnico={tecnico}
        maquina={maquina}
        os={os}
        relogio={snap.relogio}
        seguindo={tecnico && seguirId === tecnico.id}
        onSeguir={() => tecnico && setSeguirId((atual) => (atual === tecnico.id ? null : tecnico.id))}
        onFechar={() => {
          setSelecao(null);
          setSeguirId(null);
        }}
        concluidasHoje={concluidasHoje}
        onSelecionar={onSelecionar}
        {...(selecao?.tipo === "maquina" ? { tecnico: tecnicoDaOs } : {})}
      />
      <StepperOS os={os} relogio={snap.relogio} />
      <ListaAbas snap={snap} selecao={selecao} onSelecionar={onSelecionar} />

      <p className="pointer-events-none absolute bottom-[284px] right-5 z-10 hidden text-[11px] text-slate-400 xl:block">
        Arrastar: mover · Botão direito: girar · Roda: zoom
      </p>
        </>
      )}
    </div>
  );
}
