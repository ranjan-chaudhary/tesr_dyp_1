import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { examsAPI, examQuestionsAPI } from '../../services/api'
import { formatDate } from '../../utils/formatters'
import { Calendar, Plus, Edit, Trash2, Clock, CheckCircle, FileText, Upload, Download, AlertTriangle, Camera, Play, Send } from 'lucide-react'

const schema = yup.object({
  name: yup.string().required('Exam name is required'),
  subject: yup.string().required('Subject is required'),
  class: yup.string().required('Class is required'),
  date: yup.string().required('Date is required'),
  duration: yup.number().positive('Duration must be positive').required('Duration is required'),
  totalMarks: yup.number().positive('Total marks must be positive').required('Total marks is required'),
  status: yup.string().oneOf(['draft', 'published'], 'Invalid status').required('Status is required'),
  cameraEnabled: yup.boolean()
})

const TeacherExams = () => {
  const { user } = useSelector(state => state.auth)
  const [exams, setExams] = useState([])
  const [filteredExams, setFilteredExams] = useState([])
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingExam, setEditingExam] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  
  // Question upload states
  const [activeTab, setActiveTab] = useState('manage')
  const [examQuestions, setExamQuestions] = useState([])
  const [selectedExamForQuestions, setSelectedExamForQuestions] = useState('')
  const [message, setMessage] = useState('')
  const [selectedQuestionFile, setSelectedQuestionFile] = useState(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    getValues
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      subject: user?.subject || '',
      duration: 90,
      totalMarks: 100,
      status: 'draft',
      cameraEnabled: false
    }
  })

  useEffect(() => {
    fetchExams()
    fetchExamQuestions()
  }, [user])

  useEffect(() => {
    if (selectedStatus === 'all') {
      setFilteredExams(Array.isArray(exams) ? exams : [])
    } else {
      setFilteredExams(Array.isArray(exams) ? exams.filter(exam => exam.status === selectedStatus) : [])
    }
  }, [exams, selectedStatus])

  const fetchExams = async () => {
    try {
      const response = await examsAPI.getAll({ teacherId: user.id })
      const list = Array.isArray(response?.data)
        ? response.data
        : (Array.isArray(response?.data?.data) ? response.data.data : [])
      setExams(list)
    } catch (error) {
      console.error('Error fetching exams:', error)
      setExams([])
    } finally {
      setLoading(false)
    }
  }

  const fetchExamQuestions = async () => {
    try {
      const response = await examQuestionsAPI.getByTeacher(user.id)
      const list = Array.isArray(response?.data)
        ? response.data
        : (Array.isArray(response?.data?.data) ? response.data.data : [])
      setExamQuestions(list)
    } catch (error) {
      console.error('Error fetching exam questions:', error)
      setExamQuestions([])
    }
  }

  const classes = ['10A', '10B', '11A', '11B', '12A', '12B']
  const subjects = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English', 'History']
  const statuses = [
    { value: 'all', label: 'All Exams' },
    { value: 'draft', label: 'Draft' },
    { value: 'published', label: 'Published' }
  ]

  const tabs = [
    { id: 'manage', label: 'Manage Exams', icon: Calendar },
    { id: 'questions', label: 'Question Upload', icon: Upload }
  ]

  const handleQuestionUpload = async (event) => {
    const file = event.target.files[0]
    if (!file) return
    
    if (!selectedExamForQuestions) {
      setMessage('Please select an exam first')
      return
    }
    
    setLoading(true)
    try {
      console.log('🔄 [TEACHER] Starting standalone question upload')
      console.log('📋 [TEACHER] Selected exam ID:', selectedExamForQuestions)
      console.log('📄 [TEACHER] File:', file.name, file.size, file.type)
      
      const selectedExam = Array.isArray(exams) ? exams.find(e => e.id === selectedExamForQuestions) : null
      if (!selectedExam) {
        throw new Error('Selected exam not found')
      }
      
      console.log('📚 [TEACHER] Found exam:', selectedExam.name, selectedExam.subject)
      
      const formData = new FormData()
      formData.append('file', file)
      formData.append('teacherId', user.id.toString())
      formData.append('examId', selectedExamForQuestions.toString())
      formData.append('title', file.name.split('.')[0])
      formData.append('subject', selectedExam?.subject || 'General')
      
      console.log('📦 [TEACHER] FormData for standalone upload:')
      for (let [key, value] of formData.entries()) {
        console.log(`  ${key}:`, value)
      }
      
      const response = await examQuestionsAPI.upload(formData)
      console.log('✅ [TEACHER] Standalone upload successful:', response.data)
      
      setMessage('Questions uploaded successfully!')
      fetchExamQuestions()
      event.target.value = '' // Reset file input
    } catch (error) {
      console.error('💥 [TEACHER] Standalone upload error:')
      console.error('  Error object:', error)
      console.error('  Error response:', error.response)
      
      let errorMessage = 'Error uploading questions'
      if (error.response?.data?.message) {
        errorMessage += `: ${error.response.data.message}`
      } else if (error.message) {
        errorMessage += `: ${error.message}`
      }
      
      setMessage(errorMessage)
      console.log('📝 [TEACHER] Standalone error message set:', errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteQuestion = async (questionId) => {
    if (window.confirm('Are you sure you want to delete this question file?')) {
      try {
        await examQuestionsAPI.delete(questionId)
        setMessage('Question file deleted successfully!')
        fetchExamQuestions()
      } catch (error) {
        console.error('Error deleting question:', error)
        setMessage('Error deleting question file')
      }
    }
  }

  const handleQuestionFileSelect = (event) => {
    const file = event.target.files[0]
    if (file) {
      setSelectedQuestionFile(file)
    }
  }

  const handlePublish = async () => {
    if (!editingExam) return
    
    try {
      setSaving(true)
      // Update the exam status to published
      const updatedExam = {
        ...editingExam,
        status: 'published'
      }
      
      await examsAPI.update(editingExam.id, updatedExam)
      setMessage('Exam published successfully!')
      fetchExams()
      handleCloseForm()
    } catch (error) {
      console.error('Error publishing exam:', error)
      setMessage('Error publishing exam')
    } finally {
      setSaving(false)
    }
  }

  const handlePublishExam = async (exam) => {
    try {
      // Update the exam status to published
      const updatedExam = {
        ...exam,
        status: 'published'
      }
      
      await examsAPI.update(exam.id, updatedExam)
      setMessage('Exam published successfully!')
      fetchExams()
    } catch (error) {
      console.error('Error publishing exam:', error)
      setMessage('Error publishing exam')
    }
  }

  const uploadQuestionForExam = async (examId, examSubject) => {
    if (!selectedQuestionFile) return
    
    try {
      console.log('🔄 [TEACHER] Starting question upload for exam:', examId)
      console.log('📄 [TEACHER] File details:', {
        name: selectedQuestionFile.name,
        size: selectedQuestionFile.size,
        type: selectedQuestionFile.type
      })
      console.log('👨‍🏫 [TEACHER] User ID:', user.id)
      console.log('📚 [TEACHER] Subject:', examSubject)
      
      const formData = new FormData()
      formData.append('file', selectedQuestionFile)
      formData.append('teacherId', user.id.toString())
      formData.append('examId', examId.toString())
      formData.append('title', selectedQuestionFile.name.split('.')[0])
      formData.append('subject', examSubject || 'General')
      
      console.log('📦 [TEACHER] FormData prepared:')
      for (let [key, value] of formData.entries()) {
        console.log(`  ${key}:`, value)
      }
      
      const response = await examQuestionsAPI.upload(formData)
      console.log('✅ [TEACHER] Upload successful:', response.data)
      
      // Auto-publish the exam once questions are uploaded
      try {
        await examsAPI.update(examId, { status: 'published' })
        console.log('✅ [TEACHER] Exam auto-published after question upload')
      } catch (e) {
        console.warn('⚠️ [TEACHER] Failed to auto-publish exam:', e?.response?.data || e.message)
      }

      setMessage('Exam created and question paper uploaded successfully!')
      setSelectedQuestionFile(null)
      fetchExamQuestions()
    } catch (error) {
      console.error('💥 [TEACHER] Upload error details:')
      console.error('  Error object:', error)
      console.error('  Error response:', error.response)
      console.error('  Error status:', error.response?.status)
      console.error('  Error data:', error.response?.data)
      
      let errorMessage = 'Exam created but failed to upload question paper'
      if (error.response?.data?.message) {
        errorMessage += `: ${error.response.data.message}`
      } else if (error.message) {
        errorMessage += `: ${error.message}`
      }
      
      setMessage(errorMessage)
      console.log('📝 [TEACHER] Error message set:', errorMessage)
    }
  }

  const handleDownloadQuestion = async (questionId) => {
    try {
      const response = await examQuestionsAPI.download(questionId)
      const question = Array.isArray(examQuestions) ? examQuestions.find(q => q.id === questionId) : null
      
      // Create blob and download
      const blob = new Blob([response.data])
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = question?.fileName || 'question.pdf'
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Error downloading question:', error)
      setMessage('Error downloading question file')
    }
  }

  const onSubmit = async (data) => {
    setSaving(true)
    console.log('🚀 [TEACHER] Starting exam submission')
    console.log('📋 [TEACHER] Form data:', data)
    console.log('📄 [TEACHER] Has question file selected:', !!selectedQuestionFile)
    if (selectedQuestionFile) {
      console.log('📄 [TEACHER] Question file details:', {
        name: selectedQuestionFile.name,
        size: selectedQuestionFile.size,
        type: selectedQuestionFile.type
      })
    }
    
    try {
      const examData = {
        ...data,
        teacherId: user.id,
        duration: parseInt(data.duration),
        totalMarks: parseInt(data.totalMarks),
        status: data.status || 'draft',
        cameraEnabled: data.cameraEnabled || false
      }
      
      console.log('📈 [TEACHER] Prepared exam data:', examData)

      let createdExam
      if (editingExam) {
        console.log('🔄 [TEACHER] Updating existing exam:', editingExam.id)
        await examsAPI.update(editingExam.id, examData)
        createdExam = { ...editingExam, ...examData }
      } else {
        console.log('➕ [TEACHER] Creating new exam')
        const response = await examsAPI.create(examData)
        createdExam = (response?.data?.data || response?.data || {})
        // Ensure subject is present
        if (!createdExam.subject) createdExam.subject = examData.subject
        // If id not present, try to resolve by refetching
        if (!createdExam.id) {
          const listResp = await examsAPI.getAll({ teacherId: user.id })
          const list = Array.isArray(listResp?.data)
            ? listResp.data
            : (Array.isArray(listResp?.data?.data) ? listResp.data.data : [])
          const match = list.find(e => e.name === examData.name && e.date === examData.date)
          if (match) createdExam.id = match.id
        }
        console.log('✅ [TEACHER] Exam created successfully:', createdExam)
      }

      await fetchExams()
      console.log('🔄 [TEACHER] Refreshed exams list')
      
      // Upload question file if selected
      if (selectedQuestionFile && createdExam) {
        console.log('📄 [TEACHER] Proceeding with question upload for exam:', createdExam.id)
        await uploadQuestionForExam(createdExam.id, createdExam.subject)
      } else {
        console.log('✅ [TEACHER] No question file to upload, exam operation complete')
        const successMessage = editingExam ? 'Exam updated successfully!' : 'Exam created successfully!'
        if (!editingExam) {
          setMessage(successMessage + ' You can upload question papers using the Question Upload tab.')
        } else {
          setMessage(successMessage)
        }
      }
      
      handleCloseForm()
      console.log('🎉 [TEACHER] Exam submission completed successfully')
    } catch (error) {
      console.error('💥 [TEACHER] Error during exam submission:')
      console.error('  Error object:', error)
      console.error('  Error response:', error.response)
      console.error('  Error stack:', error.stack)
      
      let errorMessage = 'Error saving exam'
      if (error.response?.data?.message) {
        errorMessage += `: ${error.response.data.message}`
      } else if (error.message) {
        errorMessage += `: ${error.message}`
      }
      
      setMessage(errorMessage)
      console.log('📝 [TEACHER] Exam submission error message set:', errorMessage)
    } finally {
      setSaving(false)
      console.log('🏁 [TEACHER] Exam submission process finished')
    }
  }

  const handleEdit = (exam) => {
    setEditingExam(exam)
    setValue('name', exam.name)
    setValue('subject', exam.subject)
    setValue('class', exam.class)
    setValue('date', exam.date)
    setValue('duration', exam.duration)
    setValue('totalMarks', exam.totalMarks)
    setValue('status', exam.status || 'draft')
    setValue('cameraEnabled', exam.cameraEnabled || false)
    setIsFormOpen(true)
  }

  const handleDelete = async (examId) => {
    if (window.confirm('Are you sure you want to delete this exam?')) {
      try {
        await examsAPI.delete(examId)
        await fetchExams()
      } catch (error) {
        console.error('Error deleting exam:', error)
      }
    }
  }

  const handleCloseForm = () => {
    setIsFormOpen(false)
    setEditingExam(null)
    setSelectedQuestionFile(null)
    reset()
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-500" />
      case 'upcoming':
        return <Clock className="w-5 h-5 text-blue-500" />
      case 'published':
        return <CheckCircle className="w-5 h-5 text-green-500" />
      case 'draft':
        return <Calendar className="w-5 h-5 text-yellow-500" />
      default:
        return <Calendar className="w-5 h-5 text-gray-500" />
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800'
      case 'upcoming':
        return 'bg-blue-100 text-blue-800'
      case 'published':
        return 'bg-green-100 text-green-800'
      case 'draft':
        return 'bg-yellow-100 text-yellow-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const examStats = {
    total: Array.isArray(exams) ? exams.length : 0,
    draft: Array.isArray(exams) ? exams.filter(e => e.status === 'draft').length : 0,
    published: Array.isArray(exams) ? exams.filter(e => e.status === 'published').length : 0,
    thisWeek: Array.isArray(exams) ? exams.filter(e => {
      const examDate = new Date(e.date)
      const today = new Date()
      const weekFromNow = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000)
      return examDate >= today && examDate <= weekFromNow
    }).length : 0
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading exams...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Manage Exams</h1>
          <p className="text-gray-600">Create and manage examinations</p>
        </div>
        <Button
          onClick={() => setIsFormOpen(true)}
          className="flex items-center space-x-2"
        >
          <Plus className="w-4 h-4" />
          <span>Create Exam</span>
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Exams</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{examStats.total}</div>
            <p className="text-xs text-muted-foreground">All time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Draft</CardTitle>
            <Calendar className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{examStats.draft}</div>
            <p className="text-xs text-muted-foreground">Not published</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Published</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{examStats.published}</div>
            <p className="text-xs text-muted-foreground">Available to students</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">This Week</CardTitle>
            <Calendar className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{examStats.thisWeek}</div>
            <p className="text-xs text-muted-foreground">Next 7 days</p>
          </CardContent>
        </Card>
      </div>

      {/* Tab Navigation */}
      <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-md transition-colors ${
              activeTab === tab.id
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {message && (
        <div className={`p-4 rounded-md border ${
          message.includes('successfully') 
            ? 'bg-green-50 text-green-700 border-green-200' 
            : message.includes('Error') || message.includes('failed')
            ? 'bg-red-50 text-red-700 border-red-200'
            : 'bg-blue-50 text-blue-700 border-blue-200'
        }`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              {message.includes('successfully') ? (
                <CheckCircle className="w-5 h-5" />
              ) : message.includes('Error') || message.includes('failed') ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <Clock className="w-5 h-5" />
              )}
              <span className="font-medium">{message}</span>
            </div>
            <div className="flex space-x-2">
              {(message.includes('failed') || message.includes('Error')) && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    fetchExams()
                    fetchExamQuestions()
                    setMessage('')
                  }}
                  className="text-sm"
                >
                  Retry
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setMessage('')}
                className="text-sm px-2"
              >
                ×
              </Button>
            </div>
          </div>
          {(message.includes('failed') || message.includes('Error')) && (
            <div className="mt-3 text-sm opacity-90">
              <p className="font-medium mb-1">Troubleshooting tips:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>Ensure file is in supported format (PDF, DOC, DOCX, PPT, PPTX)</li>
                <li>Check file size is reasonable (under 10MB)</li>
                <li>Verify stable internet connection</li>
                <li>Try refreshing and uploading again</li>
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Question Upload Tab */}
      {activeTab === 'questions' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Upload Question Papers</CardTitle>
              <CardDescription>Upload PDF files and other question materials for exams</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="examSelect">Select Exam</Label>
                <select
                  id="examSelect"
                  value={selectedExamForQuestions}
                  onChange={(e) => setSelectedExamForQuestions(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-md"
                >
                  <option value="">Choose an exam</option>
                  {Array.isArray(exams) ? exams.map(exam => (
                    <option key={exam.id} value={exam.id}>
                      {exam.name} - {exam.subject} ({formatDate(exam.date)})
                    </option>
                  )) : []}
                </select>
              </div>
              
              <div>
                <Label htmlFor="questionFile">Upload Question File</Label>
                <input
                  id="questionFile"
                  type="file"
                  accept=".pdf,.doc,.docx,.ppt,.pptx"
                  onChange={handleQuestionUpload}
                  className="w-full p-2 border border-gray-300 rounded-md"
                  disabled={!selectedExamForQuestions}
                />
                <p className="text-sm text-gray-500 mt-1">
                  Supported formats: PDF, DOC, DOCX, PPT, PPTX
                </p>
              </div>

              {loading && (
                <div className="text-center py-4">
                  <div className="text-sm text-gray-600">Uploading...</div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Uploaded Question Papers</CardTitle>
              <CardDescription>Your uploaded question materials</CardDescription>
            </CardHeader>
            <CardContent>
              {Array.isArray(examQuestions) && examQuestions.length > 0 ? (
                <div className="space-y-3">
                  {examQuestions.map(question => {
                    const relatedExam = Array.isArray(exams) ? exams.find(e => e.id === question.examId) : null
                    return (
                      <div key={question.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center space-x-3">
                          <FileText className="w-8 h-8 text-blue-500" />
                          <div>
                            <p className="font-medium">{question.title}</p>
                            <div className="text-sm text-gray-600">
                              <p>{question.subject}</p>
                              {relatedExam && (
                                <p>Exam: {relatedExam.name}</p>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex space-x-2">
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => handleDownloadQuestion(question.id)}
                          >
                            <Download className="w-4 h-4" />
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => handleDeleteQuestion(question.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="text-center py-8">
                  <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No question papers uploaded yet</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Manage Exams Tab */}
      {activeTab === 'manage' && (
        <>
          {/* Filter */}
          <Card>
            <CardHeader>
              <CardTitle>Filter Exams</CardTitle>
              <CardDescription>Filter by exam status</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {statuses.map(status => (
                  <Button
                    key={status.value}
                    variant={selectedStatus === status.value ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedStatus(status.value)}
                  >
                    {status.label}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* Exam Form Modal */}
      {isFormOpen && (
        <Card>
          <CardHeader>
            <CardTitle>{editingExam ? 'Edit Exam' : 'Create New Exam'}</CardTitle>
            <CardDescription>
              {editingExam ? 'Update exam details' : 'Fill in the exam information'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Exam Name</Label>
                  <Input
                    id="name"
                    {...register('name')}
                    className={errors.name ? 'border-red-500' : ''}
                  />
                  {errors.name && (
                    <p className="text-sm text-red-500 mt-1">{errors.name.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="subject">Subject</Label>
                  <select
                    id="subject"
                    {...register('subject')}
                    className={`w-full p-2 border rounded-md ${errors.subject ? 'border-red-500' : 'border-gray-300'}`}
                  >
                    <option value="">Select Subject</option>
                    {subjects.map(subject => (
                      <option key={subject} value={subject}>{subject}</option>
                    ))}
                  </select>
                  {errors.subject && (
                    <p className="text-sm text-red-500 mt-1">{errors.subject.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="class">Class</Label>
                  <select
                    id="class"
                    {...register('class')}
                    className={`w-full p-2 border rounded-md ${errors.class ? 'border-red-500' : 'border-gray-300'}`}
                  >
                    <option value="">Select Class</option>
                    {classes.map(cls => (
                      <option key={cls} value={cls}>{cls}</option>
                    ))}
                  </select>
                  {errors.class && (
                    <p className="text-sm text-red-500 mt-1">{errors.class.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="date">Date</Label>
                  <Input
                    id="date"
                    type="date"
                    {...register('date')}
                    className={errors.date ? 'border-red-500' : ''}
                  />
                  {errors.date && (
                    <p className="text-sm text-red-500 mt-1">{errors.date.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="duration">Duration (minutes)</Label>
                  <Input
                    id="duration"
                    type="number"
                    {...register('duration')}
                    className={errors.duration ? 'border-red-500' : ''}
                  />
                  {errors.duration && (
                    <p className="text-sm text-red-500 mt-1">{errors.duration.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="totalMarks">Total Marks</Label>
                  <Input
                    id="totalMarks"
                    type="number"
                    {...register('totalMarks')}
                    className={errors.totalMarks ? 'border-red-500' : ''}
                  />
                  {errors.totalMarks && (
                    <p className="text-sm text-red-500 mt-1">{errors.totalMarks.message}</p>
                  )}
                </div>
              </div>

              {/* Status Selection */}
              <div>
                <Label htmlFor="status">Status</Label>
                <select
                  id="status"
                  {...register('status')}
                  className={`w-full p-2 border rounded-md ${errors.status ? 'border-red-500' : 'border-gray-300'}`}
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
                {errors.status && (
                  <p className="text-sm text-red-500 mt-1">{errors.status.message}</p>
                )}
              </div>

              {/* Camera Monitoring Option */}
              <div className="col-span-full flex items-center space-x-2">
                <input
                  id="cameraEnabled"
                  type="checkbox"
                  {...register('cameraEnabled')}
                  className="rounded"
                />
                <Label htmlFor="cameraEnabled" className="flex items-center space-x-2">
                  <Camera className="w-4 h-4" />
                  <span>Enable Camera Monitoring</span>
                </Label>
              </div>

              {/* Question Upload Section */}
              <div className="col-span-full">
                <Label htmlFor="questionFile">Upload Question Paper (Optional)</Label>
                <input
                  id="questionFile"
                  type="file"
                  accept=".pdf,.doc,.docx,.ppt,.pptx"
                  onChange={handleQuestionFileSelect}
                  className="w-full p-2 border border-gray-300 rounded-md"
                />
                <p className="text-sm text-gray-500 mt-1">
                  Supported formats: PDF, DOC, DOCX, PPT, PPTX. You can upload questions along with exam creation.
                </p>
                {selectedQuestionFile && (
                  <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded-md">
                    <div className="flex items-center space-x-2">
                      <FileText className="w-4 h-4 text-blue-500" />
                      <span className="text-sm text-blue-700">Selected: {selectedQuestionFile.name}</span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedQuestionFile(null)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCloseForm}
                >
                  Cancel
                </Button>
                {editingExam && editingExam.status === 'draft' && getValues('status') === 'published' && (
                  <Button
                    type="button"
                    variant="default"
                    onClick={handlePublish}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    <Send className="w-4 h-4 mr-2" />
                    Publish & Save
                  </Button>
                )}
                <Button
                  type="submit"
                  disabled={saving}
                >
                  {saving ? 'Saving...' : editingExam ? 'Update' : 'Create'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Exams List */}
      <Card>
        <CardHeader>
          <CardTitle>Exam Schedule</CardTitle>
          <CardDescription>Your created examinations</CardDescription>
        </CardHeader>
        <CardContent>
          {Array.isArray(filteredExams) && filteredExams.length > 0 ? (
            <div className="space-y-4">
              {filteredExams
                .sort((a, b) => new Date(a.date) - new Date(b.date))
                .map(exam => (
                  <div key={exam.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-4">
                      {getStatusIcon(exam.status)}
                      <div>
                        <h3 className="font-medium text-gray-900">{exam.name}</h3>
                        <div className="flex items-center space-x-4 text-sm text-gray-600">
                          <span>{exam.subject}</span>
                          <span>•</span>
                          <span>Class {exam.class}</span>
                          <span>•</span>
                          <span>{formatDate(exam.date)}</span>
                          <span>•</span>
                          <span>{exam.duration} mins</span>
                          <span>•</span>
                          <span>{exam.totalMarks} marks</span>
                        </div>
                        {exam.cameraEnabled && (
                          <div className="flex items-center space-x-2 mt-1">
                            <Camera className="w-3 h-3 text-blue-500" />
                            <span className="text-xs text-blue-600">Camera Enabled</span>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-3">
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${exam.status === 'published' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                        {exam.status.charAt(0).toUpperCase() + exam.status.slice(1)}
                      </span>
                      {exam.status === 'draft' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handlePublishExam(exam)}
                          className="flex items-center space-x-1 bg-green-600 text-white hover:bg-green-700"
                        >
                          <Send className="w-4 h-4" />
                          <span>Publish</span>
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(exam)}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(exam.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 text-lg mb-2">No exams found</p>
              <p className="text-gray-400">Create your first exam to get started</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default TeacherExams