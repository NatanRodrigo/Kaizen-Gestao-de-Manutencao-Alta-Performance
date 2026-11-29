import { useCallback, useEffect, useState } from "react";
import { criarMotor } from "./motorSimulacao";

const INTERVALO_PAINEIS_MS = 250;

// Roda o motor a cada quadro (posições suaves na cena 3D) e entrega
// um "instantâneo" para os painéis 4 vezes por segundo.
export function useRastreamento() {
  const [motor] = useState(() => criarMotor());
  const [snap, setSnap] = useState(() => motor.instantaneo());

  useEffect(() => {
    let raf;
    let anterior = performance.now();
    let acumulado = 0;
    const loop = (agora) => {
      const dt = (agora - anterior) / 1000;
      anterior = agora;
      motor.passo(dt);
      acumulado += dt * 1000;
      if (acumulado >= INTERVALO_PAINEIS_MS) {
        acumulado = 0;
        setSnap(motor.instantaneo());
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [motor]);

  const setVelocidade = useCallback(
    (v) => {
      motor.setVelocidade(v);
      setSnap(motor.instantaneo());
    },
    [motor],
  );

  const alternarPausa = useCallback(() => {
    motor.alternarPausa();
    setSnap(motor.instantaneo());
  }, [motor]);

  return { motor, snap, setVelocidade, alternarPausa };
}
