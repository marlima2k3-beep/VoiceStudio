import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { APIProvider } from '@vis.gl/react-google-maps'
import { Compass, Layers } from 'lucide-react'
import ItineraryPanel from '@/components/ItineraryPanel'
import MapCanvas, { type MapMode } from '@/components/MapCanvas'
import NearbyPanel from '@/components/NearbyPanel'
import PlaceCard from '@/components/PlaceCard'
import SearchBar from '@/components/SearchBar'
import SetupNotice from '@/components/SetupNotice'
import { DEFAULT_CENTER, GOOGLE_MAPS_API_KEY, HAS_MAPS_KEY, MAP_LIBRARIES } from '@/lib/config'
import { parseItinerary } from '@/lib/itinerary'
import { findPlaceByName, searchNearby } from '@/lib/places'
import type { LatLng, PlaceCategory, PlaceResult } from '@/lib/types'

type Tab = 'explore' | 'route'

function TourApp() {
  const [mode, setMode] = useState<MapMode>('3d')
  const [tab, setTab] = useState<Tab>('explore')
  const [center, setCenter] = useState<LatLng>(DEFAULT_CENTER)
  const [centerLabel, setCenterLabel] = useState('Av. Paulista, São Paulo')
  const [category, setCategory] = useState<PlaceCategory>('tourist_attraction')
  const [radius, setRadius] = useState(1500)

  const [results, setResults] = useState<PlaceResult[]>([])
  const [loadingResults, setLoadingResults] = useState(false)
  const [resultsError, setResultsError] = useState<string | null>(null)

  const [stops, setStops] = useState<PlaceResult[]>([])
  const [activeStop, setActiveStop] = useState(-1)
  const [selected, setSelected] = useState<PlaceResult | null>(null)

  const [focus, setFocus] = useState<LatLng | null>(DEFAULT_CENTER)
  const [focusToken, setFocusToken] = useState(0)

  const [locating, setLocating] = useState(false)
  const [locateError, setLocateError] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)
  const [importError, setImportError] = useState<string | null>(null)

  const stopsRef = useRef(stops)
  stopsRef.current = stops
  const activeRef = useRef(activeStop)
  activeRef.current = activeStop

  const flyTo = useCallback((point: LatLng) => {
    setFocus(point)
    setFocusToken((token) => token + 1)
  }, [])

  const goToStop = useCallback(
    (index: number) => {
      const list = stopsRef.current
      const stop = list[index]
      if (!stop) return
      setActiveStop(index)
      setSelected(stop)
      flyTo(stop.location)
    },
    [flyTo],
  )

  // Nearby discovery follows the searched address, category and radius.
  useEffect(() => {
    let cancelled = false
    setLoadingResults(true)
    setResultsError(null)

    searchNearby({ center, radius, category })
      .then((places) => {
        if (!cancelled) setResults(places)
      })
      .catch(() => {
        if (cancelled) return
        setResults([])
        setResultsError(
          'Não foi possível carregar os pontos próximos. Confira se a Places API (New) está ativada para esta chave.',
        )
      })
      .finally(() => {
        if (!cancelled) setLoadingResults(false)
      })

    return () => {
      cancelled = true
    }
  }, [center, radius, category])

  // ← / → walk the itinerary, Esc closes the card.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const typing = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA'
      if (typing) return

      if (event.key === 'Escape') {
        setSelected(null)
        return
      }

      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return

      const list = stopsRef.current
      if (list.length === 0) return

      event.preventDefault()
      const step = event.key === 'ArrowRight' ? 1 : -1
      const next = (activeRef.current + step + list.length) % list.length
      goToStop(next)
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [goToStop])

  const handleAddressSelect = (place: PlaceResult) => {
    setCenter(place.location)
    setCenterLabel(place.address ? `${place.name} — ${place.address}` : place.name)
    setTab('explore')
    setSelected(place)
    flyTo(place.location)
  }

  const handlePlaceSelect = (place: PlaceResult) => {
    setSelected(place)
    flyTo(place.location)
  }

  const handleLocate = () => {
    if (!navigator.geolocation) {
      setLocateError('Geolocalização indisponível neste navegador.')
      return
    }
    setLocating(true)
    setLocateError(null)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const point = { lat: position.coords.latitude, lng: position.coords.longitude }
        setCenter(point)
        setCenterLabel('Minha localização')
        flyTo(point)
        setLocating(false)
      },
      () => {
        setLocateError('Não foi possível obter sua localização.')
        setLocating(false)
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  const handleImport = async (file: File) => {
    setImporting(true)
    setImportError(null)
    try {
      const parsed = parseItinerary(file.name, await file.text())
      if (parsed.length === 0) {
        setImportError('Nenhuma parada encontrada neste arquivo.')
        return
      }

      const resolved: PlaceResult[] = []
      for (const [index, stop] of parsed.entries()) {
        if (typeof stop.lat === 'number' && typeof stop.lng === 'number') {
          resolved.push({
            id: `${file.name}-${index}`,
            name: stop.name,
            address: stop.address,
            location: { lat: stop.lat, lng: stop.lng },
          })
          continue
        }

        const found = await findPlaceByName(stop.address ?? stop.name, center)
        if (found) {
          resolved.push({ ...found, id: `${file.name}-${index}`, name: stop.name || found.name })
        }
      }

      if (resolved.length === 0) {
        setImportError('Não consegui localizar as paradas deste roteiro.')
        return
      }

      setStops(resolved)
      setTab('route')
      setActiveStop(0)
      setSelected(resolved[0])
      flyTo(resolved[0].location)
    } catch {
      setImportError('Não foi possível ler este arquivo.')
    } finally {
      setImporting(false)
    }
  }

  const markers = useMemo(
    () => (tab === 'route' && stops.length > 0 ? stops : results),
    [tab, stops, results],
  )

  const stopIndex = selected ? stops.findIndex((stop) => stop.id === selected.id) : -1
  const inItinerary = tab === 'route' && stopIndex >= 0 && stops.length > 0

  return (
    <div className="relative h-full w-full overflow-hidden bg-zinc-950">
      <MapCanvas
        mode={mode}
        center={center}
        focus={focus}
        focusToken={focusToken}
        markers={markers}
        activeId={selected?.id ?? null}
        onMarkerClick={handlePlaceSelect}
      />

      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-3 sm:p-4">
        <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-white/10 bg-zinc-900/70 px-3 py-2 shadow-lg shadow-black/40 backdrop-blur-xl">
          <span className="flex size-9 items-center justify-center rounded-xl bg-ember-500/15 text-ember-400">
            <Compass className="size-5" />
          </span>
          <div>
            <h1 className="font-display text-sm font-semibold leading-tight text-zinc-50">Horizonte 3D</h1>
            <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
              tour turístico interativo
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMode((current) => (current === '3d' ? '2d' : '3d'))}
          aria-label="Alternar entre mapa 3D e 2D"
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-2xl border border-white/10 bg-zinc-900/70 px-3 py-2 text-xs font-medium text-zinc-200 shadow-lg shadow-black/40 backdrop-blur-xl transition hover:border-ember-500/40 hover:text-ember-300"
        >
          <Layers className="size-4" />
          {mode === '3d' ? '3D' : '2D'}
        </button>
      </header>

      <aside
        className={`absolute inset-x-3 bottom-3 top-20 z-20 flex-col gap-3 sm:inset-x-auto sm:bottom-4 sm:left-4 sm:top-24 sm:flex sm:w-[380px] ${
          selected ? 'hidden sm:flex' : 'flex'
        }`}
      >
        <div className="rounded-3xl border border-white/10 bg-zinc-900/75 p-3 shadow-2xl shadow-black/50 backdrop-blur-xl">
          <SearchBar onSelect={handleAddressSelect} onLocate={handleLocate} locating={locating} />
          {locateError ? <p className="mt-2 px-1 text-xs text-rose-400">{locateError}</p> : null}
        </div>

        <div className="flex min-h-0 flex-1 flex-col rounded-3xl border border-white/10 bg-zinc-900/75 p-3 shadow-2xl shadow-black/50 backdrop-blur-xl">
          <div className="mb-3 grid grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-zinc-950/60 p-1">
            <button
              type="button"
              onClick={() => setTab('explore')}
              aria-pressed={tab === 'explore'}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                tab === 'explore' ? 'bg-ember-500/15 text-ember-300' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Explorar
            </button>
            <button
              type="button"
              onClick={() => setTab('route')}
              aria-pressed={tab === 'route'}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                tab === 'route' ? 'bg-ember-500/15 text-ember-300' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Roteiro{stops.length > 0 ? ` · ${stops.length}` : ''}
            </button>
          </div>

          {tab === 'explore' ? (
            <NearbyPanel
              centerLabel={centerLabel}
              category={category}
              onCategoryChange={setCategory}
              radius={radius}
              onRadiusChange={setRadius}
              results={results}
              loading={loadingResults}
              error={resultsError}
              activeId={selected?.id ?? null}
              onSelect={handlePlaceSelect}
            />
          ) : (
            <ItineraryPanel
              stops={stops}
              activeIndex={activeStop}
              onSelect={goToStop}
              onRemove={(index) => {
                setStops((current) => current.filter((_, position) => position !== index))
                setActiveStop((current) => (current === index ? -1 : current > index ? current - 1 : current))
              }}
              onImport={(file) => void handleImport(file)}
              onClear={() => {
                setStops([])
                setActiveStop(-1)
              }}
              importing={importing}
              error={importError}
            />
          )}
        </div>
      </aside>

      {selected ? (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 z-30 sm:inset-x-auto sm:bottom-4 sm:right-4 sm:w-[360px]">
          <PlaceCard
            place={selected}
            position={inItinerary ? { index: stopIndex, total: stops.length } : undefined}
            onClose={() => setSelected(null)}
            onPrev={() => goToStop((stopIndex - 1 + stops.length) % stops.length)}
            onNext={() => goToStop((stopIndex + 1) % stops.length)}
          />
        </div>
      ) : null}
    </div>
  )
}

export default function App() {
  if (!HAS_MAPS_KEY) return <SetupNotice />

  return (
    <APIProvider apiKey={GOOGLE_MAPS_API_KEY} libraries={MAP_LIBRARIES} version="beta">
      <TourApp />
    </APIProvider>
  )
}
