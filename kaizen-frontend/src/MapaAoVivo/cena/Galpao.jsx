import { useEffect, useMemo, useState } from "react";
import {
  CORREDOR_CENTRAL_X,
  CORREDOR_NORTE_Z,
  CORREDOR_SUL_Z,
  LARGURA_CORREDOR,
  OFICINA,
  PLANTA,
  ZONAS,
} from "../dados/planta";
import { MAT } from "./materiais";
import { criarTexturaTexto } from "./texturas";

const META_X = PLANTA.largura / 2;
const META_Z = PLANTA.profundidade / 2;
const ALTURA_PAREDE = 7;

const COR_ZONA = {
  producao: "#dde6f6",
  armazenagem: "#e2e9f4",
  utilidades: "#e6e4f3",
  apoio: "#ddefe8",
};

function Caixa({ pos, tam, material, sombra = true, ...resto }) {
  return (
    <mesh position={pos} castShadow={sombra} receiveShadow material={material} {...resto}>
      <boxGeometry args={tam} />
    </mesh>
  );
}

function RotuloPiso({ texto, x, z, larguraMax, altura = 1.45, cor }) {
  const { textura, proporcao } = useMemo(() => criarTexturaTexto(texto.toUpperCase(), { cor }), [texto, cor]);
  useEffect(() => () => textura.dispose(), [textura]);
  let largura = altura * proporcao;
  let alt = altura;
  if (largura > larguraMax) {
    alt = altura * (larguraMax / largura);
    largura = larguraMax;
  }
  return (
    <mesh position={[x, 0.06, z]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[largura, alt]} />
      <meshBasicMaterial map={textura} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

function Contorno({ zona, cor = "#3b6fe0", espessura = 0.22 }) {
  const { x0, x1, z0, z1, cx, cz, largura, profundidade } = zona;
  const y = 0.045;
  return (
    <group>
      {[
        [cx, z0, largura, espessura],
        [cx, z1, largura, espessura],
      ].map(([x, zz, w, d], i) => (
        <mesh key={`h${i}`} position={[x, y, zz]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[w, d]} />
          <meshBasicMaterial color={cor} toneMapped={false} />
        </mesh>
      ))}
      {[
        [x0, cz, espessura, profundidade],
        [x1, cz, espessura, profundidade],
      ].map(([x, zz, w, d], i) => (
        <mesh key={`v${i}`} position={[x, y, zz]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[w, d]} />
          <meshBasicMaterial color={cor} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function Zona({ zona, fontesProntas }) {
  return (
    <group>
      <mesh position={[zona.cx, 0.03, zona.cz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[zona.largura, zona.profundidade]} />
        <meshStandardMaterial color={COR_ZONA[zona.categoria]} roughness={0.95} />
      </mesh>
      <Contorno zona={zona} cor={zona.categoria === "apoio" ? "#10b981" : "#3b6fe0"} />
      <RotuloPiso
        key={fontesProntas ? "f" : "s"}
        texto={zona.nome}
        x={zona.cx}
        z={zona.z1 - 1.15}
        larguraMax={zona.largura - 1.6}
        cor={zona.categoria === "apoio" ? "#047857" : "#3a4c73"}
      />
    </group>
  );
}

// Faixas tracejadas brancas ao longo dos corredores
function FaixasCorredor({ x0, x1, z }) {
  const tracos = [];
  for (let x = x0 + 1; x < x1 - 1; x += 3) tracos.push(x);
  return tracos.map((x) => (
    <mesh key={x} position={[x + 0.75, 0.05, z]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[1.5, 0.22]} />
      <meshBasicMaterial color="#ffffff" toneMapped={false} />
    </mesh>
  ));
}

function Corredores() {
  const metade = LARGURA_CORREDOR / 2;
  return (
    <group>
      {[CORREDOR_NORTE_Z, CORREDOR_SUL_Z].map((zc) => (
        <group key={zc}>
          <mesh position={[0, 0.02, zc]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[PLANTA.largura - 4, LARGURA_CORREDOR]} />
            <meshStandardMaterial color="#f3f6fb" roughness={0.95} />
          </mesh>
          <FaixasCorredor x0={-META_X + 2} x1={META_X - 2} z={zc - metade + 0.3} />
          <FaixasCorredor x0={-META_X + 2} x1={META_X - 2} z={zc + metade - 0.3} />
        </group>
      ))}
      <mesh
        position={[CORREDOR_CENTRAL_X, 0.02, (CORREDOR_NORTE_Z + CORREDOR_SUL_Z) / 2]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[LARGURA_CORREDOR, CORREDOR_SUL_Z - CORREDOR_NORTE_Z]} />
        <meshStandardMaterial color="#f3f6fb" roughness={0.95} />
      </mesh>
    </group>
  );
}

function Parede({ comprimento, eixo }) {
  // eixo "x": parede do fundo (ao longo de X); eixo "z": parede lateral esquerda
  const janelas = [];
  for (let p = -comprimento / 2 + 5; p < comprimento / 2 - 4; p += 9) janelas.push(p);
  const tamanho = eixo === "x" ? [comprimento, ALTURA_PAREDE, 0.6] : [0.6, ALTURA_PAREDE, comprimento];
  return (
    <group>
      <Caixa pos={[0, ALTURA_PAREDE / 2, 0]} tam={tamanho} material={MAT.branco} />
      {/* faixa azul da base */}
      <Caixa
        pos={eixo === "x" ? [0, 0.7, 0.36] : [0.36, 0.7, 0]}
        tam={eixo === "x" ? [comprimento, 1.4, 0.15] : [0.15, 1.4, comprimento]}
        material={MAT.azul}
        sombra={false}
      />
      {/* janelas altas */}
      {janelas.map((p) => (
        <Caixa
          key={p}
          pos={eixo === "x" ? [p, 5.2, 0.32] : [0.32, 5.2, p]}
          tam={eixo === "x" ? [6, 1.1, 0.08] : [0.08, 1.1, 6]}
          material={MAT.vidro}
          sombra={false}
        />
      ))}
      {/* topo */}
      <Caixa
        pos={[0, ALTURA_PAREDE + 0.15, 0]}
        tam={eixo === "x" ? [comprimento, 0.3, 0.9] : [0.9, 0.3, comprimento]}
        material={MAT.gelo}
        sombra={false}
      />
    </group>
  );
}

function Portao({ pos, eixo, largura = 8 }) {
  return (
    <group position={pos}>
      <Caixa
        pos={[0, 2.8, 0]}
        tam={eixo === "x" ? [largura, 5.6, 0.2] : [0.2, 5.6, largura]}
        material={MAT.azulEscuro}
        sombra={false}
      />
      {[0.9, 1.9, 2.9, 3.9, 4.9].map((y) => (
        <Caixa
          key={y}
          pos={[0, y, 0]}
          tam={eixo === "x" ? [largura - 0.4, 0.08, 0.26] : [0.26, 0.08, largura - 0.4]}
          material={MAT.azul}
          sombra={false}
        />
      ))}
    </group>
  );
}

function Silo({ x, z, raio = 3, altura = 15 }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, altura / 2 + 2, 0]} castShadow material={MAT.metal}>
        <cylinderGeometry args={[raio, raio, altura, 28]} />
      </mesh>
      <mesh position={[0, altura + 2 + 1.2, 0]} castShadow material={MAT.cinza}>
        <coneGeometry args={[raio * 1.02, 2.4, 28]} />
      </mesh>
      <mesh position={[0, 1, 0]} castShadow material={MAT.cinzaEscuro}>
        <coneGeometry args={[raio, 2, 28, 1, true]} />
      </mesh>
      {[0.25, 0.5, 0.75].map((f) => (
        <mesh key={f} position={[0, 2 + altura * f, 0]} material={MAT.azul}>
          <cylinderGeometry args={[raio + 0.04, raio + 0.04, 0.25, 28]} />
        </mesh>
      ))}
    </group>
  );
}

function MobiliaOficina() {
  const { x0, x1, z0 } = OFICINA;
  return (
    <group>
      {/* bancadas */}
      {[x0 + 3.5, x0 + 8.5].map((x) => (
        <group key={x} position={[x, 0, z0 + 2]}>
          <Caixa pos={[0, 0.9, 0]} tam={[4, 0.15, 1.4]} material={MAT.madeira} />
          <Caixa pos={[0, 0.45, 0]} tam={[3.8, 0.9, 1.2]} material={MAT.cinza} />
          <Caixa pos={[-1, 1.2, 0]} tam={[0.8, 0.5, 0.5]} material={MAT.vermelho} />
        </group>
      ))}
      {/* armário de ferramentas e estoque */}
      <Caixa pos={[x1 - 2, 1.2, z0 + 1.6]} tam={[2.2, 2.4, 1]} material={MAT.vermelho} />
      <Caixa pos={[x1 - 4.8, 1.5, z0 + 1.6]} tam={[2.2, 3, 1]} material={MAT.azul} />
      {/* totem de carga das pulseiras */}
      <group position={[x0 + 1.4, 0, z0 + 5.5]}>
        <Caixa pos={[0, 0.8, 0]} tam={[0.7, 1.6, 0.5]} material={MAT.branco} />
        <Caixa pos={[0, 1.4, 0.26]} tam={[0.5, 0.3, 0.04]} material={MAT.pulseira} sombra={false} />
      </group>
    </group>
  );
}

export default function Galpao() {
  const [fontesProntas, setFontesProntas] = useState(false);
  useEffect(() => {
    let ativo = true;
    document.fonts?.ready.then(() => ativo && setFontesProntas(true));
    return () => {
      ativo = false;
    };
  }, []);

  return (
    <group>
      {/* laje */}
      <Caixa pos={[0, -0.4, 0]} tam={[PLANTA.largura + 4, 0.8, PLANTA.profundidade + 4]} material={MAT.gelo} sombra={false} />
      <mesh position={[0, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[PLANTA.largura + 4, PLANTA.profundidade + 4]} />
        <meshStandardMaterial color="#e7ecf5" roughness={1} />
      </mesh>

      <Corredores />
      {ZONAS.map((zona) => (
        <Zona key={zona.id} zona={zona} fontesProntas={fontesProntas} />
      ))}
      <MobiliaOficina />

      {/* paredes em corte (fundo e lateral esquerda), como numa maquete */}
      <group position={[0, 0, -META_Z - 1.5]}>
        <Parede comprimento={PLANTA.largura + 4} eixo="x" />
      </group>
      <group position={[-META_X - 2.3, 0, 0]}>
        <Parede comprimento={PLANTA.profundidade + 3.4} eixo="z" />
      </group>
      <Portao pos={[-49, 0, -META_Z - 1.05]} eixo="x" />
      <Portao pos={[-META_X - 1.85, 0, 26]} eixo="z" />

      {/* silos do lado de fora */}
      {[-20, -12.5, -5, 2.5].map((x) => (
        <Silo key={x} x={x} z={-META_Z - 7} />
      ))}
    </group>
  );
}
