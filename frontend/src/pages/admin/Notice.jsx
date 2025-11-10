import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Bell, Calendar, User, Plus, Edit, Trash2, Send, Save, X } from 'lucide-react'
import { noticesAPI, classesAPI } from '@/services/api'

const AdminNotice = () => {
  const [notices, setNotices] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingNotice, setEditingNotice] = useState(null)
  
  // Form state for creating/editing notices
  const [noticeForm, setNoticeForm] = useState({
    title: '',
    content: '',
    priority: 'medium',
    targetAudience: 'all',
    status: 'draft',
    audience: 'ALL',    // ALL | CLASS
    classId: ''         // required when CLASS
  })
  const [classes, setClasses] = useState([])

  useEffect(() => {
    const load = async () => {
      try {
        const res = await noticesAPI.getAll()
        const raw = Array.isArray(res?.data?.data) ? res.data.data : (Array.isArray(res?.data) ? res.data : [])
        const mapped = (raw || []).map(n => ({
          id: n.id,
          title: n.title,
          content: n.content,
          date: n.date || n.createdAt,
          author: 'Admin',
          priority: 'medium',
          targetAudience: n.audience?.toLowerCase() === 'all' ? 'all' : 'class',
          status: 'published'
        }))
        setNotices(mapped)
        const classRes = await classesAPI.getAll()
        const classRaw = Array.isArray(classRes?.data?.data) ? classRes.data.data : (Array.isArray(classRes?.data) ? classRes.data : [])
        setClasses(classRaw || [])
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

  const getTargetAudienceColor = (audience) => {
    switch (audience) {
      case 'all':
        return 'bg-blue-100 text-blue-800'
      case 'students':
        return 'bg-green-100 text-green-800'
      case 'teachers':
        return 'bg-purple-100 text-purple-800'
      case 'parents':
        return 'bg-orange-100 text-orange-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const handleCreateNotice = async () => {
    if (!noticeForm.title.trim() || !noticeForm.content.trim()) {
      alert('Please fill in all required fields')
      return
    }
    if (noticeForm.audience === 'CLASS' && !noticeForm.classId) {
      alert('Please select a class for CLASS audience')
      return
    }

    try {
      const payload = {
        title: noticeForm.title.trim(),
        content: noticeForm.content.trim(),
        date: new Date().toISOString().slice(0,10),
        audience: noticeForm.audience || 'ALL',
        classId: noticeForm.audience === 'CLASS' ? (noticeForm.classId || null) : null,
      }
      const res = await noticesAPI.create(payload)
      const created = res?.data?.data || res?.data
      setNotices(prev => [
        {
          id: created?.id || Date.now(),
          title: payload.title,
          content: payload.content,
          date: payload.date,
          author: 'Admin',
          priority: 'medium',
          targetAudience: (payload.audience === 'ALL') ? 'all' : 'class',
          status: 'published'
        },
        ...prev
      ])
      setShowCreateModal(false)
      setNoticeForm({
        title: '',
        content: '',
        priority: 'medium',
        targetAudience: 'all',
        status: 'draft',
        audience: 'ALL',
        classId: ''
      })
    } catch {
      alert('Failed to create notice')
    }
  }

  const handleEditNotice = (notice) => {
    setEditingNotice(notice)
    setNoticeForm({
      title: notice.title,
      content: notice.content,
      priority: notice.priority,
      targetAudience: notice.targetAudience,
      status: notice.status
    })
    setShowCreateModal(true)
  }

  const handleUpdateNotice = () => {
    if (!noticeForm.title.trim() || !noticeForm.content.trim()) {
      alert('Please fill in all required fields')
      return
    }

    const updatedNotices = notices.map(notice => 
      notice.id === editingNotice.id 
        ? { ...notice, ...noticeForm }
        : notice
    )

    setNotices(updatedNotices)
    setShowCreateModal(false)
    setEditingNotice(null)
    setNoticeForm({
      title: '',
      content: '',
      priority: 'medium',
      targetAudience: 'all',
      status: 'draft'
    })
  }

  const handleDeleteNotice = (noticeId) => {
    if (window.confirm('Are you sure you want to delete this notice?')) {
      setNotices(notices.filter(notice => notice.id !== noticeId))
    }
  }

  const handleCloseModal = () => {
    setShowCreateModal(false)
    setEditingNotice(null)
    setNoticeForm({
      title: '',
      content: '',
      priority: 'medium',
      targetAudience: 'all',
      status: 'draft'
    })
  }

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center space-x-2 mb-6">
          <Bell className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold">Admin Notices</h1>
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
          <h1 className="text-2xl font-bold">Admin Notices</h1>
        </div>
        
        <Button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center space-x-2"
        >
          <Plus className="w-4 h-4" />
          <span>Create Notice</span>
        </Button>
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
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => handleEditNotice(notice)}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="text-red-600 hover:text-red-700"
                    onClick={() => handleDeleteNotice(notice.id)}
                  >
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
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${getTargetAudienceColor(notice.targetAudience)}`}>
                    {notice.targetAudience}
                  </span>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      {/* Create/Edit Notice Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold">
                  {editingNotice ? 'Edit Notice' : 'Create New Notice'}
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
                  <Label htmlFor="title">Notice Title *</Label>
                  <Input
                    id="title"
                    value={noticeForm.title}
                    onChange={(e) => setNoticeForm({...noticeForm, title: e.target.value})}
                    placeholder="Enter notice title"
                  />
                </div>
                
                <div>
                  <Label htmlFor="content">Notice Content *</Label>
                  <textarea
                    id="content"
                    value={noticeForm.content}
                    onChange={(e) => setNoticeForm({...noticeForm, content: e.target.value})}
                    placeholder="Enter notice content"
                    className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary min-h-[120px]"
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="priority">Priority</Label>
                    <select
                      id="priority"
                      value={noticeForm.priority}
                      onChange={(e) => setNoticeForm({...noticeForm, priority: e.target.value})}
                      className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="low">Low Priority</option>
                      <option value="medium">Medium Priority</option>
                      <option value="high">High Priority</option>
                    </select>
                  </div>
                  
                  <div>
                    <Label htmlFor="targetAudience">Target Audience</Label>
                    <select
                      id="targetAudience"
                      value={noticeForm.targetAudience}
                      onChange={(e) => setNoticeForm({...noticeForm, targetAudience: e.target.value})}
                      className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="all">All</option>
                      <option value="students">Students</option>
                      <option value="teachers">Teachers</option>
                      <option value="parents">Parents</option>
                    </select>
                  </div>
                  
                  <div>
                    <Label htmlFor="status">Status</Label>
                    <select
                      id="status"
                      value={noticeForm.status}
                      onChange={(e) => setNoticeForm({...noticeForm, status: e.target.value})}
                      className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                  <div>
                    <Label htmlFor="audience">Audience</Label>
                    <select
                      id="audience"
                      value={noticeForm.audience}
                      onChange={(e) => setNoticeForm({ ...noticeForm, audience: e.target.value })}
                      className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="ALL">All Students & Teachers</option>
                      <option value="CLASS">Specific Class</option>
                    </select>
                  </div>
                  {noticeForm.audience === 'CLASS' && (
                    <div>
                      <Label htmlFor="classId">Class</Label>
                      <select
                        id="classId"
                        value={noticeForm.classId}
                        onChange={(e) => setNoticeForm({ ...noticeForm, classId: e.target.value })}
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
              </div>
              
              <div className="flex justify-end space-x-2 mt-6">
                <Button
                  variant="outline"
                  onClick={handleCloseModal}
                >
                  Cancel
                </Button>
                <Button 
                  onClick={editingNotice ? handleUpdateNotice : handleCreateNotice}
                  className="flex items-center space-x-2"
                >
                  <Save className="w-4 h-4" />
                  <span>{editingNotice ? 'Update Notice' : 'Create Notice'}</span>
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}

export default AdminNotice
