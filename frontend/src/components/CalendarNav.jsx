import { useState, useEffect } from 'react'
import { ChevronLeft, ChevronRight, Calendar, Clock, MapPin, X, ChevronDown, ChevronUp } from 'lucide-react'
import { cn } from '@/lib/utils'

const CalendarNav = ({ isCollapsed = false, onToggle }) => {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [events, setEvents] = useState([])

  // Sample events data - in real app, this would come from API
  useEffect(() => {
    const sampleEvents = [
      {
        id: 1,
        title: 'Mid-term Exam',
        date: new Date(2024, 2, 15), // March 15, 2024
        time: '09:00 AM',
        type: 'exam',
        location: 'Main Hall'
      },
      {
        id: 2,
        title: 'Science Fair',
        date: new Date(2024, 2, 20), // March 20, 2024
        time: '10:00 AM',
        type: 'event',
        location: 'Auditorium'
      },
      {
        id: 3,
        title: 'Fee Due Date',
        date: new Date(2024, 2, 15), // March 15, 2024
        time: '11:59 PM',
        type: 'fee',
        location: 'Online'
      },
      {
        id: 4,
        title: 'Sports Day',
        date: new Date(2024, 2, 25), // March 25, 2024
        time: '08:00 AM',
        type: 'event',
        location: 'Sports Complex'
      }
    ]
    setEvents(sampleEvents)
  }, [])

  const getDaysInMonth = (date) => {
    const year = date.getFullYear()
    const month = date.getMonth()
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const daysInMonth = lastDay.getDate()
    const startingDayOfWeek = firstDay.getDay()

    const days = []
    
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null)
    }
    
    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day))
    }
    
    return days
  }

  const navigateMonth = (direction) => {
    setCurrentDate(prev => {
      const newDate = new Date(prev)
      newDate.setMonth(prev.getMonth() + direction)
      return newDate
    })
  }

  const isToday = (date) => {
    if (!date) return false
    const today = new Date()
    return date.toDateString() === today.toDateString()
  }

  const isSelected = (date) => {
    if (!date) return false
    return date.toDateString() === selectedDate.toDateString()
  }

  const hasEvents = (date) => {
    if (!date) return false
    return events.some(event => 
      event.date.toDateString() === date.toDateString()
    )
  }

  const getEventsForDate = (date) => {
    if (!date) return []
    return events.filter(event => 
      event.date.toDateString() === date.toDateString()
    )
  }

  const getEventTypeColor = (type) => {
    switch (type) {
      case 'exam':
        return 'bg-red-100 text-red-800 border-red-200'
      case 'event':
        return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'fee':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const formatMonthYear = (date) => {
    return date.toLocaleDateString('en-US', { 
      month: 'long', 
      year: 'numeric' 
    })
  }

  const days = getDaysInMonth(currentDate)
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  return (
    <div className="bg-white border-b shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Calendar Header */}
        <div className="flex items-center justify-between py-3">
          <div className="flex items-center space-x-4">
            <Calendar className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-semibold text-gray-900">
              {formatMonthYear(currentDate)}
            </h2>
            {onToggle && (
              <button
                onClick={onToggle}
                className="p-1 hover:bg-gray-100 rounded-md transition-colors"
              >
                {isCollapsed ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronUp className="w-4 h-4" />
                )}
              </button>
            )}
          </div>
          
          <div className="flex items-center space-x-2">
            <button
              onClick={() => navigateMonth(-1)}
              className="p-2 hover:bg-gray-100 rounded-md transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentDate(new Date())}
              className="px-3 py-1 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
            >
              Today
            </button>
            <button
              onClick={() => navigateMonth(1)}
              className="p-2 hover:bg-gray-100 rounded-md transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Calendar Grid */}
        <div className={cn("pb-4 transition-all duration-300", isCollapsed && "hidden")}>
          {/* Day names header */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {dayNames.map(day => (
              <div key={day} className="text-center text-sm font-medium text-gray-500 py-2">
                {day}
              </div>
            ))}
          </div>
          
          {/* Calendar days */}
          <div className="grid grid-cols-7 gap-1">
            {days.map((day, index) => (
              <button
                key={index}
                onClick={() => day && setSelectedDate(day)}
                className={cn(
                  'relative p-2 text-sm rounded-md transition-colors min-h-[2.5rem] flex flex-col items-center justify-center',
                  !day && 'cursor-default',
                  day && 'hover:bg-gray-100 cursor-pointer',
                  isToday(day) && 'bg-primary text-primary-foreground font-semibold',
                  isSelected(day) && !isToday(day) && 'bg-primary/10 text-primary font-semibold',
                  !isToday(day) && !isSelected(day) && 'text-gray-700'
                )}
              >
                {day && (
                  <>
                    <span>{day.getDate()}</span>
                    {hasEvents(day) && (
                      <div className="absolute bottom-1 left-1/2 transform -translate-x-1/2">
                        <div className="w-1.5 h-1.5 bg-primary rounded-full"></div>
                      </div>
                    )}
                  </>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Selected Date Events */}
        {getEventsForDate(selectedDate).length > 0 && (
          <div className={cn("border-t pt-4 pb-2 transition-all duration-300", isCollapsed && "hidden")}>
            <h3 className="text-sm font-medium text-gray-700 mb-2">
              Events for {selectedDate.toLocaleDateString('en-US', { 
                weekday: 'long', 
                month: 'long', 
                day: 'numeric' 
              })}
            </h3>
            <div className="space-y-2">
              {getEventsForDate(selectedDate).map(event => (
                <div
                  key={event.id}
                  className={cn(
                    'flex items-center justify-between p-2 rounded-md border text-xs',
                    getEventTypeColor(event.type)
                  )}
                >
                  <div className="flex items-center space-x-2">
                    <span className="font-medium">{event.title}</span>
                  </div>
                  <div className="flex items-center space-x-3 text-xs">
                    <div className="flex items-center space-x-1">
                      <Clock className="w-3 h-3" />
                      <span>{event.time}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <MapPin className="w-3 h-3" />
                      <span>{event.location}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default CalendarNav
