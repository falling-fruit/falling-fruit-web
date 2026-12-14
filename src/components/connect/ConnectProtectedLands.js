import { useEffect } from 'react'
import { useDispatch } from 'react-redux'

import { fetchProtectedLands } from '../../redux/protectedLandSlice'

const ConnectProtectedLands = () => {
  const dispatch = useDispatch()

  useEffect(() => {
    dispatch(fetchProtectedLands())
  }, [dispatch])

  return null
}

export default ConnectProtectedLands
