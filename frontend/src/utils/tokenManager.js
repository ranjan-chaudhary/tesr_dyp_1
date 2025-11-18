// Token management utilities
import { authAPI } from '../services/api'
import { store } from '../features/store'
import { refreshToken, logout } from '../features/authSlice'

let isRefreshing = false
let failedQueue = []

const processQueue = (error, token = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error)
    } else {
      resolve(token)
    }
  })
  
  failedQueue = []
}

export const attemptTokenRefresh = async () => {
  if (isRefreshing) {
    return new Promise((resolve, reject) => {
      failedQueue.push({ resolve, reject })
    })
  }

  isRefreshing = true

  try {
    console.log('[TokenManager] Attempting token refresh...')
    const response = await authAPI.refreshToken()
    // Backend returns { success: true, accessToken }; keep fallback for older shapes
    const newToken = response?.data?.accessToken || response?.data?.token

    if (newToken) {
      store.dispatch(refreshToken({ token: newToken }))
      processQueue(null, newToken)
      console.log('[TokenManager] Token refreshed successfully')
      return newToken
    } else {
      throw new Error('No token received from refresh endpoint')
    }
  } catch (error) {
    console.error('[TokenManager] Token refresh failed:', error)
    processQueue(error, null)
    // Do not immediately logout here; let caller handle navigation.
    // We return a rejected promise so the request interceptor can redirect once.
    throw error
  } finally {
    isRefreshing = false
  }
}

export const isTokenExpired = (token) => {
  if (!token) return true
  
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    const currentTime = Date.now() / 1000
    return payload.exp < currentTime
  } catch (error) {
    console.error('[TokenManager] Error parsing token:', error)
    return true
  }
}

export const getTokenFromStorage = () => {
  return localStorage.getItem('token')
}

export const clearToken = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('role')
  localStorage.removeItem('user')
}



