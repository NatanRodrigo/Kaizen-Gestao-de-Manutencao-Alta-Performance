// Modelos low-poly feitos com primitivas (sem arquivos externos).
// Cada modelo fica centrado na origem, apoiado no piso (y = 0), comprido no eixo X.
// Para trocar por modelos do Blender depois: exportar .glb e carregar com useGLTF por "tipo".

import { MAT } from "./materiais";

const H = Math.PI / 2;

function B({ p = [0, 0, 0], s, m = MAT.branco, r }) {
  return (
    <mesh position={p} rotation={r} castShadow receiveShadow material={m}>
      <boxGeometry args={s} />
    </mesh>
  );
}

// Cilindro vertical por padrão; eixo "x" deita no eixo X
function C({ p = [0, 0, 0], r1, r2 = r1, h, m = MAT.branco, eixo, seg = 20 }) {
  const rot = eixo === "x" ? [0, 0, H] : eixo === "z" ? [H, 0, 0] : undefined;
  return (
    <mesh position={p} rotation={rot} castShadow receiveShadow material={m}>
      <cylinderGeometry args={[r1, r2, h, seg]} />
    </mesh>
  );
}

function Pernas({ w, d, h, m = MAT.cinzaEscuro, t = 0.14 }) {
  const x = w / 2 - t;
  const z = d / 2 - t;
  return [
    [-x, -z],
    [x, -z],
    [-x, z],
    [x, z],
  ].map(([px, pz]) => <B key={`${px}${pz}`} p={[px, h / 2, pz]} s={[t, h, t]} m={m} />);
}

function Elevador() {
  return (
    <group>
      <B p={[0, 0.7, 0]} s={[1.6, 1.4, 1.6]} m={MAT.cinza} />
      <B p={[0, 4.6, 0]} s={[1, 6.6, 0.9]} m={MAT.branco} />
      <B p={[0, 8.6, 0]} s={[1.6, 1.4, 1.6]} m={MAT.azul} />
      <B p={[0.95, 7.4, 0]} s={[0.4, 2.2, 0.4]} m={MAT.cinzaEscuro} r={[0, 0, -0.5]} />
      <C p={[0, 9.5, 0]} r1={0.3} h={0.5} m={MAT.cinzaEscuro} />
    </group>
  );
}

function Peletizadora() {
  return (
    <group>
      <B p={[0, 0.35, 0]} s={[3.6, 0.7, 2.4]} m={MAT.cinza} />
      <B p={[-0.7, 1.5, 0]} s={[2, 1.6, 1.9]} m={MAT.azul} />
      <C p={[0.65, 1.5, 0]} r1={0.85} h={0.8} m={MAT.branco} eixo="x" />
      <C p={[1.45, 1.2, 0]} r1={0.5} h={0.9} m={MAT.cinzaEscuro} eixo="x" />
      <C p={[-0.7, 2.75, 0]} r1={0.7} r2={0.25} h={0.9} m={MAT.branco} />
    </group>
  );
}

function Dosadora() {
  return (
    <group>
      <Pernas w={1.8} d={1.8} h={1.9} />
      <C p={[0, 2.7, 0]} r1={1} r2={0.3} h={1.6} m={MAT.branco} />
      <C p={[0, 3.55, 0]} r1={1.02} h={0.12} m={MAT.azul} />
      <C p={[0.2, 1.4, 0]} r1={0.22} h={2.2} m={MAT.azul} eixo="x" />
      <B p={[1.25, 1.4, 0]} s={[0.4, 0.4, 0.4]} m={MAT.cinzaEscuro} />
    </group>
  );
}

function Ensacadeira() {
  return (
    <group>
      <Pernas w={1.8} d={1.6} h={2.6} m={MAT.azul} />
      <B p={[-0.5, 2.8, 0]} s={[1.8, 0.6, 1.6]} m={MAT.azul} />
      <C p={[-0.5, 3.4, 0]} r1={0.6} r2={0.2} h={0.6} m={MAT.branco} />
      <B p={[-0.5, 1.6, 0]} s={[0.3, 0.8, 0.3]} m={MAT.cinza} />
      {/* esteira de saída */}
      <B p={[0.4, 0.55, 0]} s={[2.4, 0.15, 0.8]} m={MAT.grafite} />
      <B p={[0.4, 0.3, 0]} s={[2.2, 0.35, 0.6]} m={MAT.cinza} />
      {/* palete com sacos */}
      <B p={[1.1, 0.08, 0.95]} s={[1.2, 0.16, 0.9]} m={MAT.madeira} />
      {[0, 1].map((n) => (
        <B key={n} p={[1.1, 0.33 + n * 0.32, 0.95]} s={[1.1, 0.3, 0.8]} m={MAT.bege} />
      ))}
    </group>
  );
}

function Robo() {
  return (
    <group>
      <C p={[0, 0.25, 0]} r1={0.9} h={0.5} m={MAT.cinzaEscuro} />
      <C p={[0, 0.8, 0]} r1={0.55} h={0.6} m={MAT.laranja} />
      <group position={[0, 1.1, 0]} rotation={[0, 0, -0.5]}>
        <B p={[0, 0.9, 0]} s={[0.4, 1.8, 0.4]} m={MAT.laranja} />
        <group position={[0, 1.8, 0]} rotation={[0, 0, 1.6]}>
          <C p={[0, 0, 0]} r1={0.3} h={0.5} m={MAT.cinzaEscuro} eixo="z" />
          <B p={[0, 0.8, 0]} s={[0.32, 1.6, 0.32]} m={MAT.laranja} />
          <B p={[0, 1.7, 0]} s={[0.5, 0.3, 0.5]} m={MAT.grafite} />
        </group>
      </group>
    </group>
  );
}

function Caldeira() {
  return (
    <group>
      <B p={[0, 0.4, 0]} s={[5.2, 0.8, 2.6]} m={MAT.cinza} />
      <C p={[-0.2, 2.2, 0]} r1={1.4} h={4.6} m={MAT.branco} eixo="x" seg={28} />
      {[-1.6, 0.2, 1.6].map((x) => (
        <C key={x} p={[x, 2.2, 0]} r1={1.43} h={0.18} m={MAT.azul} eixo="x" seg={28} />
      ))}
      <C p={[-2.55, 2.2, 0]} r1={1.1} h={0.15} m={MAT.grafite} eixo="x" />
      <C p={[2.6, 3.6, 0]} r1={0.35} h={5.5} m={MAT.cinzaEscuro} />
      <B p={[2.6, 1, 0]} s={[1, 2, 1.2]} m={MAT.cinza} />
    </group>
  );
}

function Exaustor() {
  return (
    <group>
      <B p={[0, 0.15, 0]} s={[1.8, 0.3, 1.4]} m={MAT.cinza} />
      <C p={[-0.2, 1.1, 0]} r1={0.85} h={0.7} m={MAT.azul} eixo="z" />
      <C p={[0.75, 0.75, 0]} r1={0.32} h={0.7} m={MAT.cinzaEscuro} eixo="x" />
      <C p={[-0.2, 2.2, 0]} r1={0.35} h={1.4} m={MAT.metal} />
    </group>
  );
}

function Bomba() {
  return (
    <group>
      <B p={[0, 0.1, 0]} s={[2, 0.2, 1]} m={MAT.cinza} />
      <C p={[-0.5, 0.55, 0]} r1={0.38} h={0.5} m={MAT.azul} eixo="z" />
      <C p={[0.4, 0.5, 0]} r1={0.32} h={1} m={MAT.cinzaEscuro} eixo="x" />
      <C p={[-0.5, 1.05, 0]} r1={0.12} h={0.6} m={MAT.metal} />
    </group>
  );
}

function Compressor() {
  return (
    <group>
      <B p={[-0.3, 0.9, 0]} s={[2, 1.8, 1.6]} m={MAT.branco} />
      <B p={[-0.3, 0.35, 0.81]} s={[2, 0.3, 0.02]} m={MAT.azul} />
      <B p={[-0.6, 1.1, 0.81]} s={[0.9, 0.8, 0.02]} m={MAT.grafite} />
      <C p={[1.05, 1, 0]} r1={0.4} h={2} m={MAT.cinza} />
    </group>
  );
}

function Tanque() {
  return (
    <group>
      <Pernas w={1.8} d={1.8} h={0.8} />
      <C p={[0, 2.8, 0]} r1={1.2} h={4} m={MAT.branco} seg={24} />
      <C p={[0, 4.95, 0]} r1={1.2} r2={0.3} h={0.3} m={MAT.cinza} seg={24} />
      <C p={[0, 1.6, 0]} r1={1.22} h={0.15} m={MAT.azul} seg={24} />
    </group>
  );
}

function Moinho() {
  return (
    <group>
      <B p={[0, 0.3, 0]} s={[2.8, 0.6, 2]} m={MAT.cinza} />
      <C p={[-0.5, 1.4, 0]} r1={0.85} h={1.2} m={MAT.azul} eixo="z" />
      <C p={[0.85, 1.1, 0]} r1={0.45} h={1.1} m={MAT.cinzaEscuro} eixo="x" />
      <C p={[-0.5, 2.5, 0]} r1={0.6} r2={0.2} h={0.7} m={MAT.branco} />
    </group>
  );
}

function MisturadorVertical() {
  return (
    <group>
      <Pernas w={1.6} d={1.6} h={1.2} />
      <C p={[0, 1.5, 0]} r1={0.25} r2={0.9} h={0.7} m={MAT.cinza} />
      <C p={[0, 2.8, 0]} r1={0.9} h={2} m={MAT.branco} />
      <C p={[0, 3.85, 0]} r1={0.92} h={0.12} m={MAT.azul} />
      <B p={[0, 4.15, 0]} s={[0.5, 0.5, 0.5]} m={MAT.cinzaEscuro} />
    </group>
  );
}

function Misturador() {
  return (
    <group>
      <Pernas w={3.8} d={1.6} h={1.1} />
      <C p={[-0.2, 1.75, 0]} r1={0.8} h={3.6} m={MAT.branco} eixo="x" />
      <B p={[-0.2, 2.5, 0]} s={[3.4, 0.2, 1.4]} m={MAT.azul} />
      <B p={[2, 1.6, 0]} s={[0.7, 0.7, 0.7]} m={MAT.cinzaEscuro} />
    </group>
  );
}

function Resfriador() {
  return (
    <group>
      <Pernas w={2.4} d={2.4} h={1.3} />
      <C p={[0, 1.6, 0]} r1={0.3} r2={1.2} h={0.7} m={MAT.cinza} seg={4} />
      <B p={[0, 3.1, 0]} s={[2.4, 2.4, 2.4]} m={MAT.branco} />
      <B p={[0, 4.4, 0]} s={[2.5, 0.2, 2.5]} m={MAT.azul} />
      <C p={[0.6, 4.9, 0.6]} r1={0.3} h={0.8} m={MAT.metal} />
    </group>
  );
}

function Peneira() {
  return (
    <group>
      <Pernas w={2.6} d={1.5} h={1.1} />
      <B p={[0, 1.4, 0]} s={[2.8, 0.6, 1.6]} m={MAT.azul} r={[0, 0, 0.12]} />
      <B p={[0, 1.75, 0]} s={[2.6, 0.12, 1.4]} m={MAT.branco} r={[0, 0, 0.12]} />
      <C p={[1.2, 0.5, 0.55]} r1={0.22} h={0.5} m={MAT.cinzaEscuro} eixo="x" />
    </group>
  );
}

function Valvula() {
  return (
    <group>
      <C p={[0, 0.9, 0]} r1={0.22} h={1.8} m={MAT.metal} />
      <B p={[0, 0.95, 0]} s={[0.7, 0.7, 0.7]} m={MAT.azul} />
      <B p={[0.45, 1.05, 0]} s={[0.25, 0.3, 0.3]} m={MAT.cinzaEscuro} />
    </group>
  );
}

function Transportador({ comprimento }) {
  const pernas = [];
  for (let x = -comprimento / 2 + 0.4; x <= comprimento / 2 - 0.3; x += 1.8) pernas.push(x);
  return (
    <group>
      {pernas.map((x) => (
        <B key={x} p={[x, 0.5, 0]} s={[0.12, 1, 0.7]} m={MAT.cinzaEscuro} />
      ))}
      <B p={[0, 1.15, 0]} s={[comprimento, 0.5, 0.75]} m={MAT.branco} />
      <B p={[0, 1.43, 0]} s={[comprimento, 0.08, 0.6]} m={MAT.grafite} />
      <B p={[comprimento / 2 - 0.3, 1.15, 0.5]} s={[0.5, 0.45, 0.35]} m={MAT.azul} />
    </group>
  );
}

function Generico() {
  return <B p={[0, 1, 0]} s={[2, 2, 2]} m={MAT.cinza} />;
}

export default function ModeloMaquina({ maquina }) {
  switch (maquina.tipo) {
    case "elevador":
      return <Elevador />;
    case "peletizadora":
      return <Peletizadora />;
    case "dosadora":
      return <Dosadora />;
    case "ensacadeira":
      return <Ensacadeira />;
    case "robo":
      return <Robo />;
    case "caldeira":
      return <Caldeira />;
    case "exaustor":
      return <Exaustor />;
    case "bomba":
      return <Bomba />;
    case "compressor":
      return <Compressor />;
    case "tanque":
      return <Tanque />;
    case "moinho":
      return <Moinho />;
    case "misturadorVertical":
      return <MisturadorVertical />;
    case "misturador":
      return <Misturador />;
    case "resfriador":
      return <Resfriador />;
    case "peneira":
      return <Peneira />;
    case "valvula":
      return <Valvula />;
    case "transportador":
      return <Transportador comprimento={maquina.largura} />;
    default:
      return <Generico />;
  }
}
