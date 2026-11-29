// Rótulos, cores e formatação compartilhados entre a cena 3D e os painéis.

export const SITUACAO_TECNICO = {
  DISPONIVEL: { rotulo: "Disponível", cor: "#64748b", classe: "bg-slate-100 text-slate-600" },
  DESLOCAMENTO: { rotulo: "Deslocamento", cor: "#6366f1", classe: "bg-indigo-100 text-indigo-700" },
  NO_LOCAL: { rotulo: "No local", cor: "#0ea5e9", classe: "bg-sky-100 text-sky-700" },
  EXECUCAO: { rotulo: "Em execução", cor: "#16a34a", classe: "bg-green-100 text-green-700" },
  RETORNANDO: { rotulo: "Retornando", cor: "#94a3b8", classe: "bg-slate-100 text-slate-500" },
};

export const TIPO_OS = {
  CORRETIVA: { rotulo: "Corretiva", cor: "#ef4444", classe: "bg-red-100 text-red-700" },
  PREVENTIVA: { rotulo: "Preventiva", cor: "#1D4ED8", classe: "bg-marca-100 text-marca-700" },
  LUBRIFICACAO: { rotulo: "Lubrificação", cor: "#f59e0b", classe: "bg-amber-100 text-amber-700" },
  PREDITIVA: { rotulo: "Preditiva", cor: "#8b5cf6", classe: "bg-violet-100 text-violet-700" },
};

export const ETAPA_OS = {
  ABERTA: { rotulo: "Aberta", curto: "Aberto", classe: "bg-amber-100 text-amber-700" },
  DESLOCAMENTO: { rotulo: "Deslocamento", curto: "Deslocamento", classe: "bg-indigo-100 text-indigo-700" },
  NO_LOCAL: { rotulo: "No local", curto: "No local", classe: "bg-sky-100 text-sky-700" },
  EXECUCAO: { rotulo: "Em execução", curto: "Execução", classe: "bg-green-100 text-green-700" },
  CONCLUIDA: { rotulo: "Concluída", curto: "Concluído", classe: "bg-slate-100 text-slate-600" },
};

export const CRITICIDADE = {
  A: { rotulo: "Crítica A", classe: "bg-red-100 text-red-700" },
  B: { rotulo: "Média B", classe: "bg-amber-100 text-amber-700" },
  C: { rotulo: "Baixa C", classe: "bg-slate-100 text-slate-600" },
};

export const hora = (ms) =>
  new Date(ms).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

export const horaComSegundos = (ms) =>
  new Date(ms).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

export function duracao(ms) {
  const totalMin = Math.max(0, Math.floor(ms / 60000));
  if (totalMin < 60) return `${totalMin} min`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function haQuantoTempo(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 5) return "agora";
  if (s < 60) return `há ${s} s`;
  return `há ${duracao(ms)}`;
}

// "ELEVADOR DE CANECAS" -> "Elevador de Canecas"
export function tituloLegivel(texto = "") {
  return texto
    .toLowerCase()
    .replace(/(^|[\s-])(\p{L})/gu, (_, sep, letra) => sep + letra.toUpperCase())
    .replace(/\s(De|Da|Do|Das|Dos|Para|A|E)\s/g, (m) => m.toLowerCase());
}

export const nomeMaquina = (maquina) => (maquina ? `${tituloLegivel(maquina.nome)}` : "");
