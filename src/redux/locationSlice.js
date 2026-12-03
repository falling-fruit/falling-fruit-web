import { createAsyncThunk, createSelector, createSlice } from '@reduxjs/toolkit'
import i18next from 'i18next'
import { toast } from 'react-toastify'

import {
  addLocation,
  addReport,
  addReview,
  deleteLocation,
  deleteReview,
  editLocation,
  editReview,
  getLocationById,
  resolveReports,
  setLocationVisibility,
} from '../utils/api'
import { fetchReviewData } from './reviewSlice'
import { addLocationToList, removeLocationFromList } from './saveSlice'

const initialState = {
  isLoading: null,
  location: null,
  reviews: [],
  position: null, // {lat: number, lng: number}
  locationId: null,
  isBeingEdited: false,
  fromSettings: false,
  form: null,
  inList: false,
  lightbox: {
    isOpen: false,
    reviewIndex: null,
    photoIndex: null,
  },
  carouselIndex: 0,
  isBeingInitializedMobile: false,
}

const computeLastUpdatedDate = (locationData, reviews) => {
  const timestamps = [
    locationData.created_at,
    locationData.updated_at,
    ...reviews.flatMap((r) => [r.created_at, r.updated_at]),
  ].filter(Boolean)

  return timestamps.reduce(
    (latest, date) =>
      latest === null || new Date(date).getTime() > new Date(latest).getTime()
        ? date
        : latest,
    null,
  )
}

const reviewDate = (review) =>
  new Date(review.observed_on || review.created_at).getTime()

const sortReviewsLatestFirst = (reviews) =>
  [...reviews].sort((a, b) => reviewDate(b) - reviewDate(a))

export const fetchLocationData = createAsyncThunk(
  'location/fetchLocationData',
  async ({ locationId, isBeingEdited: _, paneDrawerDisabled: __ }) => {
    const locationData = await getLocationById(locationId, 'reviews')
    return locationData
  },
)
export const addNewLocation = createAsyncThunk(
  'location/addNewLocation',
  addLocation,
)

export const editExistingLocation = createAsyncThunk(
  'location/editExistingLocation',
  ({ locationId, locationValues }) => editLocation(locationId, locationValues),
)

export const addNewReview = createAsyncThunk(
  'location/addNewReview',
  ({ locationId, reviewValues }) => addReview(locationId, reviewValues),
)

export const addNewReport = createAsyncThunk('location/addNewReport', addReport)

export const editExistingReview = createAsyncThunk(
  'location/editExistingReview',
  ({ reviewId, reviewValues }) => editReview(reviewId, reviewValues),
)

export const deleteLocationReview = createAsyncThunk(
  'location/deleteReview',
  (reviewId) => deleteReview(reviewId).then(() => reviewId),
)

export const deleteExistingLocation = createAsyncThunk(
  'location/deleteLocation',
  (locationId) => deleteLocation(locationId).then(() => locationId),
)

export const setExistingLocationVisibility = createAsyncThunk(
  'location/setVisibility',
  ({ locationId, hidden }) =>
    setLocationVisibility(locationId, hidden).then(() => ({
      locationId,
      hidden,
    })),
)

export const resolveReportsForLocation = createAsyncThunk(
  'location/resolveReports',
  ({ locationId, reportIds, resolution, notifyReporters }) =>
    resolveReports({ report_ids: reportIds, resolution }, notifyReporters).then(
      (result) => ({ locationId, reportIds, emails: result.emails }),
    ),
)

const locationSlice = createSlice({
  name: 'location',
  initialState,
  reducers: {
    clearLocation: (state) => {
      Object.assign(state, initialState)
    },
    duplicateIntoNewLocation: (state) => {
      state.isLoading = false
      state.isBeingEdited = false
      state.locationId = 'new'
      state.form = null
    },
    initNewLocation: (state, action) => {
      state.isLoading = false
      state.location = null
      state.isBeingEdited = false
      state.locationId = 'new'
      state.form = null
      state.position = action.payload
    },
    updatePosition: (state, action) => {
      state.position = action.payload
    },
    saveLocationFormValues: (state, action) => {
      state.form = action.payload
    },
    setIsBeingEditedAndResetPosition: (state, action) => {
      state.isBeingEdited = action.payload
      if (state.location) {
        state.position = { lat: state.location.lat, lng: state.location.lng }
      }
    },
    openLightbox: (state, action) => {
      state.lightbox.isOpen = true
      state.lightbox.reviewIndex = action.payload.reviewIndex
      state.lightbox.photoIndex = action.payload.photoIndex
    },
    closeLightbox: (state) => {
      state.lightbox.isOpen = false
      state.lightbox.reviewIndex = null
      state.lightbox.photoIndex = null
    },
    setLightboxIndices: (state, action) => {
      state.lightbox.reviewIndex = action.payload.reviewIndex
      state.lightbox.photoIndex = action.payload.photoIndex
    },
    setCarouselIndex: (state, action) => {
      state.carouselIndex = action.payload
    },
    setFromSettings: (state, action) => {
      state.fromSettings = action.payload
    },
    setIsBeingInitializedMobile: (state, action) => {
      state.isBeingInitializedMobile = action.payload
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchLocationData.pending, (state, action) => {
        state.location = null
        state.locationId = parseInt(action.meta.arg.locationId)
        state.isLoading = true
        state.position = null
        state.isBeingEdited = action.meta.arg.isBeingEdited
        state.form = null
        state.inList = false
        state.carouselIndex = 0
      })
      .addCase(fetchLocationData.fulfilled, (state, action) => {
        state.isLoading = false
        // Accept the fetch if it's the most recent 'pending' one
        if (state.locationId === parseInt(action.payload.id)) {
          const { reviews, lists, ...locationData } = action.payload
          state.location = locationData
          state.inList = lists.length > 0
          state.reviews = sortReviewsLatestFirst(reviews)
          state.position = { lat: action.payload.lat, lng: action.payload.lng }
          state.location.lastUpdated = computeLastUpdatedDate(
            locationData,
            reviews,
          )
        }
      })
      .addCase(fetchLocationData.rejected, (state) => {
        state.isLoading = false
        state.location = null
        state.locationId = null
        state.position = null
        state.isBeingEdited = false
        state.inList = false
      })
      .addCase(fetchReviewData.fulfilled, (state, action) => {
        state.isLoading = false
        state.location = null
        state.inList = false
        state.locationId = parseInt(action.payload.location_id)
        state.position = null
        state.isBeingEdited = false
      })
      .addCase(addNewLocation.fulfilled, (state, action) => {
        const { reviews: rawReviews, lists, ...locationData } = action.payload
        const reviews = rawReviews || []
        state.location = locationData
        state.reviews = sortReviewsLatestFirst(reviews)
        state.locationId = parseInt(action.payload.id)
        state.isLoading = false
        state.isBeingEdited = false
        state.isBeingInitializedMobile = false
        state.position = { lat: action.payload.lat, lng: action.payload.lng }
        state.inList = Array.isArray(lists) ? lists.length > 0 : false
        state.location.lastUpdated = computeLastUpdatedDate(
          locationData,
          reviews,
        )
      })
      .addCase(addNewLocation.rejected, (state, action) => {
        state.isLoading = false
        toast.error(
          i18next.t('error_message.api.location_submission_failed', {
            message:
              action.error.message || i18next.t('error_message.unknown_error'),
          }),
        )
      })
      .addCase(editExistingLocation.fulfilled, (state, action) => {
        // Keep existing reviews as they don't change when editing location
        const {
          reviews: _reviews,
          lists: _lists,
          ...locationData
        } = action.payload
        state.location = locationData
        state.isLoading = false
        state.isBeingEdited = false
        state.position = { lat: action.payload.lat, lng: action.payload.lng }
        state.location.lastUpdated = computeLastUpdatedDate(
          locationData,
          state.reviews,
        )
        toast.success(i18next.t('success_message.location_edited'))
      })
      .addCase(editExistingLocation.rejected, (state, action) => {
        state.isLoading = false
        toast.error(
          i18next.t('error_message.api.location_edit_failed', {
            message:
              action.error.message || i18next.t('error_message.unknown_error'),
          }),
        )
      })
      .addCase(addNewReview.fulfilled, (state, action) => {
        state.reviews.push(action.payload)
        state.reviews = sortReviewsLatestFirst(state.reviews)
        state.location.lastUpdated = computeLastUpdatedDate(
          state.location,
          state.reviews,
        )
        toast.success(i18next.t('success_message.review_submitted'))
      })
      .addCase(addNewReview.rejected, (_, action) => {
        toast.error(
          i18next.t('error_message.api.review_submission_failed', {
            message:
              action.error.message || i18next.t('error_message.unknown_error'),
          }),
        )
      })
      .addCase(addNewReport.fulfilled, (state, action) => {
        const report = action.payload
        if (
          state.location &&
          state.location.id === parseInt(report.location_id)
        ) {
          const openReport = {
            created_at: report.created_at,
            problem_code: report.problem_code,
          }
          state.location.open_reports = [
            ...(state.location.open_reports ?? []),
            openReport,
          ]
        }
        toast.success(i18next.t('success_message.report_submitted'))
      })
      .addCase(addNewReport.rejected, (_, action) => {
        toast.error(
          i18next.t('error_message.api.report_submission_failed', {
            message:
              action.error.message || i18next.t('error_message.unknown_error'),
          }),
        )
      })
      .addCase(editExistingReview.fulfilled, (state, action) => {
        const reviewIndex = state.reviews.findIndex(
          (review) => review.id === action.meta.arg.reviewId,
        )
        if (reviewIndex !== -1) {
          state.reviews[reviewIndex] = action.payload
        }
        state.location.lastUpdated = computeLastUpdatedDate(
          state.location,
          state.reviews,
        )
        toast.success(i18next.t('success_message.review_edited'))
      })
      .addCase(editExistingReview.rejected, (_, action) => {
        toast.error(
          i18next.t('error_message.api.review_edit_failed', {
            message:
              action.error.message || i18next.t('error_message.unknown_error'),
          }),
        )
      })
      .addCase(deleteLocationReview.fulfilled, (state, action) => {
        state.reviews = state.reviews.filter(
          (review) => review.id !== action.payload,
        )
        state.location.lastUpdated = computeLastUpdatedDate(
          state.location,
          state.reviews,
        )
        toast.success(i18next.t('success_message.review_deleted'))
      })
      .addCase(deleteLocationReview.rejected, (_, action) => {
        toast.error(
          i18next.t('error_message.api.review_deletion_failed', {
            message:
              action.error.message || i18next.t('error_message.unknown_error'),
          }),
        )
      })
      .addCase(setExistingLocationVisibility.fulfilled, (state, action) => {
        const { locationId, hidden } = action.payload
        if (state.location && state.location.id === locationId) {
          state.location.hidden = hidden
        }
      })
      .addCase(resolveReportsForLocation.fulfilled, (state, action) => {
        const { locationId, reportIds } = action.payload
        if (state.location && state.location.id === locationId) {
          if (reportIds?.length && state.location.open_reports) {
            const resolvedIds = new Set(reportIds)
            state.location.open_reports = state.location.open_reports.filter(
              (report) => !resolvedIds.has(report.id),
            )
          } else {
            state.location.open_reports = []
          }
        }
      })
      .addCase(addLocationToList.fulfilled, (state, action) => {
        const { location } = action.payload
        if (state.locationId === location.id) {
          state.inList = true
        }
      })
      .addCase(removeLocationFromList.fulfilled, (state, action) => {
        const { locationId, locationStillInAnyList } = action.payload
        if (state.locationId === locationId) {
          state.inList = locationStillInAnyList
        }
      })
  },
})

export const selectReviewsWithPhotos = createSelector(
  (state) => state.location.reviews,
  (reviews) => reviews.filter((review) => review.photos.length > 0),
)

export const {
  initNewLocation,
  duplicateIntoNewLocation,
  clearLocation,
  updatePosition,
  saveLocationFormValues,
  setIsBeingEditedAndResetPosition,
  openLightbox,
  closeLightbox,
  setLightboxIndices,
  setCarouselIndex,
  setFromSettings,
  setIsBeingInitializedMobile,
} = locationSlice.actions

export default locationSlice.reducer
