import * as THREE from "three";

// Materiais compartilhados (criados uma vez só)
const padrao = (cor, extra = {}) => new THREE.MeshStandardMaterial({ color: cor, roughness: 0.65, metalness: 0.05, ...extra });

export const MAT = {
  branco: padrao("#f8fafc"),
  gelo: padrao("#eef2f8"),
  cinza: padrao("#cbd5e1"),
  cinzaEscuro: padrao("#64748b"),
  grafite: padrao("#334155", { roughness: 0.8 }),
  azul: padrao("#2563eb"),
  azulClaro: padrao("#60a5fa"),
  azulEscuro: padrao("#1e3a8a"),
  laranja: padrao("#f97316"),
  amarelo: padrao("#facc15"),
  vermelho: padrao("#dc2626"),
  verde: padrao("#16a34a"),
  bege: padrao("#d6b98c", { roughness: 0.9 }),
  madeira: padrao("#b08350", { roughness: 0.9 }),
  metal: padrao("#94a3b8", { metalness: 0.45, roughness: 0.4 }),
  vidro: padrao("#1e40af", { roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.55 }),
  pele: padrao("#e0ac7e"),
  calca: padrao("#1e3a8a"),
  colete: padrao("#facc15", { emissive: "#3f3000", emissiveIntensity: 0.2 }),
  refletivo: padrao("#e2e8f0", { emissive: "#94a3b8", emissiveIntensity: 0.3 }),
  pulseira: padrao("#22d3ee", { emissive: "#22d3ee", emissiveIntensity: 1.2 }),
};
