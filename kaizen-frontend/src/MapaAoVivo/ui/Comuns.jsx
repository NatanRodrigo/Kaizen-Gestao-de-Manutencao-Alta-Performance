import { iniciais } from "../dados/tecnicos";

export function Avatar({ nome, cor, tamanho = "h-9 w-9 text-xs" }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white shadow-sm ring-2 ring-white ${tamanho}`}
      style={{ background: cor }}
    >
      {iniciais(nome)}
    </span>
  );
}

export function Selo({ classe, children, ponto }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${classe}`}>
      {ponto && <span className="h-1.5 w-1.5 rounded-full" style={{ background: ponto }} />}
      {children}
    </span>
  );
}

export function Cartao({ className = "", children }) {
  return (
    <div className={`pointer-events-auto rounded-2xl border border-white/70 bg-white/90 shadow-[0_8px_30px_rgba(30,58,138,0.10)] backdrop-blur ${className}`}>
      {children}
    </div>
  );
}

export function Linha({ rotulo, children }) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-slate-100 py-2 text-[13px]">
      <span className="text-slate-500">{rotulo}</span>
      <span className="text-right font-semibold text-slate-800">{children}</span>
    </div>
  );
}
