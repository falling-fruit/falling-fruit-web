import { createSlice } from '@reduxjs/toolkit'

import isNetworkError from '../utils/isNetworkError'
import { fetchFilterCounts } from './filterSlice'
import { fetchListLocations } from './listSlice'
import { fetchMapPoints } from './mapSlice'

const connectivitySlice = createSlice({
  name: 'connectivity',
  initialState: {
    isOffline: false,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchMapPoints.rejected, (state, action) => {
        if (isNetworkError(action.error)) {
          state.isOffline = true
        }
      })
      .addCase(fetchListLocations.rejected, (state, action) => {
        if (isNetworkError(action.error)) {
          state.isOffline = true
        }
      })
      .addCase(fetchFilterCounts.rejected, (state, action) => {
        if (isNetworkError(action.error)) {
          state.isOffline = true
        }
      })
      .addCase(fetchMapPoints.fulfilled, (state) => {
        state.isOffline = false
      })
      .addCase(fetchListLocations.fulfilled, (state) => {
        state.isOffline = false
      })
      .addCase(fetchFilterCounts.fulfilled, (state, action) => {
        if (action.payload.isFromApiSource) {
          state.isOffline = false
        }
      })
  },
})

export default connectivitySlice.reducer
