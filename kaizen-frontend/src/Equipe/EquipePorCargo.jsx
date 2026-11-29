import { EnvelopeIcon, MagnifyingGlassIcon, UserPlusIcon } from "@heroicons/react/24/outline";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { API_URL } from "../api";

const iniciais = (nome = "") =>
  nome
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");

const horas = (minutos) => {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return h ? `${h} h ${m} min` : `${m} min`;
};

// Lista da equipe filtrada por cargo, com o desempenho vindo do placar do backend.
// filtro: expressão regular aplicada ao cargo (ex.: /mec/i pega "Mecânico" e "Mecânica")
export default function EquipePorCargo({ titulo, descricao, filtro, modo = "cards" }) {
  const [usuarios, setUsuarios] = useState([]);
  const [placar, setPlacar] = useState([]);
  const [estado, setEstado] = useState("carregando");
  const [busca, setBusca] = useState("");

  useEffect(() => {
    let ativo = true;
    Promise.all([
      fetch(`${API_URL}/api/usuarios`).then((r) => (r.ok ? r.json() : Promise.reject(r.status))),
      fetch(`${API_URL}/api/usuarios/placar`).then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([lista, ranking]) => {
        if (!ativo) return;
        setUsuarios(lista);
        setPlacar(ranking);
        setEstado("ok");
      })
      .catch(() => ativo && setEstado("erro"));
    return () => {
      ativo = false;
    };
  }, []);

  const equipe = useMemo(() => {
    const porId = new Map(placar.map((p) => [p.id, p]));
    const q = busca.trim().toLowerCase();
    return usuarios
      .filter((u) => filtro.test(u.cargo ?? ""))
      .filter((u) => !q || `${u.nomeCompleto} ${u.nomeLogin} ${u.cargo}`.toLowerCase().includes(q))
      .map((u) => ({
        ...u,
        concluidas: porId.get(u.id)?.tarefasConcluidas ?? 0,
        minutos: porId.get(u.id)?.minutosTrabalhadosTotal ?? 0,
      }))
      .sort((a, b) => b.concluidas - a.concluidas || a.nomeCompleto.localeCompare(b.nomeCompleto));
  }, [usuarios, placar, busca, filtro]);

  const totalConcluidas = equipe.reduce((s, u) => s + u.concluidas, 0);
  const totalMinutos = equipe.reduce((s, u) => s + u.minutos, 0);

  return (
    <div className="mx-auto w-full max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{titulo}</h1>
          <p className="mt-1 text-sm text-slate-500">{descricao}</p>
        </div>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2">
            <MagnifyingGlassIcon className="h-4 w-4 text-slate-400" />
            <input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por nome"
              className="w-48 bg-transparent text-sm outline-none placeholder:text-slate-400"
            />
          </label>
          <Link
            to="/cadastrouser"
            className="flex items-center gap-2 rounded-lg bg-marca-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-marca-700"
          >
            <UserPlusIcon className="h-4 w-4" />
            Cadastrar
          </Link>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          ["Pessoas", equipe.length],
          ["OS concluídas", totalConcluidas],
          ["Tempo em execução", horas(totalMinutos)],
        ].map(([rotulo, valor]) => (
          <div key={rotulo} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-sm text-slate-500">{rotulo}</div>
            <div className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">{valor}</div>
          </div>
        ))}
      </div>

      {estado === "carregando" && <p className="mt-8 text-sm text-slate-500">Carregando equipe...</p>}
      {estado === "erro" && (
        <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Não foi possível falar com o servidor ({API_URL}). Verifique se o backend está rodando.
        </div>
      )}
      {estado === "ok" && equipe.length === 0 && (
        <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          Ninguém cadastrado com esse cargo ainda.
        </div>
      )}

      {estado === "ok" && equipe.length > 0 && modo === "cards" && (
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {equipe.map((u) => (
            <div key={u.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-3">
                {u.fotoUrl ? (
                  <img src={`${API_URL}/uploads/${u.fotoUrl}`} alt="" className="h-11 w-11 rounded-full object-cover" />
                ) : (
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-marca-50 text-sm font-semibold text-marca-700">
                    {iniciais(u.nomeCompleto)}
                  </span>
                )}
                <div className="min-w-0">
                  <div className="truncate font-semibold text-slate-900">{u.nomeCompleto}</div>
                  <div className="truncate text-sm text-slate-500">{u.cargo}</div>
                </div>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-sm">
                <div>
                  <dt className="text-slate-500">OS concluídas</dt>
                  <dd className="font-semibold text-slate-900">{u.concluidas}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Em execução</dt>
                  <dd className="font-semibold text-slate-900">{horas(u.minutos)}</dd>
                </div>
              </dl>
              <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                <EnvelopeIcon className="h-4 w-4" />
                <span className="truncate">{u.emailEmpresarial || "sem e-mail"}</span>
                {u.gestor && <span className="ml-auto shrink-0">Gestor: {u.gestor}</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {estado === "ok" && equipe.length > 0 && modo === "ranking" && (
        <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">#</th>
                <th className="px-5 py-3 font-semibold">Nome</th>
                <th className="px-5 py-3 font-semibold">Cargo</th>
                <th className="px-5 py-3 text-right font-semibold">OS concluídas</th>
                <th className="px-5 py-3 text-right font-semibold">Tempo em execução</th>
                <th className="px-5 py-3 text-right font-semibold">Média por OS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {equipe.map((u, i) => (
                <tr key={u.id}>
                  <td className="px-5 py-3 font-semibold text-slate-400">{i + 1}</td>
                  <td className="px-5 py-3 font-medium text-slate-900">{u.nomeCompleto}</td>
                  <td className="px-5 py-3 text-slate-500">{u.cargo}</td>
                  <td className="px-5 py-3 text-right tabular-nums">{u.concluidas}</td>
                  <td className="px-5 py-3 text-right tabular-nums">{horas(u.minutos)}</td>
                  <td className="px-5 py-3 text-right tabular-nums">
                    {u.concluidas ? horas(Math.round(u.minutos / u.concluidas)) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
