import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { memo, useRef, useState } from "react";
import { ESPACAMENTO_ANDARES } from "../dados/planta";
import { ETAPA_OS, TIPO_OS, nomeMaquina } from "../formatos";
import ModeloMaquina from "./ModelosMaquinas";

function PinoAlerta({ altura, cor }) {
  const ref = useRef();
  useFrame(({ clock }) => {
    if (ref.current) ref.current.position.y = altura + 1.6 + Math.sin(clock.elapsedTime * 3) * 0.25;
  });
  return (
    <group ref={ref}>
      <mesh position={[0, 0.7, 0]}>
        <sphereGeometry args={[0.6, 20, 16]} />
        <meshStandardMaterial color={cor} emissive={cor} emissiveIntensity={0.35} />
      </mesh>
      <mesh position={[0, 0.05, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.42, 0.9, 16]} />
        <meshStandardMaterial color={cor} emissive={cor} emissiveIntensity={0.35} />
      </mesh>
      <mesh position={[0, 0.72, 0.5]}>
        <sphereGeometry args={[0.22, 12, 10]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
    </group>
  );
}

function AnelStatus({ raio, cor, pulsando }) {
  const ref = useRef();
  const mat = useRef();
  useFrame(({ clock }) => {
    if (!ref.current) return;
    if (pulsando) {
      const f = (clock.elapsedTime * 0.8) % 1;
      ref.current.scale.setScalar(1 + f * 0.5);
      mat.current.opacity = 0.75 * (1 - f);
    } else {
      ref.current.scale.setScalar(1);
      mat.current.opacity = 0.85;
    }
  });
  return (
    <mesh ref={ref} position={[0, 0.07, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[raio - 0.35, raio, 48]} />
      <meshBasicMaterial ref={mat} color={cor} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

function Maquina({ maquina, os, selecionada, onSelecionar, visivel = true }) {
  const [sobre, setSobre] = useState(false);
  const raio = Math.max(maquina.largura, maquina.profundidade) / 2 + 0.9;
  const corOs = os ? TIPO_OS[os.tipo].cor : null;
  const aguardando = os && (os.etapa === "ABERTA" || os.etapa === "DESLOCAMENTO");

  return (
    <group
      position={[maquina.x, maquina.andar * ESPACAMENTO_ANDARES, maquina.z]}
      visible={visivel}
      onClick={(e) => {
        if (!visivel) return;
        e.stopPropagation();
        onSelecionar({ tipo: "maquina", id: maquina.id });
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        if (!visivel) return;
        setSobre(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setSobre(false);
        document.body.style.cursor = "";
      }}
    >
      <ModeloMaquina maquina={maquina} />

      {os && <AnelStatus raio={raio} cor={corOs} pulsando={aguardando} />}
      {os && aguardando && <PinoAlerta altura={maquina.altura} cor={corOs} />}
      {selecionada && (
        <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[raio + 0.15, raio + 0.55, 48]} />
          <meshBasicMaterial color="#1D4ED8" toneMapped={false} />
        </mesh>
      )}

      {visivel && (sobre || selecionada) && (
        <Html position={[0, maquina.altura + (aguardando ? 4 : 1.2), 0]} center zIndexRange={[15, 0]} pointerEvents="none">
          <div className="pointer-events-none whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs shadow-sm">
            <div className="font-bold text-slate-800">
              {nomeMaquina(maquina)} <span className="font-semibold text-marca-600">{maquina.tag}</span>
            </div>
            {os && (
              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                <span className="h-2 w-2 rounded-full" style={{ background: corOs }} />
                {os.numero} · {TIPO_OS[os.tipo].rotulo} · {ETAPA_OS[os.etapa].rotulo}
              </div>
            )}
          </div>
        </Html>
      )}
    </group>
  );
}

export default memo(Maquina);
