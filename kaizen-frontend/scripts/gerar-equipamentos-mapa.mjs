// Gera src/MapaAoVivo/dados/equipamentosMapa.json a partir de ../bancoJson/listaEquipamentos.json
// Uso: node scripts/gerar-equipamentos-mapa.mjs
//
// - Corrige os acentos que se perderam na exportação da planilha (PELETIZAO -> PELETIZAÇÃO etc.)
// - Classifica cada equipamento num "tipo" visual (modelo 3D)
// - Escolhe alguns equipamentos representativos por setor para aparecer no mapa
//   (prioriza tipos diferentes e criticidade A). Os demais continuam no banco.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const aqui = dirname(fileURLToPath(import.meta.url));
const origem = resolve(aqui, "../../bancoJson/listaEquipamentos.json");
const destino = resolve(aqui, "../src/MapaAoVivo/dados/equipamentosMapa.json");

// Correções de texto (ordem importa: as mais específicas primeiro)
const CORRECOES = [
  [/PELETIZAO/g, "PELETIZAÇÃO"],
  [/GERAO/g, "GERAÇÃO"],
  [/ALIMENTAO/g, "ALIMENTAÇÃO"],
  [/PR-MISTURADOR/g, "PRÉ-MISTURADOR"],
  [/PR-LIMPEZA/g, "PRÉ-LIMPEZA"],
  [/PRE-LIMPEZA/g, "PRÉ-LIMPEZA"],
  [/INCENDIO/g, "INCÊNDIO"],
  [/MQUINA/g, "MÁQUINA"],
  [/\bMAQUINA\b/g, "MÁQUINA"],
  [/\bROBO\b/g, "ROBÔ"],
  [/VLVULA/g, "VÁLVULA"],
  [/VALVULA/g, "VÁLVULA"],
  [/RESERVATRIO/g, "RESERVATÓRIO"],
  [/VIBRATRIA/g, "VIBRATÓRIA"],
  [/PRIMRIO/g, "PRIMÁRIO"],
  [/SECUNDRIO/g, "SECUNDÁRIO"],
  [/MELAO/g, "MELAÇO"],
  [/CEREIAS/g, "CEREAIS"],
  [/TRASPORTADORA/g, "TRANSPORTADORA"],
  [/TRANSPORTAR DE/g, "TRANSPORTADOR DE"],
  [/DAGUA/g, "D'ÁGUA"],
  [/DEAGUA/g, "DE ÁGUA"],
  [/(^|\s)GUA\b/g, "$1ÁGUA"],
  [/MULTIPARTICULAS/g, "MULTIPARTÍCULAS"],
];

const corrigir = (texto = "") =>
  CORRECOES.reduce((t, [re, novo]) => t.replace(re, novo), texto.trim());

// Tipo visual a partir do nome
const TIPOS = [
  [/ELEVADOR/, "elevador"],
  [/PELETIZADORA/, "peletizadora"],
  [/ROSCA DOSADORA/, "dosadora"],
  [/ENSACADEIRA|COSTURA/, "ensacadeira"],
  [/ROBÔ/, "robo"],
  [/CALDEIRA A CAVACO/, "caldeira"],
  [/EXAUSTOR/, "exaustor"],
  [/BOMBA/, "bomba"],
  [/COMPRESSOR/, "compressor"],
  [/SILO|TANQUE|\bTQ\b|CAIXA|RESERVAT/, "tanque"],
  [/MOINHO|LAMINADOR|ALIMENTAÇÃO DO MOINHO/, "moinho"],
  [/PRÉ-MISTURADOR VERTICAL|AGITADOR/, "misturadorVertical"],
  [/MISTURADOR|CONDICIONADOR/, "misturador"],
  [/RESFRIADOR/, "resfriador"],
  [/PENEIRA|PRÉ-LIMPEZA/, "peneira"],
  [/VÁLVULA/, "valvula"],
  [/TRANSPORT|ESTEIRA|ROSCA|PLATAFORMA|SISTEMA/, "transportador"],
];

const tipoDe = (nome) => TIPOS.find(([re]) => re.test(nome))?.[1] ?? "generico";

// Quantos equipamentos de cada setor aparecem no mapa
const LIMITE_PADRAO = 6;
const LIMITE_POR_SETOR = {
  "RUMINANTES - DOSAGEM": 9,
  "RUMINANTES-PELETIZAÇÃO": 8,
  "ENVASE ENSACADO": 7,
  "PREMIX DOSAGEM": 7,
  "GERAÇÃO DE VAPOR": 6,
};

const pesoCriticidade = { A: 0, B: 1, C: 2, "": 3 };
// Tipos com pouco valor visual vão para o fim da fila
const pesoTipo = (tipo) => (tipo === "valvula" ? 2 : tipo === "transportador" ? 1 : 0);

const brutos = JSON.parse(readFileSync(origem, "utf-8"));

// A planilha tem uma linha por (equipamento x plano). Agrupa pela TAG.
const porTag = new Map();
brutos.forEach((e, i) => {
  const tag = e.tag?.trim() || `EQ-${i + 1}`;
  const plano = { plano: e.plano?.trim() || "PREV-MEC", dias: e.diasProximaPreventiva ?? 180 };
  if (porTag.has(tag)) {
    porTag.get(tag).planos.push(plano);
    return;
  }
  const nome = corrigir(e.nome);
  porTag.set(tag, {
    id: porTag.size + 1,
    tag,
    nome,
    setor: corrigir(e.local),
    localInstalacao: e.localInstalacao?.trim() ?? "",
    criticidade: e.criticidade?.trim() || "C",
    planos: [plano],
    tipo: tipoDe(nome),
  });
});
const equipamentos = [...porTag.values()];

const porSetor = new Map();
for (const eq of equipamentos) {
  if (!porSetor.has(eq.setor)) porSetor.set(eq.setor, []);
  porSetor.get(eq.setor).push(eq);
}

const escolhidos = [];
for (const [setor, lista] of porSetor) {
  const limite = LIMITE_POR_SETOR[setor] ?? LIMITE_PADRAO;
  const ordenada = [...lista].sort(
    (a, b) =>
      pesoTipo(a.tipo) - pesoTipo(b.tipo) ||
      pesoCriticidade[a.criticidade] - pesoCriticidade[b.criticidade] ||
      a.id - b.id,
  );
  // 1ª passada: um de cada tipo; 2ª passada: completa até o limite
  const usados = new Set();
  const selecao = [];
  for (const eq of ordenada) {
    if (selecao.length >= limite) break;
    if (!usados.has(eq.tipo)) {
      usados.add(eq.tipo);
      selecao.push(eq);
    }
  }
  for (const eq of ordenada) {
    if (selecao.length >= limite) break;
    if (!selecao.includes(eq)) selecao.push(eq);
  }
  escolhidos.push(...selecao);
}

writeFileSync(destino, JSON.stringify(escolhidos, null, 2) + "\n", "utf-8");
console.log(
  `${escolhidos.length} equipamentos no mapa (de ${equipamentos.length}) em ${porSetor.size} setores -> ${destino}`,
);
