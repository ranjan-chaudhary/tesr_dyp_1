import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CalendarDays, MapPin, Clock, Users, Plus, Edit, Trash2, Filter, Save, X } from 'lucide-react'
import { eventsAPI, classesAPI } from '@/services/api'

const AdminEvent = () => {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [filterType, setFilterType] = useState('all')
  const [editingEvent, setEditingEvent] = useState(null)
  
  // Form state for creating/editing events
  const [eventForm, setEventForm] = useState({
    title: '',
    description: '',
    date: '',
    time: '',
    location: '',
    category: 'academic',
    status: 'upcoming',
    participants: 0,
    organizer: '',
    budget: 0,
    audience: 'ALL',      // ALL | CLASS
    classId: ''           // required when audience = CLASS
  })
  const [classes, setClasses] = useState([])

  useEffect(() => {
    const load = async () => {
      try {
        const res = await eventsAPI.getAll()
        const raw = Array.isArray(res?.data?.data) ? res.data.data : (Array.isArray(res?.data) ? res.data : [])
        const mapped = (raw || []).map(e => ({
          id: e.id,
          title: e.title,
          description: e.description || '',
          date: e.date ? String(e.date).slice(0,10) : '',
          time: [e.startTime, e.endTime].filter(Boolean).join(' - '),
          location: e.location || '',
          category: 'academic',
          status: 'upcoming',
          participants: 0,
          organizer: 'Admin',
          budget: 0
        }))
        setEvents(mapped)
        // Load classes for audience=CLASS targeting
        const classRes = await classesAPI.getAll()
        const classRaw = Array.isArray(classRes?.data?.data) ? classRes.data.data : (Array.isArray(classRes?.data) ? classRes.data : [])
        setClasses(classRaw || [])
      } catch {
        setEvents([])
      } finally {
      setLoading(false)
      }
    }
    load()
  }, [])

  const getCategoryColor = (category) => {
    switch (category) {
      case 'sports':
        return 'bg-orange-100 text-orange-800 border-orange-200'
      case 'academic':
        return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'cultural':
        return 'bg-purple-100 text-purple-800 border-purple-200'
      case 'meeting':
        return 'bg-green-100 text-green-800 border-green-200'
      case 'workshop':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'celebration':
        return 'bg-pink-100 text-pink-800 border-pink-200'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'upcoming':
        return 'bg-green-100 text-green-800'
      case 'ongoing':
        return 'bg-yellow-100 text-yellow-800'
      case 'completed':
        return 'bg-gray-100 text-gray-800'
      case 'cancelled':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const handleCreateEvent = async () => {
    if (!eventForm.title.trim() || !eventForm.description.trim() || !eventForm.date || !eventForm.time) {
      alert('Please fill in all required fields')
      return
    }
    if (eventForm.audience === 'CLASS' && !eventForm.classId) {
      alert('Please select a class for CLASS audience')
      return
    }

    // Split "HH:MM - HH:MM" or similar
    const parts = String(eventForm.time).split('-')
    const start = parts[0]?.trim() || ''
    const end = parts[1]?.trim() || ''
    try {
      const payload = {
        title: eventForm.title.trim(),
        description: eventForm.description.trim(),
        date: eventForm.date,
        startTime: start,
        endTime: end,
        location: eventForm.location || '',
        audience: eventForm.audience || 'ALL',
        classId: eventForm.audience === 'CLASS' ? (eventForm.classId || null) : null,
      }
      const res = await eventsAPI.create(payload)
      const created = res?.data?.data || res?.data
      setEvents(prev => [
        {
          id: created?.id || Date.now(),
          title: payload.title,
          description: payload.description,
          date: payload.date,
          time: [payload.startTime, payload.endTime].filter(Boolean).join(' - '),
          location: payload.location,
          category: 'academic',
          status: 'upcoming',
      participants: parseInt(eventForm.participants) || 0,
          organizer: 'Admin',
      budget: parseInt(eventForm.budget) || 0
        },
        ...prev
      ])
    setShowCreateModal(false)
    setEventForm({
      title: '',
      description: '',
      date: '',
      time: '',
      location: '',
      category: 'academic',
      status: 'upcoming',
      participants: 0,
      organizer: '',
        budget: 0,
        audience: 'ALL',
        classId: ''
    })
    } catch (e) {
      alert('Failed to create event')
    }
  }

  // Inject Audience + Class selectors in the form UI (inside modal content)
  // Add below the Location input group

  const handleEditEvent = (event) => {
    setEditingEvent(event)
    setEventForm({
      title: event.title,
      description: event.description,
      date: event.date,
      time: event.time,
      location: event.location,
      category: event.category,
      status: event.status,
      participants: event.participants,
      organizer: event.organizer,
      budget: event.budget
    })
    setShowCreateModal(true)
  }

  const handleUpdateEvent = () => {
    if (!eventForm.title.trim() || !eventForm.description.trim() || !eventForm.date || !eventForm.time) {
      alert('Please fill in all required fields')
      return
    }

    const updatedEvents = events.map(event => 
      event.id === editingEvent.id 
        ? { ...event, ...eventForm, participants: parseInt(eventForm.participants) || 0, budget: parseInt(eventForm.budget) || 0 }
        : event
    )

    setEvents(updatedEvents)
    setShowCreateModal(false)
    setEditingEvent(null)
    setEventForm({
      title: '',
      description: '',
      date: '',
      time: '',
      location: '',
      category: 'academic',
      status: 'upcoming',
      participants: 0,
      organizer: '',
      budget: 0
    })
  }

  const handleDeleteEvent = (eventId) => {
    if (window.confirm('Are you sure you want to delete this event?')) {
      setEvents(events.filter(event => event.id !== eventId))
    }
  }

  const handleCloseModal = () => {
    setShowCreateModal(false)
    setEditingEvent(null)
    setEventForm({
      title: '',
      description: '',
      date: '',
      time: '',
      location: '',
      category: 'academic',
      status: 'upcoming',
      participants: 0,
      organizer: '',
      budget: 0
    })
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount)
  }

  // Apply category filter first, then compute sections and stats
  const filteredEvents = events.filter(event => filterType === 'all' || event.category === filterType)
  const upcomingEvents = filteredEvents.filter(event => event.status === 'upcoming')
  const completedEvents = filteredEvents.filter(event => event.status === 'completed')

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center space-x-2 mb-6">
          <CalendarDays className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold">Admin Events</h1>
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="h-40 bg-gray-200 rounded-lg"></div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-2">
          <CalendarDays className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold">Admin Events</h1>
        </div>
        
        <Button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center space-x-2"
        >
          <Plus className="w-4 h-4" />
          <span>Create Event</span>
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Events</p>
              <p className="text-2xl font-bold text-gray-900">{filteredEvents.length}</p>
            </div>
            <CalendarDays className="w-8 h-8 text-gray-400" />
          </div>
        </Card>
        
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Upcoming</p>
              <p className="text-2xl font-bold text-green-600">{upcomingEvents.length}</p>
            </div>
            <Clock className="w-8 h-8 text-green-400" />
          </div>
        </Card>
        
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Participants</p>
              <p className="text-2xl font-bold text-blue-600">
                {filteredEvents.reduce((sum, event) => sum + (event.participants || 0), 0)}
              </p>
            </div>
            <Users className="w-8 h-8 text-blue-400" />
          </div>
        </Card>
        
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Budget</p>
              <p className="text-2xl font-bold text-purple-600">
                {formatCurrency(filteredEvents.reduce((sum, event) => sum + (event.budget || 0), 0))}
              </p>
            </div>
            <MapPin className="w-8 h-8 text-purple-400" />
          </div>
        </Card>
      </div>

      {/* Event Filters */}
      <Card className="p-4 mb-6">
        <div className="flex items-center space-x-4">
          <Filter className="w-5 h-5 text-gray-500" />
          <span className="font-medium text-gray-700">Filter by Category:</span>
          <div className="flex space-x-2">
            {[
              { type: 'all', label: 'All Events' },
              { type: 'sports', label: 'Sports' },
              { type: 'academic', label: 'Academic' },
              { type: 'cultural', label: 'Cultural' },
              { type: 'meeting', label: 'Meetings' },
              { type: 'workshop', label: 'Workshops' },
              { type: 'celebration', label: 'Celebrations' }
            ].map(filter => (
              <button
                key={filter.type}
                onClick={() => setFilterType(filter.type)}
                className={`px-3 py-1 text-sm rounded-md transition-colors ${
                  filterType === filter.type
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Upcoming Events */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold mb-4 text-gray-800">Upcoming Events</h2>
        <div className="space-y-4">
          {upcomingEvents.length === 0 ? (
            <Card className="p-8 text-center">
              <CalendarDays className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-600 mb-2">No Upcoming Events</h3>
              <p className="text-gray-500">Create your first event to get started.</p>
            </Card>
          ) : (
            upcomingEvents.map((event) => (
              <Card key={event.id} className="p-6 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">{event.title}</h3>
                    <p className="text-gray-700 mb-4 leading-relaxed">{event.description}</p>
                  </div>
                  
                  <div className="flex space-x-2 ml-4">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleEditEvent(event)}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="text-red-600 hover:text-red-700"
                      onClick={() => handleDeleteEvent(event.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm text-gray-600 mb-4">
                  <div className="flex items-center space-x-2">
                    <CalendarDays className="w-4 h-4" />
                    <span>{new Date(event.date).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Clock className="w-4 h-4" />
                    <span>{event.time}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <MapPin className="w-4 h-4" />
                    <span>{event.location}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Users className="w-4 h-4" />
                    <span>{event.participants} participants</span>
                  </div>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getCategoryColor(event.category)}`}>
                      {event.category}
                    </span>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(event.status)}`}>
                      {event.status}
                    </span>
                  </div>
                  
                  <div className="text-sm text-gray-600">
                    <span className="font-medium">Budget: </span>
                    <span className="text-green-600 font-semibold">{formatCurrency(event.budget)}</span>
                    <span className="ml-4 font-medium">Organizer: </span>
                    <span>{event.organizer}</span>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>

      {/* Recent Events */}
      <div>
        <h2 className="text-xl font-semibold mb-4 text-gray-800">Recent Events</h2>
        <div className="space-y-4">
          {completedEvents.length === 0 ? (
            <Card className="p-8 text-center">
              <CalendarDays className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-600 mb-2">No Recent Events</h3>
              <p className="text-gray-500">Completed events will appear here.</p>
            </Card>
          ) : (
            completedEvents.map((event) => (
              <Card key={event.id} className="p-6 bg-gray-50 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-700 mb-2">{event.title}</h3>
                    <p className="text-gray-600 mb-4 leading-relaxed">{event.description}</p>
                  </div>
                  
                  <div className="flex space-x-2 ml-4">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleEditEvent(event)}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="text-red-600 hover:text-red-700"
                      onClick={() => handleDeleteEvent(event.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm text-gray-500 mb-4">
                  <div className="flex items-center space-x-2">
                    <CalendarDays className="w-4 h-4" />
                    <span>{new Date(event.date).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Clock className="w-4 h-4" />
                    <span>{event.time}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <MapPin className="w-4 h-4" />
                    <span>{event.location}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Users className="w-4 h-4" />
                    <span>{event.participants} participants</span>
                  </div>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getCategoryColor(event.category)}`}>
                      {event.category}
                    </span>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(event.status)}`}>
                      {event.status}
                    </span>
                  </div>
                  
                  <div className="text-sm text-gray-500">
                    <span className="font-medium">Budget: </span>
                    <span className="text-green-600 font-semibold">{formatCurrency(event.budget)}</span>
                    <span className="ml-4 font-medium">Organizer: </span>
                    <span>{event.organizer}</span>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>

      {/* Create/Edit Event Modal */}
      {showCreateModal && (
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
                  <Label htmlFor="description">Event Description *</Label>
                  <textarea
                    id="description"
                    value={eventForm.description}
                    onChange={(e) => setEventForm({...eventForm, description: e.target.value})}
                    placeholder="Enter event description"
                    className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary min-h-[120px]"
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
                    <Label htmlFor="time">Event Time *</Label>
                    <Input
                      id="time"
                      value={eventForm.time}
                      onChange={(e) => setEventForm({...eventForm, time: e.target.value})}
                      placeholder="e.g., 09:00 AM - 05:00 PM"
                    />
                  </div>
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

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="audience">Audience</Label>
                    <select
                      id="audience"
                      value={eventForm.audience}
                      onChange={(e) => setEventForm({ ...eventForm, audience: e.target.value })}
                      className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="ALL">All Students & Teachers</option>
                      <option value="CLASS">Specific Class</option>
                    </select>
                  </div>
                  {eventForm.audience === 'CLASS' && (
                    <div>
                      <Label htmlFor="classId">Class</Label>
                      <select
                        id="classId"
                        value={eventForm.classId}
                        onChange={(e) => setEventForm({ ...eventForm, classId: e.target.value })}
                        className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                      >
                        <option value="">Select class</option>
                        {classes.map(cls => (
                          <option key={cls.id} value={cls.id}>
                            {cls.name || `${cls.grade || ''}${cls.section || ''}`.trim()}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="category">Category</Label>
                    <select
                      id="category"
                      value={eventForm.category}
                      onChange={(e) => setEventForm({...eventForm, category: e.target.value})}
                      className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="academic">Academic</option>
                      <option value="sports">Sports</option>
                      <option value="cultural">Cultural</option>
                      <option value="meeting">Meeting</option>
                      <option value="workshop">Workshop</option>
                      <option value="celebration">Celebration</option>
                    </select>
                  </div>
                  
                  <div>
                    <Label htmlFor="status">Status</Label>
                    <select
                      id="status"
                      value={eventForm.status}
                      onChange={(e) => setEventForm({...eventForm, status: e.target.value})}
                      className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="upcoming">Upcoming</option>
                      <option value="ongoing">Ongoing</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                  
                  <div>
                    <Label htmlFor="participants">Expected Participants</Label>
                    <Input
                      id="participants"
                      type="number"
                      value={eventForm.participants}
                      onChange={(e) => setEventForm({...eventForm, participants: e.target.value})}
                      placeholder="0"
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="organizer">Organizer</Label>
                    <Input
                      id="organizer"
                      value={eventForm.organizer}
                      onChange={(e) => setEventForm({...eventForm, organizer: e.target.value})}
                      placeholder="Enter organizer name"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="budget">Budget (₹)</Label>
                    <Input
                      id="budget"
                      type="number"
                      value={eventForm.budget}
                      onChange={(e) => setEventForm({...eventForm, budget: e.target.value})}
                      placeholder="0"
                    />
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

export default AdminEvent
