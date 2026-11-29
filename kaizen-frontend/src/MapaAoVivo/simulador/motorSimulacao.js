// Motor de simulação das pulseiras de rastreamento.
//
// Hoje: tudo roda no navegador, com pulseiras virtuais.
// Depois: o backend recebe as leituras reais das pulseiras (RTLS UWB/BLE) no formato
//   { pulseira: "PUL-01", x: 12.4, z: -8.1, bateria: 85, ts: 1764432000000 }
// e envia o mesmo "estado" por WebSocket. A interface e a cena 3D não precisam mudar:
// elas só leem `estado` (posições a cada quadro) e `instantaneo()` (painéis).

import {
  DESNIVEL_ANDAR_M,
  MAQUINAS,
  MAQUINA_POR_ID,
  VAGAS_OFICINA,
  calcularRota,
  nomeAndar,
  zonaNoPonto,
} from "../dados/planta";
import { TECNICOS } from "../dados/tecnicos";

export const ETAPAS_OS = ["ABERTA", "DESLOCAMENTO", "NO_LOCAL", "EXECUCAO", "CONCLUIDA"];

const MIN = 60_000;
const ESCALA_TEMPO = 15; // em 1x, 1 s real = 15 s na fábrica
const VELOCIDADE_CAMINHADA = 3.4; // metros por segundo real em 1x
export const RAIO_GEOFENCE = 2.5; // metros: dentro deste raio o técnico está "no local"
const LIMITE_OS_ATIVAS = 9;

const DESCRICOES = {
  CORRETIVA: {
    MEC: [
      "Ruído anormal no mancal",
      "Vibração excessiva",
      "Vazamento de óleo no redutor",
      "Corrente do transportador frouxa",
      "Travamento por produto",
      "Desgaste de canecas",
    ],
    ELE: [
      "Motor desarmando por sobrecorrente",
      "Sensor de nível sem leitura",
      "Superaquecimento do motor",
      "Falha no inversor de frequência",
      "Botoeira de emergência acionada",
    ],
  },
  PREVENTIVA: {
    MEC: ["Plano PREV-MEC: inspeção e ajustes mecânicos"],
    ELE: ["Plano PREV-ELE: reaperto e medições elétricas"],
  },
  LUBRIFICACAO: { LUB: ["Lubrificação de mancais e redutor"] },
  PREDITIVA: { PRED: ["Análise de vibração e termografia"] },
};

const DURACAO_MIN = {
  CORRETIVA: [25, 75],
  PREVENTIVA: [30, 60],
  LUBRIFICACAO: [10, 25],
  PREDITIVA: [15, 30],
};

const TIPO_POR_PLANO = {
  "PREV-MEC": ["PREVENTIVA", "MEC"],
  "PREV-ELE": ["PREVENTIVA", "ELE"],
  LUBR: ["LUBRIFICACAO", "LUB"],
  PRED: ["PREDITIVA", "PRED"],
};

function mulberry32(semente) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// "ELEVADOR DE CANECAS EL-104" já traz a TAG no nome; não repete
const nomeComTag = (m) => (m.nome.includes(m.tag) ? m.nome : `${m.nome} ${m.tag}`);
const media = (lista) => (lista.length ? lista.reduce((s, v) => s + v, 0) / lista.length : 0);
const distanciaPlana = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const mesmoAndar = (a, b) => Math.abs((a.andar ?? 0) - (b.andar ?? 0)) < 0.01;
// para escolher quem está "mais perto": trocar de andar pesa como 25 m de caminhada
const distanciaDespacho = (a, b) => distanciaPlana(a, b) + Math.abs((a.andar ?? 0) - (b.andar ?? 0)) * 25;

export function criarMotor({ semente = 7, agora = Date.now(), aoEvento, cenario = "padrao" } = {}) {
  const rnd = mulberry32(semente);
  const entre = (a, b) => a + rnd() * (b - a);
  const escolher = (lista) => lista[Math.floor(rnd() * lista.length)];

  const estado = {
    relogio: agora,
    velocidade: 1,
    pausado: false,
    tecnicos: TECNICOS.map((t, i) => ({
      ...t,
      x: VAGAS_OFICINA[i].x,
      z: VAGAS_OFICINA[i].z,
      andar: VAGAS_OFICINA[i].andar,
      ultimoAndar: VAGAS_OFICINA[i].andar,
      rumo: Math.PI,
      caminho: [],
      andando: false,
      situacao: "DISPONIVEL",
      osId: null,
      chegadaEm: null,
      bateria: Math.round(entre(48, 97)),
      ultimoSinal: agora,
      vaga: i,
    })),
    ordens: [],
    eventos: [],
    seqOs: 2041,
    seqEvento: 1,
    proximaOsEm: agora + 4 * MIN,
    indicadores: {
      preventivasPlanejadas: 238,
      preventivasConcluidas: 224,
      reparoAmostras: [38, 52, 27, 61, 44, 33],
      deslocamentoAmostras: [6, 9, 4, 11, 7],
    },
  };

  const tecnicoPorId = (id) => estado.tecnicos.find((t) => t.id === id);
  const ordemPorId = (id) => estado.ordens.find((o) => o.id === id);

  function registrar(tipo, texto, extra = {}) {
    const evento = { id: estado.seqEvento++, em: estado.relogio, tipo, texto, ...extra };
    estado.eventos.unshift(evento);
    aoEvento?.(evento);
    estado.eventos.length = Math.min(estado.eventos.length, 40);
  }

  function criarOs({ maquina, tipo, especialidade, aberturaEm = estado.relogio, descricao }) {
    const [dMin, dMax] = DURACAO_MIN[tipo];
    const os = {
      id: estado.seqOs,
      numero: `OS-${estado.seqOs}`,
      tipo,
      especialidade,
      maquinaId: maquina.id,
      tecnicoId: null,
      etapa: "ABERTA",
      prioridade: tipo === "CORRETIVA" ? (maquina.criticidade === "A" ? 1 : 2) : 3,
      descricao: descricao ?? escolher(DESCRICOES[tipo][especialidade] ?? ["Atividade de manutenção"]),
      duracao: entre(dMin, dMax) * MIN,
      tempos: { ABERTA: aberturaEm },
      despachoEm: aberturaEm + entre(1, 3) * MIN,
    };
    estado.seqOs += 1;
    estado.ordens.push(os);
    return os;
  }

  function atribuir(os, tecnico, { silencioso = false } = {}) {
    const maquina = MAQUINA_POR_ID[os.maquinaId];
    os.tecnicoId = tecnico.id;
    os.etapa = "DESLOCAMENTO";
    os.tempos.DESLOCAMENTO = estado.relogio;
    tecnico.situacao = "DESLOCAMENTO";
    tecnico.osId = os.id;
    tecnico.chegadaEm = null;
    tecnico.caminho = calcularRota(tecnico, maquina.atendimento);
    if (!silencioso) {
      registrar("despacho", `${os.numero} enviada para ${tecnico.nome}`, { osId: os.id, tecnicoId: tecnico.id });
    }
  }

  function chegarNoLocal(tecnico, os) {
    const maquina = MAQUINA_POR_ID[os.maquinaId];
    tecnico.situacao = "NO_LOCAL";
    tecnico.chegadaEm = estado.relogio;
    os.etapa = "NO_LOCAL";
    os.tempos.NO_LOCAL = estado.relogio;
    os.inicioExecucaoEm = estado.relogio + entre(2, 6) * MIN; // bloqueio/LOTO e preparação
    estado.indicadores.deslocamentoAmostras.push((estado.relogio - os.tempos.DESLOCAMENTO) / MIN);
    registrar("geofence", `${tecnico.nome} chegou em ${nomeComTag(maquina)} (${nomeAndar(maquina.andar)})`, {
      osId: os.id,
      tecnicoId: tecnico.id,
    });
  }

  function iniciarExecucao(tecnico, os) {
    tecnico.situacao = "EXECUCAO";
    os.etapa = "EXECUCAO";
    os.tempos.EXECUCAO = estado.relogio;
    os.fimPrevistoEm = estado.relogio + os.duracao;
  }

  function concluir(tecnico, os) {
    const maquina = MAQUINA_POR_ID[os.maquinaId];
    os.etapa = "CONCLUIDA";
    os.tempos.CONCLUIDA = estado.relogio;
    const minutosNoLocal = (estado.relogio - os.tempos.NO_LOCAL) / MIN;
    if (os.tipo === "CORRETIVA") estado.indicadores.reparoAmostras.push(minutosNoLocal);
    else estado.indicadores.preventivasConcluidas += 1;
    registrar("conclusao", `${os.numero} concluída em ${Math.round(minutosNoLocal)} min (${maquina.tag})`, {
      osId: os.id,
      tecnicoId: tecnico.id,
    });
    tecnico.osId = null;
    tecnico.chegadaEm = null;
    tecnico.situacao = "RETORNANDO";
    tecnico.caminho = calcularRota(tecnico, VAGAS_OFICINA[tecnico.vaga]);

    // mantém só as últimas concluídas
    const concluidas = estado.ordens.filter((o) => o.etapa === "CONCLUIDA");
    if (concluidas.length > 30) {
      const remover = new Set(concluidas.slice(0, concluidas.length - 30).map((o) => o.id));
      estado.ordens = estado.ordens.filter((o) => !remover.has(o.id));
    }
  }

  function gerarOsAleatoria() {
    const corretiva = rnd() < 0.5;
    if (corretiva) {
      // máquinas críticas aparecem mais
      const pesos = MAQUINAS.map((m) => (m.criticidade === "A" ? 3 : m.criticidade === "B" ? 2 : 1));
      let sorteio = rnd() * pesos.reduce((s, p) => s + p, 0);
      const maquina = MAQUINAS.find((_, i) => (sorteio -= pesos[i]) <= 0) ?? MAQUINAS[0];
      const especialidade = rnd() < 0.6 ? "MEC" : "ELE";
      const os = criarOs({ maquina, tipo: "CORRETIVA", especialidade });
      registrar("alerta", `Corretiva aberta: ${nomeComTag(maquina)}`, { osId: os.id });
    } else {
      const maquina = escolher(MAQUINAS);
      const plano = escolher(maquina.planos ?? [{ plano: "PREV-MEC" }]).plano;
      const [tipo, especialidade] = TIPO_POR_PLANO[plano] ?? ["PREVENTIVA", "MEC"];
      const os = criarOs({ maquina, tipo, especialidade });
      registrar("os", `${os.numero} programada (${plano}) em ${maquina.tag}`, { osId: os.id });
    }
  }

  function despachar() {
    const abertas = estado.ordens
      .filter((o) => o.etapa === "ABERTA" && estado.relogio >= o.despachoEm)
      .sort((a, b) => a.prioridade - b.prioridade || a.id - b.id);
    for (const os of abertas) {
      const maquina = MAQUINA_POR_ID[os.maquinaId];
      const livres = estado.tecnicos.filter(
        (t) => (t.situacao === "DISPONIVEL" || t.situacao === "RETORNANDO") && t.especialidade === os.especialidade,
      );
      if (!livres.length) continue;
      // envia quem está mais perto (dado que só o rastreamento oferece)
      const maisPerto = livres.reduce((melhor, t) =>
        distanciaDespacho(t, maquina.atendimento) < distanciaDespacho(melhor, maquina.atendimento) ? t : melhor,
      );
      atribuir(os, maisPerto);
    }
  }

  // Anda pelo caminho; trechos verticais (escada/elevador) contam DESNIVEL_ANDAR_M por andar
  function mover(tecnico, metros) {
    tecnico.andando = false;
    let restante = metros;
    while (restante > 0 && tecnico.caminho.length) {
      const alvo = tecnico.caminho[0];
      const dx = alvo.x - tecnico.x;
      const dz = alvo.z - tecnico.z;
      const da = alvo.andar - tecnico.andar;
      const dPlano = Math.hypot(dx, dz);
      const d = Math.hypot(dPlano, da * DESNIVEL_ANDAR_M);
      if (dPlano > 0.001) tecnico.rumo = Math.atan2(dx, dz);
      if (d > 0.001) tecnico.andando = true;
      if (d <= restante) {
        tecnico.x = alvo.x;
        tecnico.z = alvo.z;
        tecnico.andar = alvo.andar;
        restante -= d;
        tecnico.caminho.shift();
      } else {
        const f = restante / d;
        tecnico.x += dx * f;
        tecnico.z += dz * f;
        tecnico.andar += da * f;
        restante = 0;
      }
    }
  }

  function virarParaMaquina(tecnico, os) {
    const maquina = MAQUINA_POR_ID[os.maquinaId];
    tecnico.rumo = Math.atan2(maquina.x - tecnico.x, maquina.z - tecnico.z);
  }

  // ---------------------------------------------------------------------------
  // Cenário inicial (para a tela já abrir com movimento)
  // ---------------------------------------------------------------------------
  function cenarioInicial() {
    const agoraSim = estado.relogio;
    const acharMaquina = (tag, reserva) =>
      MAQUINAS.find((m) => m.tag === tag) ?? MAQUINAS.find((m) => m.tipo === reserva) ?? MAQUINAS[0];

    const posicionarNoLocal = (tecnico, os, minutosNoLocal, emExecucao) => {
      const maquina = MAQUINA_POR_ID[os.maquinaId];
      tecnico.x = maquina.atendimento.x;
      tecnico.z = maquina.atendimento.z;
      tecnico.andar = maquina.andar;
      tecnico.ultimoAndar = maquina.andar;
      tecnico.situacao = emExecucao ? "EXECUCAO" : "NO_LOCAL";
      tecnico.osId = os.id;
      tecnico.chegadaEm = agoraSim - minutosNoLocal * MIN;
      os.tecnicoId = tecnico.id;
      os.tempos.DESLOCAMENTO = tecnico.chegadaEm - 7 * MIN;
      os.tempos.NO_LOCAL = tecnico.chegadaEm;
      if (emExecucao) {
        os.etapa = "EXECUCAO";
        os.tempos.EXECUCAO = tecnico.chegadaEm + 4 * MIN;
        os.fimPrevistoEm = os.tempos.EXECUCAO + os.duracao;
      } else {
        os.etapa = "NO_LOCAL";
        os.inicioExecucaoEm = agoraSim + 3 * MIN;
      }
      virarParaMaquina(tecnico, os);
    };

    const [joao, ana, carlos, marcos, beatriz] = estado.tecnicos;

    const osJoao = criarOs({
      maquina: acharMaquina("PEL-101", "peletizadora"),
      tipo: "CORRETIVA",
      especialidade: "MEC",
      aberturaEm: agoraSim - 52 * MIN,
      descricao: "Vibração excessiva no rolo da matriz",
    });
    osJoao.duracao = 55 * MIN;
    posicionarNoLocal(joao, osJoao, 38, true);

    const osMarcos = criarOs({
      maquina: acharMaquina("EL-104", "elevador"),
      tipo: "LUBRIFICACAO",
      especialidade: "LUB",
      aberturaEm: agoraSim - 30 * MIN,
    });
    posicionarNoLocal(marcos, osMarcos, 12, true);

    const osBeatriz = criarOs({
      maquina: acharMaquina("CAL-01", "caldeira"),
      tipo: "PREDITIVA",
      especialidade: "PRED",
      aberturaEm: agoraSim - 20 * MIN,
    });
    posicionarNoLocal(beatriz, osBeatriz, 2, false);

    const osAna = criarOs({
      maquina: acharMaquina("RD-203", "dosadora"),
      tipo: "PREVENTIVA",
      especialidade: "ELE",
      aberturaEm: agoraSim - 6 * MIN,
    });
    atribuir(osAna, ana, { silencioso: true });

    const osCarlos = criarOs({
      maquina: acharMaquina("ENS-102", "ensacadeira"),
      tipo: "CORRETIVA",
      especialidade: "MEC",
      aberturaEm: agoraSim - 4 * MIN,
      descricao: "Bico da ensacadeira travando",
    });
    atribuir(osCarlos, carlos, { silencioso: true });

    // uma corretiva elétrica aguardando triagem
    const osFila = criarOs({
      maquina: acharMaquina("AR-1", "compressor"),
      tipo: "CORRETIVA",
      especialidade: "ELE",
      aberturaEm: agoraSim - 1 * MIN,
      descricao: "Compressor desarmando por sobrecorrente",
    });
    osFila.despachoEm = agoraSim + 2 * MIN;

    registrar("alerta", `Corretiva aberta: ${MAQUINA_POR_ID[osFila.maquinaId].nome} AR-1`, { osId: osFila.id });
    registrar("geofence", `${beatriz.nome} chegou em ${MAQUINA_POR_ID[osBeatriz.maquinaId].nome}`, {
      tecnicoId: beatriz.id,
      osId: osBeatriz.id,
    });
  }

  // Cenário de demonstração: equipe espalhada, João livre na oficina e nenhuma OS nova
  // sorteada por 40 min, para uma apresentação seguir um roteiro previsível.
  function cenarioApresentacao() {
    const agoraSim = estado.relogio;
    const acharMaquina = (tag) => MAQUINAS.find((m) => m.tag === tag) ?? MAQUINAS[0];
    const noLocal = (tecnico, os, minutos, emExecucao) => {
      const maquina = MAQUINA_POR_ID[os.maquinaId];
      Object.assign(tecnico, {
        x: maquina.atendimento.x,
        z: maquina.atendimento.z,
        andar: maquina.andar,
        ultimoAndar: maquina.andar,
        situacao: emExecucao ? "EXECUCAO" : "NO_LOCAL",
        osId: os.id,
        chegadaEm: agoraSim - minutos * MIN,
      });
      os.tecnicoId = tecnico.id;
      os.tempos.DESLOCAMENTO = tecnico.chegadaEm - 6 * MIN;
      os.tempos.NO_LOCAL = tecnico.chegadaEm;
      os.etapa = emExecucao ? "EXECUCAO" : "NO_LOCAL";
      if (emExecucao) {
        os.tempos.EXECUCAO = tecnico.chegadaEm + 3 * MIN;
        os.fimPrevistoEm = agoraSim + 60 * MIN;
      } else {
        os.inicioExecucaoEm = agoraSim + 30 * MIN;
      }
      virarParaMaquina(tecnico, os);
    };
    const [, ana, carlos, marcos, beatriz, rafael] = estado.tecnicos;
    noLocal(marcos, criarOs({ maquina: acharMaquina("EL-104"), tipo: "LUBRIFICACAO", especialidade: "LUB", aberturaEm: agoraSim - 25 * MIN }), 12, true);
    noLocal(ana, criarOs({ maquina: acharMaquina("RD-203"), tipo: "PREVENTIVA", especialidade: "ELE", aberturaEm: agoraSim - 40 * MIN }), 20, true);
    noLocal(carlos, criarOs({ maquina: acharMaquina("ENS-102"), tipo: "CORRETIVA", especialidade: "MEC", aberturaEm: agoraSim - 30 * MIN, descricao: "Bico da ensacadeira travando" }), 15, true);
    noLocal(beatriz, criarOs({ maquina: acharMaquina("CAL-01"), tipo: "PREDITIVA", especialidade: "PRED", aberturaEm: agoraSim - 15 * MIN }), 4, false);
    atribuir(criarOs({ maquina: acharMaquina("AR-1"), tipo: "CORRETIVA", especialidade: "ELE", aberturaEm: agoraSim - 3 * MIN, descricao: "Compressor desarmando por sobrecorrente" }), rafael, { silencioso: true });
    estado.proximaOsEm = agoraSim + 40 * MIN;
  }

  if (cenario === "apresentacao") cenarioApresentacao();
  else cenarioInicial();

  // Abre uma corretiva numa máquina pela TAG (demonstrações e, no futuro, botão de emergência).
  // tecnicoId: já envia para esse técnico; senão o despacho normal escolhe o mais perto.
  function abrirCorretiva(tag, { descricao, especialidade = "MEC", tecnicoId, duracaoMin } = {}) {
    const maquina = MAQUINAS.find((m) => m.tag === tag);
    if (!maquina) return null;
    const os = criarOs({ maquina, tipo: "CORRETIVA", especialidade, descricao });
    if (duracaoMin) os.duracao = duracaoMin * MIN;
    os.despachoEm = estado.relogio;
    registrar("alerta", `Corretiva aberta: ${nomeComTag(maquina)}`, { osId: os.id });
    const tecnico = tecnicoId ? estado.tecnicos.find((t) => t.id === tecnicoId) : null;
    if (tecnico && (tecnico.situacao === "DISPONIVEL" || tecnico.situacao === "RETORNANDO")) atribuir(os, tecnico);
    return os;
  }

  // ---------------------------------------------------------------------------
  // Passo da simulação
  // ---------------------------------------------------------------------------
  function passo(dtReal) {
    if (estado.pausado) return;
    const dt = Math.min(Math.max(dtReal, 0), 0.1);
    const fator = estado.velocidade;
    const dtSim = dt * fator * ESCALA_TEMPO * 1000;
    estado.relogio += dtSim;
    const metros = VELOCIDADE_CAMINHADA * fator * dt;

    for (const t of estado.tecnicos) {
      mover(t, metros);
      t.ultimoSinal = estado.relogio - rnd() * 2000;
      if (Number.isInteger(t.andar) && t.andar !== t.ultimoAndar) {
        registrar("andar", `${t.nome} ${t.andar > t.ultimoAndar ? "subiu" : "desceu"} para o ${nomeAndar(t.andar)}`, {
          tecnicoId: t.id,
        });
        t.ultimoAndar = t.andar;
      }

      const bateriaAntes = t.bateria;
      t.bateria = Math.max(4, t.bateria - dtSim / (9 * MIN));
      if (bateriaAntes >= 20 && t.bateria < 20) {
        registrar("bateria", `Bateria baixa na pulseira ${t.pulseira} (${t.nome})`, { tecnicoId: t.id });
      }

      const os = t.osId ? ordemPorId(t.osId) : null;
      switch (t.situacao) {
        case "DESLOCAMENTO": {
          const maquina = MAQUINA_POR_ID[os.maquinaId];
          if (mesmoAndar(t, maquina.atendimento) && distanciaPlana(t, maquina.atendimento) <= RAIO_GEOFENCE) {
            chegarNoLocal(t, os);
          }
          break;
        }
        case "NO_LOCAL":
          if (!t.caminho.length) virarParaMaquina(t, os);
          if (estado.relogio >= os.inicioExecucaoEm) iniciarExecucao(t, os);
          break;
        case "EXECUCAO":
          if (!t.caminho.length) virarParaMaquina(t, os);
          if (estado.relogio >= os.fimPrevistoEm) concluir(t, os);
          break;
        case "RETORNANDO":
          if (!t.caminho.length) {
            t.situacao = "DISPONIVEL";
            t.rumo = Math.PI;
          }
          break;
        default:
          break;
      }
    }

    if (estado.relogio >= estado.proximaOsEm) {
      const ativas = estado.ordens.filter((o) => o.etapa !== "CONCLUIDA").length;
      if (ativas < LIMITE_OS_ATIVAS) gerarOsAleatoria();
      estado.proximaOsEm = estado.relogio + entre(8, 22) * MIN;
    }

    despachar();
  }

  function indicadores() {
    const ativas = estado.ordens.filter((o) => o.etapa !== "CONCLUIDA");
    const emManutencao = new Set(
      ativas.filter((o) => o.etapa === "NO_LOCAL" || o.etapa === "EXECUCAO").map((o) => o.maquinaId),
    ).size;
    const emCampo = estado.tecnicos.filter((t) => !["DISPONIVEL", "RETORNANDO"].includes(t.situacao)).length;
    const { preventivasConcluidas, preventivasPlanejadas, reparoAmostras, deslocamentoAmostras } =
      estado.indicadores;
    return {
      emManutencao,
      tecnicosEmCampo: emCampo,
      tecnicosTotal: estado.tecnicos.length,
      fila: ativas.filter((o) => o.etapa === "ABERTA").length,
      mttrMin: media(reparoAmostras.slice(-20)),
      deslocamentoMedioMin: media(deslocamentoAmostras.slice(-20)),
      planoPreventivo: Math.min(100, (preventivasConcluidas / preventivasPlanejadas) * 100),
    };
  }

  // Cópia para a interface React (os painéis não precisam de 60 quadros por segundo)
  function instantaneo() {
    return {
      relogio: estado.relogio,
      velocidade: estado.velocidade,
      pausado: estado.pausado,
      tecnicos: estado.tecnicos.map((t) => ({
        ...t,
        caminho: undefined,
        destino: t.caminho.length ? t.caminho[t.caminho.length - 1] : null,
        zonaId: zonaNoPonto(t.x, t.z, t.andar)?.id ?? null,
        andarAtual: Math.round(t.andar),
        emEscada: !Number.isInteger(t.andar),
      })),
      ordens: estado.ordens.map((o) => ({ ...o, tempos: { ...o.tempos } })),
      eventos: estado.eventos.slice(),
      indicadores: indicadores(),
    };
  }

  return {
    estado,
    passo,
    abrirCorretiva,
    instantaneo,
    tecnicoPorId,
    ordemPorId,
    setVelocidade(v) {
      estado.velocidade = v;
    },
    alternarPausa() {
      estado.pausado = !estado.pausado;
    },
  };
}
