import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { ESPACAMENTO_ANDARES, visivelNoModo } from "../dados/planta";
import { primeiroNomeESobrenome } from "../dados/tecnicos";
import { SITUACAO_TECNICO } from "../formatos";
import { MAT } from "./materiais";

// Escala visual: pessoas em tamanho real ficariam minúsculas numa planta de 124 m
const ESCALA = 2.2;

function Membro({ refGrupo, x, y, tam, material }) {
  return (
    <group ref={refGrupo} position={[x, y, 0]}>
      <mesh position={[0, -tam[1] / 2, 0]} castShadow material={material}>
        <boxGeometry args={tam} />
      </mesh>
    </group>
  );
}

export default function Tecnico({ motor, indice, info, maquinaAlvo, selecionado, onSelecionar, modo }) {
  const grupo = useRef();
  const corpo = useRef();
  const pernaE = useRef();
  const pernaD = useRef();
  const bracoE = useRef();
  const bracoD = useRef();
  const anel = useRef();
  const fase = useRef(0);

  useFrame(({ clock }, dt) => {
    const t = motor.estado.tecnicos[indice];
    if (!grupo.current || !t) return;
    grupo.current.position.set(t.x, t.andar * ESPACAMENTO_ANDARES, t.z);
    grupo.current.visible = visivelNoModo(modo, t.andar);
    // gira suavemente para o rumo
    const atual = corpo.current.rotation.y;
    let delta = t.rumo - atual;
    delta = Math.atan2(Math.sin(delta), Math.cos(delta));
    corpo.current.rotation.y = atual + delta * Math.min(1, dt * 10);

    const andando = t.andando && !motor.estado.pausado;
    if (andando) fase.current += dt * 9 * Math.min(motor.estado.velocidade, 3);
    const balanco = andando ? Math.sin(fase.current) * 0.6 : 0;
    // em execução: braços "trabalhando"
    const trabalhando = t.situacao === "EXECUCAO" && !t.andando;
    const bracoTrab = trabalhando ? -1.1 + Math.sin(clock.elapsedTime * 6) * 0.25 : 0;
    pernaE.current.rotation.x = balanco;
    pernaD.current.rotation.x = -balanco;
    bracoE.current.rotation.x = trabalhando ? bracoTrab : -balanco;
    bracoD.current.rotation.x = trabalhando ? bracoTrab : balanco;
    corpo.current.position.y = andando ? Math.abs(Math.sin(fase.current)) * 0.05 : 0;

    if (anel.current) {
      const f = (clock.elapsedTime * 0.9) % 1;
      anel.current.scale.setScalar(1 + f * 0.8);
      anel.current.material.opacity = 0.6 * (1 - f);
    }
  });

  const situacao = SITUACAO_TECNICO[info.situacao];
  const detalhe = maquinaAlvo
    ? maquinaAlvo.tag
    : info.emEscada
      ? "Na escada"
      : info.situacao === "RETORNANDO"
      ? "Retornando à oficina"
      : "Na oficina";

  return (
    <group ref={grupo}>
      <group
        ref={corpo}
        scale={ESCALA}
        onClick={(e) => {
          if (!visivelNoModo(modo, motor.estado.tecnicos[indice].andar)) return;
          e.stopPropagation();
          onSelecionar({ tipo: "tecnico", id: info.id });
        }}
        onPointerOver={() => (document.body.style.cursor = "pointer")}
        onPointerOut={() => (document.body.style.cursor = "")}
      >
        <Membro refGrupo={pernaE} x={-0.11} y={0.85} tam={[0.17, 0.82, 0.2]} material={MAT.calca} />
        <Membro refGrupo={pernaD} x={0.11} y={0.85} tam={[0.17, 0.82, 0.2]} material={MAT.calca} />
        <mesh position={[0, 1.2, 0]} castShadow material={MAT.colete}>
          <boxGeometry args={[0.48, 0.66, 0.28]} />
        </mesh>
        <mesh position={[0, 1.08, 0.001]} material={MAT.refletivo}>
          <boxGeometry args={[0.5, 0.07, 0.3]} />
        </mesh>
        <Membro refGrupo={bracoE} x={-0.32} y={1.48} tam={[0.13, 0.6, 0.15]} material={MAT.colete} />
        <group ref={bracoD} position={[0.32, 1.48, 0]}>
          <mesh position={[0, -0.3, 0]} castShadow material={MAT.colete}>
            <boxGeometry args={[0.13, 0.6, 0.15]} />
          </mesh>
          {/* a pulseira */}
          <mesh position={[0, -0.52, 0]} material={MAT.pulseira}>
            <boxGeometry args={[0.16, 0.07, 0.18]} />
          </mesh>
        </group>
        <mesh position={[0, 1.68, 0]} castShadow material={MAT.pele}>
          <sphereGeometry args={[0.16, 16, 12]} />
        </mesh>
        <mesh position={[0, 1.76, 0]} castShadow material={MAT.amarelo}>
          <sphereGeometry args={[0.19, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
        <mesh position={[0, 1.76, 0.06]} material={MAT.amarelo}>
          <cylinderGeometry args={[0.23, 0.23, 0.03, 16]} />
        </mesh>
      </group>

      {/* anel no chão com a cor do técnico */}
      <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.05, 1.35, 40]} />
        <meshBasicMaterial color={info.cor} transparent opacity={selecionado ? 1 : 0.55} toneMapped={false} />
      </mesh>
      {selecionado && (
        <mesh ref={anel} position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.35, 1.6, 40]} />
          <meshBasicMaterial color={info.cor} transparent depthWrite={false} toneMapped={false} />
        </mesh>
      )}

      {/* quem está parado na oficina só mostra etiqueta quando selecionado (evita etiquetas empilhadas) */}
      {visivelNoModo(modo, info.andar) && (info.situacao !== "DISPONIVEL" || selecionado) && (
      <Html position={[0, 5.1, 0]} center zIndexRange={[20, 10]}>
        <button
          type="button"
          onClick={() => onSelecionar({ tipo: "tecnico", id: info.id })}
          className={`flex items-center gap-1.5 whitespace-nowrap rounded-full border bg-white px-2.5 py-1 text-[12px] shadow-sm transition ${
            selecionado ? "border-marca-500 ring-2 ring-marca-100" : "border-slate-200 hover:border-marca-300"
          }`}
        >
          <span className="h-2 w-2 rounded-full" style={{ background: situacao.cor }} />
          <span className="font-bold text-slate-800">{primeiroNomeESobrenome(info.nome)}</span>
          <span className="text-slate-500">· {detalhe}</span>
        </button>
      </Html>
      )}
    </group>
  );
}
