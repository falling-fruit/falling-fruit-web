import { create } from 'axios'
import { matchPath } from 'react-router'

import { paths } from './apiSchema'
import persistentStore from './persistentStore'

const instance = create({
  baseURL: import.meta.env.REACT_APP_API_URL,
  params: {
    api_key: import.meta.env.REACT_APP_API_KEY,
  },
  paramsSerializer: {
    serialize: (params: Record<string, unknown>) => {
      const searchParams = new URLSearchParams()
      Object.entries(params).forEach(([key, value]) => {
        if (value === undefined || value === null) {
          return
        }
        searchParams.append(
          key,
          Array.isArray(value) ? value.join(',') : String(value),
        )
      })
      return searchParams.toString()
    },
  },
})

instance.interceptors.request.use((config) => {
  const anonymousGetUrls = [
    '/types',
    '/types/counts',
    '/locations/changes',
    '/reviews/:id',
    '/clusters',
    '/imports/:id',
    '/imports',
    '/users/:id',
  ]

  const isAnonymous =
    config.method === 'get' &&
    config.url &&
    matchPath(config.url, { path: anonymousGetUrls }) &&
    !matchPath(config.url, { path: '/types/:id(\\d+)' })

  const accessToken = persistentStore.getAccessToken()

  if (accessToken && !isAnonymous) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }

  return config
})

// Singleton so we don't try to refresh twice
let refreshTokenPromise: Promise<void> | null = null

const refreshAccessToken = (refreshToken: string): Promise<void> => {
  if (!refreshTokenPromise) {
    refreshTokenPromise = refreshUserToken(refreshToken)
      .then((newToken) => persistentStore.renewToken(newToken))
      .finally(() => {
        refreshTokenPromise = null
      })
  }

  return refreshTokenPromise
}

instance.interceptors.response.use(
  (response) => response?.data,
  async (error) => {
    const originalRequest = error.config
    if (
      error.response &&
      error.response.status === 401 &&
      error.response.data.error === 'Expired access token' &&
      !originalRequest._retry
    ) {
      const refreshToken = persistentStore.getRefreshToken()

      if (refreshToken) {
        originalRequest._retry = true

        await refreshAccessToken(refreshToken)

        return instance(originalRequest)
      }
    }
    if (error?.response?.data?.error) {
      throw { ...error, message: error.response.data.error }
    } else {
      throw error
    }
  },
)

export const addUser = (
  data: paths['/user']['post']['requestBody']['content']['application/json'],
) => instance.post('/user', data)

export const editUser = (
  data: paths['/user']['put']['requestBody']['content']['application/json'],
) => instance.put('/user', data)

export const getUser = () => instance.get('/user')

export const deleteUser = () => instance.delete('/user')

export const confirmUser = (token: string) =>
  instance.post('/user/confirmation', { token })

export const requestConfirmUser = (data: any) =>
  instance.post('/user/confirmation/retry', data)

export const resetPassword = (data: any) => instance.put('/user/password', data)

export const requestResetPassword = (data: any) =>
  instance.post('/user/password/reset', data)

export const getUserToken = (username: string, password: string) => {
  const formData = new FormData()
  formData.append('username', username)
  formData.append('password', password)

  return instance.post('/user/token', formData)
}

const refreshUserToken = (refreshToken: string) => {
  const formData = new FormData()
  formData.append('refresh_token', refreshToken)
  return instance.post('/user/token/refresh', formData)
}

export const getClusters = (
  params: paths['/clusters']['get']['parameters']['query'],
) => instance.get('/clusters', { params })

export const getLocations = (
  params: paths['/locations']['get']['parameters']['query'],
) => instance.get('/locations', { params })

export const getLocationsCount = (
  params: paths['/locations/count']['get']['parameters']['query'],
) => instance.get('/locations/count', { params })

export const addLocation = (
  data: paths['/locations']['post']['requestBody']['content']['application/json'],
) => instance.post('/locations', data)

export const getLocationById = (
  id: paths['/locations/{id}']['get']['parameters']['path']['id'],
  embed: paths['/locations/{id}']['get']['parameters']['query']['embed'],
) => instance.get(`/locations/${id}`, { params: { embed } })

export const editLocation = (
  id: paths['/locations/{id}']['put']['parameters']['path']['id'],
  data: paths['/locations/{id}']['put']['requestBody']['content']['application/json'],
) => instance.put(`/locations/${id}`, data)

export const deleteLocation = (
  id: paths['/locations/{id}']['put']['parameters']['path']['id'],
) => instance.delete(`/locations/${id}`)

export const getLocationsChanges = (
  params: paths['/locations/changes']['get']['parameters']['query'],
) => instance.get('/locations/changes', { params })

const getLists = (
  params?: paths['/locations/lists']['get']['parameters']['query'],
) => instance.get('/locations/lists', { params })

export const getListsWithLocations = () => getLists({ embed: ['locations'] })

export const addList = (
  data: paths['/locations/lists']['post']['requestBody']['content']['application/json'],
) => instance.post('/locations/lists', data)

export const editList = (
  listId: paths['/locations/lists/{list_id}']['put']['parameters']['path']['list_id'],
  data: paths['/locations/lists/{list_id}']['put']['requestBody']['content']['application/json'],
) => instance.put(`/locations/lists/${listId}`, data)

export const removeList = (
  listId: paths['/locations/lists/{list_id}']['delete']['parameters']['path']['list_id'],
) => instance.delete(`/locations/lists/${listId}`)

export const addLocationToList = (
  locationId: paths['/locations/{id}/lists/{list_id}']['post']['parameters']['path']['id'],
  listId: paths['/locations/{id}/lists/{list_id}']['post']['parameters']['path']['list_id'],
) => instance.post(`/locations/${locationId}/lists/${listId}`)

export const removeLocationFromList = (
  locationId: paths['/locations/{id}/lists/{list_id}']['delete']['parameters']['path']['id'],
  listId: paths['/locations/{id}/lists/{list_id}']['delete']['parameters']['path']['list_id'],
) => instance.delete(`/locations/${locationId}/lists/${listId}`)

export const getTypes = () => instance.get('/types')

export const getTypeCounts = (
  params: paths['/types/counts']['get']['parameters']['query'],
) => instance.get('/types/counts', { params })

export const getTypeById = (
  id: paths['/types/{id}']['get']['parameters']['path']['id'],
) => instance.get(`/types/${id}`)

export const editType = (
  id: paths['/types/{id}']['put']['parameters']['path']['id'],
  data: paths['/types/{id}']['put']['requestBody']['content']['application/json'],
) => instance.put(`/types/${id}`, data)

export const deleteType = (
  id: paths['/types/{id}']['delete']['parameters']['path']['id'],
) => instance.delete(`/types/${id}`)

export const mergeType = (
  id: paths['/types/{id}/merge']['post']['parameters']['path']['id'],
  intoId: paths['/types/{id}/merge']['post']['requestBody']['content']['application/json']['into_id'],
) => instance.post(`/types/${id}/merge`, { into_id: intoId })

export const addType = (
  data: paths['/types']['post']['requestBody']['content']['application/json'],
) => instance.post('/types', data)

export const getReviewById = (
  id: paths['/reviews/{id}']['get']['parameters']['path']['id'],
) => instance.get(`/reviews/${id}`)

export const addReview = (
  locationId: paths['/locations/{id}/reviews']['post']['parameters']['path']['id'],
  data: paths['/locations/{id}/reviews']['post']['requestBody']['content']['application/json'],
) => instance.post(`/locations/${locationId}/reviews`, data)

export const editReview = (
  id: paths['/reviews/{id}']['put']['parameters']['path']['id'],
  data: paths['/reviews/{id}']['put']['requestBody']['content']['application/json'],
) => instance.put(`/reviews/${id}`, data)

export const deleteReview = (id: any) => instance.delete(`/reviews/${id}`)

export const addPhoto = (
  file: paths['/photos']['post']['requestBody']['content']['multipart/form-data']['file'],
) => {
  const formData = new FormData()
  formData.append('file', file)
  return instance.post('/photos', formData)
}

export const addReport = (
  data: paths['/reports']['post']['requestBody']['content']['application/json'],
) => instance.post('/reports', data)

export const getOpenReports = () => instance.get('/reports/open')

export const getResolvedReports = (
  params?: NonNullable<
    paths['/reports/resolved']['get']['parameters']['query']
  >,
) => instance.get('/reports/resolved', { params })

export const resolveReports = (
  data: paths['/reports/resolution']['post']['requestBody']['content']['application/json'],
  notifyReporters?: NonNullable<
    paths['/reports/resolution']['post']['parameters']['query']
  >['notify_reporters'],
) =>
  instance.post('/reports/resolution', data, {
    params: { notify_reporters: notifyReporters },
  })

export const setLocationVisibility = (
  id: paths['/locations/{id}']['put']['parameters']['path']['id'],
  hidden: boolean,
) => instance.put(`/locations/${id}`, { hidden })

export const getImports = () => instance.get(`/imports`)

export const getImportById = (
  id: paths['/imports/{id}']['get']['parameters']['path']['id'],
) => instance.get(`/imports/${id}`)

export const getUserById = (
  id: paths['/users/{id}']['get']['parameters']['path']['id'],
) => instance.get(`/users/${id}`)
