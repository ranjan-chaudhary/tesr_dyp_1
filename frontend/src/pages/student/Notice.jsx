import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { Bell, Calendar, User } from 'lucide-react'
import { noticesAPI } from '@/services/api'

const Notice = () => {
  const [notices, setNotices] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const todayIso = new Date().toISOString().slice(0,10)
        const res = await noticesAPI.getAll({ after: todayIso })
        const raw = Array.isArray(res?.data?.data) ? res.data.data : (Array.isArray(res?.data) ? res.data : [])
        const mapped = (raw || []).map(n => ({
          id: n.id,
          title: n.title,
          content: n.content,
          date: n.date || n.createdAt,
          author: 'Admin',
          priority: 'medium'
        }))
        setNotices(mapped)
      } catch {
        setNotices([])
      } finally {
        setLoading(false)
      }
    }
    load()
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



