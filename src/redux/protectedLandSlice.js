import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'

const boundingBox = ({ type, coordinates }) => {
  const rings = type === 'Polygon' ? coordinates : coordinates.flat()
  const box = {
    minLng: Infinity,
    minLat: Infinity,
    maxLng: -Infinity,
    maxLat: -Infinity,
  }
  rings.forEach((ring) =>
    ring.forEach(([lng, lat]) => {
      box.minLng = Math.min(box.minLng, lng)
      box.minLat = Math.min(box.minLat, lat)
      box.maxLng = Math.max(box.maxLng, lng)
      box.maxLat = Math.max(box.maxLat, lat)
    }),
  )
  return box
}

const toLand = ({ properties, geometry }) => {
  const box = boundingBox(geometry)
  return {
    name: properties.name,
    regulationsUrls: properties.regulationsUrls ?? [],
    geometry,
    box,
    boxArea: (box.maxLng - box.minLng) * (box.maxLat - box.minLat),
  }
}

export const fetchProtectedLands = createAsyncThunk(
  'protectedLand/fetchProtectedLands',
  async () => {
    const response = await fetch('/protected-lands.json')
    if (!response.ok) {
      throw new Error(`Failed to load protected lands: ${response.status}`)
    }
    const data = await response.json()
    return data.features.map((feature) => toLand(feature))
  },
  {
    condition: (_arg, { getState }) => {
      const { lands, isLoading } = getState().protectedLand
      return !isLoading && lands.length === 0
    },
  },
)

const protectedLandSlice = createSlice({
  name: 'protectedLand',
  initialState: {
    isLoading: false,
    lands: [],
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchProtectedLands.pending, (state) => {
        state.isLoading = true
      })
      .addCase(fetchProtectedLands.fulfilled, (state, action) => {
        state.lands = action.payload
        state.isLoading = false
      })
      .addCase(fetchProtectedLands.rejected, (state) => {
        state.isLoading = false
      })
  },
})

export default protectedLandSlice.reducer
