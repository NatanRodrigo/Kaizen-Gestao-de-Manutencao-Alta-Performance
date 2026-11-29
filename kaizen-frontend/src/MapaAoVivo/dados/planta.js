// Layout da planta (coordenadas em metros, plano XZ; Y é a altura).
// X cresce para a direita, Z cresce para "frente" (em direção à câmera).
// Layout aproximado: quando houver a planta baixa real, basta ajustar os retângulos.

import equipamentos from "./equipamentosMapa.json";

export const PLANTA = {
  id: "planta-01",
  nome: "Planta Industrial 01",
  descricao: "Fábrica de Ração",
  largura: 124, // X
  profundidade: 84, // Z
};

// Corredores principais (onde os técnicos circulam)
export const CORREDOR_NORTE_Z = -15; // entre as linhas A e B
export const CORREDOR_SUL_Z = 11; // entre as linhas B e C
export const CORREDOR_CENTRAL_X = -7; // liga os dois corredores
export const LARGURA_CORREDOR = 5;

// categoria: producao | utilidades | armazenagem | apoio
const z = (id, nome, x0, x1, z0, z1, categoria = "producao") => ({
  id,
  nome,
  x0,
  x1,
  z0,
  z1,
  categoria,
  cx: (x0 + x1) / 2,
  cz: (z0 + z1) / 2,
  largura: x1 - x0,
  profundidade: z1 - z0,
});

export const ZONAS = [
  // Linha A (fundo)
  z("RECEBIMENTO 1", "Recebimento 1", -58, -40, -38, -18, "armazenagem"),
  z("PRÉ-LIMPEZA", "Pré-limpeza", -38, -26, -38, -18),
  z("ARMAZENAMENTO", "Armazenamento", -24, -2, -38, -18, "armazenagem"),
  z("ABASTECIMENTO", "Abastecimento", 0, 12, -38, -18, "armazenagem"),
  z("TORRE RUMINANTES", "Torre Ruminantes", 14, 20, -38, -18),
  z("INGREDIENTES INDIVIDUAIS", "Ingredientes Individuais", 22, 40, -38, -18),
  z("PREMIX MOAGEM", "Premix · Moagem", 42, 58, -38, -18),
  // Linha B (meio)
  z("RUMINANTES - DOSAGEM", "Ruminantes · Dosagem", -58, -28, -12, 8),
  z("MULTIPARTÍCULAS-DOSAGEM", "Multipartículas · Dosagem", -26, -10, -12, 8),
  z("PREMIX DOSAGEM", "Premix · Dosagem", -4, 14, -12, 8),
  z("PREMIX DOSAGEM ESPECIAL", "Premix · Dosagem Especial", 16, 26, -12, 8),
  z("PREMIX - MISTURA", "Premix · Mistura", 28, 40, -12, 8),
  z("OFICINA", "Oficina de Manutenção", 42, 58, -12, 8, "apoio"),
  // Linha C (frente)
  z("RUMINANTES-PELETIZAÇÃO", "Ruminantes · Peletização", -58, -34, 14, 38),
  z("ENVASE ENSACADO", "Envase Ensacado", -32, -10, 14, 38),
  z("ENVASE GRANEL", "Envase Granel", -4, 6, 14, 38, "armazenagem"),
  z("GERAÇÃO DE VAPOR", "Geração de Vapor", 8, 26, 14, 38, "utilidades"),
  z("GERAÇÃO DE AR COMPRIMIDO", "Ar Comprimido", 28, 38, 14, 38, "utilidades"),
  z("SISTEMA ABASTEC DE ÁGUA", "Água", 40, 48, 14, 38, "utilidades"),
  z("SISTEMA COMBATE INCÊNDIO", "Combate a Incêndio", 50, 58, 14, 38, "utilidades"),
];

export const ZONA_POR_ID = Object.fromEntries(ZONAS.map((zona) => [zona.id, zona]));
export const OFICINA = ZONA_POR_ID.OFICINA;

// Pontos de espera dos técnicos dentro da oficina
export const VAGAS_OFICINA = Array.from({ length: 8 }, (_, i) => ({
  x: OFICINA.x0 + 3 + (i % 4) * 3.4,
  z: OFICINA.z1 - 3 - Math.floor(i / 4) * 3.2,
}));

// Corredor usado para sair/entrar de cada zona
function corredorDaZona(zona) {
  if (zona.z1 <= CORREDOR_NORTE_Z) return CORREDOR_NORTE_Z; // linha A
  if (zona.z0 >= CORREDOR_SUL_Z) return CORREDOR_SUL_Z; // linha C
  // linha B: corredor mais próximo do centro da zona
  return Math.abs(zona.cz - CORREDOR_NORTE_Z) < Math.abs(zona.cz - CORREDOR_SUL_Z)
    ? CORREDOR_NORTE_Z
    : CORREDOR_SUL_Z;
}

export function zonaNoPonto(x, zPos) {
  return ZONAS.find((zona) => x >= zona.x0 && x <= zona.x1 && zPos >= zona.z0 && zPos <= zona.z1) ?? null;
}

function corredorDoPonto(x, zPos) {
  const zona = zonaNoPonto(x, zPos);
  if (zona) return corredorDaZona(zona);
  return Math.abs(zPos - CORREDOR_NORTE_Z) < Math.abs(zPos - CORREDOR_SUL_Z)
    ? CORREDOR_NORTE_Z
    : CORREDOR_SUL_Z;
}

// Rota em "L" pelos corredores. Devolve a lista de pontos a percorrer (sem o ponto inicial).
export function calcularRota(origem, destino) {
  const a1 = corredorDoPonto(origem.x, origem.z);
  const a2 = corredorDoPonto(destino.x, destino.z);
  const pontos = [{ x: origem.x, z: a1 }];
  if (a1 !== a2) {
    pontos.push({ x: CORREDOR_CENTRAL_X, z: a1 }, { x: CORREDOR_CENTRAL_X, z: a2 });
  }
  pontos.push({ x: destino.x, z: a2 }, { x: destino.x, z: destino.z });
  // remove pontos repetidos/colados
  return pontos.filter((p, i) => {
    const anterior = i === 0 ? origem : pontos[i - 1];
    return Math.hypot(p.x - anterior.x, p.z - anterior.z) > 0.05;
  });
}

// ---------------------------------------------------------------------------
// Posicionamento das máquinas dentro de cada zona (grade simples)
// ---------------------------------------------------------------------------

// Pegada aproximada de cada modelo (largura X, profundidade Z) e altura
export const DIMENSOES_TIPO = {
  elevador: { w: 1.6, d: 1.6, h: 9.8 },
  peletizadora: { w: 3.6, d: 2.4, h: 2.8 },
  dosadora: { w: 2.2, d: 2.2, h: 3.6 },
  ensacadeira: { w: 3, d: 2.4, h: 3.2 },
  robo: { w: 3, d: 3, h: 3.4 },
  caldeira: { w: 6.5, d: 3.2, h: 6 },
  exaustor: { w: 2, d: 2, h: 2.6 },
  bomba: { w: 2, d: 1.2, h: 1.2 },
  compressor: { w: 2.6, d: 1.8, h: 2 },
  tanque: { w: 2.6, d: 2.6, h: 5 },
  moinho: { w: 2.8, d: 2.2, h: 2.8 },
  misturadorVertical: { w: 2.4, d: 2.4, h: 4.4 },
  misturador: { w: 4.6, d: 2, h: 2.6 },
  resfriador: { w: 2.8, d: 2.8, h: 5 },
  peneira: { w: 3, d: 1.8, h: 2.4 },
  valvula: { w: 1.2, d: 1.2, h: 1.6 },
  transportador: { w: 6, d: 1, h: 1.6 },
  generico: { w: 2, d: 2, h: 2 },
};

function posicionarNaZona(zona, lista) {
  const n = lista.length;
  const proporcao = zona.largura / zona.profundidade;
  const cols = Math.max(1, Math.round(Math.sqrt(n * proporcao)));
  const linhas = Math.ceil(n / cols);
  const margem = 2.2;
  const celW = (zona.largura - margem * 2) / cols;
  // faixa de 2 m na borda da frente (lado da câmera) fica livre para o nome da zona pintado no piso
  const celD = (zona.profundidade - margem * 2 - 2) / linhas;
  const corredor = corredorDaZona(zona);
  const ladoCorredor = Math.sign(corredor - zona.cz) || 1; // +1 corredor à frente, -1 ao fundo

  return lista.map((eq, i) => {
    const c = i % cols;
    const l = Math.floor(i / cols);
    const x = zona.x0 + margem + celW * (c + 0.5);
    const zPos = zona.z0 + margem + celD * (l + 0.5);
    const dim = DIMENSOES_TIPO[eq.tipo] ?? DIMENSOES_TIPO.generico;
    const comprimento = eq.tipo === "transportador" ? Math.max(2.5, Math.min(dim.w, celW - 1.2)) : dim.w;
    return {
      ...eq,
      zonaId: zona.id,
      x,
      z: zPos,
      largura: comprimento,
      profundidade: dim.d,
      altura: dim.h,
      // técnico fica de frente para a máquina, do lado do corredor
      atendimento: { x, z: zPos + ladoCorredor * (dim.d / 2 + 1.1) },
    };
  });
}

const porZona = new Map();
for (const eq of equipamentos) {
  if (!ZONA_POR_ID[eq.setor]) continue;
  if (!porZona.has(eq.setor)) porZona.set(eq.setor, []);
  porZona.get(eq.setor).push(eq);
}

export const MAQUINAS = [...porZona.entries()].flatMap(([zonaId, lista]) =>
  posicionarNaZona(ZONA_POR_ID[zonaId], lista),
);
export const MAQUINA_POR_ID = Object.fromEntries(MAQUINAS.map((m) => [m.id, m]));

