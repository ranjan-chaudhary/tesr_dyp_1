import { createSelector } from '@reduxjs/toolkit'

// Memoized selectors to prevent unnecessary re-renders
export const selectAuth = (state) => state.auth

export const selectAuthState = createSelector(
  [selectAuth],
  (auth) => ({
    isAuthenticated: auth.isAuthenticated,
    role: auth.role,
    user: auth.user,
    token: auth.token,
    loading: auth.loading,
    error: auth.error
  })
)

export const selectIsAuthenticated = createSelector(
  [selectAuth],
  (auth) => auth.isAuthenticated
)

export const selectUserRole = createSelector(
  [selectAuth],
  (auth) => auth.role
)

export const selectUser = createSelector(
  [selectAuth],
  (auth) => auth.user
)

export const selectAuthLoading = createSelector(
  [selectAuth],
  (auth) => auth.loading
)

export const selectAuthError = createSelector(
  [selectAuth],
  (auth) => auth.error
)



