import { CameraControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useImperativeHandle, useMemo, useRef } from "react";
import * as THREE from "three";
import { ANDARES, ESPACAMENTO_ANDARES, MAQUINAS, MAQUINA_POR_ID, SILO, SITIO, TORRE } from "../dados/planta";
import { CORES } from "./materiais";
import Complexo from "./Complexo";
import Maquina from "./Maquina";
import Rota from "./Rota";
import Tecnico from "./Tecnico";

// Valores do enum ACTION da biblioteca camera-controls
const ACAO = { GIRAR: 1, ARRASTAR: 2, ZOOM: 32, TOQUE_ARRASTAR: 128, TOQUE_ZOOM_GIRAR: 524288 };
const DESLOCAMENTO_CAMERA = [62, 60, 74]; // direção isométrica (câmera vê o fundo e a lateral esquerda)
const LARGURA_PAINEL_DIREITO = 350; // px ocupados pelo painel de detalhes
const ALTURA_PREDIO = ESPACAMENTO_ANDARES * ANDARES.length;

// Área a enquadrar: o complexo inteiro, o térreo (com os anexos) ou um andar da torre
function areaDoModo(modo) {
  const sitio = {
    cx: (SITIO.x0 + SITIO.x1) / 2,
    cz: (SITIO.z0 + SITIO.z1) / 2,
    largura: SITIO.x1 - SITIO.x0,
    profundidade: SITIO.z1 - SITIO.z0,
  };
  if (modo === "todos") return { ...sitio, y: ALTURA_PREDIO * 0.35, alturaExtra: ALTURA_PREDIO * 0.8 };
  if (modo === 0) return { ...sitio, y: 0, alturaExtra: SILO.altura * 0.5 };
  return {
    cx: (TORRE.x0 + TORRE.x1) / 2,
    cz: (TORRE.z0 + TORRE.z1) / 2,
    largura: TORRE.x1 - TORRE.x0,
    profundidade: TORRE.z1 - TORRE.z0,
    y: modo * ESPACAMENTO_ANDARES,
    alturaExtra: 12,
  };
}

// Zoom e alvo para a área caber na tela, com o alvo deslocado para fora do painel da direita
function enquadramento(larguraTela, alturaTela, modo) {
  const area = areaDoModo(modo);
  const soma = area.largura + area.profundidade;
  const larguraProjetada = soma * 0.72;
  const alturaProjetada = soma * 0.42 + area.alturaExtra;
  const util = Math.max(320, larguraTela - LARGURA_PAINEL_DIREITO);
  const fator = modo === "todos" ? 0.95 : modo === 0 ? 1.1 : 1.3;
  const zoom = Math.max(2.5, Math.min(util / larguraProjetada, alturaTela / alturaProjetada) * fator);

  const [ox, , oz] = DESLOCAMENTO_CAMERA;
  const h = Math.hypot(ox, oz);
  const metros = LARGURA_PAINEL_DIREITO / 2 / zoom;
  const alvo = [area.cx + (oz / h) * metros, area.y, area.cz + (-ox / h) * metros];
  const posicao = alvo.map((v, i) => v + DESLOCAMENTO_CAMERA[i]);
  return { zoom, alvo, posicao };
}

export default function CenaPlanta({ motor, snap, selecao, seguirId, onSelecionar, modo, vooPendente, onTrocarAndar, ref }) {
  const controles = useRef();
  const { size } = useThree();

  const enquadrar = (suave = true) => {
    const c = controles.current;
    if (!c) return;
    const { zoom, alvo, posicao } = enquadramento(size.width, size.height, modo);
    c.setLookAt(...posicao, ...alvo, suave);
    c.zoomTo(zoom, suave);
  };

  // leva a câmera até um ponto; compensa o painel da direita (o ponto fica no centro da área livre)
  const voar = (x, z, andar = 0, zoomMinimo = 13) => {
    const c = controles.current;
    if (!c) return;
    const zoom = Math.max(c.camera.zoom, zoomMinimo);
    const az = c.azimuthAngle;
    const metros = LARGURA_PAINEL_DIREITO / 2 / zoom;
    c.moveTo(x + Math.cos(az) * metros, andar * ESPACAMENTO_ANDARES, z - Math.sin(az) * metros, true);
    if (c.camera.zoom < zoomMinimo) c.zoomTo(zoomMinimo, true);
  };

  // giro automático (telão / apresentação): radianos por segundo
  const giro = useRef(0);
  useFrame((_, dt) => {
    if (giro.current && controles.current) controles.current.rotate(giro.current * dt, 0, false);
  });

  useImperativeHandle(ref, () => ({
    orbitar(velocidade = 0.12) {
      giro.current = velocidade;
    },
    visaoGeral: () => enquadrar(true),
    voarPara: voar,
    zoom(passo) {
      controles.current?.zoom(passo, true);
    },
    girar(angulo) {
      controles.current?.rotate(angulo, 0, true);
    },
  }));

  // configuração dos controles (uma vez)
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
    c.setBoundary(new THREE.Box3(new THREE.Vector3(SITIO.x0 - 10, -2, SITIO.z0 - 10), new THREE.Vector3(SITIO.x1 + 10, ALTURA_PREDIO + 4, SITIO.z1 + 10)));
  }, []);

  // reenquadra quando troca de andar (ou a tela muda de tamanho)
  const primeiraVez = useRef(true);
  useEffect(() => {
    const c = controles.current;
    if (!c) return;
    const { zoom, alvo, posicao } = enquadramento(size.width, size.height, modo);
    const suave = !primeiraVez.current;
    primeiraVez.current = false;
    // trocou de andar por ter selecionado algo em outro andar: vai direto até ele
    const voo = vooPendente?.current;
    if (voo) {
      vooPendente.current = null;
      voar(voo.x, voo.z, voo.andar, voo.zoom);
      return;
    }
    c.setLookAt(...posicao, ...alvo, suave);
    c.zoomTo(zoom, suave);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modo, size.width, size.height]);

  // câmera acompanha o técnico selecionado
  const alvo = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    if (!seguirId || !controles.current) return;
    const t = motor.estado.tecnicos.find((x) => x.id === seguirId);
    if (!t) return;
    // quem está sendo seguido chegou em outro andar: a vista de andar acompanha
    if (modo !== "todos" && Number.isInteger(t.andar) && t.andar !== modo) {
      onTrocarAndar?.(t.andar);
      return;
    }
    const c = controles.current;
    const metros = LARGURA_PAINEL_DIREITO / 2 / c.camera.zoom;
    const x = t.x + Math.cos(c.azimuthAngle) * metros;
    const y = t.andar * ESPACAMENTO_ANDARES;
    const z = t.z - Math.sin(c.azimuthAngle) * metros;
    c.getTarget(alvo);
    if (Math.hypot(alvo.x - x, alvo.y - y, alvo.z - z) > 0.8) c.moveTo(x, y, z, true);
  });

  // OS ativa por máquina (a mais recente)
  const osPorMaquina = useMemo(() => {
    const mapa = new Map();
    for (const os of snap.ordens) if (os.etapa !== "CONCLUIDA") mapa.set(os.maquinaId, os);
    return mapa;
  }, [snap.ordens]);

  const ordemPorId = useMemo(() => new Map(snap.ordens.map((o) => [o.id, o])), [snap.ordens]);

  // técnicos e OS por andar (plaquinhas da fachada)
  const contagensAndar = useMemo(() => {
    const c = Object.fromEntries(ANDARES.map((a) => [a.id, { tecnicos: 0, os: 0, alerta: false }]));
    for (const t of snap.tecnicos) if (!t.emEscada) c[t.andarAtual].tecnicos += 1;
    for (const o of snap.ordens) {
      if (o.etapa === "CONCLUIDA") continue;
      const m = MAQUINA_POR_ID[o.maquinaId];
      if (!m) continue;
      c[m.andar].os += 1;
      if (o.tipo === "CORRETIVA" && o.etapa === "ABERTA") c[m.andar].alerta = true;
    }
    return c;
  }, [snap.tecnicos, snap.ordens]);

  return (
    <>
      <CameraControls ref={controles} makeDefault />

      <hemisphereLight args={["#ffffff", "#d5dbe5", 1.5]} />
      <directionalLight
        position={[60, 140, 50]}
        intensity={1.7}
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-camera-left={-115}
        shadow-camera-right={115}
        shadow-camera-top={95}
        shadow-camera-bottom={-95}
        shadow-camera-near={1}
        shadow-camera-far={400}
        shadow-bias={-0.0004}
      />

      <Complexo modo={modo} contagens={contagensAndar} onModo={onTrocarAndar} />

      {MAQUINAS.map((m) => (
        <Maquina
          key={m.id}
          maquina={m}
          os={osPorMaquina.get(m.id) ?? null}
          selecionada={selecao?.tipo === "maquina" && selecao.id === m.id}
          onSelecionar={onSelecionar}
          visivel={modo === "todos" || modo === m.andar}
        />
      ))}

      {snap.tecnicos.map((t, i) => {
        const os = t.osId ? ordemPorId.get(t.osId) : null;
        return (
          <group key={t.id}>
            <Rota
              motor={motor}
              indice={i}
              modo={modo}
              cor={t.situacao === "RETORNANDO" ? CORES.rotaRetorno : CORES.rota}
            />
            <Tecnico
              motor={motor}
              indice={i}
              info={t}
              modo={modo}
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
