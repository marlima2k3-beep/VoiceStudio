import { useRef, useState } from 'react'
import { FileUp, Loader2, MapPin, Trash2, X } from 'lucide-react'

type Props = {
  stops: { id: string; name: string; address?: string }[]
  activeIndex: number
  onSelect: (index: number) => void
  onRemove: (index: number) => void
  onImport: (file: File) => void
  onClear: () => void
  importing: boolean
  error: string | null
}

const ACCEPT = '.txt,.md,.markdown,.csv,.json,.geojson,.kml,.gpx'

export default function ItineraryPanel({
  stops,
  activeIndex,
  onSelect,
  onRemove,
  onImport,
  onClear,
  importing,
  error,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const takeFile = (file?: File | null) => {
    if (file) onImport(file)
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          takeFile(event.dataTransfer.files?.[0])
        }}
        className={`rounded-2xl border border-dashed px-3 py-4 text-center transition ${
          dragging ? 'border-ember-500/60 bg-ember-500/10' : 'border-white/15 bg-zinc-900/50'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          className="hidden"
          onChange={(event) => {
            takeFile(event.target.files?.[0])
            event.target.value = ''
          }}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={importing}
          className="inline-flex items-center gap-2 rounded-xl bg-ember-500 px-3 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-ember-400 disabled:opacity-60"
        >
          {importing ? <Loader2 className="size-4 animate-spin" /> : <FileUp className="size-4" />}
          {importing ? 'Montando roteiro…' : 'Importar roteiro'}
        </button>
        <p className="mt-2 font-mono text-[10px] uppercase tracking-widest text-zinc-500">
          TXT · MD · CSV · JSON · GeoJSON · KML · GPX
        </p>
        <p className="mt-1 text-xs text-zinc-500">ou arraste o arquivo aqui</p>
      </div>

      {error ? (
        <p className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
          {error}
        </p>
      ) : null}

      <div className="mt-3 flex items-center justify-between px-1">
        <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
          {stops.length === 0 ? 'Nenhuma parada' : `${stops.length} parada${stops.length > 1 ? 's' : ''}`}
        </span>
        {stops.length > 0 ? (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 text-xs text-zinc-500 transition hover:text-rose-400"
          >
            <X className="size-3.5" /> limpar
          </button>
        ) : null}
      </div>

      <ol className="horizonte-scroll mt-2 min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
        {stops.length === 0 ? (
          <li className="rounded-2xl border border-white/10 bg-zinc-900/50 px-3 py-4 text-sm text-zinc-400">
            Importe um arquivo com as paradas do passeio para navegar por elas com ← e →.
          </li>
        ) : (
          stops.map((stop, index) => (
            <li key={stop.id}>
              <div
                className={`flex items-center gap-2 rounded-2xl border px-3 py-2.5 transition ${
                  index === activeIndex
                    ? 'border-ember-500/50 bg-ember-500/10'
                    : 'border-white/10 bg-zinc-900/50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelect(index)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <span
                    className={`flex size-7 shrink-0 items-center justify-center rounded-full font-mono text-xs ${
                      index === activeIndex
                        ? 'bg-ember-500 text-zinc-950'
                        : 'bg-white/5 text-zinc-400'
                    }`}
                  >
                    {index + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm text-zinc-100">{stop.name}</span>
                    {stop.address ? (
                      <span className="block truncate text-xs text-zinc-500">{stop.address}</span>
                    ) : null}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onRemove(index)}
                  aria-label={`Remover ${stop.name}`}
                  className="rounded-full p-1.5 text-zinc-600 transition hover:bg-white/10 hover:text-rose-400"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </li>
          ))
        )}
      </ol>

      {stops.length > 0 ? (
        <p className="mt-2 flex items-center gap-1 px-1 font-mono text-[10px] uppercase tracking-widest text-zinc-600">
          <MapPin className="size-3" /> ← → navegam · Esc fecha
        </p>
      ) : null}
    </div>
  )
}
