// Auth utility functions
export const getToken = () => {
  return localStorage.getItem('token')
}

export const getRole = () => {
  return localStorage.getItem('role')
}

export const getUser = () => {
  const user = localStorage.getItem('user')
  return user ? JSON.parse(user) : null
}

export const isAuthenticated = () => {
  return !!getToken()
}

export const hasRole = (requiredRoles) => {
  const userRole = getRole()
  if (!userRole) return false
  
  if (Array.isArray(requiredRoles)) {
    return requiredRoles.includes(userRole)
  }
  
  return userRole === requiredRoles
}

export const clearAuth = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('role')
  localStorage.removeItem('user')
}
