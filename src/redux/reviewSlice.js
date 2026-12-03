import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'

import { getReviewById } from '../utils/api'

export const fetchReviewData = createAsyncThunk(
  'reviews/fetchReviewData',
  async (reviewId) => {
    const reviewData = await getReviewById(reviewId)
    return reviewData
  },
)
const initialState = {
  isLoading: false,
  review: null,
  form: null,
}
const reviewSlice = createSlice({
  name: 'review',
  initialState,
  reducers: {
    clearReview: (state) => {
      Object.assign(state, initialState)
    },
    saveReviewFormValues: (state, action) => {
      state.form = action.payload
    },
    setReviewData: (state, action) => {
      state.review = action.payload
      state.isLoading = false
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchReviewData.pending, (state) => {
        state.isLoading = true
      })
      .addCase(fetchReviewData.fulfilled, (state, action) => {
        state.isLoading = false
        state.review = action.payload
      })
      .addCase(fetchReviewData.rejected, (state) => {
        state.isLoading = false
      })
  },
})

export const { clearReview, saveReviewFormValues, setReviewData } =
  reviewSlice.actions

export default reviewSlice.reducer
