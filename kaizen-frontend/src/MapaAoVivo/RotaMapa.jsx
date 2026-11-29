import { Suspense, lazy } from "react";

// Mapa 3D carregado sob demanda: three.js é pesado e só esta tela usa.
const MapaAoVivo = lazy(() => import("./MapaAoVivo.jsx"));

export default function RotaMapa() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full items-center justify-center text-sm font-semibold text-slate-500">
          Carregando mapa 3D...
        </div>
      }
    >
      <MapaAoVivo />
    </Suspense>
  );
}
