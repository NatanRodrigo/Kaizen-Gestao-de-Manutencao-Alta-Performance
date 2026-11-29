// Grafo "neural" do Cérebro Kaizen: nós, ligações, física simples (força dirigida) e sinais.
// Sem dependências: roda em qualquer canvas 2D.

import { ANDARES, MAQUINA_POR_ID, ZONAS } from "../MapaAoVivo/dados/planta";
import { TECNICOS } from "../MapaAoVivo/dados/tecnicos";
import { ORIGENS } from "./registro";

export const TAMANHO_CHIP = 96;

const COR_ENTIDADE = "#94a3b8";

export function criarGrafo() {
  const nos = new Map();
  const arestas = [];
  const chaveAresta = new Set();
  const pulsos = [];
  let calor = 1; // "temperatura" da física: esfria até parar, reaquece quando algo muda
  let flashChip = 0;

  function adicionarNo(id, dados) {
    if (nos.has(id)) return nos.get(id);
    const pai = dados.pai ? nos.get(dados.pai) : null;
    const ang = Math.random() * Math.PI * 2;
    const dist = pai ? 30 + Math.random() * 30 : 0;
    const no = {
      id,
      rotulo: dados.rotulo ?? id,
      tipo: dados.tipo ?? "entidade",
      origem: dados.origem ?? "sistema",
      cor: dados.cor ?? COR_ENTIDADE,
      pai: dados.pai ?? null,
      x: dados.x ?? (pai ? pai.x + Math.cos(ang) * dist : Math.cos(ang) * 260),
      y: dados.y ?? (pai ? pai.y + Math.sin(ang) * dist : Math.sin(ang) * 260),
      vx: 0,
      vy: 0,
      fixo: Boolean(dados.fixo),
      peso: dados.peso ?? 0,
      brilho: 0,
      raioBase: dados.raio ?? 4,
    };
    nos.set(id, no);
    if (dados.pai) ligar(id, dados.pai);
    calor = Math.max(calor, 0.6);
    return no;
  }

  function ligar(a, b) {
    const k = a < b ? `${a}>${b}` : `${b}>${a}`;
    if (chaveAresta.has(k) || !nos.has(a) || !nos.has(b)) return;
    chaveAresta.add(k);
    arestas.push({ a, b });
  }

  const raioDe = (no) => {
    if (no.tipo === "chip") return TAMANHO_CHIP / 2;
    return no.raioBase + Math.min(10, Math.log2(1 + no.peso) * 2.2);
  };

  // ---------------- estrutura base ----------------
  adicionarNo("chip", { tipo: "chip", rotulo: "KAIZEN", x: 0, y: 0, fixo: true });
  const origens = Object.keys(ORIGENS);
  origens.forEach((o, i) => {
    const ang = (i / origens.length) * Math.PI * 2 - Math.PI / 2;
    adicionarNo(`hub:${o}`, {
      tipo: "hub",
      rotulo: ORIGENS[o].rotulo,
      origem: o,
      cor: ORIGENS[o].cor,
      pai: "chip",
      x: Math.cos(ang) * 230,
      y: Math.sin(ang) * 230,
      raio: 9,
    });
  });
  for (const t of TECNICOS) {
    adicionarNo(`tecnico:${t.id}`, { rotulo: t.nome, origem: "rastreamento", pai: "hub:rastreamento", raio: 5 });
  }
  for (const a of ANDARES) {
    adicionarNo(`andar:${a.id}`, { rotulo: a.nome, origem: "equipamentos", pai: "hub:equipamentos", raio: 5.5 });
  }
  for (const z of ZONAS) {
    adicionarNo(`zona:${z.id}`, { rotulo: z.nome, origem: "equipamentos", pai: `andar:${z.andar}`, raio: 3.5 });
  }

  // Pai de cada entidade nova, para o sinal saber o caminho até o chip
  function paiDaEntidade(ent, origem) {
    if (!ent) return `hub:${origem}`;
    if (ent.tipo === "tecnico") return "hub:rastreamento";
    if (ent.tipo === "maquina") {
      const m = MAQUINA_POR_ID[ent.id];
      return m ? `zona:${m.zonaId}` : "hub:equipamentos";
    }
    if (ent.tipo === "equipamento") return "hub:equipamentos";
    if (ent.tipo === "usuario") return "hub:equipe";
    if (ent.tipo === "os") return "hub:os";
    if (ent.tipo === "tela") return "hub:navegacao";
    return `hub:${origem}`;
  }

  function noDaEntidade(ent, origem) {
    if (!ent) return null;
    const id = `${ent.tipo}:${ent.id ?? ent.nome}`;
    if (nos.has(id)) return nos.get(id);
    return adicionarNo(id, {
      rotulo: ent.nome ?? id,
      origem,
      pai: paiDaEntidade(ent, origem),
      raio: ent.tipo === "tela" ? 3 : 4,
    });
  }

  function caminhoAteChip(no) {
    const caminho = [];
    let atual = no;
    while (atual && caminho.length < 8) {
      caminho.push(atual.id);
      if (atual.tipo === "chip") break;
      atual = atual.pai ? nos.get(atual.pai) : nos.get("chip");
    }
    return caminho;
  }

  // Aplica um evento do registro: cria/acende o nó e dispara o sinal até o chip
  function aplicarEvento(evento, { comSinal = true } = {}) {
    const origem = ORIGENS[evento.origem] ? evento.origem : "sistema";
    const hub = nos.get(`hub:${origem}`);
    const no = noDaEntidade(evento.entidade, origem) ?? hub;
    // ligação extra: técnico <-> máquina que ele atendeu
    if (evento.relacionado) {
      const r = noDaEntidade(evento.relacionado, origem);
      if (r && r !== no) {
        ligar(no.id, r.id);
        r.peso += 0.5;
        if (comSinal) r.brilho = 1;
      }
    }
    no.peso += 1;
    hub.peso += 0.2;
    if (!comSinal) return;
    no.brilho = 1;
    pulsos.push({ caminho: caminhoAteChip(no), t: 0, cor: ORIGENS[origem].cor });
    if (pulsos.length > 120) pulsos.splice(0, pulsos.length - 120);
  }

  // ---------------- física ----------------
  function passo(dt) {
    const lista = [...nos.values()];
    const passoFisica = Math.min(dt, 0.05) * 60;
    if (calor > 0.02) {
      const forcaRepulsao = 2600 * calor;
      for (let i = 0; i < lista.length; i++) {
        const a = lista[i];
        for (let j = i + 1; j < lista.length; j++) {
          const b = lista[j];
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          let d2 = dx * dx + dy * dy;
          if (d2 < 1) {
            dx = Math.random() - 0.5;
            dy = Math.random() - 0.5;
            d2 = 1;
          }
          if (d2 > 160000) continue;
          const d = Math.sqrt(d2);
          const minimo = raioDe(a) + raioDe(b) + 6;
          const f = forcaRepulsao / d2 + (d < minimo ? (minimo - d) * 0.5 : 0);
          const fx = (dx / d) * f;
          const fy = (dy / d) * f;
          a.vx -= fx;
          a.vy -= fy;
          b.vx += fx;
          b.vy += fy;
        }
      }
      for (const { a: ia, b: ib } of arestas) {
        const a = nos.get(ia);
        const b = nos.get(ib);
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 1;
        const repouso = a.tipo === "chip" || b.tipo === "chip" ? 220 : a.tipo === "hub" || b.tipo === "hub" ? 95 : 48;
        const f = (d - repouso) * 0.02 * calor;
        const fx = (dx / d) * f;
        const fy = (dy / d) * f;
        a.vx += fx;
        a.vy += fy;
        b.vx -= fx;
        b.vy -= fy;
      }
      for (const n of lista) {
        if (n.fixo) {
          n.vx = 0;
          n.vy = 0;
          continue;
        }
        n.vx -= n.x * 0.0009 * calor;
        n.vy -= n.y * 0.0009 * calor;
        n.vx *= 0.82;
        n.vy *= 0.82;
        n.x += n.vx * passoFisica * 0.5;
        n.y += n.vy * passoFisica * 0.5;
      }
      calor *= 0.995;
    }
    for (const n of lista) n.brilho = Math.max(0, n.brilho - dt * 1.2);
    flashChip = Math.max(0, flashChip - dt * 1.5);

    // sinais andando pelas ligações (~0,25 s por trecho)
    for (let i = pulsos.length - 1; i >= 0; i--) {
      const p = pulsos[i];
      p.t += dt * 4;
      if (p.t >= p.caminho.length - 1) {
        flashChip = 1;
        nos.get("chip").peso += 1;
        pulsos.splice(i, 1);
      }
    }
  }

  return {
    nos,
    arestas,
    pulsos,
    raioDe,
    aplicarEvento,
    adicionarNo,
    passo,
    reaquecer: () => (calor = 0.8),
    flashChip: () => flashChip,
  };
}
