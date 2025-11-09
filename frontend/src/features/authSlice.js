// frontend/src/features/authSlice.js
import { createSlice } from '@reduxjs/toolkit'

// Helper: restore saved auth state
const getInitialAuthState = () => {
  const token = localStorage.getItem('token')
  const role = localStorage.getItem('role')
  const user = localStorage.getItem('user')

  const isAuthenticated = !!(token && role && user)

  return {
    token: isAuthenticated ? token : null,
    role: isAuthenticated ? role : null,
    user: isAuthenticated ? JSON.parse(user) : null,
    isAuthenticated,
    loading: false,
    error: null
  }
}

const initialState = getInitialAuthState()

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    loginStart: (state) => {
      state.loading = true
      state.error = null
    },
    loginSuccess: (state, action) => {
      const { token, role, user } = action.payload
      console.log('[Auth] loginSuccess:', { token, role, user })

      state.token = token
      state.role = role
      state.user = user
      state.isAuthenticated = true
      state.loading = false
      state.error = null

      // Persist session
      localStorage.setItem('token', token)
      localStorage.setItem('role', role)
      localStorage.setItem('user', JSON.stringify(user))
    },
    loginFailure: (state, action) => {
      state.loading = false
      state.error = action.payload
      state.token = null
      state.role = null
      state.user = null
      state.isAuthenticated = false
      localStorage.clear()
    },
    logout: (state) => {
      state.token = null
      state.role = null
      state.user = null
      state.isAuthenticated = false
      state.loading = false
      state.error = null
      localStorage.clear()
    },
    clearError: (state) => {
      state.error = null
    },
    restoreAuth: (state) => {
      const token = localStorage.getItem('token')
      const role = localStorage.getItem('role')
      const user = localStorage.getItem('user')

      console.log('[Auth] restoreAuth - token:', !!token, 'role:', role, 'user:', !!user)

      if (token && role && user) {
        state.token = token
        state.role = role
        state.user = JSON.parse(user)
        state.isAuthenticated = true
      } else {
        console.log('[Auth] Incomplete auth state, clearing...')
        state.token = null
        state.role = null
        state.user = null
        state.isAuthenticated = false
        localStorage.clear()
      }
    },
    refreshToken: (state, action) => {
      const { token } = action.payload
      console.log('[Auth] refreshToken - new token:', !!token)
      
      if (token) {
        state.token = token
        localStorage.setItem('token', token)
      }
    },
    setAuthError: (state, action) => {
      state.error = action.payload
    }
  }
})

export const {
  loginStart,
  loginSuccess,
  loginFailure,
  logout,
  clearError,
  restoreAuth,
  refreshToken,
  setAuthError
} = authSlice.actions

export default authSlice.reducer
