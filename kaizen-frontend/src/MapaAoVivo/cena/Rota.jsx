import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { ESPACAMENTO_ANDARES } from "../dados/planta";

const MAX_PONTOS = 160;
const ESPACO = 1.4; // metros entre os pontinhos

// Trilha pontilhada animada do técnico até o destino (lida direto do motor a cada quadro)
export default function Rota({ motor, indice, cor, modo }) {
  const pontos = useRef();
  const alvo = useRef();
  const auxiliar = useMemo(() => new THREE.Object3D(), []);

  useFrame(({ clock }) => {
    const t = motor.estado.tecnicos[indice];
    const malha = pontos.current;
    if (!malha || !t) return;
    const caminho = t.caminho;
    if (!caminho.length) {
      malha.count = 0;
      if (alvo.current) alvo.current.visible = false;
      return;
    }

    const deslocamento = (clock.elapsedTime * 2.2) % ESPACO;
    const todos = modo === "todos";
    let n = 0;
    let ax = t.x;
    let ay = t.andar * ESPACAMENTO_ANDARES;
    let az = t.z;
    let aAndar = t.andar;
    let sobra = ESPACO - deslocamento;
    for (const p of caminho) {
      const py = p.andar * ESPACAMENTO_ANDARES;
      const dx = p.x - ax;
      const dy = py - ay;
      const dz = p.z - az;
      const d = Math.hypot(dx, dy, dz);
      // num andar só, desenha apenas os trechos daquele andar
      const desenhar = todos || (Math.abs(aAndar - modo) < 0.001 && p.andar === modo);
      let s = sobra;
      while (s <= d && n < MAX_PONTOS) {
        if (desenhar) {
          auxiliar.position.set(ax + (dx / d) * s, ay + (dy / d) * s + 0.25, az + (dz / d) * s);
          auxiliar.scale.setScalar(Math.min(1, 0.4 + n * 0.08));
          auxiliar.updateMatrix();
          malha.setMatrixAt(n++, auxiliar.matrix);
        }
        s += ESPACO;
      }
      sobra = s - d;
      ax = p.x;
      ay = py;
      az = p.z;
      aAndar = p.andar;
    }
    malha.count = n;
    malha.instanceMatrix.needsUpdate = true;

    if (alvo.current) {
      const fim = caminho[caminho.length - 1];
      alvo.current.visible = todos || fim.andar === modo;
      alvo.current.position.set(fim.x, fim.andar * ESPACAMENTO_ANDARES + 0.08, fim.z);
      const f = (clock.elapsedTime * 1.2) % 1;
      alvo.current.scale.setScalar(0.6 + f * 0.9);
      alvo.current.material.opacity = 0.9 * (1 - f);
    }
  });

  return (
    <group>
      <instancedMesh ref={pontos} args={[undefined, undefined, MAX_PONTOS]} frustumCulled={false}>
        <sphereGeometry args={[0.28, 10, 8]} />
        <meshBasicMaterial color={cor} toneMapped={false} />
      </instancedMesh>
      <mesh ref={alvo} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.9, 1.3, 40]} />
        <meshBasicMaterial color={cor} transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}
