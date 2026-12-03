import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import i18next from 'i18next'
import { toast } from 'react-toastify'

import {
  addList as apiAddList,
  addLocationToList as apiAddLocationToList,
  editList as apiEditList,
  getListsWithLocations as apiGetLists,
  removeList as apiRemoveList,
  removeLocationFromList as apiRemoveLocationFromList,
} from '../utils/api'

const initialState = {
  lists: [],
  isLoading: false,
  isAddingNew: false,
  pendingToggles: {},
  lastViewedListId: null,
}

export const fetchLists = createAsyncThunk('save/fetchLists', async () => {
  const lists = await apiGetLists()
  return lists
})

export const addList = createAsyncThunk('save/addList', async ({ name }) => {
  const newList = await apiAddList({ name })
  return newList
})

export const removeList = createAsyncThunk(
  'save/removeList',
  async ({ listId }) => {
    await apiRemoveList(listId)
    return listId
  },
)

export const renameList = createAsyncThunk(
  'save/renameList',
  async ({ listId, newName }) => {
    await apiEditList(listId, { name: newName, description: null })
    return { listId, newName }
  },
)

export const addLocationToList = createAsyncThunk(
  'save/addLocationToList',
  async ({ listId, location }) => {
    await apiAddLocationToList(location.id, listId)
    return { listId, location }
  },
)

export const removeLocationFromList = createAsyncThunk(
  'save/removeLocationFromList',
  async ({ listId, locationId }, { getState }) => {
    await apiRemoveLocationFromList(Number(locationId), listId)

    const lists = getState().save.lists
    const locationStillInAnyList = lists.some(
      (list) =>
        list.id !== listId && list.locations.some((l) => l.id === locationId),
    )

    return { listId, locationId, locationStillInAnyList }
  },
)

const saveSlice = createSlice({
  name: 'save',
  initialState,
  reducers: {
    setLastViewedListId: (state, action) => {
      state.lastViewedListId = action.payload
    },
    clearLastViewedListId: (state) => {
      state.lastViewedListId = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchLists.pending, (state) => {
        state.isLoading = true
      })
      .addCase(fetchLists.fulfilled, (state, action) => {
        state.isLoading = false
        state.lists = action.payload.map((list) => ({
          ...list,
          locations: list.locations ?? [],
        }))
      })
      .addCase(fetchLists.rejected, (state, action) => {
        state.isLoading = false
        toast.error(
          i18next.t('error_message.api.fetch_location_lists_failed', {
            message:
              action.error.message || i18next.t('error_message.unknown_error'),
          }),
        )
      })
      .addCase(addList.pending, (state) => {
        state.isAddingNew = true
      })
      .addCase(addList.fulfilled, (state, action) => {
        state.isAddingNew = false
        state.lists.push({
          ...action.payload,
          locations: action.payload.locations ?? [],
        })
      })
      .addCase(addList.rejected, (state, action) => {
        state.isAddingNew = false
        toast.error(
          i18next.t('error_message.api.add_location_list_failed', {
            message:
              action.error.message || i18next.t('error_message.unknown_error'),
          }),
        )
      })
      .addCase(removeList.fulfilled, (state, action) => {
        state.lists = state.lists.filter((list) => list.id !== action.payload)
      })
      .addCase(removeList.rejected, (state, action) => {
        toast.error(
          i18next.t('error_message.api.remove_location_list_failed', {
            message:
              action.error.message || i18next.t('error_message.unknown_error'),
          }),
        )
      })
      .addCase(renameList.fulfilled, (state, action) => {
        const { listId, newName } = action.payload
        const list = state.lists.find((list) => list.id === listId)
        if (list) {
          list.name = newName
        }
      })
      .addCase(renameList.rejected, (state, action) => {
        toast.error(
          i18next.t('error_message.api.rename_location_list_failed', {
            message:
              action.error.message || i18next.t('error_message.unknown_error'),
          }),
        )
      })
      .addCase(addLocationToList.pending, (state, action) => {
        const { listId } = action.meta.arg
        state.pendingToggles[listId] = true
      })
      .addCase(addLocationToList.fulfilled, (state, action) => {
        const { listId, location } = action.payload
        delete state.pendingToggles[listId]
        const listIndex = state.lists.findIndex((list) => list.id === listId)
        if (listIndex !== -1) {
          state.lists[listIndex].locations.push(location)
        }
      })
      .addCase(addLocationToList.rejected, (state, action) => {
        const { listId } = action.meta.arg
        delete state.pendingToggles[listId]
        toast.error(
          i18next.t('error_message.api.add_location_to_list_failed', {
            message:
              action.error.message || i18next.t('error_message.unknown_error'),
          }),
        )
      })
      .addCase(removeLocationFromList.pending, (state, action) => {
        const { listId } = action.meta.arg
        state.pendingToggles[listId] = false
      })
      .addCase(removeLocationFromList.fulfilled, (state, action) => {
        const { listId, locationId } = action.payload
        delete state.pendingToggles[listId]
        const listIndex = state.lists.findIndex((list) => list.id === listId)
        if (listIndex !== -1) {
          state.lists[listIndex].locations = state.lists[
            listIndex
          ].locations.filter((l) => l.id !== locationId)
        }
      })
      .addCase(removeLocationFromList.rejected, (state, action) => {
        const { listId } = action.meta.arg
        delete state.pendingToggles[listId]
        toast.error(
          i18next.t('error_message.api.remove_location_from_list_failed', {
            message:
              action.error.message || i18next.t('error_message.unknown_error'),
          }),
        )
      })
  },
})

export const { setLastViewedListId, clearLastViewedListId } = saveSlice.actions

export default saveSlice.reducer
