import type { AutocompleteItem, LatLng, PlaceCategory, PlaceResult } from '@/lib/types'

/** The Places API (New) classes are loaded through the Maps JS API bootstrap. */
const placesLibrary = () =>
  (window as any).google.maps.importLibrary('places') as Promise<google.maps.PlacesLibrary>

const FIELD_PATHS = [
  'id',
  'displayName',
  'formattedAddress',
  'location',
  'rating',
  'userRatingCount',
  'types',
  'photos',
]

const CATEGORY_LABELS: Record<string, string> = {
  tourist_attraction: 'Atração turística',
  museum: 'Museu',
  restaurant: 'Restaurante',
  hotel: 'Hotel',
}

export function categoryLabel(category?: string): string {
  if (!category) return 'Local'
  return CATEGORY_LABELS[category] ?? 'Local'
}

function toPlaceResult(place: any, fallbackCategory?: PlaceCategory): PlaceResult | null {
  const location = place?.location
  if (!location) return null
  const lat = typeof location.lat === 'function' ? location.lat() : location.lat
  const lng = typeof location.lng === 'function' ? location.lng() : location.lng
  if (typeof lat !== 'number' || typeof lng !== 'number') return null

  return {
    id: place.id ?? `${lat},${lng}`,
    name: place.displayName ?? 'Local sem nome',
    category: fallbackCategory ?? place.types?.[0],
    address: place.formattedAddress,
    rating: place.rating,
    reviews: place.userRatingCount,
    photoUrl: place.photos?.[0]?.getURI?.({ maxWidth: 480, maxHeight: 320 }),
    location: { lat, lng },
  }
}

export async function searchNearby(params: {
  center: LatLng
  radius: number
  category: PlaceCategory
}): Promise<PlaceResult[]> {
  const { Place } = await placesLibrary()

  const { places } = await Place.searchNearby({
    fields: FIELD_PATHS,
    locationRestriction: {
      center: params.center,
      radius: params.radius,
    },
    includedTypes: [params.category],
    maxResultCount: 20,
    language: 'pt-BR',
    region: 'br',
  })

  return (places ?? [])
    .map((place) => toPlaceResult(place, params.category))
    .filter((place): place is PlaceResult => place !== null)
}

export async function autocompleteAddress(
  input: string,
  sessionToken: google.maps.places.AutocompleteSessionToken,
): Promise<AutocompleteItem[]> {
  const placesLib = await placesLibrary()
  const { AutocompleteSuggestion } = placesLib

  const { suggestions } = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
    input,
    sessionToken,
    language: 'pt-BR',
    includedRegionCodes: ['br'],
  })

  return (suggestions ?? [])
    .filter((suggestion) => suggestion.placePrediction)
    .map((suggestion) => ({
      placeId: suggestion.placePrediction!.placeId,
      primary: suggestion.placePrediction!.mainText?.text ?? suggestion.placePrediction!.text.text,
      secondary: suggestion.placePrediction!.secondaryText?.text,
    }))
}

export async function resolvePlace(placeId: string): Promise<PlaceResult | null> {
  const { Place } = await placesLibrary()
  const place = new Place({ id: placeId })
  await place.fetchFields({ fields: FIELD_PATHS })
  return toPlaceResult(place)
}

export async function findPlaceByName(name: string, near: LatLng): Promise<PlaceResult | null> {
  const { Place } = await placesLibrary()

  const { places } = await Place.searchByText({
    textQuery: name,
    fields: FIELD_PATHS,
    locationBias: { center: near, radius: 50000 },
    maxResultCount: 1,
    language: 'pt-BR',
    region: 'br',
  })

  const first = places?.[0]
  return first ? toPlaceResult(first) : null
}

export function newSessionToken(): google.maps.places.AutocompleteSessionToken {
  return new google.maps.places.AutocompleteSessionToken()
}
