import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import i18next from 'i18next'
import { toast } from 'react-toastify'

import { getMapPoints } from '../utils/api'
import { currentPathWithView } from '../utils/appUrl'
import isNetworkError from '../utils/isNetworkError'
import {
  addNewLocation,
  deleteExistingLocation,
  editExistingLocation,
} from './locationSlice'
import { addLocationToList, removeLocationFromList } from './saveSlice'
import { selectParams } from './selectParams'

export const fetchMapPoints = createAsyncThunk(
  'map/fetchMapPoints',
  async (_, { getState }) => {
    const state = getState()
    const { types, muni } = state.filter
    const { lastMapView } = state.viewport

    if (lastMapView) {
      const { bounds, zoom } = lastMapView
      return await getMapPoints(
        selectParams({
          types,
          muni,
          bounds,
          zoom: zoom + 1,
          center: undefined,
        }),
      )
    } else {
      return { locations: [], clusters: [] }
    }
  },
)

const mapSlice = createSlice({
  name: 'map',
  initialState: {
    initialView: null,
    isLoading: true,
    locations: [],
    clusters: [],
    latestPointsRequestId: null,
    googleMap: null,
    getGoogleMaps: null,
    placesReady: false,
    geometryReady: false,
  },
  reducers: {
    setGoogle: (state, action) => {
      state.googleMap = action.payload.googleMap
      state.getGoogleMaps = action.payload.getGoogleMaps
    },
    setPlacesReady: (state, action) => {
      state.placesReady = action.payload
    },
    setGeometryReady: (state, action) => {
      state.geometryReady = action.payload
    },
    disconnectMap: (state) => {
      state.initialView = null
      state.googleMap = null
      state.getGoogleMaps = null
      state.placesReady = false
      state.geometryReady = false
    },
    setInitialView: (state, action) => {
      state.initialView = action.payload

      const newUrl = currentPathWithView(state.initialView)

      const { pathname, search } = window.location
      const currentUrl = `${pathname}${search}`
      if (currentUrl !== newUrl) {
        window.history.pushState({}, '', newUrl)
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMapPoints.pending, (state, action) => {
        state.isLoading = true
        state.latestPointsRequestId = action.meta.requestId
      })
      .addCase(fetchMapPoints.rejected, (state, action) => {
        if (action.meta.requestId !== state.latestPointsRequestId) {
          return
        }
        state.isLoading = false
        if (!isNetworkError(action.error)) {
          toast.error(
            i18next.t('error_message.api.fetch_locations_failed', {
              message:
                action.error.message ||
                i18next.t('error_message.unknown_error'),
            }),
          )
        }
      })
      .addCase(editExistingLocation.fulfilled, (state, action) => {
        const index = state.locations.findIndex(
          (loc) => loc.id === action.payload.id,
        )
        if (index !== -1) {
          state.locations[index] = {
            ...action.payload,
            in_list: state.locations[index].in_list,
          }
        }
      })
      .addCase(addNewLocation.fulfilled, (state, action) => {
        state.locations.push(action.payload)
      })
      .addCase(deleteExistingLocation.fulfilled, (state, action) => {
        state.locations = state.locations.filter(
          (loc) => loc.id !== action.payload,
        )
      })
      .addCase(fetchMapPoints.fulfilled, (state, action) => {
        if (action.meta.requestId !== state.latestPointsRequestId) {
          return
        }
        state.locations = action.payload.locations
        state.clusters = action.payload.clusters
        state.isLoading = false
      })
      .addCase(addLocationToList.fulfilled, (state, action) => {
        const { location } = action.payload
        const index = state.locations.findIndex((loc) => loc.id === location.id)
        if (index !== -1) {
          state.locations[index].in_list = true
        }
      })
      .addCase(removeLocationFromList.fulfilled, (state, action) => {
        const { locationId, locationStillInAnyList } = action.payload
        const index = state.locations.findIndex((loc) => loc.id === locationId)
        if (index !== -1) {
          state.locations[index].in_list = locationStillInAnyList
        }
      })
  },
})

export const {
  disconnectMap,
  setGoogle,
  setInitialView,
  setPlacesReady,
  setGeometryReady,
} = mapSlice.actions

export default mapSlice.reducer
