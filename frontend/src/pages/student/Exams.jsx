import React, { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { examsAPI, examQuestionsAPI } from '../../services/api'
import { formatDate } from '../../utils/formatters'
import { 
  Clock, 
  Calendar, 
  FileText, 
  Play,
  Download,
  BookOpen,
  User,
  CheckCircle,
  AlertTriangle,
  Camera
} from 'lucide-react'

const StudentExams = () => {
  const { user } = useSelector(state => state.auth)
  const navigate = useNavigate()
  const [exams, setExams] = useState([])
  const [examQuestions, setExamQuestions] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all') // all, upcoming, completed

  useEffect(() => {
    // Only fetch if we have a user object
    if (user) {
      fetchExams()
      fetchExamQuestions()
    } else {
      console.log('[STUDENT EXAMS] 🔄 Waiting for user to be loaded...')
      setLoading(false)
    }
  }, [user])

  const fetchExams = async () => {
    try {
      console.log('[STUDENT EXAMS] 🔍 Starting exam fetch')
      console.log('[STUDENT EXAMS] 👤 Current user:', user)
      console.log('[STUDENT EXAMS] 🏫 User class:', user?.class)
      
      // Ensure we have a user with a class before fetching
      if (!user) {
        console.log('[STUDENT EXAMS] ⚠️ No user found, skipping fetch')
        setLoading(false)
        return
      }
      
      if (!user.class) {
        console.log('[STUDENT EXAMS] ⚠️ User has no class assigned, fetching all exams')
      }
      
      // Get exams for student's class, or all exams if no class specified
      const queryParams = user.class ? { class: user.class } : {}
      console.log('[STUDENT EXAMS] 🔍 Query params:', queryParams)
      
      const response = await examsAPI.getAll(queryParams)
      console.log('[STUDENT EXAMS] 📚 API Response:', response)
      const examsRaw = Array.isArray(response?.data) ? response.data : (Array.isArray(response?.data?.data) ? response.data.data : [])
      console.log('[STUDENT EXAMS] 📋 Normalized exams data length:', examsRaw.length)
      
      // Filter exams for student's class if not already filtered by API
      // Only show published exams
      let filteredExams = examsRaw.filter(exam => exam.status === 'published')
      if (user.class && filteredExams.length > 0) {
        const classFilteredExams = filteredExams.filter(exam => exam.class === user.class)
        console.log('[STUDENT EXAMS] 🎯 Filtered exams for class', user.class, ':', classFilteredExams.length, 'out of', filteredExams.length)
        filteredExams = classFilteredExams
      }
      
      // Log each exam to see what we got
      if (filteredExams && filteredExams.length > 0) {
        console.log('[STUDENT EXAMS] 📝 Final exam details:')
        filteredExams.forEach((exam, index) => {
          console.log(`[STUDENT EXAMS] Exam ${index + 1}:`, {
            id: exam.id,
            name: exam.name,
            subject: exam.subject,
            class: exam.class,
            date: exam.date,
            status: exam.status
          })
        })
      } else {
        console.log('[STUDENT EXAMS] ⚠️ No exams found after filtering')
        
        // Try fetching all exams as fallback for debugging
        console.log('[STUDENT EXAMS] 🔄 Attempting fallback fetch of all exams')
        const fallbackResponse = await examsAPI.getAll({})
        console.log('[STUDENT EXAMS] 🔄 Fallback response:', fallbackResponse.data)
        
        if (fallbackResponse.data && fallbackResponse.data.length > 0) {
          console.log('[STUDENT EXAMS] 🔄 Available exam classes:');
          const classes = [...new Set(fallbackResponse.data.map(e => e.class))]
          console.log('[STUDENT EXAMS] 🔄 Classes found:', classes)
          console.log('[STUDENT EXAMS] 🔄 User class:', user.class)
        }
      }
      
      setExams(filteredExams)
    } catch (error) {
      console.error('[STUDENT EXAMS] 💥 Error fetching exams:', error)
      console.error('[STUDENT EXAMS] 💥 Error details:', {
        message: error.message,
        response: error.response,
        status: error.response?.status,
        data: error.response?.data
      })
      
      // Set empty array on error to prevent UI issues
      setExams([])
    } finally {
      setLoading(false)
    }
  }

  const fetchExamQuestions = async () => {
    try {
      console.log('[STUDENT EXAMS] 🔍 Starting exam questions fetch')
      const response = await examQuestionsAPI.getAll({})
      console.log('[STUDENT EXAMS] 📄 Question papers response:', response)
      const papers = Array.isArray(response?.data) ? response.data : (Array.isArray(response?.data?.data) ? response.data.data : [])
      console.log('[STUDENT EXAMS] 📄 Normalized question papers length:', papers.length)
      
      // Log each question paper to see what we got
      if (papers && papers.length > 0) {
        console.log('[STUDENT EXAMS] 📝 Question paper details:')
        papers.forEach((paper, index) => {
          console.log(`[STUDENT EXAMS] Paper ${index + 1}:`, {
            id: paper.id,
            examId: paper.examId,
            title: paper.title,
            subject: paper.subject,
            fileName: paper.fileName,
            teacherId: paper.teacherId
          })
        })
      } else {
        console.log('[STUDENT EXAMS] ⚠️ No question papers found')
      }
      
      setExamQuestions(papers)
    } catch (error) {
      console.error('[STUDENT EXAMS] 💥 Error fetching exam questions:', error)
      console.error('[STUDENT EXAMS] 💥 Error details:', {
        message: error.message,
        response: error.response,
        status: error.response?.status,
        data: error.response?.data
      })
    }
  }

  const startExam = (examId) => {
    navigate(`/student/exam/${examId}`)
  }

  const downloadQuestionPaper = async (examId) => {
    try {
      const questions = examQuestions.filter(q => q.examId === examId)
      if (questions.length > 0) {
        const response = await examQuestionsAPI.download(questions[0].id)
        const question = questions[0]
        
        // Create blob and download
        const blob = new Blob([response.data])
        const url = window.URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = question?.fileName || 'question_paper.pdf'
        document.body.appendChild(link)
        link.click()
        link.remove()
        window.URL.revokeObjectURL(url)
      }
    } catch (error) {
      console.error('Error downloading question paper:', error)
      alert('Error downloading question paper')
    }
  }

  const getExamStatus = (exam) => {
    // First check the database status
    if (exam.status) {
      return exam.status
    }
    
    // Fallback to date-based status if no status is set
    const today = new Date()
    const examDate = new Date(exam.date)
    
    if (examDate > today) {
      return 'upcoming'
    } else {
      return 'completed'
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'upcoming':
        return 'bg-blue-100 text-blue-800'
      case 'completed':
        return 'bg-green-100 text-green-800'
      case 'published':
        return 'bg-green-100 text-green-800'
      case 'draft':
        return 'bg-yellow-100 text-yellow-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'upcoming':
        return <Clock className="w-4 h-4 text-blue-500" />
      case 'completed':
      case 'published':
        return <CheckCircle className="w-4 h-4 text-green-500" />
      case 'draft':
        return <Calendar className="w-4 h-4 text-yellow-500" />
      default:
        return <Calendar className="w-4 h-4 text-gray-500" />
    }
  }

  const hasQuestionPaper = (examId) => {
    const hasQuestions = examQuestions.some(q => q.examId === examId)
    console.log(`[STUDENT EXAMS] 🔍 Checking question paper for exam ${examId}:`, hasQuestions)
    console.log(`[STUDENT EXAMS] 📄 All exam questions:`, examQuestions.map(q => ({ id: q.id, examId: q.examId, title: q.title })))
    console.log(`[STUDENT EXAMS] 📄 Questions for exam ${examId}:`, examQuestions.filter(q => q.examId === examId))
    
    // **ADDITIONAL DEBUG: Check if questions exist in any form**
    if (!hasQuestions) {
      console.log(`[STUDENT EXAMS] ⚠️ No question files found for exam ${examId}`)
      console.log(`[STUDENT EXAMS] 🔍 This could mean:`)
      console.log(`[STUDENT EXAMS]   1. Teacher hasn't uploaded questions yet`)
      console.log(`[STUDENT EXAMS]   2. Questions uploaded but not properly linked to examId ${examId}`)
      console.log(`[STUDENT EXAMS]   3. API response format mismatch`)
    }
    
    return hasQuestions
  }

  const filteredExams = exams.filter(exam => {
    const status = getExamStatus(exam)
    const hasQuestions = hasQuestionPaper(exam.id)
    
    // Always show exams with uploaded question papers prominently
    if (filter === 'all') return true
    
    // For upcoming filter, show exams that are either upcoming OR have question papers
    if (filter === 'upcoming') {
      return status === 'upcoming' || hasQuestions
    }
    
    return status === filter
  })

  const examStats = {
    total: exams.length,
    upcoming: exams.filter(e => getExamStatus(e) === 'upcoming' || hasQuestionPaper(e.id)).length,
    completed: exams.filter(e => getExamStatus(e) === 'completed' && !hasQuestionPaper(e.id)).length,
    withQuestions: exams.filter(e => hasQuestionPaper(e.id)).length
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
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Exams</h1>
        <p className="text-gray-600">View and attempt exams assigned by your teachers</p>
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
            <p className="text-xs text-muted-foreground">All exams</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Upcoming</CardTitle>
            <Clock className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{examStats.upcoming}</div>
            <p className="text-xs text-muted-foreground">Scheduled</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{examStats.completed}</div>
            <p className="text-xs text-muted-foreground">Finished</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">With Questions</CardTitle>
            <FileText className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">{examStats.withQuestions}</div>
            <p className="text-xs text-muted-foreground">Question papers</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter Tabs */}
      <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg w-fit">
        {[
          { id: 'all', label: 'All Exams' },
          { id: 'upcoming', label: 'Upcoming' },
          { id: 'completed', label: 'Completed' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setFilter(tab.id)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              filter === tab.id
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Exams List */}
      <Card>
        <CardHeader>
          <CardTitle>Available Exams</CardTitle>
          <CardDescription>Exams scheduled for your class</CardDescription>
        </CardHeader>
        <CardContent>
          {filteredExams.length > 0 ? (
            <div className="space-y-4">
              {filteredExams
                .sort((a, b) => new Date(a.date) - new Date(b.date))
                .map(exam => {
                  const status = getExamStatus(exam)
                  const hasQuestions = hasQuestionPaper(exam.id)
                  
                  return (
                    <div key={exam.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                      <div className="flex items-center space-x-4">
                        {getStatusIcon(status)}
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
                          <div className="flex items-center space-x-4 mt-1">
                            {hasQuestions && (
                              <div className="flex items-center space-x-2">
                                <FileText className="w-3 h-3 text-green-500" />
                                <span className="text-xs text-green-600">Question paper available</span>
                              </div>
                            )}
                            {exam.cameraEnabled && (
                              <div className="flex items-center space-x-2">
                                <Camera className="w-3 h-3 text-yellow-500" />
                                <span className="text-xs text-yellow-600">Camera Required</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-3">
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(status)}`}>
                          {status.charAt(0).toUpperCase() + status.slice(1)}
                        </span>
                        
                        {hasQuestions && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => downloadQuestionPaper(exam.id)}
                            className="flex items-center space-x-1"
                          >
                            <Download className="w-4 h-4" />
                            <span>Download</span>
                          </Button>
                        )}
                        
                        {(status === 'upcoming' || status === 'published' || hasQuestions) && (
                          <Button
                            onClick={() => startExam(exam.id)}
                            className="flex items-center space-x-1"
                            disabled={!hasQuestions}
                          >
                            <Play className="w-4 h-4" />
                            <span>{hasQuestions ? 'Start Exam' : 'No Questions'}</span>
                          </Button>
                        )}
                      </div>
                    </div>
                  )
                })}
            </div>
          ) : (
            <div className="text-center py-12">
              <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 text-lg mb-2">No exams found</p>
              <p className="text-gray-400">
                {filter === 'all' ? 'No exams scheduled for your class' : `No ${filter} exams`}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Instructions */}
      <Card className="bg-blue-50 border-blue-200">
        <CardHeader>
          <CardTitle className="text-blue-800">Exam Instructions</CardTitle>
          <CardDescription className="text-blue-700">
            Important guidelines for taking exams
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-blue-800">
            <li className="flex items-start space-x-2">
              <span className="text-blue-600 mt-1">•</span>
              <span>Click "Start Exam" to take the exam online with extracted questions</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-blue-600 mt-1">•</span>
              <span>Download and review question papers before the exam</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-blue-600 mt-1">•</span>
              <span>Ensure you have a stable internet connection</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-blue-600 mt-1">•</span>
              <span>Start exams on time to avoid missing the deadline</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-blue-600 mt-1">•</span>
              <span>Read all instructions carefully before starting</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-blue-600 mt-1">•</span>
              <span>Submit your answers before the time limit expires</span>
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}

export default StudentExams