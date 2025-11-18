import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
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
  Search
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { studentsAPI, eventsAPI, noticesAPI } from '@/services/api'

const CalendarPage = () => {
  const { user } = useSelector(state => state.auth)
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [events, setEvents] = useState([])
  const [viewMode, setViewMode] = useState('month') // month, week, day
  const [showEventModal, setShowEventModal] = useState(false)
  const [editingEvent, setEditingEvent] = useState(null)
  const [filterType, setFilterType] = useState('all')
  const [assignedClass, setAssignedClass] = useState(null)

  // Build events from the student's assigned class timetable (ClassTeacher)
  useEffect(() => {
    if (!assignedClass || !Array.isArray(assignedClass.classTeachers)) {
      // Remove only class-type events; preserve announcements
      setEvents(prev => prev.filter(e => e.type !== 'class'))
      return
    }
    const today = new Date()
    const nextDateForWeekday = (weekday) => {
      const d = new Date(today)
      const delta = (weekday - d.getDay() + 7) % 7
      d.setDate(d.getDate() + delta)
      d.setHours(0,0,0,0)
      return d
    }
    const dayIndex = (val) => {
      if (val == null) return null
      const map = { sunday:0,monday:1,tuesday:2,wednesday:3,thursday:4,friday:5,saturday:6 }
      const s = String(val).toLowerCase()
      if (map.hasOwnProperty(s)) return map[s]
      const n = Number(s)
      return isNaN(n) ? null : n
    }
    const mapped = []
    const dedupe = new Set()
    for (const ct of assignedClass.classTeachers) {
      const title = `${ct.subject || 'Class'}${assignedClass.name ? ` (${assignedClass.name})` : ''}`
      const pushEvent = (weekday) => {
        const date = nextDateForWeekday(weekday)
        const key = `${weekday}|${title}|${ct.startTime || ''}|${ct.endTime || ''}`
        if (dedupe.has(key)) return
        dedupe.add(key)
        mapped.push({
          id: ct.id + '-' + weekday,
          title,
          description: '',
          date,
          time: ct.startTime || '--:--',
          endTime: ct.endTime || '--:--',
          type: 'class',
          location: 'Classroom',
          color: 'blue'
        })
      }
      if (Array.isArray(ct.days) && ct.days.length > 0) {
        ct.days.forEach(d => {
          const idx = dayIndex(d)
          if (idx != null) pushEvent(idx)
        })
      } else if (ct.dayOfWeek) {
        const idx = dayIndex(ct.dayOfWeek)
        if (idx != null) pushEvent(idx)
      } else {
        // Skip entries without a day to avoid duplicates
        continue
      }
    }
    // Merge: replace class-type events, keep event/notice types
    setEvents(prev => {
      const nonClass = prev.filter(e => e.type !== 'class')
      // dedupe keys across both
      const dedupe = new Set(nonClass.map(it => `${(it.date instanceof Date ? it.date.toDateString() : String(it.date))}|${it.type}|${it.title}|${it.time}|${it.endTime}`))
      const merged = [...nonClass]
      for (const it of mapped) {
        const key = `${(it.date instanceof Date ? it.date.toDateString() : String(it.date))}|${it.type}|${it.title}|${it.time}|${it.endTime}`
        if (dedupe.has(key)) continue
        dedupe.add(key)
        merged.push(it)
      }
      return merged
    })
  }, [assignedClass])

  // Fetch admin Events and Notices visible to this student and merge into calendar
  useEffect(() => {
    const loadAnnouncements = async () => {
      try {
        const todayIso = new Date().toISOString().slice(0, 10)
        const [evRes, noRes] = await Promise.all([
          eventsAPI.getAll({ after: todayIso }),
          noticesAPI.getAll({ after: todayIso })
        ])
        const evRaw = Array.isArray(evRes?.data?.data) ? evRes.data.data : (Array.isArray(evRes?.data) ? evRes.data : [])
        const noRaw = Array.isArray(noRes?.data?.data) ? noRes.data.data : (Array.isArray(noRes?.data) ? noRes.data : [])
        const mappedEvents = (evRaw || []).map(e => ({
          id: e.id,
          title: e.title,
          description: e.description || '',
          date: e.date ? new Date(e.date) : new Date(),
          time: e.startTime || '--:--',
          endTime: e.endTime || '--:--',
          type: 'event',
          location: e.location || 'Campus',
          color: 'green'
        }))
        const mappedNotices = (noRaw || []).map(n => ({
          id: n.id,
          title: n.title,
          description: n.content || '',
          date: n.date ? new Date(n.date) : new Date(),
          time: '',
          endTime: '',
          type: 'notice',
          location: 'Notice',
          color: 'yellow'
        }))
        // Merge with existing class timetable events and dedupe
        setEvents(prev => {
          const all = [...prev, ...mappedEvents, ...mappedNotices]
          const seen = new Set()
          const out = []
          for (const it of all) {
            const key = `${(it.date instanceof Date ? it.date.toDateString() : String(it.date))}|${it.type}|${it.title}|${it.time}|${it.endTime}`
            if (seen.has(key)) continue
            seen.add(key)
            out.push(it)
          }
          return out
        })
      } catch {
        // Ignore fetch errors to avoid breaking calendar
      }
    }
    loadAnnouncements()
  }, [])

  // Resolve student's assigned class to display on calendar
  useEffect(() => {
    const loadClass = async () => {
      try {
        const res = await studentsAPI.getMyClass()
        const myClass = res?.data?.data || res?.data || null
        setAssignedClass(myClass || null)
      } catch (e) {
        setAssignedClass(null)
      }
    }
    if (user?.id) loadClass()
  }, [user])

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
      case 'event':
        return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'notice':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'fee':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200'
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
          <h1 className="text-2xl font-bold">Calendar</h1>
        </div>

        {assignedClass ? (
          <div className="px-3 py-1 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
            <span className="font-medium mr-2">Class:</span>
            <span>{assignedClass.name || `Grade ${assignedClass.grade}${assignedClass.section || ''}`}</span>
          </div>
        ) : (
          <div className="px-3 py-1 rounded-md bg-yellow-50 text-yellow-700 border border-yellow-200">
            <span className="font-medium">No class assigned</span>
          </div>
        )}
        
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
          <Button
            onClick={() => setShowEventModal(true)}
            className="flex items-center space-x-2"
          >
            <Plus className="w-4 h-4" />
            <span>Add Event</span>
          </Button>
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
                { type: 'exam', label: 'Exams', count: events.filter(e => e.type === 'exam').length },
                { type: 'event', label: 'Events', count: events.filter(e => e.type === 'event').length },
                { type: 'fee', label: 'Fees', count: events.filter(e => e.type === 'fee').length },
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

          {/* Upcoming Class Schedule */}
          <Card className="p-4">
            <h3 className="font-semibold mb-3">Upcoming Class Schedule</h3>
            <div className="space-y-2">
              {events
                .filter(event => event.type === 'class' && event.date >= new Date())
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

export default CalendarPage



