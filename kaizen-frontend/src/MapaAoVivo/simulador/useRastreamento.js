import { useCallback, useSyncExternalStore } from "react";
import { registrar } from "../../Cerebro/registro";
import { MAQUINAS, MAQUINA_POR_ID } from "../dados/planta";
import { TECNICOS } from "../dados/tecnicos";
import { criarMotor } from "./motorSimulacao";

const INTERVALO_PAINEIS_MS = 250;

// Uma única simulação para o app inteiro: continua rodando ao trocar de tela
// e manda cada evento das pulseiras para o registro central (cérebro).
let motor = null;
let snapAtual = null;
const ouvintes = new Set();

function paraRegistro(e) {
  const tecnico = e.tecnicoId ? TECNICOS.find((t) => t.id === e.tecnicoId) : null;
  const os = e.osId ? motor?.ordemPorId(e.osId) : null;
  const maquina = os ? MAQUINA_POR_ID[os.maquinaId] : null;
  const entidade = tecnico
    ? { tipo: "tecnico", id: tecnico.id, nome: tecnico.nome }
    : maquina
      ? { tipo: "maquina", id: maquina.id, nome: `${maquina.tag}` }
      : null;
  const origem = ["geofence", "andar", "bateria"].includes(e.tipo) ? "rastreamento" : "os";
  // técnico + máquina: o cérebro liga os dois
  const relacionado = tecnico && maquina ? { tipo: "maquina", id: maquina.id, nome: maquina.tag } : null;
  registrar({ origem, tipo: e.tipo, texto: e.texto, entidade, relacionado });
}

function notificar() {
  snapAtual = motor.instantaneo();
  ouvintes.forEach((fn) => fn());
}

export function iniciarSimulacao() {
  if (motor) return motor;
  // ?demo=apresentacao abre o cenário de demonstração
  const cenario = new URLSearchParams(window.location.search).get("demo") === "apresentacao" ? "apresentacao" : "padrao";
  motor = criarMotor({ cenario, aoEvento: (e) => queueMicrotask(() => paraRegistro(e)) });
  // em desenvolvimento, o console (e os roteiros de gravação) podem comandar a simulação
  if (import.meta.env.DEV) window.__kaizen = { ...(window.__kaizen ?? {}), motor, registrar, maquinas: MAQUINAS };
  snapAtual = motor.instantaneo();
  let anterior = performance.now();
  let acumulado = 0;
  const loop = (agora) => {
    const dt = (agora - anterior) / 1000;
    anterior = agora;
    motor.passo(dt);
    acumulado += dt * 1000;
    if (acumulado >= INTERVALO_PAINEIS_MS) {
      acumulado = 0;
      notificar();
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  return motor;
}

function assinar(fn) {
  ouvintes.add(fn);
  return () => ouvintes.delete(fn);
}

const obterSnap = () => snapAtual;

// Roda o motor a cada quadro (posições suaves na cena 3D) e entrega
// um "instantâneo" para os painéis 4 vezes por segundo.
export function useRastreamento() {
  const m = iniciarSimulacao();
  const snap = useSyncExternalStore(assinar, obterSnap);

  const setVelocidade = useCallback(
    (v) => {
      m.setVelocidade(v);
      notificar();
    },
    [m],
  );

  const alternarPausa = useCallback(() => {
    m.alternarPausa();
    notificar();
  }, [m]);

  return { motor: m, snap, setVelocidade, alternarPausa };
}
