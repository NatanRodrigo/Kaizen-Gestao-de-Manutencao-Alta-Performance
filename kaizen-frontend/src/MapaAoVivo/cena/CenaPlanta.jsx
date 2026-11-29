import { CameraControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useImperativeHandle, useMemo, useRef } from "react";
import * as THREE from "three";
import { MAQUINAS, MAQUINA_POR_ID, PLANTA } from "../dados/planta";
import Galpao from "./Galpao";
import Maquina from "./Maquina";
import Rota from "./Rota";
import Tecnico from "./Tecnico";

// Valores do enum ACTION da biblioteca camera-controls
const ACAO = { NENHUMA: 0, GIRAR: 1, ARRASTAR: 2, ZOOM: 32, TOQUE_ARRASTAR: 128, TOQUE_ZOOM_GIRAR: 524288 };
const DESLOCAMENTO_CAMERA = [62, 60, 74]; // direção isométrica (câmera vê o fundo e a lateral esquerda)
const LARGURA_PAINEL_DIREITO = 350; // px ocupados pelo painel de detalhes

function zoomQueCabe(largura, altura) {
  // projeção isométrica aproximada da planta, descontando o painel da direita
  const larguraProjetada = (PLANTA.largura + PLANTA.profundidade) * 0.72;
  const alturaProjetada = (PLANTA.largura + PLANTA.profundidade) * 0.42 + 20;
  const util = Math.max(320, largura - LARGURA_PAINEL_DIREITO);
  return Math.max(2.5, Math.min(util / larguraProjetada, altura / alturaProjetada) * 1.45);
}

// Alvo da câmera deslocado para a direita da tela, para a planta ficar fora do painel
function enquadramento(largura, altura) {
  const zoom = zoomQueCabe(largura, altura);
  const [ox, , oz] = DESLOCAMENTO_CAMERA;
  const h = Math.hypot(ox, oz);
  const direita = [oz / h, -ox / h]; // vetor "direita da tela" no plano XZ
  const metros = LARGURA_PAINEL_DIREITO / 2 / zoom;
  const alvo = [direita[0] * metros, 0, 2 + direita[1] * metros];
  const posicao = alvo.map((v, i) => v + DESLOCAMENTO_CAMERA[i]);
  return { zoom, alvo, posicao };
}

export default function CenaPlanta({ motor, snap, selecao, seguirId, onSelecionar, ref }) {
  const controles = useRef();
  const { size } = useThree();

  const visaoGeral = (suave = true) => {
    const c = controles.current;
    if (!c) return;
    const { zoom, alvo, posicao } = enquadramento(size.width, size.height);
    c.setLookAt(...posicao, ...alvo, suave);
    c.zoomTo(zoom, suave);
  };

  useImperativeHandle(ref, () => ({
    visaoGeral,
    voarPara(x, z, zoomMinimo = 13) {
      const c = controles.current;
      if (!c) return;
      const zoom = Math.max(c.camera.zoom, zoomMinimo);
      // compensa o painel da direita: o ponto fica no centro da área livre
      const az = c.azimuthAngle;
      const metros = LARGURA_PAINEL_DIREITO / 2 / zoom;
      c.moveTo(x + Math.cos(az) * metros, 0, z - Math.sin(az) * metros, true);
      if (c.camera.zoom < zoomMinimo) c.zoomTo(zoomMinimo, true);
    },
    zoom(passo) {
      controles.current?.zoom(passo, true);
    },
    girar(angulo) {
      controles.current?.rotate(angulo, 0, true);
    },
  }));

  // configuração inicial da câmera (uma vez)
  useEffect(() => {
    const c = controles.current;
    if (!c) return;
    c.mouseButtons.left = ACAO.ARRASTAR;
    c.mouseButtons.right = ACAO.GIRAR;
    c.mouseButtons.middle = ACAO.ZOOM;
    c.mouseButtons.wheel = ACAO.ZOOM;
    c.touches.one = ACAO.TOQUE_ARRASTAR;
    c.touches.two = ACAO.TOQUE_ZOOM_GIRAR;
    c.minPolarAngle = 0.35;
    c.maxPolarAngle = 1.15;
    c.minZoom = 2.5;
    c.maxZoom = 45;
    c.smoothTime = 0.35;
    c.setBoundary(new THREE.Box3(new THREE.Vector3(-70, -1, -50), new THREE.Vector3(70, 1, 50)));
    const { zoom, alvo, posicao } = enquadramento(size.width, size.height);
    c.setLookAt(...posicao, ...alvo, false);
    c.zoomTo(zoom, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // câmera acompanha o técnico selecionado
  const alvo = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    if (!seguirId || !controles.current) return;
    const t = motor.estado.tecnicos.find((x) => x.id === seguirId);
    if (!t) return;
    const c = controles.current;
    const metros = LARGURA_PAINEL_DIREITO / 2 / c.camera.zoom;
    const x = t.x + Math.cos(c.azimuthAngle) * metros;
    const z = t.z - Math.sin(c.azimuthAngle) * metros;
    c.getTarget(alvo);
    if (Math.hypot(alvo.x - x, alvo.z - z) > 0.8) c.moveTo(x, 0, z, true);
  });

  // OS ativa por máquina (a mais recente)
  const osPorMaquina = useMemo(() => {
    const mapa = new Map();
    for (const os of snap.ordens) if (os.etapa !== "CONCLUIDA") mapa.set(os.maquinaId, os);
    return mapa;
  }, [snap.ordens]);

  const ordemPorId = useMemo(() => new Map(snap.ordens.map((o) => [o.id, o])), [snap.ordens]);

  return (
    <>
      <CameraControls ref={controles} makeDefault />

      <hemisphereLight args={["#ffffff", "#c7d2e6", 1.4]} />
      <directionalLight
        position={[45, 80, 35]}
        intensity={1.9}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-85}
        shadow-camera-right={85}
        shadow-camera-top={70}
        shadow-camera-bottom={-70}
        shadow-camera-near={1}
        shadow-camera-far={220}
        shadow-bias={-0.0004}
      />

      <Galpao />

      {MAQUINAS.map((m) => (
        <Maquina
          key={m.id}
          maquina={m}
          os={osPorMaquina.get(m.id) ?? null}
          selecionada={selecao?.tipo === "maquina" && selecao.id === m.id}
          onSelecionar={onSelecionar}
        />
      ))}

      {snap.tecnicos.map((t, i) => {
        const os = t.osId ? ordemPorId.get(t.osId) : null;
        return (
          <group key={t.id}>
            <Rota motor={motor} indice={i} cor={t.situacao === "RETORNANDO" ? "#94a3b8" : "#22d3ee"} />
            <Tecnico
              motor={motor}
              indice={i}
              info={t}
              maquinaAlvo={os ? MAQUINA_POR_ID[os.maquinaId] : null}
              selecionado={selecao?.tipo === "tecnico" && selecao.id === t.id}
              onSelecionar={onSelecionar}
            />
          </group>
        );
      })}
    </>
  );
}
