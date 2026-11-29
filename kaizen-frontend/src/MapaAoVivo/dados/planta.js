// LAYOUT PRESUMIDO do complexo (até chegar a planta em CAD).
// Coordenadas em metros; plano XZ; Y é a altura. X cresce para a direita, Z para "frente" (câmera).
//
// O que se sabe da fábrica real: 7 andares, 36 silos, 2 laboratórios em prédios separados, 1 caldeira.
// O resto é suposição baseada no fluxo por gravidade de uma fábrica de ração:
//   6º limpeza e distribuição -> 5º/4º/3º dosagem -> 2º moagem e mistura -> 1º peletização -> térreo envase.
// Para corrigir: ajuste PREDIOS, ZONAS (campo andar/retângulo) e SEGMENTOS (caminhos).

import equipamentos from "./equipamentosMapa.json";

export const PLANTA = {
  id: "planta-01",
  nome: "Planta Industrial 01",
  descricao: "Fábrica de Ração",
};

// Altura de cada andar da torre (visual e para o tempo de subir escada)
export const ESPACAMENTO_ANDARES = 6.5;
export const DESNIVEL_ANDAR_M = 6.5;

// Terreno todo (para enquadrar a câmera)
export const SITIO = { x0: -92, x1: 70, z0: -40, z1: 52 };

export const ANDARES = [
  { id: 0, nome: "Térreo", curto: "T", descricao: "Recebimento, envase e oficina" },
  { id: 1, nome: "1º andar", curto: "1", descricao: "Peletização" },
  { id: 2, nome: "2º andar", curto: "2", descricao: "Moagem e mistura do premix" },
  { id: 3, nome: "3º andar", curto: "3", descricao: "Dosagem de ruminantes" },
  { id: 4, nome: "4º andar", curto: "4", descricao: "Dosagem premix e multipartículas" },
  { id: 5, nome: "5º andar", curto: "5", descricao: "Ingredientes e torre de ruminantes" },
  { id: 6, nome: "6º andar", curto: "6", descricao: "Pré-limpeza e distribuição aos silos" },
];
export const ANDAR_POR_ID = Object.fromEntries(ANDARES.map((a) => [a.id, a]));
export const nomeAndar = (id) => ANDAR_POR_ID[Math.round(id)]?.nome ?? "";

// modo de exibição: "todos" (complexo inteiro) ou o id de um andar.
// Algo num andar fracionário está na escada: só aparece na vista do complexo.
export function visivelNoModo(modo, andar) {
  if (modo === "todos") return true;
  return Math.abs(andar - modo) < 0.001;
}

// ---------------------------------------------------------------------------
// Prédios
// ---------------------------------------------------------------------------
export const TORRE = { id: "torre", nome: "Torre de Produção", x0: -30, x1: 30, z0: -18, z1: 18, andares: 7 };
// Núcleo de circulação vertical da torre (escada + elevador de carga)
export const NUCLEO = { x0: -3.5, x1: 3.5, z0: -17, z1: -10, x: 0, z: -13.5, acesso: { x: 0, z: -9 } };

export const ANEXOS = [
  { id: "caldeira", nome: "Casa da Caldeira", x0: 40, x1: 64, z0: -2, z1: 24, altura: 7, porta: { x: 40, z: 0 } },
  { id: "utilidades", nome: "Central de Utilidades", x0: 40, x1: 64, z0: -34, z1: -8, altura: 5, porta: { x: 40, z: -10 } },
  { id: "lab-qualidade", nome: "Laboratório de Qualidade", x0: -34, x1: -12, z0: 30, z1: 46, altura: 4, porta: { x: -23, z: 30 } },
  { id: "lab-micro", nome: "Laboratório Microbiológico", x0: 12, x1: 34, z0: 30, z1: 46, altura: 4, porta: { x: 23, z: 30 } },
];
export const ANEXO_POR_ID = Object.fromEntries(ANEXOS.map((a) => [a.id, a]));

// 36 silos em 6 x 6, à esquerda da torre
export const SILOS = (() => {
  const lista = [];
  const passo = 7.2;
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 6; j++) {
      lista.push({
        id: `SL-${String(i * 6 + j + 1).padStart(2, "0")}`,
        x: -80.4 + j * passo,
        z: -18 + i * passo,
      });
    }
  }
  return lista;
})();
export const SILO = { raio: 3.2, altura: 34 };

// ---------------------------------------------------------------------------
// Zonas (setores). andar = nível; predio = onde fica
// ---------------------------------------------------------------------------
const zona = (id, nome, andar, predio, x0, x1, z0, z1, categoria = "producao", corredorZ = 0) => ({
  id,
  nome,
  andar,
  predio,
  x0,
  x1,
  z0,
  z1,
  categoria,
  corredorZ,
  cx: (x0 + x1) / 2,
  cz: (z0 + z1) / 2,
  largura: x1 - x0,
  profundidade: z1 - z0,
});

// Na torre: fileira de trás (esquerda/direita do núcleo) e fileira da frente; corredor central em z = 0
const TRAS_ESQ = [-28, -5, -16, -3];
const TRAS_DIR = [5, 28, -16, -3];
const FRENTE = [-28, 28, 3, 16];
const FRENTE_ESQ = [-28, -4, 3, 16];
const FRENTE_DIR = [4, 28, 3, 16];
const T = (id, nome, andar, ret, categoria) => zona(id, nome, andar, "torre", ...ret, categoria, 0);

export const ZONAS = [
  // Térreo da torre (porta da frente no meio)
  T("RECEBIMENTO 1", "Recebimento 1 (moega)", 0, TRAS_ESQ, "armazenagem"),
  T("OFICINA", "Oficina de Manutenção", 0, TRAS_DIR, "apoio"),
  T("ENVASE ENSACADO", "Envase Ensacado", 0, FRENTE_ESQ),
  T("ENVASE GRANEL", "Envase Granel / Expedição", 0, FRENTE_DIR, "armazenagem"),
  // 1º
  T("AREA TECNICA 1", "Área técnica · CCM", 1, TRAS_ESQ, "tecnica"),
  T("RUMINANTES-PELETIZAÇÃO", "Ruminantes · Peletização", 1, FRENTE),
  // 2º
  T("PREMIX MOAGEM", "Premix · Moagem", 2, TRAS_ESQ),
  T("PREMIX - MISTURA", "Premix · Mistura", 2, TRAS_DIR),
  T("AREA TECNICA 2", "Área técnica · CCM", 2, FRENTE, "tecnica"),
  // 3º
  T("AREA TECNICA 3", "Área técnica · CCM", 3, TRAS_ESQ, "tecnica"),
  T("RUMINANTES - DOSAGEM", "Ruminantes · Dosagem", 3, FRENTE),
  // 4º
  T("PREMIX DOSAGEM", "Premix · Dosagem", 4, TRAS_ESQ),
  T("PREMIX DOSAGEM ESPECIAL", "Premix · Dosagem Especial", 4, TRAS_DIR),
  T("MULTIPARTÍCULAS-DOSAGEM", "Multipartículas · Dosagem", 4, FRENTE),
  // 5º
  T("TORRE RUMINANTES", "Torre Ruminantes", 5, TRAS_ESQ),
  T("INGREDIENTES INDIVIDUAIS", "Ingredientes Individuais", 5, FRENTE),
  // 6º (topo)
  T("PRÉ-LIMPEZA", "Pré-limpeza", 6, TRAS_ESQ),
  T("ABASTECIMENTO", "Abastecimento", 6, TRAS_DIR, "armazenagem"),
  T("ARMAZENAMENTO", "Armazenamento · Distribuição aos silos", 6, FRENTE, "armazenagem"),
  // Anexos (térreo)
  zona("GERAÇÃO DE VAPOR", "Geração de Vapor (caldeira a cavaco)", 0, "caldeira", 41, 63, 2, 23, "utilidades", 0),
  zona("GERAÇÃO DE AR COMPRIMIDO", "Ar Comprimido", 0, "utilidades", 41, 63, -33, -24, "utilidades", -10),
  zona("SISTEMA ABASTEC DE ÁGUA", "Água", 0, "utilidades", 41, 52, -23, -12, "utilidades", -10),
  zona("SISTEMA COMBATE INCÊNDIO", "Combate a Incêndio", 0, "utilidades", 52, 63, -23, -12, "utilidades", -10),
  zona("LAB QUALIDADE", "Laboratório de Qualidade", 0, "lab-qualidade", -33, -13, 34, 45, "laboratorio", 32),
  zona("LAB MICRO", "Laboratório Microbiológico", 0, "lab-micro", 13, 33, 34, 45, "laboratorio", 32),
];

export const ZONA_POR_ID = Object.fromEntries(ZONAS.map((z) => [z.id, z]));
export const OFICINA = ZONA_POR_ID.OFICINA;

// Pontos de espera dos técnicos dentro da oficina (térreo)
export const VAGAS_OFICINA = Array.from({ length: 8 }, (_, i) => ({
  x: OFICINA.x0 + 3.5 + (i % 4) * 4.4,
  z: OFICINA.z1 - 2 - Math.floor(i / 4) * 3.2,
  andar: 0,
}));

export function zonaNoPonto(x, z, andar) {
  const piso = Math.round(andar);
  return ZONAS.find((zn) => zn.andar === piso && x >= zn.x0 && x <= zn.x1 && z >= zn.z0 && z <= zn.z1) ?? null;
}

// ---------------------------------------------------------------------------
// Caminhos (grafo). Cada segmento liga dois pontos [x, z, andar].
// ---------------------------------------------------------------------------
const SEGMENTOS = [];
const seg = (a, b) => SEGMENTOS.push([a, b]);
for (let a = 0; a < TORRE.andares; a++) {
  seg([-27, 0, a], [0, 0, a]); // corredor central
  seg([0, 0, a], [27, 0, a]);
  seg([0, 0, a], [0, NUCLEO.acesso.z, a]); // acesso ao núcleo
  if (a < TORRE.andares - 1) seg([0, NUCLEO.acesso.z, a], [0, NUCLEO.acesso.z, a + 1]); // escada / elevador
}
// portas da torre (térreo)
seg([27, 0, 0], [36, 0, 0]); // leste -> caldeira e utilidades
seg([-27, 0, 0], [-36, 0, 0]); // oeste -> silos
seg([0, 0, 0], [0, 25, 0]); // frente -> pátio
// pátio: rua da frente e laterais
seg([-36, 0, 0], [-36, 25, 0]);
seg([-36, 25, 0], [-23, 25, 0]);
seg([-23, 25, 0], [0, 25, 0]);
seg([0, 25, 0], [23, 25, 0]);
seg([23, 25, 0], [36, 25, 0]);
seg([36, 25, 0], [36, 0, 0]);
seg([36, 0, 0], [36, -10, 0]);
// anexos
seg([36, 0, 0], [62, 0, 0]); // caldeira (corredor junto à parede do fundo)
seg([36, -10, 0], [62, -10, 0]); // utilidades
seg([-23, 25, 0], [-23, 32, 0]); // laboratório de qualidade
seg([-31, 32, 0], [-15, 32, 0]);
seg([23, 25, 0], [23, 32, 0]); // laboratório microbiológico
seg([15, 32, 0], [31, 32, 0]);

const chave = ([x, z, a]) => `${x}|${z}|${a}`;
const custo = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], (p[2] - q[2]) * DESNIVEL_ANDAR_M);

// lista de nós e vizinhos (segmentos que se cruzam no meio são quebrados nos pontos de encontro)
function montarGrafo(segmentosExtras = []) {
  const todos = [...SEGMENTOS, ...segmentosExtras];
  const pontos = new Map();
  for (const [a, b] of todos) {
    pontos.set(chave(a), a);
    pontos.set(chave(b), b);
  }
  const vizinhos = new Map([...pontos.keys()].map((k) => [k, []]));
  for (const [a, b] of todos) {
    // pontos que caem sobre este segmento (mesmo andar)
    const noMeio = [...pontos.values()]
      .filter((p) => p[2] === a[2] && a[2] === b[2] && sobreSegmento(p, a, b))
      .sort((p, q) => custo(a, p) - custo(a, q));
    const cadeia = [a, ...noMeio.filter((p) => chave(p) !== chave(a) && chave(p) !== chave(b)), b];
    for (let i = 0; i < cadeia.length - 1; i++) {
      const p = cadeia[i];
      const q = cadeia[i + 1];
      vizinhos.get(chave(p)).push([chave(q), custo(p, q)]);
      vizinhos.get(chave(q)).push([chave(p), custo(p, q)]);
    }
  }
  return { pontos, vizinhos };
}

function sobreSegmento(p, a, b) {
  const [ax, az] = a;
  const [bx, bz] = b;
  const [px, pz] = p;
  const dx = bx - ax;
  const dz = bz - az;
  const comp2 = dx * dx + dz * dz;
  if (comp2 === 0) return false;
  const t = ((px - ax) * dx + (pz - az) * dz) / comp2;
  if (t <= 0.0001 || t >= 0.9999) return false;
  return Math.hypot(ax + t * dx - px, az + t * dz - pz) < 0.01;
}

// ponto do caminho mais próximo (no mesmo andar)
function projetarNoCaminho(p) {
  const andar = Math.round(p.andar ?? 0);
  let melhor = null;
  for (const [a, b] of SEGMENTOS) {
    if (a[2] !== andar || b[2] !== andar) continue;
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const comp2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / comp2));
    const q = [a[0] + t * dx, a[1] + t * dz, andar];
    const d = Math.hypot(q[0] - p.x, q[1] - p.z);
    if (!melhor || d < melhor.d) melhor = { q, a, b, d };
  }
  return melhor;
}

function dijkstra(grafo, origem, destino) {
  const dist = new Map([[origem, 0]]);
  const anterior = new Map();
  const abertos = new Set([origem]);
  while (abertos.size) {
    let atual = null;
    for (const k of abertos) if (atual === null || dist.get(k) < dist.get(atual)) atual = k;
    abertos.delete(atual);
    if (atual === destino) break;
    for (const [viz, c] of grafo.vizinhos.get(atual) ?? []) {
      const nd = dist.get(atual) + c;
      if (nd < (dist.get(viz) ?? Infinity)) {
        dist.set(viz, nd);
        anterior.set(viz, atual);
        abertos.add(viz);
      }
    }
  }
  if (!dist.has(destino)) return null;
  const caminho = [destino];
  while (caminho[0] !== origem) caminho.unshift(anterior.get(caminho[0]));
  return caminho.map((k) => grafo.pontos.get(k));
}

// Rota pelos corredores e escadas. Devolve os pontos a percorrer (sem o inicial), cada um com x, z e andar.
export function calcularRota(origem, destino) {
  const o = { ...origem, andar: Math.round(origem.andar ?? 0) };
  const d = { ...destino, andar: Math.round(destino.andar ?? 0) };
  const po = projetarNoCaminho(o);
  const pd = projetarNoCaminho(d);
  if (!po || !pd) return [{ x: d.x, z: d.z, andar: d.andar }];
  // liga as projeções às pontas dos segmentos onde caíram
  const extras = [
    [po.a, po.q],
    [po.q, po.b],
    [pd.a, pd.q],
    [pd.q, pd.b],
  ];
  const grafo = montarGrafo(extras);
  const meio = dijkstra(grafo, chave(po.q), chave(pd.q)) ?? [po.q, pd.q];
  const pontos = [...meio.map(([x, z, andar]) => ({ x, z, andar })), { x: d.x, z: d.z, andar: d.andar }];
  return pontos.filter((p, i) => {
    const anterior = i === 0 ? o : pontos[i - 1];
    return Math.hypot(p.x - anterior.x, p.z - anterior.z) > 0.05 || p.andar !== anterior.andar;
  });
}

// ---------------------------------------------------------------------------
// Posicionamento das máquinas dentro de cada zona (grade simples)
// ---------------------------------------------------------------------------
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

function posicionarNaZona(zn, lista) {
  const n = lista.length;
  const proporcao = zn.largura / zn.profundidade;
  const cols = Math.max(1, Math.min(n, Math.round(Math.sqrt(n * proporcao))));
  const linhas = Math.ceil(n / cols);
  const margem = 2.2;
  const celW = (zn.largura - margem * 2) / cols;
  // faixa de 2 m na borda da frente (lado da câmera) fica livre para o nome da zona pintado no piso
  const celD = (zn.profundidade - margem * 2 - 2) / linhas;
  const ladoCorredor = Math.sign(zn.corredorZ - zn.cz) || 1; // +1 corredor à frente, -1 ao fundo

  return lista.map((eq, i) => {
    const c = i % cols;
    const l = Math.floor(i / cols);
    const x = zn.x0 + margem + celW * (c + 0.5);
    const z = zn.z0 + margem + celD * (l + 0.5);
    const dim = DIMENSOES_TIPO[eq.tipo] ?? DIMENSOES_TIPO.generico;
    const comprimento = eq.tipo === "transportador" ? Math.max(2.5, Math.min(dim.w, celW - 1.2)) : dim.w;
    // na torre, nada passa do pé-direito (o elevador de canecas atravessa a laje de cima)
    const altura = zn.predio === "torre" && eq.tipo !== "elevador" ? Math.min(dim.h, ESPACAMENTO_ANDARES - 1.2) : dim.h;
    return {
      ...eq,
      zonaId: zn.id,
      predio: zn.predio,
      andar: zn.andar,
      x,
      z,
      largura: comprimento,
      profundidade: dim.d,
      altura,
      // técnico fica de frente para a máquina, do lado do corredor
      atendimento: { x, z: z + ladoCorredor * (dim.d / 2 + 1.1), andar: zn.andar },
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
