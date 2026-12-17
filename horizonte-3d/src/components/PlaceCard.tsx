import { ChevronLeft, ChevronRight, MapPin, Navigation, Star, X } from 'lucide-react'
import { categoryLabel } from '@/lib/places'
import type { PlaceResult } from '@/lib/types'

type Props = {
  place: PlaceResult
  position?: { index: number; total: number }
  onClose: () => void
  onPrev?: () => void
  onNext?: () => void
}

export default function PlaceCard({ place, position, onClose, onPrev, onNext }: Props) {
  return (
    <section
      aria-label={`Detalhes de ${place.name}`}
      className="pointer-events-auto w-full overflow-hidden rounded-3xl border border-white/10 bg-zinc-900/90 shadow-2xl shadow-black/60 backdrop-blur-xl"
    >
      {place.photoUrl ? (
        <div className="relative h-28 w-full">
          <img src={place.photoUrl} alt="" className="size-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 via-zinc-900/30 to-transparent" />
        </div>
      ) : null}

      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-widest text-ember-400">
              {categoryLabel(place.category)}
              {position ? ` · ${position.index + 1}/${position.total}` : ''}
            </p>
            <h2 className="truncate font-display text-lg font-semibold text-zinc-50" title={place.name}>
              {place.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar detalhes"
            className="rounded-full p-1.5 text-zinc-500 transition hover:bg-white/10 hover:text-zinc-200"
          >
            <X className="size-4" />
          </button>
        </div>

        {place.address ? (
          <p className="flex items-start gap-1.5 text-sm text-zinc-400">
            <MapPin className="mt-0.5 size-3.5 shrink-0 text-ember-400" />
            <span className="line-clamp-2">{place.address}</span>
          </p>
        ) : null}

        <div className="flex items-center gap-3 text-xs text-zinc-400">
          {typeof place.rating === 'number' ? (
            <span className="flex items-center gap-1">
              <Star className="size-3.5 fill-ember-400 text-ember-400" />
              {place.rating.toFixed(1)}
              {place.reviews ? <span className="text-zinc-600">({place.reviews})</span> : null}
            </span>
          ) : null}
          <span className="font-mono text-[10px] tracking-wide text-zinc-600">
            {place.location.lat.toFixed(5)}, {place.location.lng.toFixed(5)}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {position && position.total > 1 ? (
            <>
              <button
                type="button"
                onClick={onPrev}
                className="inline-flex items-center gap-1 rounded-xl border border-white/10 px-2.5 py-1.5 text-xs text-zinc-300 transition hover:border-white/25 hover:text-white"
              >
                <ChevronLeft className="size-3.5" /> anterior
              </button>
              <button
                type="button"
                onClick={onNext}
                className="inline-flex items-center gap-1 rounded-xl border border-white/10 px-2.5 py-1.5 text-xs text-zinc-300 transition hover:border-white/25 hover:text-white"
              >
                próxima <ChevronRight className="size-3.5" />
              </button>
            </>
          ) : null}
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${place.location.lat},${place.location.lng}`}
            target="_blank"
            rel="noreferrer"
            className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-ember-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-ember-400"
          >
            <Navigation className="size-3.5" /> Rota
          </a>
        </div>
      </div>
    </section>
  )
}
