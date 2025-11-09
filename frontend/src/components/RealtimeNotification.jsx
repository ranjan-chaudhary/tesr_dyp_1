import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import socketService from '../services/socket.service.js'
import { Card, CardContent } from './ui/card'
import {
  CheckCircle,
  AlertTriangle,
  Info,
  X,
} from 'lucide-react'

const RealtimeNotification = () => {
  const { isAuthenticated, token, role } = useSelector((state) => ({
    isAuthenticated: state.auth.isAuthenticated,
    token: state.auth.token,
    role: state.auth.role, // 'teacher' | 'student' | 'admin'
  }))

  const [notifications, setNotifications] = useState([])
  const [isVisible, setIsVisible] = useState(false)

  // Ensure socket is connected when authed
  useEffect(() => {
    if (!isAuthenticated || !token) return
    if (!socketService.isSocketConnected()) {
      socketService.connect(token)
    }
  }, [isAuthenticated, token])

  useEffect(() => {
    if (!isAuthenticated) return

    const addNotification = (data) => {
      const notification = {
        id: Date.now(),
        type: data.type || 'info',
        title: data.title || 'Notification',
        message: data.message || '',
        timestamp: new Date().toISOString(),
        read: false,
      }

      setNotifications((prev) => [notification, ...prev.slice(0, 4)]) // keep last 5
      setIsVisible(true)

      // Auto-hide after 5 seconds
      const t = setTimeout(() => setIsVisible(false), 5000)
      return () => clearTimeout(t)
    }

    const onNotification = (data) => {
      addNotification(data)
    }

    const onMarksUpdated = (data) => {
      addNotification({
        type: 'success',
        title: 'Marks Updated',
        message: `Your marks for exam ${data.examId} have been updated`,
      })
    }

    const onExamCreated = (data) => {
      addNotification({
        type: 'info',
        title: 'New Exam',
        message: `A new exam "${data.title}" has been created`,
      })
    }

    const onAttendanceUpdated = (data) => {
      // Only show to admins (adjust if you want teachers/students to see)
      if (role === 'admin') {
        addNotification({
          type: 'info',
          title: 'Attendance Updated',
          message: `Student attendance marked as ${data.status}`,
        })
      }
    }

    // Safely attach listeners (no-op if socket isn't connected yet)
    socketService.on('notification_received', onNotification)
    socketService.on('marks_updated', onMarksUpdated)
    socketService.on('exam_created', onExamCreated)
    socketService.on('attendance_updated', onAttendanceUpdated)

    // Cleanup
    return () => {
      socketService.off('notification_received', onNotification)
      socketService.off('marks_updated', onMarksUpdated)
      socketService.off('exam_created', onExamCreated)
      socketService.off('attendance_updated', onAttendanceUpdated)
    }
  }, [isAuthenticated, role])

  const getIcon = (type) => {
    switch (type) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-500" />
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-yellow-500" />
      case 'error':
        return <AlertTriangle className="w-5 h-5 text-red-500" />
      default:
        return <Info className="w-5 h-5 text-blue-500" />
    }
  }

  const getBackgroundColor = (type) => {
    switch (type) {
      case 'success':
        return 'bg-green-50 border-green-200'
      case 'warning':
        return 'bg-yellow-50 border-yellow-200'
      case 'error':
        return 'bg-red-50 border-red-200'
      default:
        return 'bg-blue-50 border-blue-200'
    }
  }

  const removeNotification = (id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id))
  }

  if (!isVisible || notifications.length === 0) return null

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2 max-w-sm">
      {notifications.slice(0, 3).map((n) => (
        <Card
          key={n.id}
          className={`${getBackgroundColor(n.type)} border shadow-lg transition-all duration-300`}
        >
          <CardContent className="p-4">
            <div className="flex items-start space-x-3">
              {getIcon(n.type)}
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-semibold text-gray-900">{n.title}</h4>
                <p className="text-sm text-gray-600 mt-1">{n.message}</p>
                <p className="text-xs text-gray-400 mt-1">
                  {new Date(n.timestamp).toLocaleTimeString()}
                </p>
              </div>
              <button
                onClick={() => removeNotification(n.id)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
                aria-label="Close notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

export default RealtimeNotification
