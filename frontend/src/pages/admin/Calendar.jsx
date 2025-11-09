import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
  Users,
  Building,
  Save,
  X
} from 'lucide-react'
import { cn } from '@/lib/utils'

const AdminCalendar = () => {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [events, setEvents] = useState([])
  const [viewMode, setViewMode] = useState('month')
  const [showEventModal, setShowEventModal] = useState(false)
  const [editingEvent, setEditingEvent] = useState(null)
  const [filterType, setFilterType] = useState('all')
  
  // Form state for creating/editing events
  const [eventForm, setEventForm] = useState({
    title: '',
    description: '',
    date: '',
    time: '',
    endTime: '',
    type: 'meeting',
    location: '',
    color: 'blue'
  })

  // Sample events data for admin
  useEffect(() => {
    const sampleEvents = [
      {
        id: 1,
        title: 'Board Meeting',
        description: 'Monthly board meeting to discuss school policies and budget',
        date: new Date(2024, 2, 10),
        time: '10:00 AM',
        endTime: '12:00 PM',
        type: 'meeting',
        location: 'Board Room',
        color: 'blue'
      },
      {
        id: 2,
        title: 'School Inspection',
        description: 'Annual inspection by education department officials',
        date: new Date(2024, 2, 15),
        time: '09:00 AM',
        endTime: '04:00 PM',
        type: 'inspection',
        location: 'Entire Campus',
        color: 'red'
      },
      {
        id: 3,
        title: 'Staff Training Program',
        description: 'Professional development training for all teaching staff',
        date: new Date(2024, 2, 20),
        time: '09:00 AM',
        endTime: '05:00 PM',
        type: 'training',
        location: 'Auditorium',
        color: 'purple'
      },
      {
        id: 4,
        title: 'Parent-Teacher Association Meeting',
        description: 'Quarterly PTA meeting to discuss school activities',
        date: new Date(2024, 2, 25),
        time: '06:00 PM',
        endTime: '08:00 PM',
        type: 'pta',
        location: 'Main Hall',
        color: 'green'
      },
      {
        id: 5,
        title: 'Infrastructure Maintenance',
        description: 'Scheduled maintenance of school infrastructure',
        date: new Date(2024, 2, 28),
        time: '08:00 AM',
        endTime: '06:00 PM',
        type: 'maintenance',
        location: 'Various Locations',
        color: 'yellow'
      },
      {
        id: 6,
        title: 'Annual Sports Day',
        description: 'School-wide sports competition and awards ceremony',
        date: new Date(2024, 2, 30),
        time: '08:00 AM',
        endTime: '05:00 PM',
        type: 'event',
        location: 'Sports Complex',
        color: 'orange'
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
      case 'meeting':
        return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'inspection':
        return 'bg-red-100 text-red-800 border-red-200'
      case 'training':
        return 'bg-purple-100 text-purple-800 border-purple-200'
      case 'pta':
        return 'bg-green-100 text-green-800 border-green-200'
      case 'maintenance':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'event':
        return 'bg-orange-100 text-orange-800 border-orange-200'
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
      purple: 'bg-purple-500',
      orange: 'bg-orange-500'
    }
    return colorMap[color] || 'bg-gray-500'
  }

  const handleCreateEvent = () => {
    if (!eventForm.title.trim() || !eventForm.date || !eventForm.time) {
      alert('Please fill in all required fields')
      return
    }

    const newEvent = {
      id: Date.now(),
      ...eventForm,
      date: new Date(eventForm.date)
    }

    setEvents([...events, newEvent])
    setShowEventModal(false)
    setEventForm({
      title: '',
      description: '',
      date: '',
      time: '',
      endTime: '',
      type: 'meeting',
      location: '',
      color: 'blue'
    })
  }

  const handleEditEvent = (event) => {
    setEditingEvent(event)
    setEventForm({
      title: event.title,
      description: event.description,
      date: event.date.toISOString().split('T')[0],
      time: event.time,
      endTime: event.endTime,
      type: event.type,
      location: event.location,
      color: event.color
    })
    setShowEventModal(true)
  }

  const handleUpdateEvent = () => {
    if (!eventForm.title.trim() || !eventForm.date || !eventForm.time) {
      alert('Please fill in all required fields')
      return
    }

    const updatedEvents = events.map(event => 
      event.id === editingEvent.id 
        ? { ...event, ...eventForm, date: new Date(eventForm.date) }
        : event
    )

    setEvents(updatedEvents)
    setShowEventModal(false)
    setEditingEvent(null)
    setEventForm({
      title: '',
      description: '',
      date: '',
      time: '',
      endTime: '',
      type: 'meeting',
      location: '',
      color: 'blue'
    })
  }

  const handleDeleteEvent = (eventId) => {
    if (window.confirm('Are you sure you want to delete this event?')) {
      setEvents(events.filter(event => event.id !== eventId))
    }
  }

  const handleCloseModal = () => {
    setShowEventModal(false)
    setEditingEvent(null)
    setEventForm({
      title: '',
      description: '',
      date: '',
      time: '',
      endTime: '',
      type: 'meeting',
      location: '',
      color: 'blue'
    })
  }

  const handleDateClick = (date) => {
    setSelectedDate(date)
    setEventForm(prev => ({
      ...prev,
      date: date.toISOString().split('T')[0]
    }))
    setShowEventModal(true)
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
          <h1 className="text-2xl font-bold">Admin Calendar</h1>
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
                    onClick={() => day && handleDateClick(day)}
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
                        <button 
                          className="p-1 hover:bg-white/50 rounded"
                          onClick={() => handleEditEvent(event)}
                        >
                          <Edit className="w-3 h-3" />
                        </button>
                        <button 
                          className="p-1 hover:bg-white/50 rounded"
                          onClick={() => handleDeleteEvent(event.id)}
                        >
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
                { type: 'meeting', label: 'Meetings', count: events.filter(e => e.type === 'meeting').length },
                { type: 'inspection', label: 'Inspections', count: events.filter(e => e.type === 'inspection').length },
                { type: 'training', label: 'Training', count: events.filter(e => e.type === 'training').length },
                { type: 'pta', label: 'PTA Events', count: events.filter(e => e.type === 'pta').length },
                { type: 'maintenance', label: 'Maintenance', count: events.filter(e => e.type === 'maintenance').length },
                { type: 'event', label: 'Events', count: events.filter(e => e.type === 'event').length }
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

      {/* Create/Edit Event Modal */}
      {showEventModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold">
                  {editingEvent ? 'Edit Event' : 'Create New Event'}
                </h2>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCloseModal}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              
              <div className="space-y-4">
                <div>
                  <Label htmlFor="title">Event Title *</Label>
                  <Input
                    id="title"
                    value={eventForm.title}
                    onChange={(e) => setEventForm({...eventForm, title: e.target.value})}
                    placeholder="Enter event title"
                  />
                </div>
                
                <div>
                  <Label htmlFor="description">Event Description</Label>
                  <textarea
                    id="description"
                    value={eventForm.description}
                    onChange={(e) => setEventForm({...eventForm, description: e.target.value})}
                    placeholder="Enter event description"
                    className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary min-h-[100px]"
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="date">Event Date *</Label>
                    <Input
                      id="date"
                      type="date"
                      value={eventForm.date}
                      onChange={(e) => setEventForm({...eventForm, date: e.target.value})}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="time">Start Time *</Label>
                    <Input
                      id="time"
                      value={eventForm.time}
                      onChange={(e) => setEventForm({...eventForm, time: e.target.value})}
                      placeholder="e.g., 09:00 AM"
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="endTime">End Time</Label>
                    <Input
                      id="endTime"
                      value={eventForm.endTime}
                      onChange={(e) => setEventForm({...eventForm, endTime: e.target.value})}
                      placeholder="e.g., 05:00 PM"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="location">Location</Label>
                    <Input
                      id="location"
                      value={eventForm.location}
                      onChange={(e) => setEventForm({...eventForm, location: e.target.value})}
                      placeholder="Enter event location"
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="type">Event Type</Label>
                    <select
                      id="type"
                      value={eventForm.type}
                      onChange={(e) => setEventForm({...eventForm, type: e.target.value})}
                      className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="meeting">Meeting</option>
                      <option value="inspection">Inspection</option>
                      <option value="training">Training</option>
                      <option value="pta">PTA Event</option>
                      <option value="maintenance">Maintenance</option>
                      <option value="event">Event</option>
                    </select>
                  </div>
                  
                  <div>
                    <Label htmlFor="color">Event Color</Label>
                    <select
                      id="color"
                      value={eventForm.color}
                      onChange={(e) => setEventForm({...eventForm, color: e.target.value})}
                      className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="blue">Blue</option>
                      <option value="green">Green</option>
                      <option value="red">Red</option>
                      <option value="yellow">Yellow</option>
                      <option value="purple">Purple</option>
                      <option value="orange">Orange</option>
                    </select>
                  </div>
                </div>
              </div>
              
              <div className="flex justify-end space-x-2 mt-6">
                <Button
                  variant="outline"
                  onClick={handleCloseModal}
                >
                  Cancel
                </Button>
                <Button 
                  onClick={editingEvent ? handleUpdateEvent : handleCreateEvent}
                  className="flex items-center space-x-2"
                >
                  <Save className="w-4 h-4" />
                  <span>{editingEvent ? 'Update Event' : 'Create Event'}</span>
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}

export default AdminCalendar
