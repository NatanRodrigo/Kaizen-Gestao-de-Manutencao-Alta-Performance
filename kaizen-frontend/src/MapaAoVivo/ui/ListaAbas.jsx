import { useState } from "react";
import { MAQUINA_POR_ID, nomeAndar } from "../dados/planta";
import { ETAPA_OS, SITUACAO_TECNICO, TIPO_OS, nomeMaquina } from "../formatos";
import { Avatar, Cartao, Selo } from "./Comuns";

const ORDEM_ETAPA = { EXECUCAO: 0, NO_LOCAL: 1, DESLOCAMENTO: 2, ABERTA: 3 };

export default function ListaAbas({ snap, selecao, onSelecionar }) {
  const [aba, setAba] = useState("tecnicos");
  const ativas = snap.ordens
    .filter((o) => o.etapa !== "CONCLUIDA")
    .sort((a, b) => ORDEM_ETAPA[a.etapa] - ORDEM_ETAPA[b.etapa] || a.prioridade - b.prioridade);
  const emManutencao = ativas.filter((o) => o.etapa === "NO_LOCAL" || o.etapa === "EXECUCAO");
  const fila = ativas.filter((o) => o.etapa === "ABERTA" || o.etapa === "DESLOCAMENTO");

  const abas = [
    { id: "tecnicos", rotulo: `Técnicos (${snap.tecnicos.length})` },
    { id: "maquinas", rotulo: `Máquinas (${emManutencao.length})` },
    { id: "fila", rotulo: `Fila de OS (${fila.length})` },
  ];

  const item = (ativo) =>
    `flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition ${ativo ? "bg-marca-50" : "hover:bg-slate-50"}`;

  return (
    <Cartao className="absolute bottom-4 right-4 z-20 flex h-[262px] w-[350px] flex-col p-2">
      <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
        {abas.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => setAba(a.id)}
            className={`flex-1 rounded-lg px-2 py-1.5 text-[12px] font-semibold ${
              aba === a.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {a.rotulo}
          </button>
        ))}
      </div>

      <div className="mt-1.5 flex-1 space-y-0.5 overflow-auto pr-1">
        {aba === "tecnicos" &&
          snap.tecnicos.map((t) => {
            const s = SITUACAO_TECNICO[t.situacao];
            return (
              <button
                key={t.id}
                type="button"
                className={item(selecao?.tipo === "tecnico" && selecao.id === t.id)}
                onClick={() => onSelecionar({ tipo: "tecnico", id: t.id }, { voar: true })}
              >
                <Avatar nome={t.nome} cor={t.cor} tamanho="h-8 w-8 text-[11px]" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-slate-800">{t.nome}</span>
                  <span className="block truncate text-[11px] text-slate-500">
                    {t.cargo} · {t.emEscada ? "escada" : nomeAndar(t.andarAtual)} · {Math.round(t.bateria)}%
                  </span>
                </span>
                <Selo classe={s.classe}>{s.rotulo}</Selo>
              </button>
            );
          })}

        {aba === "maquinas" &&
          (emManutencao.length ? (
            emManutencao.map((o) => {
              const m = MAQUINA_POR_ID[o.maquinaId];
              return (
                <button
                  key={o.id}
                  type="button"
                  className={item(selecao?.tipo === "maquina" && selecao.id === m.id)}
                  onClick={() => onSelecionar({ tipo: "maquina", id: m.id }, { voar: true })}
                >
                  <span className="h-8 w-1.5 shrink-0 rounded-full" style={{ background: TIPO_OS[o.tipo].cor }} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-slate-800">{nomeMaquina(m)}</span>
                    <span className="block truncate text-[11px] text-slate-500">
                      {m.tag} · {TIPO_OS[o.tipo].rotulo} · {nomeAndar(m.andar)}
                    </span>
                  </span>
                  <Selo classe={ETAPA_OS[o.etapa].classe}>{ETAPA_OS[o.etapa].rotulo}</Selo>
                </button>
              );
            })
          ) : (
            <p className="p-4 text-center text-sm text-slate-500">Nenhuma máquina em manutenção agora.</p>
          ))}

        {aba === "fila" &&
          (fila.length ? (
            fila.map((o) => {
              const m = MAQUINA_POR_ID[o.maquinaId];
              return (
                <button
                  key={o.id}
                  type="button"
                  className={item(selecao?.tipo === "maquina" && selecao.id === m.id)}
                  onClick={() => onSelecionar({ tipo: "maquina", id: m.id }, { voar: true })}
                >
                  <span className="h-8 w-1.5 shrink-0 rounded-full" style={{ background: TIPO_OS[o.tipo].cor }} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-slate-800">
                      #{o.numero} · {m.tag}
                    </span>
                    <span className="block truncate text-[11px] text-slate-500">{o.descricao}</span>
                  </span>
                  <Selo classe={ETAPA_OS[o.etapa].classe}>{o.etapa === "ABERTA" ? "Aguardando" : "A caminho"}</Selo>
                </button>
              );
            })
          ) : (
            <p className="p-4 text-center text-sm text-slate-500">Fila vazia.</p>
          ))}
      </div>
    </Cartao>
  );
}
