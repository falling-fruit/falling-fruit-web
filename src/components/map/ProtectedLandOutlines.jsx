import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useSelector } from 'react-redux'

import { MIN_PROTECTED_LANDS_ZOOM } from '../../constants/map'
import ProtectedLandExplanation from '../protected_lands/ProtectedLandExplanation'
import { theme } from '../ui/GlobalStyle'

const createInfoContainer = () => {
  const container = document.createElement('div')
  container.className = 'protected-land-info'
  container.style.maxWidth = '260px'
  return container
}

const ProtectedLandOutlines = ({ googleMap, getGoogleMaps }) => {
  const lands = useSelector((state) => state.protectedLand.lands)
  const [infoContainer] = useState(createInfoContainer)
  const [selectedLand, setSelectedLand] = useState(null)

  useEffect(() => {
    if (!lands.length) {
      return undefined
    }

    const google = getGoogleMaps()
    const dataLayer = new google.Data()
    dataLayer.addGeoJson({
      type: 'FeatureCollection',
      features: lands.map(({ name, regulationsUrls, geometry }) => ({
        type: 'Feature',
        properties: { name, regulationsUrls },
        geometry,
      })),
    })
    dataLayer.setStyle({
      clickable: true,
      cursor: 'pointer',
      strokeColor: theme.orange,
      strokeOpacity: 0.8,
      strokeWeight: 2,
      fillColor: theme.orange,
      fillOpacity: 0.25,
    })

    const infoWindow = new google.InfoWindow({
      content: infoContainer,
      headerDisabled: true,
    })

    const updateVisibility = () => {
      const visible = googleMap.getZoom() >= MIN_PROTECTED_LANDS_ZOOM
      dataLayer.setMap(visible ? googleMap : null)
      if (!visible) {
        infoWindow.close()
      }
    }
    updateVisibility()
    const zoomListener = google.event.addListener(
      googleMap,
      'zoom_changed',
      updateVisibility,
    )
    const handleDataClick = (event) => {
      setSelectedLand({
        name: event.feature.getProperty('name'),
        regulationsUrls: event.feature.getProperty('regulationsUrls'),
      })
      infoWindow.setPosition(event.latLng)
      infoWindow.open({ map: googleMap })
    }
    const dataClickListener = dataLayer.addListener('click', handleDataClick)
    const mapClickListener = google.event.addListener(googleMap, 'click', () =>
      infoWindow.close(),
    )

    return () => {
      google.event.removeListener(zoomListener)
      google.event.removeListener(mapClickListener)
      google.event.removeListener(dataClickListener)
      infoWindow.close()
      dataLayer.setMap(null)
    }
  }, [lands, googleMap, getGoogleMaps, infoContainer])

  return selectedLand
    ? createPortal(
        <>
          <div>{selectedLand.name}</div>
          <ProtectedLandExplanation
            regulationsUrls={selectedLand.regulationsUrls}
          />
        </>,
        infoContainer,
      )
    : null
}

export default ProtectedLandOutlines
