import { useSelector } from 'react-redux'
import { selectIsAuthenticated, selectUserRole } from '../features/selectors'
import { Navigate, useLocation } from 'react-router-dom'

const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const isAuthenticated = useSelector(selectIsAuthenticated)
  const role = useSelector(selectUserRole)
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    // Redirect to appropriate dashboard based on role
    const dashboardPath = `/${role}/dashboard`
    return <Navigate to={dashboardPath} replace />
  }

  return children
}

export default ProtectedRoute
