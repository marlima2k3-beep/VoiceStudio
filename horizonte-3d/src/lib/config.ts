import type { LatLng } from '@/lib/types'

export const GOOGLE_MAPS_API_KEY = String(import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '').trim()

export const HAS_MAPS_KEY = GOOGLE_MAPS_API_KEY.length > 0

/** Av. Paulista, São Paulo — used until the visitor searches an address. */
export const DEFAULT_CENTER: LatLng = { lat: -23.5613, lng: -46.6565 }

export const MAP_LIBRARIES = ['maps3d', 'places', 'marker', 'geometry']

export const RADIUS_OPTIONS = [
  { label: '500 m', value: 500 },
  { label: '1,5 km', value: 1500 },
  { label: '3 km', value: 3000 },
  { label: '5 km', value: 5000 },
]
