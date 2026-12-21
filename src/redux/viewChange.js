import { fetchFilterCounts } from './filterSlice'
import { fetchMapPoints } from './mapSlice'
import { updateSelection } from './updateSelection'

export const fetchLocations = () => (dispatch, getState) => {
  const state = getState()

  if (state.panorama.streetViewOpen) {
    return
  }

  dispatch(fetchMapPoints())
}

export const muniChanged = (checked) => (dispatch) => {
  dispatch(updateSelection({ muni: checked }))
  dispatch(fetchFilterCounts())
  dispatch(fetchLocations())
}

export const selectionChanged = (types) => (dispatch) => {
  dispatch(updateSelection({ types }))
  dispatch(fetchLocations())
}
