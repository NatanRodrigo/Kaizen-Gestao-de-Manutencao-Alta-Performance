import { SignalIcon, ViewfinderCircleIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { ZONA_POR_ID, nomeAndar } from "../dados/planta";
import {
  CRITICIDADE,
  ETAPA_OS,
  SITUACAO_TECNICO,
  TIPO_OS,
  duracao,
  haQuantoTempo,
  nomeMaquina,
} from "../formatos";
import { Avatar, Cartao, Linha, Selo } from "./Comuns";

function Bateria({ valor }) {
  const v = Math.round(valor);
  const cor = v < 20 ? "bg-red-500" : v < 40 ? "bg-amber-500" : "bg-green-500";
  return (
    <div className="flex items-center gap-2.5 py-2 text-[13px]">
      <span className="flex items-center gap-1 text-slate-500">
        <span className="relative h-3 w-5 rounded-[3px] border-2 border-current">
          <span className={`absolute inset-y-0 left-0 ${cor}`} style={{ width: `${v}%` }} />
        </span>
        Bateria
      </span>
      <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
        <span className={`block h-full rounded-full ${cor} transition-all`} style={{ width: `${v}%` }} />
      </span>
      <span className="w-9 text-right font-semibold tabular-nums text-slate-800">{v}%</span>
    </div>
  );
}

function Cabecalho({ sobretitulo, titulo, avatar, onFechar, acoes }) {
  return (
    <div className="flex items-start gap-3">
      {avatar}
      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-bold uppercase tracking-wide text-marca-600">{sobretitulo}</div>
        <div className="text-[17px] font-bold leading-tight text-slate-900">{titulo}</div>
      </div>
      {acoes}
      <button
        type="button"
        onClick={onFechar}
        className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50"
        aria-label="Fechar"
      >
        <XMarkIcon className="h-4 w-4" />
      </button>
    </div>
  );
}

function PainelTecnico({ tecnico, os, maquina, relogio, seguindo, onSeguir, onFechar }) {
  const situacao = SITUACAO_TECNICO[tecnico.situacao];
  const zonaAtual = tecnico.emEscada ? "Escada" : tecnico.zonaId ? ZONA_POR_ID[tecnico.zonaId]?.nome : "Corredor";
  const local = maquina ? `${situacao.rotulo} · ${maquina.tag}` : situacao.rotulo;

  return (
    <>
      <Cabecalho
        sobretitulo={`${tecnico.cargo} · ${zonaAtual}`}
        titulo={tecnico.nome}
        avatar={<Avatar nome={tecnico.nome} cor={tecnico.cor} tamanho="h-12 w-12 text-sm" />}
        onFechar={onFechar}
        acoes={
          <button
            type="button"
            onClick={onSeguir}
            title="Câmera acompanha o técnico"
            className={`flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold ${
              seguindo ? "border-marca-600 bg-marca-600 text-white" : "border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            <ViewfinderCircleIcon className="h-4 w-4" />
            Seguir
          </button>
        }
      />
      <div className="mt-3">
        <Selo classe={situacao.classe} ponto={situacao.cor}>
          {local}
        </Selo>
      </div>
      <div className="mt-2">
        <Bateria valor={tecnico.bateria} />
      </div>
      <Linha rotulo="Andar">{tecnico.emEscada ? "Na escada" : nomeAndar(tecnico.andarAtual)}</Linha>
      <Linha rotulo="Ordem de serviço">{os ? `#${os.numero}` : "—"}</Linha>
      <Linha rotulo="Tipo">
        {os ? <span style={{ color: TIPO_OS[os.tipo].cor }}>{TIPO_OS[os.tipo].rotulo}</span> : "—"}
      </Linha>
      <Linha rotulo="Máquina">{maquina ? `${nomeMaquina(maquina)}` : "—"}</Linha>
      <Linha rotulo="Tempo no local">{tecnico.chegadaEm ? duracao(relogio - tecnico.chegadaEm) : "—"}</Linha>
      <Linha rotulo="Rastreador">
        <span className="inline-flex items-center gap-1">
          {tecnico.pulseira}
          <span className="font-normal text-slate-400">· UWB</span>
        </span>
      </Linha>
      <Linha rotulo="Último sinal">
        <span className="inline-flex items-center gap-1 text-green-600">
          <SignalIcon className="h-4 w-4" />
          {haQuantoTempo(relogio - tecnico.ultimoSinal)}
        </span>
      </Linha>
    </>
  );
}

function PainelMaquina({ maquina, os, tecnico, concluidasHoje, onFechar, onSelecionar }) {
  const crit = CRITICIDADE[maquina.criticidade] ?? CRITICIDADE.C;
  const zona = ZONA_POR_ID[maquina.zonaId];
  return (
    <>
      <Cabecalho
        sobretitulo={`${nomeAndar(maquina.andar)} · ${zona?.nome ?? maquina.setor}`}
        titulo={`${nomeMaquina(maquina)}`}
        avatar={
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-marca-600 text-xs font-bold text-white">
            {maquina.tag.slice(0, 6)}
          </span>
        }
        onFechar={onFechar}
      />
      <div className="mt-3 flex flex-wrap gap-1.5">
        <Selo classe={crit.classe}>{crit.rotulo}</Selo>
        {os ? (
          <Selo classe={TIPO_OS[os.tipo].classe} ponto={TIPO_OS[os.tipo].cor}>
            {TIPO_OS[os.tipo].rotulo} · {ETAPA_OS[os.etapa].rotulo}
          </Selo>
        ) : (
          <Selo classe="bg-green-100 text-green-700" ponto="#16a34a">
            Operando
          </Selo>
        )}
      </div>
      <div className="mt-2">
        <Linha rotulo="TAG">{maquina.tag}</Linha>
        <Linha rotulo="Local de instalação">
          <span className="font-mono text-[12px]">{maquina.localInstalacao || "—"}</span>
        </Linha>
        <Linha rotulo="Planos">{(maquina.planos ?? []).map((p) => p.plano).join(" · ") || "—"}</Linha>
        <Linha rotulo="OS ativa">{os ? `#${os.numero}` : "—"}</Linha>
        {os && <Linha rotulo="Problema">{os.descricao}</Linha>}
        <Linha rotulo="Técnico">
          {tecnico ? (
            <button
              type="button"
              className="text-marca-600 hover:underline"
              onClick={() => onSelecionar({ tipo: "tecnico", id: tecnico.id }, { voar: true })}
            >
              {tecnico.nome}
            </button>
          ) : os ? (
            "Aguardando técnico"
          ) : (
            "—"
          )}
        </Linha>
        <Linha rotulo="OS concluídas hoje">{concluidasHoje}</Linha>
      </div>
    </>
  );
}

export default function PainelDetalhes(props) {
  const { selecao } = props;
  if (!selecao) return null;
  return (
    <Cartao className="absolute right-4 top-[80px] z-20 max-h-[calc(100%-80px-290px)] w-[330px] overflow-auto p-4">
      {selecao.tipo === "tecnico" ? <PainelTecnico {...props} /> : <PainelMaquina {...props} />}
    </Cartao>
  );
}
