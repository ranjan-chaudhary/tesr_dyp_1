import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Bell, Calendar, User, Plus, Edit, Trash2, Send } from 'lucide-react'
import { useSelector } from 'react-redux'

const TeacherNotice = () => {
  const [notices, setNotices] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const { role } = useSelector(state => state.auth)

  useEffect(() => {
    // Simulate API call
    setTimeout(() => {
      setNotices([
        {
          id: 1,
          title: 'Faculty Meeting - Curriculum Updates',
          content: 'All teachers are required to attend the faculty meeting on March 15, 2024, to discuss upcoming curriculum changes and new teaching methodologies.',
          date: '2024-03-01',
          author: 'Principal Office',
          priority: 'high',
          targetAudience: 'teachers',
          status: 'published',
          category: 'meeting'
        },
        {
          id: 2,
          title: 'Professional Development Workshop',
          content: 'Interactive workshop on "Modern Teaching Techniques" scheduled for March 20, 2024. All teaching staff are encouraged to participate.',
          date: '2024-02-28',
          author: 'Academic Office',
          priority: 'medium',
          targetAudience: 'teachers',
          status: 'published',
          category: 'training'
        },
        {
          id: 3,
          title: 'Grade 10 Parent-Teacher Conference',
          content: 'Parent-teacher conferences for Grade 10 students are scheduled for March 22-25, 2024. Please prepare student progress reports.',
          date: '2024-02-25',
          author: 'Academic Office',
          priority: 'high',
          targetAudience: 'teachers',
          status: 'published',
          category: 'conference'
        },
        {
          id: 4,
          title: 'Examination Schedule Release',
          content: 'Mid-term examination schedule for all grades has been released. Please review and inform students about the dates and timings.',
          date: '2024-02-20',
          author: 'Examination Department',
          priority: 'medium',
          targetAudience: 'teachers',
          status: 'published',
          category: 'academic'
        },
        {
          id: 5,
          title: 'Library Resources Update',
          content: 'New educational resources and digital materials have been added to the library. Teachers can access these resources for enhanced teaching.',
          date: '2024-02-15',
          author: 'Library Department',
          priority: 'low',
          targetAudience: 'teachers',
          status: 'published',
          category: 'resources'
        },
        {
          id: 6,
          title: 'Staff Training Program - Draft',
          content: 'Draft notice for upcoming staff training program on student assessment techniques. Details to be finalized soon.',
          date: '2024-02-10',
          author: 'HR Department',
          priority: 'low',
          targetAudience: 'teachers',
          status: 'draft',
          category: 'training'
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

  const getStatusColor = (status) => {
    switch (status) {
      case 'published':
        return 'bg-green-100 text-green-800'
      case 'draft':
        return 'bg-yellow-100 text-yellow-800'
      case 'archived':
        return 'bg-gray-100 text-gray-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getCategoryColor = (category) => {
    switch (category) {
      case 'meeting':
        return 'bg-blue-100 text-blue-800'
      case 'training':
        return 'bg-purple-100 text-purple-800'
      case 'conference':
        return 'bg-green-100 text-green-800'
      case 'academic':
        return 'bg-orange-100 text-orange-800'
      case 'resources':
        return 'bg-indigo-100 text-indigo-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center space-x-2 mb-6">
          <Bell className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold">Teacher Notices</h1>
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
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-2">
          <Bell className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold">Teacher Notices</h1>
        </div>
        {role === 'admin' && (
          <Button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center space-x-2"
          >
            <Plus className="w-4 h-4" />
            <span>Create Notice</span>
          </Button>
        )}
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Notices</p>
              <p className="text-2xl font-bold text-gray-900">{notices.length}</p>
            </div>
            <Bell className="w-8 h-8 text-gray-400" />
          </div>
        </Card>
        
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Published</p>
              <p className="text-2xl font-bold text-green-600">
                {notices.filter(n => n.status === 'published').length}
              </p>
            </div>
            <Send className="w-8 h-8 text-green-400" />
          </div>
        </Card>
        
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Drafts</p>
              <p className="text-2xl font-bold text-yellow-600">
                {notices.filter(n => n.status === 'draft').length}
              </p>
            </div>
            <Edit className="w-8 h-8 text-yellow-400" />
          </div>
        </Card>
        
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">High Priority</p>
              <p className="text-2xl font-bold text-red-600">
                {notices.filter(n => n.priority === 'high').length}
              </p>
            </div>
            <Bell className="w-8 h-8 text-red-400" />
          </div>
        </Card>
      </div>

      {/* Notices List */}
      <div className="space-y-4">
        {notices.length === 0 ? (
          <Card className="p-8 text-center">
            <Bell className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-600 mb-2">No Notices</h3>
            <p className="text-gray-500">Create your first notice to get started.</p>
          </Card>
        ) : (
          notices.map((notice) => (
            <Card key={notice.id} className={`p-6 border-l-4 ${getPriorityColor(notice.priority)}`}>
              <div className="flex justify-between items-start mb-3">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">{notice.title}</h3>
                  <p className="text-gray-700 mb-4 leading-relaxed">{notice.content}</p>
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
              
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4 text-sm text-gray-500">
                  <div className="flex items-center space-x-1">
                    <Calendar className="w-4 h-4" />
                    <span>{new Date(notice.date).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <User className="w-4 h-4" />
                    <span>{notice.author}</span>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${getPriorityColor(notice.priority)}`}>
                    {getPriorityText(notice.priority)}
                  </span>
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(notice.status)}`}>
                    {notice.status}
                  </span>
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${getCategoryColor(notice.category)}`}>
                    {notice.category}
                  </span>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}

export default TeacherNotice



