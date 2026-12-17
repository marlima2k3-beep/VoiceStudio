import { Compass, KeyRound } from 'lucide-react'

export default function SetupNotice() {
  return (
    <div className="flex min-h-full items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-3xl border border-white/10 bg-zinc-900/70 p-8 shadow-2xl shadow-black/50 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-ember-500/15 text-ember-400">
            <Compass className="size-6" />
          </span>
          <div>
            <h1 className="font-display text-xl font-semibold text-zinc-50">Horizonte 3D</h1>
            <p className="text-sm text-zinc-400">Tour turístico interativo</p>
          </div>
        </div>

        <div className="mt-6 flex items-start gap-2 rounded-2xl border border-ember-500/30 bg-ember-500/10 p-4">
          <KeyRound className="mt-0.5 size-4 shrink-0 text-ember-400" />
          <p className="text-sm text-ember-100">
            Falta a chave do Google Maps Platform. Crie uma em{' '}
            <span className="font-mono text-xs">console.cloud.google.com</span> e configure a variável{' '}
            <span className="font-mono text-xs">VITE_GOOGLE_MAPS_API_KEY</span>.
          </p>
        </div>

        <p className="mt-6 font-mono text-[10px] uppercase tracking-widest text-zinc-500">
          APIs necessárias
        </p>
        <ul className="mt-2 space-y-1.5 text-sm text-zinc-300">
          <li>· Maps JavaScript API (mapas 3D fotorrealistas)</li>
          <li>· Places API (New)</li>
          <li>· Routes API</li>
        </ul>

        <p className="mt-6 text-xs text-zinc-500">
          Com a chave configurada, informe um endereço para descobrir atrações, museus, restaurantes
          e hotéis ao redor — ou importe um roteiro em TXT, Markdown, CSV, JSON, GeoJSON, KML ou GPX.
        </p>
      </div>
    </div>
  )
}
