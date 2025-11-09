import { useSelector, useDispatch } from 'react-redux'
import { selectUser, selectUserRole } from '../features/selectors'
import { useNavigate } from 'react-router-dom'
import { logout } from '../features/authSlice'
import { Button } from './ui/button'
import { LogOut, User, GraduationCap, Menu } from 'lucide-react'
import { useState } from 'react'

const Navbar = ({ onMenuToggle }) => {
  const user = useSelector(selectUser)
  const role = useSelector(selectUserRole)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [showUserMenu, setShowUserMenu] = useState(false)

  const handleLogout = () => {
    dispatch(logout())
    navigate('/login')
  }

  const getRoleIcon = () => {
    switch (role) {
      case 'admin':
        return <GraduationCap className="w-4 h-4 sm:w-5 sm:h-5" />
      case 'teacher':
        return <User className="w-4 h-4 sm:w-5 sm:h-5" />
      case 'student':
        return <User className="w-4 h-4 sm:w-5 sm:h-5" />
      default:
        return <User className="w-4 h-4 sm:w-5 sm:h-5" />
    }
  }

  const getRoleLabel = () => {
    return role ? role.charAt(0).toUpperCase() + role.slice(1) : 'User'
  }

  return (
    <nav className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-14 sm:h-16">
          <div className="flex items-center">
            {/* Mobile menu button */}
            <Button
              variant="ghost"
              size="sm"
              onClick={onMenuToggle}
              className="lg:hidden mr-2 p-2"
            >
              <Menu className="w-5 h-5" />
            </Button>
            
            <div className="flex-shrink-0">
              <h1 className="text-lg sm:text-xl font-bold text-primary">Teachstant</h1>
            </div>
          </div>
          
          <div className="flex items-center">
            {/* Desktop user info */}
            <div className="hidden sm:flex items-center space-x-4">
              <div className="flex items-center space-x-2 text-sm text-gray-700">
                {getRoleIcon()}
                <span className="hidden md:inline">{user?.name}</span>
                <span className="text-xs bg-gray-100 px-2 py-1 rounded">
                  {getRoleLabel()}
                </span>
              </div>
              
              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                className="flex items-center space-x-2"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Logout</span>
              </Button>
            </div>

            {/* Mobile user menu */}
            <div className="sm:hidden relative">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center space-x-1 p-2"
              >
                {getRoleIcon()}
                <span className="text-xs">{getRoleLabel()}</span>
              </Button>
              
              {showUserMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 z-50 border">
                  <div className="px-4 py-2 text-sm text-gray-700 border-b">
                    <div className="font-medium">{user?.name}</div>
                    <div className="text-xs text-gray-500">{getRoleLabel()}</div>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-2"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  )
}

export default Navbar
