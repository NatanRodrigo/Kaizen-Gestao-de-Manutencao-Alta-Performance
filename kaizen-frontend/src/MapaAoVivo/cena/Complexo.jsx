// Complexo industrial: torre de produção (7 níveis), bateria de 36 silos, caldeira,
// central de utilidades e dois laboratórios. Layout presumido (ver dados/planta.js).

import { Html } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import {
  ANDARES,
  ANEXOS,
  ESPACAMENTO_ANDARES as H,
  NUCLEO,
  OFICINA,
  SILO,
  SILOS,
  SITIO,
  TORRE,
  ZONAS,
} from "../dados/planta";
import { CORES, MAT } from "./materiais";
import { criarTexturaTexto } from "./texturas";

const COR_ZONA = {
  producao: "#e8ecf2",
  armazenagem: "#eaedf3",
  utilidades: "#ecebf4",
  apoio: "#e6f2ed",
  tecnica: "#eef0f3",
  laboratorio: "#eaf1fb",
};
const TOPO_SILOS = 2 + SILO.altura;

function Caixa({ pos, tam, material, sombra = true, rot }) {
  return (
    <mesh position={pos} rotation={rot} castShadow={sombra} receiveShadow material={material}>
      <boxGeometry args={tam} />
    </mesh>
  );
}

function Plano({ x, z, y = 0.02, w, d, cor }) {
  return (
    <mesh position={[x, y, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[w, d]} />
      <meshStandardMaterial color={cor} roughness={0.95} />
    </mesh>
  );
}

function RotuloPiso({ texto, x, z, y = 0.06, larguraMax, altura = 1.35, cor = CORES.textoPiso, peso = 600 }) {
  const { textura, proporcao } = useMemo(() => criarTexturaTexto(texto.toUpperCase(), { cor, peso }), [texto, cor, peso]);
  useEffect(() => () => textura.dispose(), [textura]);
  let largura = altura * proporcao;
  let alt = altura;
  if (largura > larguraMax) {
    alt = altura * (larguraMax / largura);
    largura = larguraMax;
  }
  return (
    <mesh position={[x, y, z]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[largura, alt]} />
      <meshBasicMaterial map={textura} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

function Contorno({ x0, x1, z0, z1, cor = CORES.contornoZona, espessura = 0.16 }) {
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  return [
    [cx, z0, x1 - x0, espessura],
    [cx, z1, x1 - x0, espessura],
    [x0, cz, espessura, z1 - z0],
    [x1, cz, espessura, z1 - z0],
  ].map(([x, z, w, d], i) => (
    <mesh key={i} position={[x, 0.045, z]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[w, d]} />
      <meshBasicMaterial color={cor} toneMapped={false} />
    </mesh>
  ));
}

function Zona({ zona, chaveFonte }) {
  const destaque = zona.categoria === "apoio" ? "#6ee7b7" : zona.categoria === "laboratorio" ? "#93b4fd" : CORES.contornoZona;
  const corTexto = zona.categoria === "apoio" ? CORES.textoApoio : zona.categoria === "laboratorio" ? CORES.marca : CORES.textoPiso;
  return (
    <group>
      <Plano x={zona.cx} z={zona.cz} y={0.03} w={zona.largura} d={zona.profundidade} cor={COR_ZONA[zona.categoria]} />
      <Contorno {...zona} cor={destaque} />
      <RotuloPiso key={chaveFonte} texto={zona.nome} x={zona.cx} z={zona.z1 - 1.15} larguraMax={zona.largura - 1.6} cor={corTexto} />
      {zona.categoria === "tecnica" && <PaineisEletricos zona={zona} />}
      {zona.categoria === "laboratorio" && <BancadasLaboratorio zona={zona} />}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Detalhes
// ---------------------------------------------------------------------------
function PaineisEletricos({ zona }) {
  const n = Math.floor((zona.largura - 4) / 1.1);
  return Array.from({ length: n }, (_, i) => (
    <group key={i} position={[zona.x0 + 2.5 + i * 1.1, 0, zona.z0 + 1]}>
      <Caixa pos={[0, 1.1, 0]} tam={[1, 2.2, 0.6]} material={MAT.cinza} />
      <Caixa pos={[0, 1.5, 0.31]} tam={[0.5, 0.25, 0.02]} material={MAT.grafite} sombra={false} />
      {i % 3 === 0 && <Caixa pos={[0.3, 1.9, 0.31]} tam={[0.08, 0.08, 0.02]} material={MAT.verde} sombra={false} />}
    </group>
  ));
}

function BancadasLaboratorio({ zona }) {
  const bancadas = [];
  for (let i = 0; i < 4; i++) bancadas.push(i);
  return bancadas.map((i) => {
    const x = zona.x0 + 3 + i * ((zona.largura - 6) / 3);
    return (
      <group key={i} position={[x, 0, zona.cz - 1]}>
        <Caixa pos={[0, 0.45, 0]} tam={[1.2, 0.9, 5]} material={MAT.branco} />
        <Caixa pos={[0, 0.92, 0]} tam={[1.3, 0.06, 5.1]} material={MAT.grafite} />
        <Caixa pos={[0, 1.15, -1.5]} tam={[0.6, 0.4, 0.5]} material={MAT.gelo} />
        <mesh position={[0, 1.15, 0.6]} castShadow material={MAT.vidro}>
          <cylinderGeometry args={[0.15, 0.2, 0.4, 12]} />
        </mesh>
        <Caixa pos={[0, 1.2, 1.6]} tam={[0.5, 0.5, 0.4]} material={MAT.azul} />
      </group>
    );
  });
}

function MobiliaOficina() {
  const { x0, x1, z0 } = OFICINA;
  return (
    <group>
      {[x0 + 4, x0 + 9.5].map((x) => (
        <group key={x} position={[x, 0, z0 + 1.5]}>
          <Caixa pos={[0, 0.9, 0]} tam={[4.2, 0.12, 1.2]} material={MAT.madeira} />
          <Caixa pos={[0, 0.45, 0]} tam={[4, 0.9, 1]} material={MAT.cinza} />
        </group>
      ))}
      <Caixa pos={[x1 - 2.2, 1.2, z0 + 1.2]} tam={[2.2, 2.4, 0.9]} material={MAT.cinzaEscuro} />
      <Caixa pos={[x1 - 5, 1.4, z0 + 1.2]} tam={[2.2, 2.8, 0.9]} material={MAT.azul} />
      {/* totem de carga das pulseiras */}
      <group position={[x1 - 8, 0, z0 + 1.2]}>
        <Caixa pos={[0, 0.8, 0]} tam={[0.7, 1.6, 0.5]} material={MAT.branco} />
        <Caixa pos={[0, 1.4, 0.26]} tam={[0.5, 0.3, 0.04]} material={MAT.pulseira} sombra={false} />
      </group>
    </group>
  );
}

function FaixasCorredor({ x0, x1, z }) {
  const tracos = [];
  for (let x = x0 + 1; x < x1 - 1; x += 3) tracos.push(x);
  return tracos.map((x) => (
    <mesh key={x} position={[x + 0.75, 0.05, z]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[1.5, 0.16]} />
      <meshBasicMaterial color="#cbd5e1" toneMapped={false} />
    </mesh>
  ));
}

function ParedeComJanelas({ comprimento, eixo, altura }) {
  const janelas = [];
  for (let p = -comprimento / 2 + 4; p < comprimento / 2 - 3; p += 7) janelas.push(p);
  const tam = eixo === "x" ? [comprimento, altura, 0.4] : [0.4, altura, comprimento];
  return (
    <group>
      <Caixa pos={[0, altura / 2, 0]} tam={tam} material={MAT.branco} />
      {janelas.map((p) => (
        <Caixa
          key={p}
          pos={eixo === "x" ? [p, altura * 0.62, 0.22] : [0.22, altura * 0.62, p]}
          tam={eixo === "x" ? [4.6, altura * 0.32, 0.04] : [0.04, altura * 0.32, 4.6]}
          material={MAT.vidro}
          sombra={false}
        />
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Torre de produção
// ---------------------------------------------------------------------------
function Nucleo() {
  const { x0, x1, z0, z1 } = NUCLEO;
  return (
    <group>
      <Plano x={(x0 + x1) / 2} z={(z0 + z1) / 2} y={0.035} w={x1 - x0} d={z1 - z0} cor="#dbe6fe" />
      <Contorno x0={x0} x1={x1} z0={z0} z1={z1} cor={CORES.marca} espessura={0.14} />
      {Array.from({ length: 8 }, (_, i) => (
        <Caixa key={i} pos={[x0 + 1.4, 0.15 + i * 0.36, z1 - 0.5 - i * 0.78]} tam={[2.4, 0.3, 0.78]} material={MAT.gelo} />
      ))}
    </group>
  );
}

function AndarTorre({ andar, chaveFonte }) {
  const zonas = ZONAS.filter((z) => z.predio === "torre" && z.andar === andar.id);
  const largura = TORRE.x1 - TORRE.x0;
  const prof = TORRE.z1 - TORRE.z0;
  const cx = (TORRE.x0 + TORRE.x1) / 2;
  const cz = (TORRE.z0 + TORRE.z1) / 2;
  return (
    <group>
      <Caixa pos={[cx, -0.25, cz]} tam={[largura + 1, 0.5, prof + 1]} material={MAT.laje} sombra={andar.id > 0} />
      <Plano x={cx} z={cz} y={0.004} w={largura} d={prof} cor={CORES.piso} />
      <Plano x={cx} z={0} y={0.02} w={largura - 4} d={5} cor={CORES.corredor} />
      <FaixasCorredor x0={TORRE.x0 + 2} x1={TORRE.x1 - 2} z={-2.2} />
      <FaixasCorredor x0={TORRE.x0 + 2} x1={TORRE.x1 - 2} z={2.2} />
      {zonas.map((z) => (
        <Zona key={z.id} zona={z} chaveFonte={chaveFonte} />
      ))}
      <Nucleo />
      {andar.id === 0 && <MobiliaOficina />}
      {/* paredes em corte: fundo e lateral esquerda */}
      <group position={[cx, 0, TORRE.z0 - 0.2]}>
        <ParedeComJanelas comprimento={largura + 0.8} eixo="x" altura={H - 0.5} />
      </group>
      <group position={[TORRE.x0 - 0.2, 0, cz]}>
        <ParedeComJanelas comprimento={prof + 0.8} eixo="z" altura={H - 0.5} />
      </group>
      {/* pilares nos cantos abertos */}
      {[
        [TORRE.x1, TORRE.z1],
        [TORRE.x1, TORRE.z0],
        [TORRE.x0, TORRE.z1],
        [0, TORRE.z1],
      ].map(([x, z]) => (
        <Caixa key={`${x}${z}`} pos={[x, (H - 0.5) / 2, z]} tam={[0.7, H - 0.5, 0.7]} material={MAT.pilar} />
      ))}
      {/* guarda-corpo na borda da frente */}
      {andar.id > 0 && <Caixa pos={[cx, 1, TORRE.z1 + 0.2]} tam={[largura, 0.08, 0.08]} material={MAT.cinzaEscuro} sombra={false} />}
    </group>
  );
}

// Plaquinhas dos andares na fachada (vista do complexo): clicar abre o andar
function PlacasAndares({ contagens, onModo }) {
  return ANDARES.map((a) => {
    const c = contagens[a.id] ?? { tecnicos: 0, os: 0, alerta: false };
    return (
      <Html key={a.id} position={[TORRE.x1 + 1, a.id * H + 3, TORRE.z0 + 2]} zIndexRange={[12, 0]}>
        <button
          type="button"
          onClick={() => onModo(a.id)}
          title={`${a.nome}: ${a.descricao}`}
          className="flex -translate-y-1/2 items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-200 bg-white py-0.5 pl-0.5 pr-2 text-[11px] shadow-sm transition hover:border-marca-400"
        >
          <span className="flex h-5 w-5 items-center justify-center rounded bg-marca-600 text-[10px] font-bold text-white">{a.curto}</span>
          <span className="tabular-nums text-slate-500">
            {c.tecnicos} téc · {c.os} OS
          </span>
          {c.alerta && <span className="h-1.5 w-1.5 rounded-full bg-red-500" />}
        </button>
      </Html>
    );
  });
}

function Torre({ modo, chaveFonte, contagens, onModo }) {
  const todos = modo === "todos";
  const largura = TORRE.x1 - TORRE.x0;
  const prof = TORRE.z1 - TORRE.z0;
  return (
    <group>
      {ANDARES.map((a) => (
        <group key={a.id} position={[0, a.id * H, 0]} visible={todos || modo === a.id}>
          <AndarTorre andar={a} chaveFonte={chaveFonte} />
        </group>
      ))}
      {todos && (
        <>
          {/* cobertura */}
          <Caixa pos={[0, ANDARES.length * H - 0.25, 0]} tam={[largura + 1, 0.5, prof + 1]} material={MAT.laje} />
          <Caixa pos={[-14, ANDARES.length * H + 1.5, -8]} tam={[10, 3, 6]} material={MAT.gelo} />
          {/* poço do elevador */}
          <mesh position={[NUCLEO.x1 - 1.3, (ANDARES.length * H) / 2, NUCLEO.z]}>
            <boxGeometry args={[2.4, ANDARES.length * H, 3]} />
            <meshStandardMaterial color="#93b4fd" transparent opacity={0.22} depthWrite={false} />
          </mesh>
          <PlacasAndares contagens={contagens} onModo={onModo} />
        </>
      )}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Silos (36) com galeria superior ligando ao 6º andar
// ---------------------------------------------------------------------------
function BateriaSilos() {
  const corpo = useMemo(() => new THREE.CylinderGeometry(SILO.raio, SILO.raio, SILO.altura, 24), []);
  const teto = useMemo(() => new THREE.ConeGeometry(SILO.raio * 1.02, 2.2, 24), []);
  const funil = useMemo(() => new THREE.ConeGeometry(SILO.raio, 2, 24, 1, true), []);
  const anel = useMemo(() => new THREE.CylinderGeometry(SILO.raio + 0.05, SILO.raio + 0.05, 0.25, 24), []);
  const rCorpo = useRef();
  const rTeto = useRef();
  const rFunil = useRef();
  const rAnel1 = useRef();
  const rAnel2 = useRef();

  useEffect(() => {
    const aux = new THREE.Object3D();
    const aplicar = (malha, y, rotX = 0) => {
      if (!malha) return;
      SILOS.forEach((s, i) => {
        aux.position.set(s.x, y, s.z);
        aux.rotation.set(rotX, 0, 0);
        aux.updateMatrix();
        malha.setMatrixAt(i, aux.matrix);
      });
      malha.instanceMatrix.needsUpdate = true;
    };
    aplicar(rCorpo.current, 2 + SILO.altura / 2);
    aplicar(rTeto.current, TOPO_SILOS + 1.1);
    aplicar(rFunil.current, 1, Math.PI);
    aplicar(rAnel1.current, 2 + SILO.altura * 0.33);
    aplicar(rAnel2.current, 2 + SILO.altura * 0.66);
  }, []);

  const n = SILOS.length;
  const xs = SILOS.map((s) => s.x);
  const zs = SILOS.map((s) => s.z);
  const x0 = Math.min(...xs) - SILO.raio;
  const x1 = Math.max(...xs) + SILO.raio;
  const z0 = Math.min(...zs) - SILO.raio;
  const z1 = Math.max(...zs) + SILO.raio;
  const yGaleria = 6 * H;
  return (
    <group>
      <Plano x={(x0 + x1) / 2} z={(z0 + z1) / 2} y={0.02} w={x1 - x0 + 2} d={z1 - z0 + 2} cor="#e3e7ed" />
      <instancedMesh ref={rCorpo} args={[corpo, MAT.metal, n]} castShadow receiveShadow />
      <instancedMesh ref={rTeto} args={[teto, MAT.cinza, n]} castShadow />
      <instancedMesh ref={rFunil} args={[funil, MAT.cinzaEscuro, n]} />
      <instancedMesh ref={rAnel1} args={[anel, MAT.cinza, n]} />
      <instancedMesh ref={rAnel2} args={[anel, MAT.cinza, n]} />
      {/* galeria de distribuição sobre os silos até a torre */}
      <Caixa pos={[(x0 + TORRE.x0) / 2, yGaleria + 1.2, 0]} tam={[TORRE.x0 - x0, 2.4, 3]} material={MAT.gelo} />
      <Caixa pos={[(x0 + TORRE.x0) / 2, yGaleria + 1.4, 1.52]} tam={[TORRE.x0 - x0 - 2, 0.6, 0.04]} material={MAT.vidro} sombra={false} />
      {[x0 + 4, (x0 + TORRE.x0) / 2, TORRE.x0 - 4].map((x) => (
        <Caixa key={x} pos={[x, yGaleria / 2, 0]} tam={[0.6, yGaleria, 0.6]} material={MAT.pilar} />
      ))}
      <RotuloPiso texto="Bateria de silos · 36 un." x={(x0 + x1) / 2} z={z1 + 2.2} larguraMax={30} altura={1.6} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// Anexos: caldeira, utilidades, laboratórios
// ---------------------------------------------------------------------------
function Anexo({ anexo, chaveFonte }) {
  const zonas = ZONAS.filter((z) => z.predio === anexo.id);
  const largura = anexo.x1 - anexo.x0;
  const prof = anexo.z1 - anexo.z0;
  const cx = (anexo.x0 + anexo.x1) / 2;
  const cz = (anexo.z0 + anexo.z1) / 2;
  return (
    <group>
      <Caixa pos={[cx, -0.2, cz]} tam={[largura + 0.8, 0.4, prof + 0.8]} material={MAT.laje} sombra={false} />
      <Plano x={cx} z={cz} y={0.004} w={largura} d={prof} cor={CORES.piso} />
      {zonas.map((z) => (
        <Zona key={z.id} zona={z} chaveFonte={chaveFonte} />
      ))}
      {/* paredes do fundo e da esquerda altas; frente e direita baixas (corte) */}
      <group position={[cx, 0, anexo.z0 - 0.2]}>
        <ParedeComJanelas comprimento={largura + 0.4} eixo="x" altura={anexo.altura} />
      </group>
      <group position={[anexo.x0 - 0.2, 0, cz]}>
        <ParedeComJanelas comprimento={prof + 0.4} eixo="z" altura={anexo.altura} />
      </group>
      <Caixa pos={[cx, 0.5, anexo.z1 + 0.2]} tam={[largura + 0.4, 1, 0.4]} material={MAT.branco} />
      <Caixa pos={[anexo.x1 + 0.2, 0.5, cz]} tam={[0.4, 1, prof + 0.4]} material={MAT.branco} />
      <RotuloPiso key={`n${chaveFonte}`} texto={anexo.nome} x={cx} z={anexo.z1 + 2} larguraMax={largura} altura={1.4} cor={CORES.marca} peso={700} />
    </group>
  );
}

function ExtrasCaldeira() {
  const cald = ANEXOS.find((a) => a.id === "caldeira");
  return (
    <group>
      {/* chaminé */}
      <mesh position={[cald.x1 + 3, 16, cald.z0 + 4]} castShadow material={MAT.cinza}>
        <cylinderGeometry args={[0.9, 1.2, 32, 20]} />
      </mesh>
      <mesh position={[cald.x1 + 3, 31.5, cald.z0 + 4]} material={MAT.cinzaEscuro}>
        <cylinderGeometry args={[0.95, 0.95, 1, 20]} />
      </mesh>
      {/* pátio de cavaco + esteira até a caldeira */}
      <mesh position={[54, 2, 35]} castShadow receiveShadow material={MAT.madeira}>
        <coneGeometry args={[6, 4, 20]} />
      </mesh>
      <Caixa pos={[52, 1.4, 27.5]} tam={[1, 0.5, 6]} material={MAT.grafite} rot={[0.18, 0, 0]} />
      <RotuloPiso texto="Pátio de cavaco" x={54} z={42.5} larguraMax={14} altura={1.2} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// Pátio, ruas e caminhões
// ---------------------------------------------------------------------------
function Caminhao({ x, z, rot = 0, cor = MAT.azul, cacamba = MAT.branco }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <Caixa pos={[-3.2, 1.6, 0]} tam={[2.2, 2.4, 2.4]} material={cor} />
      <Caixa pos={[1.3, 1.9, 0]} tam={[6.6, 2.8, 2.5]} material={cacamba} />
      {[-3, -0.2, 2.8].map((rx) => (
        <mesh key={rx} position={[rx, 0.5, 0]} rotation={[Math.PI / 2, 0, 0]} material={MAT.grafite}>
          <cylinderGeometry args={[0.5, 0.5, 2.6, 14]} />
        </mesh>
      ))}
    </group>
  );
}

function Patio() {
  const w = SITIO.x1 - SITIO.x0;
  const d = SITIO.z1 - SITIO.z0;
  const ruas = [
    // [x, z, largura, profundidade]
    [0, 25, 80, 5],
    [36, 7.5, 5, 40],
    [-36, 12.5, 5, 30],
    [0, 21.5, 5, 7],
  ];
  return (
    <group>
      <Caixa pos={[(SITIO.x0 + SITIO.x1) / 2, -0.4, (SITIO.z0 + SITIO.z1) / 2]} tam={[w, 0.8, d]} material={MAT.gelo} sombra={false} />
      <Plano x={(SITIO.x0 + SITIO.x1) / 2} z={(SITIO.z0 + SITIO.z1) / 2} y={0.001} w={w} d={d} cor="#e9edf2" />
      {ruas.map(([x, z, rw, rd]) => (
        <Plano key={`${x}${z}`} x={x} z={z} y={0.012} w={rw} d={rd} cor="#dde2e9" />
      ))}
      <FaixasCorredor x0={-40} x1={40} z={25} />
      <Caminhao x={-14} z={21} />
      <Caminhao x={14} z={21} cor={MAT.cinzaEscuro} cacamba={MAT.metal} />
      <Caminhao x={-42} z={10} rot={Math.PI / 2} cor={MAT.azulEscuro} />
    </group>
  );
}

// modo: "todos" (complexo inteiro) ou o id do andar da torre
export default function Complexo({ modo, contagens, onModo }) {
  const [fontesProntas, setFontesProntas] = useState(false);
  useEffect(() => {
    let ativo = true;
    document.fonts?.ready.then(() => ativo && setFontesProntas(true));
    return () => {
      ativo = false;
    };
  }, []);
  const chaveFonte = fontesProntas ? "f" : "s";
  const terreo = modo === "todos" || modo === 0;

  return (
    <group>
      <group visible={terreo}>
        <Patio />
        {ANEXOS.map((a) => (
          <Anexo key={a.id} anexo={a} chaveFonte={chaveFonte} />
        ))}
        <ExtrasCaldeira />
      </group>
      <BateriaSilos />
      <Torre modo={modo} chaveFonte={chaveFonte} contagens={contagens} onModo={onModo} />
    </group>
  );
}
