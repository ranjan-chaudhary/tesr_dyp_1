import { Link, useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { cn } from '@/lib/utils'
import {
  Home,
  Users,
  UserCheck,
  FileText,
  BarChart3,
  BookOpen,
  Trophy,
  Briefcase,
  Upload,
  Calendar,
  Settings,
  X,
  Brain,
  Bell,
  CalendarDays,
  CreditCard,
  GraduationCap,
  Table
} from 'lucide-react'

const Sidebar = ({ isOpen, onClose }) => {
  const { role } = useSelector(state => state.auth)
  const location = useLocation()

  const getMenuItems = () => {
    const baseItems = [
      { name: 'Dashboard', href: `/${role}/dashboard`, icon: Home }
    ]

    switch (role) {
      case 'student':
        return [
          ...baseItems,
          { name: 'Attendance', href: '/student/attendance', icon: UserCheck },
          { name: 'Marks', href: '/student/marks', icon: BarChart3 },
          { name: 'Papers', href: '/student/papers', icon: FileText },
          { name: 'Exams', href: '/student/exams', icon: Calendar },
          { name: 'Quizzes', href: '/student/quizzes', icon: Brain },
          { name: 'Toppers', href: '/student/toppers', icon: Trophy },
          { name: 'Career', href: '/student/career', icon: Briefcase },
          { name: 'Notice', href: '/student/notice', icon: Bell },
          { name: 'Event', href: '/student/event', icon: CalendarDays },
          { name: 'Myfees', href: '/student/myfees', icon: CreditCard },
          { name: 'Calendar', href: '/student/calendar', icon: CalendarDays },
          { name: 'Timetable', href: '/student/timetable', icon: Table }
        ]
      case 'teacher':
        return [
          ...baseItems,
          { name: 'My Students', href: '/teacher/my-students', icon: Users },
          { name: 'Attendance', href: '/teacher/attendance', icon: UserCheck },
          { name: 'Upload Marks', href: '/teacher/marks-upload', icon: Upload },
          { name: 'Exams', href: '/teacher/exams', icon: Calendar },
          { name: 'Upload Papers', href: '/teacher/papers', icon: FileText },
          { name: 'Quiz Management', href: '/teacher/quiz-management', icon: Brain },
          { name: 'Notice', href: '/teacher/notice', icon: Bell },
          { name: 'Event', href: '/teacher/event', icon: CalendarDays },
          { name: 'Calendar', href: '/teacher/calendar', icon: CalendarDays },
          { name: 'Timetable', href: '/teacher/timetable', icon: Table }
        ]
      case 'admin':
        return [
          ...baseItems,
          { name: 'Students', href: '/admin/students', icon: Users },
          { name: 'Teachers', href: '/admin/teachers', icon: Users },
          { name: 'Classes', href: '/admin/classes', icon: GraduationCap },
          { name: 'Attendance', href: '/admin/attendance', icon: UserCheck },
          { name: 'Exams', href: '/admin/exams', icon: Calendar },
          { name: 'Notice', href: '/admin/notice', icon: Bell },
          { name: 'Event', href: '/admin/event', icon: CalendarDays },
          { name: 'Fee Allocation', href: '/admin/fee-allocation', icon: CreditCard },
          { name: 'Student Fees', href: '/admin/student-fees', icon: CreditCard },
          { name: 'Calendar', href: '/admin/calendar', icon: CalendarDays },
          { name: 'Timetable', href: '/admin/timetable', icon: Table }
        ]
      default:
        return baseItems
    }
  }

  const menuItems = getMenuItems()

  const handleLinkClick = () => {
    if (onClose) onClose()
  }

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}
      
      {/* Sidebar */}
      <div className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-card text-card-foreground dark:bg-gray-900 shadow-lg border-r transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0",
        isOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        {/* Mobile close button */}
        <div className="flex items-center justify-between p-4 border-b lg:hidden">
          <h2 className="text-lg font-semibold">Menu</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4">
          <nav className="space-y-2">
            {menuItems.map((item) => {
              const Icon = item.icon
              const isActive = location.pathname === item.href
              
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={handleLinkClick}
                  className={cn(
                    'flex items-center space-x-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-foreground hover:bg-muted hover:text-foreground dark:hover:bg-gray-800'
                  )}
                >
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  <span>{item.name}</span>
                </Link>
              )
            })}
          </nav>
        </div>
      </div>
    </>
  )
}

export default Sidebar
