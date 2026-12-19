import { useMemo } from 'react'
import { useSelector } from 'react-redux'

const inBox = ({ minLng, minLat, maxLng, maxLat }, lng, lat) =>
  lng >= minLng && lng <= maxLng && lat >= minLat && lat <= maxLat

const inRing = (ring, lng, lat) => {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if (
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi
    ) {
      inside = !inside
    }
  }
  return inside
}

const inPolygon = (rings, lng, lat) =>
  inRing(rings[0], lng, lat) &&
  !rings.slice(1).some((hole) => inRing(hole, lng, lat))

const inGeometry = ({ type, coordinates }, lng, lat) =>
  type === 'Polygon'
    ? inPolygon(coordinates, lng, lat)
    : coordinates.some((polygon) => inPolygon(polygon, lng, lat))

const findProtectedLands = (lands, lat, lng) =>
  lands
    .filter(
      ({ box, geometry }) =>
        inBox(box, lng, lat) && inGeometry(geometry, lng, lat),
    )
    .sort((a, b) => a.boxArea - b.boxArea)

export const useProtectedLands = (lat, lng) => {
  const lands = useSelector((state) => state.protectedLand.lands)

  return useMemo(
    () =>
      lat == null || lng == null
        ? []
        : findProtectedLands(lands, lat, lng).filter(
            (land, index, all) =>
              all.findIndex((other) => other.name === land.name) === index,
          ),
    [lands, lat, lng],
  )
}
