import * as THREE from "three";

// Materiais compartilhados (criados uma vez só).
// Paleta: neutros claros + azul aço da marca (#1D4ED8) como único destaque.
const padrao = (cor, extra = {}) => new THREE.MeshStandardMaterial({ color: cor, roughness: 0.7, metalness: 0.04, ...extra });

export const CORES = {
  marca: "#1D4ED8",
  marcaClaro: "#3B6EF5",
  laje: "#ffffff",
  piso: "#f1f3f6",
  corredor: "#fafbfc",
  contornoZona: "#c3ccd9",
  textoPiso: "#64748b",
  textoApoio: "#047857",
  rota: "#3B6EF5",
  rotaRetorno: "#94a3b8",
};

export const MAT = {
  branco: padrao("#f8fafc"),
  gelo: padrao("#eef1f5"),
  cinza: padrao("#cbd5e1"),
  cinzaEscuro: padrao("#64748b"),
  grafite: padrao("#334155", { roughness: 0.85 }),
  azul: padrao(CORES.marca),
  azulClaro: padrao("#93b4fd"),
  azulEscuro: padrao("#1b368a"),
  laranja: padrao("#f97316"),
  amarelo: padrao("#facc15"),
  vermelho: padrao("#dc2626"),
  verde: padrao("#16a34a"),
  bege: padrao("#d6c4a6", { roughness: 0.9 }),
  madeira: padrao("#b89468", { roughness: 0.9 }),
  metal: padrao("#a3b1c2", { metalness: 0.4, roughness: 0.45 }),
  vidro: padrao("#93b4fd", { roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.35 }),
  pele: padrao("#e0ac7e"),
  calca: padrao("#1e3a8a"),
  colete: padrao("#facc15", { emissive: "#3f3000", emissiveIntensity: 0.15 }),
  refletivo: padrao("#e2e8f0", { emissive: "#94a3b8", emissiveIntensity: 0.3 }),
  pulseira: padrao("#3b6ef5", { emissive: "#3b6ef5", emissiveIntensity: 1.1 }),
  laje: padrao(CORES.laje, { roughness: 0.9 }),
  bordaLaje: padrao("#e2e8f0", { roughness: 0.9 }),
  pilar: padrao("#dde3ea", { roughness: 0.9 }),
};
