import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CalendarDays, MapPin, Clock, Users, Plus, Edit, Trash2, Filter } from 'lucide-react'
import { useSelector } from 'react-redux'

const TeacherEvent = () => {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [filterType, setFilterType] = useState('all')
  const { role } = useSelector(state => state.auth)

  useEffect(() => {
    // Simulate API call
    setTimeout(() => {
      setEvents([
        {
          id: 1,
          title: 'Grade 10 Parent-Teacher Conference',
          description: 'Scheduled meetings with parents of Grade 10A students to discuss academic progress and future planning.',
          date: '2024-03-22',
          time: '02:00 PM - 05:00 PM',
          location: 'Room 101',
          category: 'conference',
          status: 'upcoming',
          participants: 25,
          organizer: 'Grade 10A Teachers',
          class: 'Grade 10A',
          type: 'mandatory'
        },
        {
          id: 2,
          title: 'Faculty Development Workshop',
          description: 'Interactive workshop on "Student Assessment and Evaluation Techniques" for all teaching staff.',
          date: '2024-03-20',
          time: '10:00 AM - 12:00 PM',
          location: 'Conference Hall',
          category: 'training',
          status: 'upcoming',
          participants: 15,
          organizer: 'Academic Office',
          class: 'All Teachers',
          type: 'mandatory'
        },
        {
          id: 3,
          title: 'Grade 10 Mathematics Exam',
          description: 'Mid-term examination for Grade 10A Mathematics. Teachers to supervise and evaluate.',
          date: '2024-03-15',
          time: '09:00 AM - 12:00 PM',
          location: 'Main Hall',
          category: 'exam',
          status: 'upcoming',
          participants: 30,
          organizer: 'Mathematics Department',
          class: 'Grade 10A',
          type: 'mandatory'
        },
        {
          id: 4,
          title: 'Science Fair Preparation Meeting',
          description: 'Planning meeting for the upcoming science fair. Teachers to coordinate student projects and judging criteria.',
          date: '2024-03-18',
          time: '03:00 PM - 04:30 PM',
          location: 'Science Lab',
          category: 'meeting',
          status: 'upcoming',
          participants: 8,
          organizer: 'Science Department',
          class: 'Science Teachers',
          type: 'optional'
        },
        {
          id: 5,
          title: 'Staff Sports Day',
          description: 'Annual staff sports competition with various games and activities for teachers and staff.',
          date: '2024-03-25',
          time: '08:00 AM - 12:00 PM',
          location: 'Sports Complex',
          category: 'sports',
          status: 'upcoming',
          participants: 20,
          organizer: 'Sports Committee',
          class: 'All Staff',
          type: 'optional'
        },
        {
          id: 6,
          title: 'Monthly Faculty Meeting',
          description: 'Regular monthly faculty meeting to discuss school policies, student performance, and upcoming events.',
          date: '2024-02-28',
          time: '04:00 PM - 05:30 PM',
          location: 'Main Hall',
          category: 'meeting',
          status: 'completed',
          participants: 25,
          organizer: 'Principal Office',
          class: 'All Teachers',
          type: 'mandatory'
        }
      ])
      setLoading(false)
    }, 1000)
  }, [])

  const getCategoryColor = (category) => {
    switch (category) {
      case 'conference':
        return 'bg-green-100 text-green-800 border-green-200'
      case 'training':
        return 'bg-purple-100 text-purple-800 border-purple-200'
      case 'exam':
        return 'bg-red-100 text-red-800 border-red-200'
      case 'meeting':
        return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'sports':
        return 'bg-orange-100 text-orange-800 border-orange-200'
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

  const getTypeColor = (type) => {
    switch (type) {
      case 'mandatory':
        return 'bg-red-100 text-red-800'
      case 'optional':
        return 'bg-blue-100 text-blue-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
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
          <h1 className="text-2xl font-bold">Teacher Events</h1>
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
          <h1 className="text-2xl font-bold">Teacher Events</h1>
        </div>
        {role === 'admin' && (
          <Button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center space-x-2"
          >
            <Plus className="w-4 h-4" />
            <span>Create Event</span>
          </Button>
        )}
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
              <p className="text-sm font-medium text-gray-600">Mandatory</p>
              <p className="text-2xl font-bold text-red-600">
                {events.filter(e => e.type === 'mandatory').length}
              </p>
            </div>
            <Users className="w-8 h-8 text-red-400" />
          </div>
        </Card>
        
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">This Month</p>
              <p className="text-2xl font-bold text-blue-600">
                {events.filter(e => {
                  const eventDate = new Date(e.date)
                  const now = new Date()
                  return eventDate.getMonth() === now.getMonth() && eventDate.getFullYear() === now.getFullYear()
                }).length}
              </p>
            </div>
            <CalendarDays className="w-8 h-8 text-blue-400" />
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
              { type: 'conference', label: 'Conferences' },
              { type: 'training', label: 'Training' },
              { type: 'exam', label: 'Exams' },
              { type: 'meeting', label: 'Meetings' },
              { type: 'sports', label: 'Sports' }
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
                    <Button variant="outline" size="sm">
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700">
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
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getTypeColor(event.type)}`}>
                      {event.type}
                    </span>
                  </div>
                  
                  <div className="text-sm text-gray-600">
                    <span className="font-medium">Class: </span>
                    <span>{event.class}</span>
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
                    <Button variant="outline" size="sm">
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700">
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
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getTypeColor(event.type)}`}>
                      {event.type}
                    </span>
                  </div>
                  
                  <div className="text-sm text-gray-500">
                    <span className="font-medium">Class: </span>
                    <span>{event.class}</span>
                    <span className="ml-4 font-medium">Organizer: </span>
                    <span>{event.organizer}</span>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

export default TeacherEvent



