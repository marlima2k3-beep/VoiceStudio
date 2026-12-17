export type LatLng = { lat: number; lng: number }

export type PlaceCategory = 'tourist_attraction' | 'museum' | 'restaurant' | 'hotel'

export type PlaceResult = {
  id: string
  name: string
  category?: PlaceCategory | string
  address?: string
  rating?: number
  reviews?: number
  photoUrl?: string
  location: LatLng
}

export type Stop = PlaceResult & { index: number }

export type ParsedStop = {
  name: string
  lat?: number
  lng?: number
  address?: string
}

export type AutocompleteItem = {
  placeId: string
  primary: string
  secondary?: string
}
