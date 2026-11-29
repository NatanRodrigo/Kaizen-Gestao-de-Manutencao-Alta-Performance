// Marca Kaizen: "K" com degraus subindo (melhoria contínua em pequenos passos).
// O mesmo desenho está em public/kaizen-simbolo.svg (favicon).

export function SimboloKaizen({ className = "h-8 w-8" }) {
  return (
    <svg viewBox="0 0 40 40" className={className} role="img" aria-label="Kaizen">
      <rect width="40" height="40" rx="10" fill="#1D4ED8" />
      <rect x="10" y="9" width="5" height="22" rx="1.2" fill="#FFFFFF" />
      <path d="M17 22.5V18h4.5v-4.5H26V9h5v5.2l-12.6 9.8Z" fill="#FFFFFF" />
      <path d="M20.6 21.2 24.4 18.3 31.5 31h-5.6Z" fill="#FFFFFF" fillOpacity=".72" />
    </svg>
  );
}

export default function LogoKaizen({ mostrarNome = true, subtitulo = "Gestão de Manutenção" }) {
  return (
    <span className="flex items-center gap-2.5">
      <SimboloKaizen className="h-8 w-8 shrink-0" />
      {mostrarNome && (
        <span className="flex flex-col leading-none">
          <span className="text-[17px] font-bold tracking-tight text-slate-900">Kaizen</span>
          {subtitulo && <span className="mt-1 text-[11px] font-medium text-slate-500">{subtitulo}</span>}
        </span>
      )}
    </span>
  );
}
