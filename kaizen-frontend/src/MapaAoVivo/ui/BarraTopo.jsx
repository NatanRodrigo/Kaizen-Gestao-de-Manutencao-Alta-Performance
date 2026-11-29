import {
  BellIcon,
  BuildingOffice2Icon,
  ChevronDownIcon,
  MagnifyingGlassIcon,
  PauseIcon,
  PlayIcon,
} from "@heroicons/react/24/outline";
import { useMemo, useState } from "react";
import { MAQUINAS, PLANTA, nomeAndar } from "../dados/planta";
import { TIPO_OS, hora, horaComSegundos, nomeMaquina } from "../formatos";
import { Avatar, Cartao } from "./Comuns";

const VELOCIDADES = [1, 2, 5, 10];

const COR_EVENTO = {
  geofence: "bg-sky-500",
  despacho: "bg-indigo-500",
  alerta: "bg-red-500",
  conclusao: "bg-green-500",
  os: "bg-marca-500",
  bateria: "bg-amber-500",
};

const normalizar = (s) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

function Busca({ snap, onSelecionar }) {
  const [texto, setTexto] = useState("");
  const [aberta, setAberta] = useState(false);

  const resultados = useMemo(() => {
    const q = normalizar(texto.trim());
    if (!q) return [];
    const tecnicos = snap.tecnicos
      .filter((t) => normalizar(`${t.nome} ${t.cargo} ${t.pulseira}`).includes(q))
      .map((t) => ({ chave: `t${t.id}`, tipo: "tecnico", id: t.id, titulo: t.nome, sub: `${t.cargo} · ${t.pulseira}`, cor: t.cor }));
    const maquinas = MAQUINAS.filter((m) => normalizar(`${m.nome} ${m.tag} ${m.setor}`).includes(q)).map((m) => ({
      chave: `m${m.id}`,
      tipo: "maquina",
      id: m.id,
      titulo: `${nomeMaquina(m)} ${m.tag}`,
      sub: `${m.setor} · ${nomeAndar(m.andar)}`,
    }));
    const ordens = snap.ordens
      .filter((o) => o.etapa !== "CONCLUIDA" && normalizar(o.numero).includes(q))
      .map((o) => ({ chave: `o${o.id}`, tipo: "maquina", id: o.maquinaId, titulo: o.numero, sub: TIPO_OS[o.tipo].rotulo }));
    return [...tecnicos, ...ordens, ...maquinas].slice(0, 8);
  }, [texto, snap.tecnicos, snap.ordens]);

  return (
    <div className="relative w-[340px] max-w-[40vw]">
      <Cartao className="flex items-center gap-2 px-3.5 py-2.5">
        <MagnifyingGlassIcon className="h-5 w-5 text-slate-400" />
        <input
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setAberta(true);
          }}
          onFocus={() => setAberta(true)}
          onBlur={() => setTimeout(() => setAberta(false), 150)}
          placeholder="Buscar técnicos, máquinas, OS..."
          className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
        />
      </Cartao>
      {aberta && resultados.length > 0 && (
        <Cartao className="absolute left-0 right-0 top-full z-50 mt-2 max-h-80 overflow-auto p-1.5">
          {resultados.map((r) => (
            <button
              key={r.chave}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onSelecionar({ tipo: r.tipo, id: r.id }, { voar: true });
                setTexto("");
                setAberta(false);
              }}
              className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left hover:bg-marca-50"
            >
              {r.tipo === "tecnico" ? (
                <Avatar nome={r.titulo} cor={r.cor} tamanho="h-7 w-7 text-[10px]" />
              ) : (
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-marca-100 text-[10px] font-bold text-marca-700">
                  EQ
                </span>
              )}
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-slate-800">{r.titulo}</span>
                <span className="block truncate text-xs text-slate-500">{r.sub}</span>
              </span>
            </button>
          ))}
        </Cartao>
      )}
    </div>
  );
}

function Notificacoes({ eventos, onSelecionar }) {
  const [aberta, setAberta] = useState(false);
  const [vistoAte, setVistoAte] = useState(0);
  const naoLidos = eventos.filter((e) => e.id > vistoAte).length;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          setAberta((v) => !v);
          setVistoAte(eventos[0]?.id ?? 0);
        }}
        className="relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100"
        aria-label="Notificações"
      >
        <BellIcon className="h-5 w-5" />
        {naoLidos > 0 && (
          <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {naoLidos > 9 ? "9+" : naoLidos}
          </span>
        )}
      </button>
      {aberta && (
        <Cartao className="absolute right-0 top-full z-50 mt-2 w-[360px] p-2">
          <div className="px-2 pb-2 pt-1 text-xs font-bold uppercase tracking-wide text-slate-500">Eventos das pulseiras</div>
          <div className="max-h-96 space-y-0.5 overflow-auto">
            {eventos.map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => {
                  if (e.tecnicoId) onSelecionar({ tipo: "tecnico", id: e.tecnicoId }, { voar: true });
                  setAberta(false);
                }}
                className="flex w-full items-start gap-2.5 rounded-lg px-2 py-1.5 text-left hover:bg-slate-50"
              >
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${COR_EVENTO[e.tipo] ?? "bg-slate-400"}`} />
                <span className="flex-1 text-[13px] leading-snug text-slate-700">{e.texto}</span>
                <span className="shrink-0 text-[11px] tabular-nums text-slate-400">{hora(e.em)}</span>
              </button>
            ))}
          </div>
        </Cartao>
      )}
    </div>
  );
}

export default function BarraTopo({ snap, onSelecionar, onVelocidade, onPausa }) {
  return (
    <div className="pointer-events-none absolute left-4 right-4 top-4 z-30 flex items-start justify-between gap-3">
      <Busca snap={snap} onSelecionar={onSelecionar} />

      <div className="flex items-center gap-2">
        <Cartao className="hidden items-center gap-2 px-3 py-2 lg:flex">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-marca-600 text-white">
            <BuildingOffice2Icon className="h-4 w-4" />
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-semibold text-slate-800">{PLANTA.nome}</span>
            <span className="block text-[11px] text-slate-500">{PLANTA.descricao}</span>
          </span>
          <ChevronDownIcon className="h-4 w-4 text-slate-400" />
        </Cartao>

        <Cartao className="flex items-center gap-1 p-1">
          <button
            type="button"
            onClick={onPausa}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label={snap.pausado ? "Continuar simulação" : "Pausar simulação"}
            title={snap.pausado ? "Continuar" : "Pausar"}
          >
            {snap.pausado ? <PlayIcon className="h-4 w-4" /> : <PauseIcon className="h-4 w-4" />}
          </button>
          {VELOCIDADES.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => onVelocidade(v)}
              className={`h-8 rounded-lg px-2 text-xs font-bold tabular-nums ${
                snap.velocidade === v ? "bg-marca-600 text-white" : "text-slate-500 hover:bg-slate-100"
              }`}
              title="Velocidade da simulação"
            >
              {v}x
            </button>
          ))}
        </Cartao>

        <Cartao className="flex items-center gap-2 px-3 py-2">
          <span className="relative flex h-2.5 w-2.5">
            {!snap.pausado && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />}
            <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${snap.pausado ? "bg-slate-400" : "bg-green-500"}`} />
          </span>
          <span className="text-sm font-semibold text-slate-700">{snap.pausado ? "Pausado" : "Ao vivo"}</span>
          <span className="text-sm tabular-nums text-slate-500">{horaComSegundos(snap.relogio)}</span>
          <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-700" title="Posições geradas por pulseiras virtuais">
            Simulado
          </span>
        </Cartao>

        <Cartao className="p-0.5">
          <Notificacoes eventos={snap.eventos} onSelecionar={onSelecionar} />
        </Cartao>
      </div>
    </div>
  );
}
