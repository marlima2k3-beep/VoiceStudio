import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Loader2, LocateFixed, MapPin, Search, X } from 'lucide-react'
import { autocompleteAddress, newSessionToken, resolvePlace } from '@/lib/places'
import type { AutocompleteItem, PlaceResult } from '@/lib/types'

type Props = {
  onSelect: (place: PlaceResult) => void
  onLocate: () => void
  locating: boolean
}

export default function SearchBar({ onSelect, onLocate, locating }: Props) {
  const [query, setQuery] = useState('')
  const [items, setItems] = useState<AutocompleteItem[]>([])
  const [activeIndex, setActiveIndex] = useState(-1)
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [resolving, setResolving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const sessionRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null)
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const term = query.trim()
    if (term.length < 3) {
      setItems([])
      setOpen(false)
      return
    }

    let cancelled = false
    const timer = window.setTimeout(async () => {
      setLoading(true)
      setError(null)
      try {
        sessionRef.current ??= newSessionToken()
        const suggestions = await autocompleteAddress(term, sessionRef.current)
        if (cancelled) return
        setItems(suggestions)
        setActiveIndex(suggestions.length > 0 ? 0 : -1)
        setOpen(true)
      } catch {
        if (!cancelled) setError('Não foi possível buscar endereços agora.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }, 250)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [query])

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!boxRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [])

  const choose = async (item: AutocompleteItem) => {
    setOpen(false)
    setResolving(true)
    setError(null)
    try {
      const place = await resolvePlace(item.placeId)
      if (!place) {
        setError('Endereço não encontrado.')
        return
      }
      setQuery(place.name || item.primary)
      onSelect(place)
      sessionRef.current = null
    } catch {
      setError('Não foi possível abrir este endereço.')
    } finally {
      setResolving(false)
    }
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (!open && items.length > 0) {
        setOpen(true)
        return
      }
      setActiveIndex((index) => Math.min(index + 1, items.length - 1))
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => Math.max(index - 1, 0))
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      const item = items[activeIndex] ?? items[0]
      if (item) void choose(item)
      return
    }
    if (event.key === 'Escape') {
      setOpen(false)
      setActiveIndex(-1)
    }
  }

  const clear = () => {
    setQuery('')
    setItems([])
    setOpen(false)
    setActiveIndex(-1)
  }

  return (
    <div ref={boxRef} className="relative">
      <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-zinc-900/80 px-3 py-2.5 shadow-lg shadow-black/40 backdrop-blur-xl focus-within:border-ember-500/60">
        <Search className="size-4 shrink-0 text-ember-400" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => items.length > 0 && setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="Buscar endereço ou ponto turístico"
          aria-label="Buscar endereço"
          className="min-w-0 flex-1 bg-transparent text-sm text-zinc-100 outline-none placeholder:text-zinc-500"
        />
        {loading || resolving ? (
          <Loader2 className="size-4 shrink-0 animate-spin text-zinc-500" />
        ) : query ? (
          <button
            type="button"
            onClick={clear}
            aria-label="Limpar busca"
            className="rounded-full p-1 text-zinc-500 transition hover:bg-white/10 hover:text-zinc-200"
          >
            <X className="size-3.5" />
          </button>
        ) : null}
        <button
          type="button"
          onClick={onLocate}
          aria-label="Usar minha localização"
          title="Usar minha localização"
          className="rounded-full p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-ember-400"
        >
          {locating ? <Loader2 className="size-4 animate-spin" /> : <LocateFixed className="size-4" />}
        </button>
      </div>

      {open && items.length > 0 ? (
        <ul
          role="listbox"
          aria-label="Sugestões de endereço"
          className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/95 shadow-2xl shadow-black/60 backdrop-blur-xl"
        >
          {items.map((item, index) => (
            <li key={item.placeId}>
              <button
                type="button"
                role="option"
                aria-selected={index === activeIndex}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => void choose(item)}
                className={`flex w-full items-start gap-2 px-3 py-2.5 text-left transition ${
                  index === activeIndex ? 'bg-ember-500/15' : 'hover:bg-white/5'
                }`}
              >
                <MapPin className="mt-0.5 size-3.5 shrink-0 text-ember-400" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-zinc-100">{item.primary}</span>
                  {item.secondary ? (
                    <span className="block truncate text-xs text-zinc-500">{item.secondary}</span>
                  ) : null}
                </span>
                <ArrowRight className="mt-0.5 size-3.5 shrink-0 text-zinc-600" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {error ? <p className="mt-2 px-1 text-xs text-rose-400">{error}</p> : null}
      <p className="mt-2 px-1 font-mono text-[10px] uppercase tracking-widest text-zinc-600">
        ↑↓ navegar · Enter escolher · Esc fechar
      </p>
    </div>
  )
}
