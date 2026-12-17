import { BedDouble, Building2, Landmark, Loader2, Star, UtensilsCrossed } from 'lucide-react'
import { RADIUS_OPTIONS } from '@/lib/config'
import { categoryLabel } from '@/lib/places'
import type { PlaceCategory, PlaceResult } from '@/lib/types'

const CATEGORIES: { value: PlaceCategory; label: string; icon: typeof Landmark }[] = [
  { value: 'tourist_attraction', label: 'Atrações', icon: Landmark },
  { value: 'museum', label: 'Museus', icon: Building2 },
  { value: 'restaurant', label: 'Restaurantes', icon: UtensilsCrossed },
  { value: 'hotel', label: 'Hotéis', icon: BedDouble },
]

type Props = {
  centerLabel: string
  category: PlaceCategory
  onCategoryChange: (category: PlaceCategory) => void
  radius: number
  onRadiusChange: (radius: number) => void
  results: PlaceResult[]
  loading: boolean
  error: string | null
  activeId: string | null
  onSelect: (place: PlaceResult) => void
}

export default function NearbyPanel({
  centerLabel,
  category,
  onCategoryChange,
  radius,
  onRadiusChange,
  results,
  loading,
  error,
  activeId,
  onSelect,
}: Props) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="px-1 pb-3">
        <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">Explorando ao redor de</p>
        <p className="truncate text-sm text-zinc-200" title={centerLabel}>
          {centerLabel}
        </p>
      </div>

      <div className="grid grid-cols-4 gap-1 rounded-2xl border border-white/10 bg-zinc-900/60 p-1">
        {CATEGORIES.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            onClick={() => onCategoryChange(value)}
            aria-pressed={category === value}
            className={`flex flex-col items-center gap-1 rounded-xl px-1 py-2 text-[11px] transition ${
              category === value
                ? 'bg-ember-500/15 text-ember-300'
                : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
            }`}
          >
            <Icon className="size-4" />
            {label}
          </button>
        ))}
      </div>

      <div className="mt-3 flex items-center gap-2">
        <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">Raio</span>
        <div className="flex flex-wrap gap-1">
          {RADIUS_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => onRadiusChange(option.value)}
              aria-pressed={radius === option.value}
              className={`rounded-full border px-2.5 py-1 text-[11px] transition ${
                radius === option.value
                  ? 'border-ember-500/50 bg-ember-500/15 text-ember-300'
                  : 'border-white/10 text-zinc-400 hover:border-white/20 hover:text-zinc-200'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="horizonte-scroll mt-3 min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
        {loading ? (
          <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-zinc-900/50 px-3 py-4 text-sm text-zinc-400">
            <Loader2 className="size-4 animate-spin text-ember-400" />
            Buscando pontos próximos…
          </div>
        ) : error ? (
          <p className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-3 py-3 text-sm text-rose-300">
            {error}
          </p>
        ) : results.length === 0 ? (
          <p className="rounded-2xl border border-white/10 bg-zinc-900/50 px-3 py-4 text-sm text-zinc-400">
            Nenhum ponto encontrado neste raio. Tente um raio maior ou outra categoria.
          </p>
        ) : (
          results.map((place) => (
            <button
              key={place.id}
              type="button"
              onClick={() => onSelect(place)}
              className={`flex w-full items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition ${
                activeId === place.id
                  ? 'border-ember-500/50 bg-ember-500/10'
                  : 'border-white/10 bg-zinc-900/50 hover:border-white/20 hover:bg-zinc-900/80'
              }`}
            >
              {place.photoUrl ? (
                <img
                  src={place.photoUrl}
                  alt=""
                  loading="lazy"
                  className="size-12 shrink-0 rounded-xl object-cover"
                />
              ) : (
                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-white/5 text-ember-400">
                  <Landmark className="size-5" />
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-zinc-100">{place.name}</span>
                <span className="block truncate text-xs text-zinc-500">
                  {categoryLabel(place.category)}
                </span>
                <span className="mt-0.5 flex items-center gap-2 text-xs text-zinc-400">
                  {typeof place.rating === 'number' ? (
                    <span className="flex items-center gap-1">
                      <Star className="size-3 fill-ember-400 text-ember-400" />
                      {place.rating.toFixed(1)}
                    </span>
                  ) : null}
                  {place.reviews ? <span className="text-zinc-600">({place.reviews})</span> : null}
                </span>
              </span>
            </button>
          ))
        )}
      </div>
    </div>
  )
}
