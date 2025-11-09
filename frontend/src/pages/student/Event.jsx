import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { CalendarDays, MapPin, Clock, Users } from 'lucide-react'

const Event = () => {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Simulate API call
    setTimeout(() => {
      setEvents([
        {
          id: 1,
          title: 'Annual Science Fair',
          description: 'Showcase your innovative projects and compete with fellow students in various science categories.',
          date: '2024-03-20',
          time: '09:00 AM - 05:00 PM',
          location: 'Main Auditorium',
          category: 'Academic',
          status: 'upcoming',
          participants: 150
        },
        {
          id: 2,
          title: 'Cultural Festival',
          description: 'A celebration of diverse cultures with performances, food stalls, and traditional displays.',
          date: '2024-03-25',
          time: '10:00 AM - 08:00 PM',
          location: 'Campus Ground',
          category: 'Cultural',
          status: 'upcoming',
          participants: 300
        },
        {
          id: 3,
          title: 'Career Guidance Workshop',
          description: 'Interactive session with industry experts to help you plan your career path.',
          date: '2024-03-15',
          time: '02:00 PM - 04:00 PM',
          location: 'Conference Hall',
          category: 'Career',
          status: 'upcoming',
          participants: 80
        },
        {
          id: 4,
          title: 'Sports Tournament',
          description: 'Annual inter-department sports competition featuring cricket, football, and basketball.',
          date: '2024-02-28',
          time: '08:00 AM - 06:00 PM',
          location: 'Sports Complex',
          category: 'Sports',
          status: 'completed',
          participants: 200
        }
      ])
      setLoading(false)
    }, 1000)
  }, [])

  const getCategoryColor = (category) => {
    switch (category) {
      case 'Academic':
        return 'bg-blue-100 text-blue-800'
      case 'Cultural':
        return 'bg-purple-100 text-purple-800'
      case 'Career':
        return 'bg-green-100 text-green-800'
      case 'Sports':
        return 'bg-orange-100 text-orange-800'
      default:
        return 'bg-gray-100 text-gray-800'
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
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const upcomingEvents = events.filter(event => event.status === 'upcoming')
  const completedEvents = events.filter(event => event.status === 'completed')

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center space-x-2 mb-6">
          <CalendarDays className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold">Events</h1>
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
      <div className="flex items-center space-x-2 mb-6">
        <CalendarDays className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold">Events</h1>
      </div>

      {/* Upcoming Events */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold mb-4 text-gray-800">Upcoming Events</h2>
        <div className="space-y-4">
          {upcomingEvents.length === 0 ? (
            <Card className="p-8 text-center">
              <CalendarDays className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-600 mb-2">No Upcoming Events</h3>
              <p className="text-gray-500">There are no upcoming events scheduled.</p>
            </Card>
          ) : (
            upcomingEvents.map((event) => (
              <Card key={event.id} className="p-6 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-3">
                  <h3 className="text-lg font-semibold text-gray-900">{event.title}</h3>
                  <div className="flex space-x-2">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getCategoryColor(event.category)}`}>
                      {event.category}
                    </span>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(event.status)}`}>
                      {event.status}
                    </span>
                  </div>
                </div>
                
                <p className="text-gray-700 mb-4 leading-relaxed">{event.description}</p>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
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
                </div>
                
                <div className="mt-4 flex items-center space-x-2 text-sm text-gray-500">
                  <Users className="w-4 h-4" />
                  <span>{event.participants} participants</span>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>

      {/* Completed Events */}
      <div>
        <h2 className="text-xl font-semibold mb-4 text-gray-800">Recent Events</h2>
        <div className="space-y-4">
          {completedEvents.length === 0 ? (
            <Card className="p-8 text-center">
              <CalendarDays className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-600 mb-2">No Recent Events</h3>
              <p className="text-gray-500">There are no recent events to display.</p>
            </Card>
          ) : (
            completedEvents.map((event) => (
              <Card key={event.id} className="p-6 bg-gray-50 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-3">
                  <h3 className="text-lg font-semibold text-gray-700">{event.title}</h3>
                  <div className="flex space-x-2">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getCategoryColor(event.category)}`}>
                      {event.category}
                    </span>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(event.status)}`}>
                      {event.status}
                    </span>
                  </div>
                </div>
                
                <p className="text-gray-600 mb-4 leading-relaxed">{event.description}</p>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-500">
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
                </div>
                
                <div className="mt-4 flex items-center space-x-2 text-sm text-gray-400">
                  <Users className="w-4 h-4" />
                  <span>{event.participants} participants</span>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

export default Event



