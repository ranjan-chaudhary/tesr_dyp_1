import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { 
  ChevronLeft, 
  ChevronRight, 
  Calendar, 
  Clock, 
  MapPin, 
  Plus,
  Edit,
  Trash2,
  Filter,
  Users
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useSelector } from 'react-redux'

const TeacherCalendar = () => {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [events, setEvents] = useState([])
  const [viewMode, setViewMode] = useState('month')
  const [showEventModal, setShowEventModal] = useState(false)
  const [editingEvent, setEditingEvent] = useState(null)
  const [filterType, setFilterType] = useState('all')
  const { role } = useSelector(state => state.auth)

  // Sample events data for teachers
  useEffect(() => {
    const sampleEvents = [
      {
        id: 1,
        title: 'Grade 10 Math Exam',
        description: 'Mid-term examination for Grade 10 Mathematics',
        date: new Date(2024, 2, 15),
        time: '09:00 AM',
        endTime: '12:00 PM',
        type: 'exam',
        location: 'Room 101',
        color: 'red',
        class: 'Grade 10A'
      },
      {
        id: 2,
        title: 'Faculty Meeting',
        description: 'Monthly faculty meeting to discuss curriculum updates',
        date: new Date(2024, 2, 18),
        time: '03:00 PM',
        endTime: '04:30 PM',
        type: 'meeting',
        location: 'Conference Room',
        color: 'blue'
      },
      {
        id: 3,
        title: 'Parent-Teacher Conference',
        description: 'Scheduled meetings with parents of Grade 10A students',
        date: new Date(2024, 2, 22),
        time: '02:00 PM',
        endTime: '05:00 PM',
        type: 'conference',
        location: 'Room 101',
        color: 'green'
      },
      {
        id: 4,
        title: 'Professional Development Workshop',
        description: 'Training session on new teaching methodologies',
        date: new Date(2024, 2, 25),
        time: '10:00 AM',
        endTime: '12:00 PM',
        type: 'workshop',
        location: 'Training Center',
        color: 'purple'
      },
      {
        id: 5,
        title: 'Grade 10B Math Class',
        description: 'Regular mathematics class',
        date: new Date(2024, 2, 20),
        time: '11:00 AM',
        endTime: '12:00 PM',
        type: 'class',
        location: 'Room 102',
        color: 'blue',
        class: 'Grade 10B'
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
    
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null)
    }
    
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
    return getEventsForDate(date).length > 0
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
      case 'class':
        return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'meeting':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'conference':
        return 'bg-green-100 text-green-800 border-green-200'
      case 'workshop':
        return 'bg-purple-100 text-purple-800 border-purple-200'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getEventColorDot = (color) => {
    const colorMap = {
      red: 'bg-red-500',
      blue: 'bg-blue-500',
      yellow: 'bg-yellow-500',
      green: 'bg-green-500',
      purple: 'bg-purple-500'
    }
    return colorMap[color] || 'bg-gray-500'
  }

  const formatMonthYear = (date) => {
    return date.toLocaleDateString('en-US', { 
      month: 'long', 
      year: 'numeric' 
    })
  }

  const filteredEvents = events.filter(event => 
    filterType === 'all' || event.type === filterType
  )

  const days = getDaysInMonth(currentDate)
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-2">
          <Calendar className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold">Teacher Calendar</h1>
        </div>
        
        <div className="flex items-center space-x-3">
          {/* View Mode Toggle */}
          <div className="flex bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setViewMode('month')}
              className={cn(
                'px-3 py-1 text-sm rounded-md transition-colors',
                viewMode === 'month' 
                  ? 'bg-white text-primary shadow-sm' 
                  : 'text-gray-600 hover:text-gray-900'
              )}
            >
              Month
            </button>
            <button
              onClick={() => setViewMode('week')}
              className={cn(
                'px-3 py-1 text-sm rounded-md transition-colors',
                viewMode === 'week' 
                  ? 'bg-white text-primary shadow-sm' 
                  : 'text-gray-600 hover:text-gray-900'
              )}
            >
              Week
            </button>
            <button
              onClick={() => setViewMode('day')}
              className={cn(
                'px-3 py-1 text-sm rounded-md transition-colors',
                viewMode === 'day' 
                  ? 'bg-white text-primary shadow-sm' 
                  : 'text-gray-600 hover:text-gray-900'
              )}
            >
              Day
            </button>
          </div>

          {/* Add Event Button */}
          {role === 'admin' && (
            <Button
              onClick={() => setShowEventModal(true)}
              className="flex items-center space-x-2"
            >
              <Plus className="w-4 h-4" />
              <span>Add Event</span>
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Calendar */}
        <div className="lg:col-span-3">
          <Card className="p-6">
            {/* Calendar Header */}
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold">
                {formatMonthYear(currentDate)}
              </h2>
              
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
            <div className="mb-4">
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
                      'relative p-2 text-sm rounded-md transition-colors min-h-[4rem] flex flex-col items-start justify-start',
                      !day && 'cursor-default',
                      day && 'hover:bg-gray-100 cursor-pointer',
                      isToday(day) && 'bg-primary text-primary-foreground font-semibold',
                      isSelected(day) && !isToday(day) && 'bg-primary/10 text-primary font-semibold',
                      !isToday(day) && !isSelected(day) && 'text-gray-700'
                    )}
                  >
                    {day && (
                      <>
                        <span className="text-sm font-medium">{day.getDate()}</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {getEventsForDate(day).slice(0, 2).map(event => (
                            <div
                              key={event.id}
                              className={cn(
                                'w-2 h-2 rounded-full',
                                getEventColorDot(event.color)
                              )}
                              title={event.title}
                            />
                          ))}
                          {getEventsForDate(day).length > 2 && (
                            <div className="text-xs text-gray-500">
                              +{getEventsForDate(day).length - 2}
                            </div>
                          )}
                        </div>
                      </>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Selected Date Events */}
          <Card className="p-4">
            <h3 className="font-semibold mb-3">
              {selectedDate.toLocaleDateString('en-US', { 
                weekday: 'long', 
                month: 'long', 
                day: 'numeric' 
              })}
            </h3>
            
            {getEventsForDate(selectedDate).length === 0 ? (
              <p className="text-gray-500 text-sm">No events scheduled</p>
            ) : (
              <div className="space-y-2">
                {getEventsForDate(selectedDate).map(event => (
                  <div
                    key={event.id}
                    className={cn(
                      'p-3 rounded-md border text-sm',
                      getEventTypeColor(event.type)
                    )}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium">{event.title}</h4>
                        <p className="text-xs mt-1 opacity-80">{event.description}</p>
                        {event.class && (
                          <div className="flex items-center space-x-1 mt-1 text-xs">
                            <Users className="w-3 h-3" />
                            <span>{event.class}</span>
                          </div>
                        )}
                        <div className="flex items-center space-x-3 mt-2 text-xs">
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
                      <div className="flex space-x-1 ml-2">
                        <button className="p-1 hover:bg-white/50 rounded">
                          <Edit className="w-3 h-3" />
                        </button>
                        <button className="p-1 hover:bg-white/50 rounded">
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Event Filters */}
          <Card className="p-4">
            <h3 className="font-semibold mb-3 flex items-center space-x-2">
              <Filter className="w-4 h-4" />
              <span>Filter Events</span>
            </h3>
            
            <div className="space-y-2">
              {[
                { type: 'all', label: 'All Events', count: events.length },
                { type: 'class', label: 'Classes', count: events.filter(e => e.type === 'class').length },
                { type: 'exam', label: 'Exams', count: events.filter(e => e.type === 'exam').length },
                { type: 'meeting', label: 'Meetings', count: events.filter(e => e.type === 'meeting').length },
                { type: 'conference', label: 'Conferences', count: events.filter(e => e.type === 'conference').length },
                { type: 'workshop', label: 'Workshops', count: events.filter(e => e.type === 'workshop').length }
              ].map(filter => (
                <button
                  key={filter.type}
                  onClick={() => setFilterType(filter.type)}
                  className={cn(
                    'w-full text-left px-3 py-2 rounded-md text-sm transition-colors',
                    filterType === filter.type
                      ? 'bg-primary text-primary-foreground'
                      : 'hover:bg-gray-100'
                  )}
                >
                  <div className="flex justify-between items-center">
                    <span>{filter.label}</span>
                    <span className="text-xs opacity-75">({filter.count})</span>
                  </div>
                </button>
              ))}
            </div>
          </Card>

          {/* Upcoming Events */}
          <Card className="p-4">
            <h3 className="font-semibold mb-3">Upcoming Events</h3>
            <div className="space-y-2">
              {events
                .filter(event => event.date >= new Date())
                .sort((a, b) => a.date - b.date)
                .slice(0, 5)
                .map(event => (
                  <div key={event.id} className="flex items-center space-x-3 p-2 hover:bg-gray-50 rounded-md">
                    <div className={cn('w-3 h-3 rounded-full', getEventColorDot(event.color))} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{event.title}</p>
                      <p className="text-xs text-gray-500">
                        {event.date.toLocaleDateString()} at {event.time}
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}

export default TeacherCalendar



