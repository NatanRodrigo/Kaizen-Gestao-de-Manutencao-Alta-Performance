// Registro central do Kaizen ("cérebro"): toda ação ou movimento relevante do sistema passa por aqui.
// Hoje fica no navegador (localStorage). Depois pode ir para o backend como trilha de auditoria.
//
// Evento: { id, em, origem, tipo, texto, entidade?: { tipo, id, nome }, relacionado?: { tipo, id, nome } }
// origem: "os" | "rastreamento" | "equipe" | "equipamentos" | "estoque" | "sistema" | "navegacao"

import { useSyncExternalStore } from "react";

const CHAVE = "kaizen.cerebro.v1";
const MAXIMO = 800;
const GUARDAR = 300;

export const ORIGENS = {
  os: { rotulo: "Ordens de Serviço", cor: "#60a5fa" },
  rastreamento: { rotulo: "Rastreamento", cor: "#22d3ee" },
  equipe: { rotulo: "Equipe", cor: "#a78bfa" },
  equipamentos: { rotulo: "Equipamentos", cor: "#f59e0b" },
  estoque: { rotulo: "Estoque", cor: "#f472b6" },
  sistema: { rotulo: "Sistema", cor: "#34d399" },
  navegacao: { rotulo: "Navegação", cor: "#94a3b8" },
};

function carregar() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE) ?? "[]");
    return Array.isArray(salvo) ? salvo : [];
  } catch {
    return [];
  }
}

let eventos = carregar();
let seq = eventos.reduce((m, e) => Math.max(m, e.id ?? 0), 0) + 1;
const ouvintes = new Set();
let salvarAgendado = false;

function salvar() {
  if (salvarAgendado) return;
  salvarAgendado = true;
  setTimeout(() => {
    salvarAgendado = false;
    try {
      localStorage.setItem(CHAVE, JSON.stringify(eventos.slice(0, GUARDAR)));
    } catch {
      // armazenamento cheio ou bloqueado: o registro segue só em memória
    }
  }, 500);
}

export function registrar({ origem = "sistema", tipo = "evento", texto, entidade = null, relacionado = null, em = Date.now() }) {
  if (!texto) return;
  // evita repetir o mesmo evento em sequência (ex.: navegar duas vezes para a mesma tela)
  const ultimo = eventos[0];
  if (ultimo && ultimo.texto === texto && ultimo.origem === origem && em - ultimo.em < 1500) return;
  const evento = { id: seq++, em, origem, tipo, texto, entidade, relacionado };
  eventos = [evento, ...eventos].slice(0, MAXIMO);
  salvar();
  ouvintes.forEach((fn) => fn(evento));
}

export function limparRegistro() {
  eventos = [];
  salvar();
  ouvintes.forEach((fn) => fn(null));
}

export const obterEventos = () => eventos;

// ouvinte recebe cada evento novo (ou null quando o registro é limpo)
export function assinar(fn) {
  ouvintes.add(fn);
  return () => ouvintes.delete(fn);
}

export function useRegistro() {
  return useSyncExternalStore(assinar, obterEventos);
}
