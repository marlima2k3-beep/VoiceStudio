import { useEffect, useRef } from 'react'
import { useMapsLibrary } from '@vis.gl/react-google-maps'
import type { LatLng, PlaceResult } from '@/lib/types'

export type MapMode = '3d' | '2d'

type Props = {
  mode: MapMode
  center: LatLng
  focus: LatLng | null
  focusToken: number
  markers: PlaceResult[]
  activeId?: string | null
  onMarkerClick?: (place: PlaceResult) => void
}

const googleMaps = () => (window as any).google?.maps

export default function MapCanvas({
  mode,
  center,
  focus,
  focusToken,
  markers,
  onMarkerClick,
}: Props) {
  const hostRef = useRef<HTMLDivElement>(null)
  const maps3d = useMapsLibrary('maps3d')
  const maps = useMapsLibrary('maps')
  const markerLibrary = useMapsLibrary('marker')

  const map3dRef = useRef<any>(null)
  const map2dRef = useRef<any>(null)
  const markers3dRef = useRef<any[]>([])
  const markers2dRef = useRef<any[]>([])
  const clickRef = useRef(onMarkerClick)
  clickRef.current = onMarkerClick

  const wants3d = mode === '3d' && Boolean(maps3d)
  const ready = wants3d || (mode === '2d' && Boolean(maps))

  // Build the map surface for the active mode.
  useEffect(() => {
    const host = hostRef.current
    const g = googleMaps()
    if (!host || !g || !ready) return

    if (wants3d) {
      const element = new g.maps3d.Map3DElement({
        center: { ...center, altitude: 0 },
        range: 1600,
        tilt: 55,
        heading: 0,
        mode: 'HYBRID',
      })
      map3dRef.current = element
      host.appendChild(element)

      return () => {
        markers3dRef.current = []
        map3dRef.current = null
        element.remove()
      }
    }

    const map = new g.Map(host, {
      center,
      zoom: 15,
      mapId: 'HORIZONTE_3D_MAP',
      disableDefaultUI: true,
      zoomControl: true,
      clickableIcons: false,
    })
    map2dRef.current = map

    return () => {
      markers2dRef.current = []
      map2dRef.current = null
      host.innerHTML = ''
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, wants3d])

  // Fly the camera to the focused point.
  useEffect(() => {
    if (!focus) return

    if (wants3d && map3dRef.current?.flyCameraTo) {
      map3dRef.current.flyCameraTo({
        endCamera: { center: { ...focus, altitude: 0 }, tilt: 62, heading: 0, range: 900 },
        durationMillis: 2200,
      })
    } else if (map2dRef.current) {
      map2dRef.current.panTo(focus)
      map2dRef.current.setZoom(16)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusToken, wants3d])

  // Keep the markers in sync with the current place list.
  useEffect(() => {
    const g = googleMaps()
    if (!g) return

    if (wants3d && map3dRef.current) {
      for (const marker of markers3dRef.current) marker.remove?.()
      const Marker3D = g.maps3d.Marker3DInteractiveElement ?? g.maps3d.Marker3DElement
      markers3dRef.current = markers.map((place) => {
        const marker = new Marker3D({
          position: { ...place.location, altitude: 0 },
          label: place.name,
          title: place.name,
          collisionBehavior: 'REQUIRED',
        })
        marker.style.cursor = 'pointer'
        marker.addEventListener?.('gmp-click', () => clickRef.current?.(place))
        map3dRef.current.appendChild(marker)
        return marker
      })
      return
    }

    if (map2dRef.current && markerLibrary) {
      for (const marker of markers2dRef.current) marker.map = null
      const AdvancedMarker = (markerLibrary as any).AdvancedMarkerElement
      markers2dRef.current = markers.map((place) => {
        const marker = new AdvancedMarker({
          map: map2dRef.current,
          position: place.location,
          title: place.name,
          gmpClickable: true,
        })
        marker.addEventListener('gmp-click', () => clickRef.current?.(place))
        return marker
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [markers, wants3d, markerLibrary])

  return <div ref={hostRef} className="absolute inset-0" />
}
