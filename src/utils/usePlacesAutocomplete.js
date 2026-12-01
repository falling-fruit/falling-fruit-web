import { useCallback, useEffect, useRef, useState } from 'react'

// Replaces use-places-autocomplete, which calls the legacy Places API
// (AutocompleteService). This uses AutocompleteSuggestion from Places API (New)
// and returns suggestions in the same shape, so the search UI is unchanged.

// One session token per search: it is created on the first request and dropped
// once a place is fetched or the search is reset, so typing plus the selection
// is billed as a single session.
let sessionToken = null
const predictions = new Map()

const getPlacesLibrary = () => window.google?.maps?.places

const toSuggestion = (prediction) => ({
  place_id: prediction.placeId,
  description: prediction.text.text,
  structured_formatting: {
    main_text: prediction.mainText?.text ?? prediction.text.text,
    secondary_text: prediction.secondaryText?.text ?? '',
  },
})

export const fetchPlaceGeometry = async (placeId) => {
  const prediction = predictions.get(placeId)
  // toPlace() keeps the suggestion's session token, which ends the session
  const place = prediction
    ? prediction.toPlace()
    : new (getPlacesLibrary().Place)({ id: placeId })
  sessionToken = null
  predictions.clear()

  await place.fetchFields({ fields: ['location', 'viewport'] })
  return { location: place.location, viewport: place.viewport }
}

const usePlacesAutocomplete = ({ debounce = 200 } = {}) => {
  const [ready, setReady] = useState(false)
  const [value, setValueState] = useState('')
  const [data, setData] = useState([])
  const timeout = useRef()
  const latestRequest = useRef(0)

  useEffect(() => () => clearTimeout(timeout.current), [])

  const init = useCallback(() => {
    setReady(Boolean(getPlacesLibrary()?.AutocompleteSuggestion))
  }, [])

  const fetchSuggestions = useCallback(async (input) => {
    const request = ++latestRequest.current
    const places = getPlacesLibrary()
    if (!input || !places?.AutocompleteSuggestion) {
      setData([])
      return
    }

    sessionToken ??= new places.AutocompleteSessionToken()
    try {
      const { suggestions } =
        await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input,
          sessionToken,
        })
      // Ignore responses that arrive after a newer request was sent
      if (request !== latestRequest.current) {
        return
      }
      const found = suggestions.map((s) => s.placePrediction).filter(Boolean)
      found.forEach((prediction) =>
        predictions.set(prediction.placeId, prediction),
      )
      setData(found.map(toSuggestion))
    } catch {
      if (request === latestRequest.current) {
        setData([])
      }
    }
  }, [])

  // Same signature as use-places-autocomplete: pass false to set the text
  // without searching (after a selection, or when restoring the input)
  const setValue = useCallback(
    (newValue, shouldFetchData = true) => {
      setValueState(newValue)
      clearTimeout(timeout.current)
      if (!shouldFetchData) {
        latestRequest.current++
        sessionToken = null
        return
      }
      timeout.current = setTimeout(() => fetchSuggestions(newValue), debounce)
    },
    [debounce, fetchSuggestions],
  )

  return { init, ready, value, suggestions: { data }, setValue }
}

export default usePlacesAutocomplete
