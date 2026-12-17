import type { ParsedStop } from '@/lib/types'

/**
 * Reads a user-supplied itinerary file and returns the ordered stops.
 * Supported: TXT, Markdown, CSV, JSON, GeoJSON, KML and GPX.
 */
export function parseItinerary(fileName: string, text: string): ParsedStop[] {
  const extension = fileName.split('.').pop()?.toLowerCase() ?? ''

  switch (extension) {
    case 'json':
      return parseJson(text)
    case 'geojson':
      return parseGeoJson(text)
    case 'kml':
      return parseKml(text)
    case 'gpx':
      return parseGpx(text)
    case 'csv':
      return parseCsv(text)
    default:
      return parseLines(text)
  }
}

function clean(value: unknown): string {
  return String(value ?? '').replace(/\s+/g, ' ').trim()
}

function toStop(name: unknown, lat: unknown, lng: unknown, address?: unknown): ParsedStop | null {
  const label = clean(name).replace(/\*\*|__|`/g, '') || clean(address)
  if (!label) return null

  const latitude = Number(lat)
  const longitude = Number(lng)
  const hasCoords = Number.isFinite(latitude) && Number.isFinite(longitude)

  return {
    name: label,
    address: clean(address) || undefined,
    lat: hasCoords ? latitude : undefined,
    lng: hasCoords ? longitude : undefined,
  }
}

function pick(source: any, keys: string[]): unknown {
  for (const key of keys) {
    const value = source?.[key]
    if (value !== undefined && value !== null && value !== '') return value
  }
  return undefined
}

function parseJson(text: string): ParsedStop[] {
  const data = JSON.parse(text)
  const list: any[] = Array.isArray(data)
    ? data
    : Array.isArray(data?.stops)
      ? data.stops
      : Array.isArray(data?.itinerary)
        ? data.itinerary
        : Array.isArray(data?.places)
          ? data.places
          : Array.isArray(data?.features)
            ? data.features
            : []

  return list
    .map((entry) => {
      const coordinates = pick(entry, ['coordinates', 'coord', 'location'])
      const nestedLat = Array.isArray(coordinates) ? coordinates[1] : pick(coordinates ?? {}, ['lat', 'latitude'])
      const nestedLng = Array.isArray(coordinates) ? coordinates[0] : pick(coordinates ?? {}, ['lng', 'lon', 'longitude'])
      return toStop(
        pick(entry, ['name', 'title', 'label', 'place', 'displayName']),
        pick(entry, ['lat', 'latitude']) ?? nestedLat,
        pick(entry, ['lng', 'lon', 'longitude']) ?? nestedLng,
        pick(entry, ['address', 'formattedAddress', 'endereco']),
      )
    })
    .filter((stop): stop is ParsedStop => stop !== null)
}

function parseGeoJson(text: string): ParsedStop[] {
  const data = JSON.parse(text)
  const features: any[] = Array.isArray(data?.features) ? data.features : []

  return features
    .map((feature) => {
      const coordinates = feature?.geometry?.coordinates
      const point = Array.isArray(coordinates) && typeof coordinates[0] === 'number'
        ? coordinates
        : Array.isArray(coordinates?.[0])
          ? coordinates[0]
          : []
      return toStop(
        feature?.properties?.name ?? feature?.properties?.title,
        point[1],
        point[0],
        feature?.properties?.address,
      )
    })
    .filter((stop): stop is ParsedStop => stop !== null)
}

function parseKml(text: string): ParsedStop[] {
  const stops: ParsedStop[] = []
  const placemarks = text.match(/<Placemark\b[\s\S]*?<\/Placemark>/gi) ?? []

  for (const placemark of placemarks) {
    const name = placemark.match(/<name>([\s\S]*?)<\/name>/i)?.[1]
    const coordinates = placemark.match(/<coordinates>([\s\S]*?)<\/coordinates>/i)?.[1]?.trim()
    const [lng, lat] = coordinates?.split(',') ?? []
    const stop = toStop(decodeXml(name), lat, lng)
    if (stop) stops.push(stop)
  }

  return stops
}

function parseGpx(text: string): ParsedStop[] {
  const stops: ParsedStop[] = []
  const points = text.match(/<(wpt|trkpt|rtept)\b[\s\S]*?(?:\/>|<\/\1>)/gi) ?? []

  for (const point of points) {
    const lat = point.match(/\blat="([-\d.]+)"/i)?.[1]
    const lng = point.match(/\blon="([-\d.]+)"/i)?.[1]
    const name = point.match(/<name>([\s\S]*?)<\/name>/i)?.[1]
    const stop = toStop(decodeXml(name) ?? `${lat}, ${lng}`, lat, lng)
    if (stop) stops.push(stop)
  }

  return stops
}

function parseCsv(text: string): ParsedStop[] {
  const rows = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  if (rows.length === 0) return []

  const separator = rows[0].includes(';') && !rows[0].includes(',') ? ';' : ','
  const header = splitRow(rows[0], separator).map((cell) => cell.toLowerCase())
  const hasHeader = header.some((cell) => /name|nome|title|lat|address|endere/.test(cell))
  const body = hasHeader ? rows.slice(1) : rows

  const column = (candidates: string[]) =>
    header.findIndex((cell) => candidates.some((candidate) => cell.includes(candidate)))

  const nameIndex = hasHeader ? column(['name', 'nome', 'title', 'local']) : 0
  const latIndex = hasHeader ? column(['lat']) : 1
  const lngIndex = hasHeader ? column(['lng', 'lon', 'long']) : 2
  const addressIndex = hasHeader ? column(['address', 'endere']) : -1

  return body
    .map((row) => {
      const cells = splitRow(row, separator)
      return toStop(
        nameIndex >= 0 ? cells[nameIndex] : cells[0],
        latIndex >= 0 ? cells[latIndex] : cells[1],
        lngIndex >= 0 ? cells[lngIndex] : cells[2],
        addressIndex >= 0 ? cells[addressIndex] : undefined,
      )
    })
    .filter((stop): stop is ParsedStop => stop !== null)
}

function splitRow(row: string, separator: string): string[] {
  const cells: string[] = []
  let current = ''
  let quoted = false

  for (const char of row) {
    if (char === '"') {
      quoted = !quoted
    } else if (char === separator && !quoted) {
      cells.push(current.trim())
      current = ''
    } else {
      current += char
    }
  }
  cells.push(current.trim())

  return cells.map((cell) => cell.replace(/^"|"$/g, '').trim())
}

function parseLines(text: string): ParsedStop[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-*+]|\d+[.)])\s+/, '').trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'))
    .map((line) => {
      const patterns = [
        /^(.*?)\s*[—–-]?\s*@\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/,
        /^(.*?)\s*\|\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/,
        /^(.*?)\s*\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)$/,
      ]

      for (const pattern of patterns) {
        const match = line.match(pattern)
        if (match) return toStop(match[1], match[2], match[3])
      }

      const leading = line.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s+(.+)$/)
      if (leading) return toStop(leading[3], leading[1], leading[2])

      return toStop(line, undefined, undefined)
    })
    .filter((stop): stop is ParsedStop => stop !== null)
}

function decodeXml(value?: string): string | undefined {
  if (!value) return undefined
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim()
}
