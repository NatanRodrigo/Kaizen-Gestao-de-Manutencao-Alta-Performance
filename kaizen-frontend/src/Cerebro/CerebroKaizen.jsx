import { ArrowsPointingInIcon, CpuChipIcon, TrashIcon } from "@heroicons/react/24/outline";
import { useEffect, useMemo, useRef, useState } from "react";
import { API_URL } from "../api";
import { TAMANHO_CHIP, criarGrafo } from "./grafo";
import { ORIGENS, assinar, limparRegistro, obterEventos, registrar, useRegistro } from "./registro";

const FUNDO = "#0b1120";

const hora = (ms) => new Date(ms).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

// --------------------------------------------------------------------------
// Desenho do processador central
// --------------------------------------------------------------------------
function desenharChip(ctx, escala, flash, pulsoTempo) {
  const t = TAMANHO_CHIP;
  const meio = t / 2;
  const pinos = 9;
  const passo = t / (pinos + 1);

  ctx.save();
  // halo
  const halo = ctx.createRadialGradient(0, 0, meio * 0.6, 0, 0, meio * 2.6);
  halo.addColorStop(0, `rgba(59,110,245,${0.28 + flash * 0.4})`);
  halo.addColorStop(1, "rgba(59,110,245,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, meio * 2.6, 0, Math.PI * 2);
  ctx.fill();

  // pinos nos 4 lados
  ctx.fillStyle = "#64748b";
  for (let i = 1; i <= pinos; i++) {
    const p = -meio + i * passo - 1.5;
    ctx.fillRect(p, -meio - 9, 3, 9);
    ctx.fillRect(p, meio, 3, 9);
    ctx.fillRect(-meio - 9, p, 9, 3);
    ctx.fillRect(meio, p, 9, 3);
  }

  // corpo
  ctx.shadowColor = "#3b6ef5";
  ctx.shadowBlur = (18 + flash * 40) * escala;
  ctx.fillStyle = "#0f1b3d";
  ctx.strokeStyle = "#3b6ef5";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-meio, -meio, t, t, 10);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  // núcleo (die)
  const die = t * 0.58;
  ctx.fillStyle = flash > 0.05 ? `rgba(29,78,216,${0.55 + flash * 0.45})` : "#172554";
  ctx.beginPath();
  ctx.roundRect(-die / 2, -die / 2, die, die, 6);
  ctx.fill();
  // trilhas internas
  ctx.strokeStyle = "rgba(147,180,253,0.35)";
  ctx.lineWidth = 1;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(-meio + 6, i * 8);
    ctx.lineTo(-die / 2, i * 8);
    ctx.moveTo(die / 2, i * 8);
    ctx.lineTo(meio - 6, i * 8);
    ctx.stroke();
  }
  // texto
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "700 13px Inter, sans-serif";
  ctx.fillText("KAIZEN", 0, -4);
  ctx.fillStyle = "#93b4fd";
  ctx.font = "600 7px Inter, sans-serif";
  ctx.fillText("PROCESSADOR", 0, 9);
  // anel girando (atividade)
  ctx.strokeStyle = `rgba(147,180,253,${0.25 + flash * 0.5})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, meio * 1.45, pulsoTempo, pulsoTempo + Math.PI * 0.6);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, meio * 1.45, pulsoTempo + Math.PI, pulsoTempo + Math.PI * 1.6);
  ctx.stroke();
  ctx.restore();
}

// --------------------------------------------------------------------------
export default function CerebroKaizen() {
  const canvasRef = useRef(null);
  const [grafo] = useState(() => {
    const g = criarGrafo();
    // o que já está no registro monta a rede (sem sinais)
    [...obterEventos()].reverse().forEach((e) => g.aplicarEvento(e, { comSinal: false }));
    return g;
  });
  const camera = useRef({ x: 0, y: 0, zoom: 0.8 });
  const interacao = useRef({ hover: null, arrastando: null, pan: null, movido: false });
  const [selecionado, setSelecionado] = useState(null);
  const [filtro, setFiltro] = useState(null);
  const eventos = useRegistro();
  const tv = new URLSearchParams(window.location.search).get("tv") === "1";

  useEffect(() => {
    if (import.meta.env.DEV) window.__kaizen = { ...(window.__kaizen ?? {}), cerebro: { camera: camera.current, grafo } };
  }, [grafo]);

  // eventos novos viram sinais
  useEffect(() => assinar((e) => e && grafo.aplicarEvento(e)), [grafo]);

  // contador do último minuto (atualiza a cada 2 s)
  const [ultimoMinuto, setUltimoMinuto] = useState(0);
  useEffect(() => {
    const contar = () => setUltimoMinuto(obterEventos().filter((e) => Date.now() - e.em < 60000).length);
    const id = setInterval(contar, 2000);
    return () => clearInterval(id);
  }, []);

  // dados reais do backend entram na rede (equipe e OS)
  useEffect(() => {
    let ativo = true;
    fetch(`${API_URL}/api/usuarios`)
      .then((r) => (r.ok ? r.json() : []))
      .then((lista) => {
        if (!ativo) return;
        for (const u of lista) grafo.adicionarNo(`usuario:${u.nomeCompleto}`, { rotulo: u.nomeCompleto, origem: "equipe", pai: "hub:equipe", raio: 4 });
      })
      .catch(() => {});
    fetch(`${API_URL}/api/ordens-servico`)
      .then((r) => (r.ok ? r.json() : []))
      .then((lista) => {
        if (!ativo) return;
        for (const os of lista.slice(-40)) {
          grafo.adicionarNo(`os:${os.id}`, { rotulo: os.numeroOs, origem: "os", pai: "hub:os", raio: 3.5 });
        }
      })
      .catch(() => {
        if (ativo) registrar({ origem: "sistema", tipo: "aviso", texto: "Cérebro sem conexão com o backend" });
      });
    return () => {
      ativo = false;
    };
  }, [grafo]);

  // laço de animação e desenho
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let raf;
    let anterior = performance.now();
    let tempo = 0;

    const redimensionar = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
    };
    redimensionar();
    const observador = new ResizeObserver(redimensionar);
    observador.observe(canvas);

    const quadro = (agora) => {
      const dt = Math.min(0.05, (agora - anterior) / 1000);
      anterior = agora;
      tempo += dt;
      grafo.passo(dt);

      const dpr = window.devicePixelRatio || 1;
      const w = canvas.width;
      const h = canvas.height;
      const cam = camera.current;
      const hover = interacao.current.hover;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = FUNDO;
      ctx.fillRect(0, 0, w, h);
      // grade de pontos sutil
      ctx.fillStyle = "rgba(148,163,184,0.06)";
      const passoGrade = 28 * dpr;
      for (let gx = (w / 2 + cam.x * cam.zoom * dpr) % passoGrade; gx < w; gx += passoGrade) {
        for (let gy = (h / 2 + cam.y * cam.zoom * dpr) % passoGrade; gy < h; gy += passoGrade) ctx.fillRect(gx, gy, 1.2, 1.2);
      }

      ctx.setTransform(cam.zoom * dpr, 0, 0, cam.zoom * dpr, w / 2 + cam.x * cam.zoom * dpr, h / 2 + cam.y * cam.zoom * dpr);

      // ligações
      const vizinhosHover = new Set();
      for (const { a, b } of grafo.arestas) {
        const na = grafo.nos.get(a);
        const nb = grafo.nos.get(b);
        const destaque = hover && (a === hover || b === hover);
        if (destaque) {
          vizinhosHover.add(a);
          vizinhosHover.add(b);
        }
        const doChip = na.tipo === "chip" || nb.tipo === "chip";
        ctx.strokeStyle = destaque
          ? "rgba(147,180,253,0.85)"
          : doChip
            ? "rgba(59,110,245,0.35)"
            : "rgba(148,163,184,0.16)";
        ctx.lineWidth = (destaque ? 1.6 : doChip ? 1.4 : 0.8) / cam.zoom;
        ctx.beginPath();
        ctx.moveTo(na.x, na.y);
        ctx.lineTo(nb.x, nb.y);
        ctx.stroke();
      }

      // sinais
      for (const p of grafo.pulsos) {
        const i = Math.floor(p.t);
        const f = p.t - i;
        const a = grafo.nos.get(p.caminho[i]);
        const b = grafo.nos.get(p.caminho[i + 1]);
        if (!a || !b) continue;
        const x = a.x + (b.x - a.x) * f;
        const y = a.y + (b.y - a.y) * f;
        ctx.shadowColor = p.cor;
        ctx.shadowBlur = 14;
        ctx.fillStyle = p.cor;
        ctx.beginPath();
        ctx.arc(x, y, 3.2 / Math.sqrt(cam.zoom), 0, Math.PI * 2);
        ctx.fill();
        // rastro
        ctx.shadowBlur = 0;
        ctx.strokeStyle = p.cor;
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = 2 / cam.zoom;
        ctx.beginPath();
        ctx.moveTo(a.x + (b.x - a.x) * Math.max(0, f - 0.35), a.y + (b.y - a.y) * Math.max(0, f - 0.35));
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.shadowBlur = 0;

      // nós
      for (const n of grafo.nos.values()) {
        if (n.tipo === "chip") continue;
        const r = grafo.raioDe(n);
        const apagado = hover && !vizinhosHover.has(n.id) && n.id !== hover;
        ctx.globalAlpha = apagado ? 0.35 : 1;
        if (n.brilho > 0.02) {
          ctx.shadowColor = ORIGENS[n.origem]?.cor ?? "#fff";
          ctx.shadowBlur = 22 * n.brilho;
        }
        ctx.fillStyle = n.tipo === "hub" ? n.cor : n.brilho > 0.02 ? ORIGENS[n.origem]?.cor ?? n.cor : n.cor;
        ctx.beginPath();
        ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        if (n.tipo === "hub") {
          ctx.strokeStyle = "rgba(255,255,255,0.5)";
          ctx.lineWidth = 1.5 / cam.zoom;
          ctx.stroke();
        }
        if (selecionado === n.id) {
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2 / cam.zoom;
          ctx.beginPath();
          ctx.arc(n.x, n.y, r + 4 / cam.zoom, 0, Math.PI * 2);
          ctx.stroke();
        }
        // rótulos: hubs sempre; o resto com zoom, ao passar o mouse ou se estiver ativo
        const mostrar = n.tipo === "hub" || cam.zoom > 1.35 || n.id === hover || vizinhosHover.has(n.id) || n.peso >= 6;
        if (mostrar) {
          ctx.fillStyle = n.tipo === "hub" ? "#e2e8f0" : "rgba(203,213,225,0.85)";
          ctx.font = `${n.tipo === "hub" ? 600 : 400} ${(n.tipo === "hub" ? 12 : 10) / Math.max(0.8, cam.zoom)}px Inter, sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "top";
          ctx.fillText(n.rotulo, n.x, n.y + r + 4 / cam.zoom);
        }
        ctx.globalAlpha = 1;
      }

      desenharChip(ctx, cam.zoom, grafo.flashChip(), tempo * 1.4);
      raf = requestAnimationFrame(quadro);
    };
    raf = requestAnimationFrame(quadro);
    return () => {
      cancelAnimationFrame(raf);
      observador.disconnect();
    };
  }, [grafo, selecionado]);

  // ---------------- interação ----------------
  const paraMundo = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    const cam = camera.current;
    return {
      x: (e.clientX - r.left - r.width / 2) / cam.zoom - cam.x,
      y: (e.clientY - r.top - r.height / 2) / cam.zoom - cam.y,
    };
  };
  const noNoPonto = (p) => {
    let achado = null;
    for (const n of grafo.nos.values()) {
      const r = n.tipo === "chip" ? TAMANHO_CHIP / 2 : grafo.raioDe(n) + 3;
      if (Math.hypot(n.x - p.x, n.y - p.y) <= r) achado = n;
    }
    return achado;
  };

  const aoApertar = (e) => {
    const p = paraMundo(e);
    const no = noNoPonto(p);
    interacao.current.movido = false;
    if (no && no.tipo !== "chip") interacao.current.arrastando = no;
    else interacao.current.pan = { x: e.clientX, y: e.clientY, cx: camera.current.x, cy: camera.current.y };
    canvasRef.current.setPointerCapture(e.pointerId);
  };
  const aoMover = (e) => {
    const it = interacao.current;
    const p = paraMundo(e);
    if (it.arrastando) {
      it.arrastando.x = p.x;
      it.arrastando.y = p.y;
      it.arrastando.fixo = true;
      it.movido = true;
      grafo.reaquecer();
    } else if (it.pan) {
      const cam = camera.current;
      cam.x = it.pan.cx + (e.clientX - it.pan.x) / cam.zoom;
      cam.y = it.pan.cy + (e.clientY - it.pan.y) / cam.zoom;
      it.movido = true;
    } else {
      const no = noNoPonto(p);
      it.hover = no && no.tipo !== "chip" ? no.id : null;
      canvasRef.current.style.cursor = no ? "pointer" : "grab";
    }
  };
  const aoSoltar = (e) => {
    const it = interacao.current;
    if (!it.movido) {
      const no = noNoPonto(paraMundo(e));
      setSelecionado(no ? no.id : null);
    }
    if (it.arrastando) it.arrastando.fixo = false;
    it.arrastando = null;
    it.pan = null;
  };
  const aoRolar = (e) => {
    const cam = camera.current;
    const antes = paraMundo(e);
    cam.zoom = Math.min(4, Math.max(0.3, cam.zoom * Math.exp(-e.deltaY * 0.0012)));
    const depois = paraMundo(e);
    cam.x += depois.x - antes.x;
    cam.y += depois.y - antes.y;
  };
  // roda do mouse sem rolar a página
  useEffect(() => {
    const c = canvasRef.current;
    const bloquear = (e) => e.preventDefault();
    c.addEventListener("wheel", bloquear, { passive: false });
    return () => c.removeEventListener("wheel", bloquear);
  }, []);

  // ---------------- painel ----------------
  const noSelecionado = selecionado ? grafo.nos.get(selecionado) : null;
  const lista = useMemo(() => {
    let l = eventos;
    if (filtro) l = l.filter((e) => e.origem === filtro);
    if (noSelecionado && noSelecionado.tipo !== "hub") {
      const [tipo, ...resto] = noSelecionado.id.split(":");
      const chave = resto.join(":");
      l = l.filter(
        (e) =>
          (e.entidade && e.entidade.tipo === tipo && String(e.entidade.id ?? e.entidade.nome) === chave) ||
          (e.relacionado && e.relacionado.tipo === tipo && String(e.relacionado.id ?? e.relacionado.nome) === chave),
      );
    } else if (noSelecionado?.tipo === "hub") {
      l = l.filter((e) => e.origem === noSelecionado.origem);
    }
    return l.slice(0, 150);
  }, [eventos, filtro, noSelecionado]);

  return (
    <div className="relative flex h-full w-full overflow-hidden" style={{ background: FUNDO }}>
      <canvas
        ref={canvasRef}
        className="h-full min-w-0 flex-1 cursor-grab touch-none"
        onPointerDown={aoApertar}
        onPointerMove={aoMover}
        onPointerUp={aoSoltar}
        onPointerLeave={() => (interacao.current.hover = null)}
        onWheel={aoRolar}
      />

      {/* título e legenda */}
      <div className={`pointer-events-none absolute left-5 top-5 ${tv ? "hidden" : ""}`}>
        <div className="flex items-center gap-2 text-white">
          <CpuChipIcon className="h-5 w-5 text-marca-400" />
          <h1 className="text-lg font-semibold tracking-tight">Cérebro Kaizen</h1>
        </div>
        <p className="mt-1 max-w-sm text-xs text-slate-400">
          Cada ação do sistema vira um sinal que viaja pela rede até o processador. Arraste para mover, use a roda para
          aproximar e clique num ponto para ver o histórico dele.
        </p>
        <div className="pointer-events-auto mt-3 flex max-w-md flex-wrap gap-1.5">
          {Object.entries(ORIGENS).map(([id, o]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFiltro((f) => (f === id ? null : id))}
              className={`flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] transition ${
                filtro === id ? "border-white/60 bg-white/10 text-white" : "border-white/10 text-slate-300 hover:border-white/30"
              }`}
            >
              <span className="h-2 w-2 rounded-full" style={{ background: o.cor }} />
              {o.rotulo}
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={() => (camera.current = { x: 0, y: 0, zoom: 0.8 })}
        className={`absolute bottom-5 left-5 items-center gap-1.5 ${tv ? "hidden" : "flex"} rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/10`}
      >
        <ArrowsPointingInIcon className="h-4 w-4" />
        Centralizar
      </button>

      {/* registro */}
      <aside className={`h-full w-[360px] shrink-0 flex-col border-l border-white/10 bg-[#0e1628] ${tv ? "hidden" : "flex"}`}>
        <div className="border-b border-white/10 p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Registro neural</h2>
            <button
              type="button"
              onClick={() => {
                if (window.confirm("Apagar todo o registro do cérebro? Isso não pode ser desfeito.")) limparRegistro();
              }}
              className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-slate-400 hover:bg-white/5 hover:text-slate-200"
              title="Apagar o registro salvo neste navegador"
            >
              <TrashIcon className="h-3.5 w-3.5" />
              Limpar
            </button>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[
              ["Eventos", eventos.length],
              ["Último minuto", ultimoMinuto],
              ["Pontos na rede", grafo.nos.size],
            ].map(([r, v]) => (
              <div key={r} className="rounded-lg bg-white/5 px-2 py-2">
                <div className="text-lg font-semibold tabular-nums text-white">{v}</div>
                <div className="text-[10px] text-slate-400">{r}</div>
              </div>
            ))}
          </div>
          {noSelecionado && (
            <div className="mt-3 flex items-center justify-between rounded-lg border border-white/10 px-3 py-2">
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wide text-slate-500">Selecionado</div>
                <div className="truncate text-sm font-medium text-white">{noSelecionado.rotulo}</div>
              </div>
              <button type="button" onClick={() => setSelecionado(null)} className="text-[11px] text-slate-400 hover:text-white">
                Ver tudo
              </button>
            </div>
          )}
        </div>
        <ol className="flex-1 space-y-0.5 overflow-auto p-2">
          {lista.length === 0 && <li className="p-4 text-center text-xs text-slate-500">Nenhum evento registrado.</li>}
          {lista.map((e) => (
            <li key={e.id} className="flex gap-2.5 rounded-md px-2 py-1.5 hover:bg-white/5">
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: ORIGENS[e.origem]?.cor ?? "#94a3b8" }} />
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] leading-snug text-slate-200">{e.texto}</p>
                <p className="mt-0.5 text-[10.5px] text-slate-500">
                  {hora(e.em)} · {ORIGENS[e.origem]?.rotulo ?? e.origem}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </aside>
    </div>
  );
}
