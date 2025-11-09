import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { Bell, Calendar, User } from 'lucide-react'

const Notice = () => {
  const [notices, setNotices] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Simulate API call
    setTimeout(() => {
      setNotices([
        {
          id: 1,
          title: 'Mid-term Examination Schedule',
          content: 'The mid-term examinations will be conducted from March 15-25, 2024. Please check your individual schedules.',
          date: '2024-03-01',
          author: 'Academic Office',
          priority: 'high'
        },
        {
          id: 2,
          title: 'Library Hours Update',
          content: 'The library will now be open from 8:00 AM to 10:00 PM on weekdays and 9:00 AM to 6:00 PM on weekends.',
          date: '2024-02-28',
          author: 'Library Department',
          priority: 'medium'
        },
        {
          id: 3,
          title: 'Sports Day Registration',
          content: 'Registration for the annual sports day is now open. Please register by March 10, 2024.',
          date: '2024-02-25',
          author: 'Sports Committee',
          priority: 'low'
        }
      ])
      setLoading(false)
    }, 1000)
  }, [])

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high':
        return 'border-l-red-500 bg-red-50'
      case 'medium':
        return 'border-l-yellow-500 bg-yellow-50'
      case 'low':
        return 'border-l-green-500 bg-green-50'
      default:
        return 'border-l-gray-500 bg-gray-50'
    }
  }

  const getPriorityText = (priority) => {
    switch (priority) {
      case 'high':
        return 'High Priority'
      case 'medium':
        return 'Medium Priority'
      case 'low':
        return 'Low Priority'
      default:
        return 'Normal'
    }
  }

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center space-x-2 mb-6">
          <Bell className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold">Notices</h1>
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="h-32 bg-gray-200 rounded-lg"></div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="flex items-center space-x-2 mb-6">
        <Bell className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold">Notices</h1>
      </div>

      <div className="space-y-4">
        {notices.length === 0 ? (
          <Card className="p-8 text-center">
            <Bell className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-600 mb-2">No Notices</h3>
            <p className="text-gray-500">There are no notices available at the moment.</p>
          </Card>
        ) : (
          notices.map((notice) => (
            <Card key={notice.id} className={`p-6 border-l-4 ${getPriorityColor(notice.priority)}`}>
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-lg font-semibold text-gray-900">{notice.title}</h3>
                <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                  notice.priority === 'high' ? 'bg-red-100 text-red-800' :
                  notice.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-green-100 text-green-800'
                }`}>
                  {getPriorityText(notice.priority)}
                </span>
              </div>
              
              <p className="text-gray-700 mb-4 leading-relaxed">{notice.content}</p>
              
              <div className="flex items-center justify-between text-sm text-gray-500">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-1">
                    <Calendar className="w-4 h-4" />
                    <span>{new Date(notice.date).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <User className="w-4 h-4" />
                    <span>{notice.author}</span>
                  </div>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}

export default Notice



