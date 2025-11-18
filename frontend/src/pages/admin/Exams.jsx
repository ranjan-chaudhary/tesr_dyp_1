import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { examsAPI, studentsAPI, teachersAPI, examQuestionsAPI, marksAPI } from '../../services/api'
import { formatDate } from '../../utils/formatters'
import { 
  Calendar, 
  Clock, 
  CheckCircle, 
  Users, 
  BookOpen, 
  Filter, 
  Eye, 
  FileText, 
  Download, 
  X, 
  Search,
  TrendingUp,
  Award,
  User,
  FileSpreadsheet,
  Calendar as CalendarIcon,
  List,
  Grid,
  ChevronLeft,
  ChevronRight
} from 'lucide-react'

const AdminExams = () => {
  const [exams, setExams] = useState([])
  const [filteredExams, setFilteredExams] = useState([])
  const [students, setStudents] = useState([])
  const [teachers, setTeachers] = useState([])
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [selectedClass, setSelectedClass] = useState('all')
  const [selectedSubject, setSelectedSubject] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)
  
  // View states
  const [viewMode, setViewMode] = useState('list') // 'list' or 'calendar'
  const [selectedExam, setSelectedExam] = useState(null)
  const [showExamDetails, setShowExamDetails] = useState(false)
  const [showResults, setShowResults] = useState(false)
  const [examResults, setExamResults] = useState([])
  const [examQuestions, setExamQuestions] = useState([])
  const [loadingDetails, setLoadingDetails] = useState(false)
  const [activeTab, setActiveTab] = useState('details') // 'details', 'questions', 'results'

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [examsRes, studentsRes, teachersRes] = await Promise.all([
          examsAPI.getAll({}),
          studentsAPI.getAll(),
          teachersAPI.getAll()
        ])
        
        setExams(Array.isArray(examsRes?.data) ? examsRes.data : (Array.isArray(examsRes?.data?.data) ? examsRes.data.data : []))
        setStudents(Array.isArray(studentsRes?.data) ? studentsRes.data : (Array.isArray(studentsRes?.data?.data) ? studentsRes.data.data : []))
        setTeachers(Array.isArray(teachersRes?.data) ? teachersRes.data : (Array.isArray(teachersRes?.data?.data) ? teachersRes.data.data : []))
      } catch (error) {
        console.error('Error fetching data:', error)
        setExams([])
        setStudents([])
        setTeachers([])
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  useEffect(() => {
    let filtered = [...exams]

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(exam => 
        exam.name?.toLowerCase().includes(query) ||
        exam.title?.toLowerCase().includes(query) ||
        exam.subject?.toLowerCase().includes(query) ||
        exam.class?.toLowerCase().includes(query)
      )
    }

    // Filter by status
    if (selectedStatus !== 'all') {
      filtered = filtered.filter(exam => {
        if (selectedStatus === 'upcoming') {
          const examDate = new Date(exam.date || exam.startAt)
          return examDate >= new Date()
        }
        if (selectedStatus === 'completed') {
          const examDate = new Date(exam.date || exam.startAt)
          return examDate < new Date()
        }
        return exam.status === selectedStatus
      })
    }

    // Filter by class
    if (selectedClass !== 'all') {
      filtered = filtered.filter(exam => exam.class === selectedClass)
    }

    // Filter by subject
    if (selectedSubject !== 'all') {
      filtered = filtered.filter(exam => exam.subject === selectedSubject || exam.type === selectedSubject)
    }

    setFilteredExams(filtered)
  }, [exams, selectedStatus, selectedClass, selectedSubject, searchQuery])

  const classes = [...new Set(Array.isArray(students) ? students.map(student => student.grade || student.class).filter(Boolean) : [])].sort()
  const subjects = [...new Set(Array.isArray(teachers) ? teachers.map(teacher => teacher.department || teacher.subject).filter(Boolean) : [])].sort()

  // Calculate statistics
  const examStats = {
    total: Array.isArray(exams) ? exams.length : 0,
    upcoming: Array.isArray(exams) ? exams.filter(exam => {
      const examDate = new Date(exam.date || exam.startAt)
      return examDate >= new Date()
    }).length : 0,
    completed: Array.isArray(exams) ? exams.filter(exam => {
      const examDate = new Date(exam.date || exam.startAt)
      return examDate < new Date()
    }).length : 0,
    thisWeek: Array.isArray(exams) ? exams.filter(exam => {
      const examDate = new Date(exam.date || exam.startAt)
      const today = new Date()
      const weekFromNow = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000)
      return examDate >= today && examDate <= weekFromNow
    }).length : 0
  }

  const handleViewExam = async (exam) => {
    setSelectedExam(exam)
    setShowExamDetails(true)
    setActiveTab('details')
    setLoadingDetails(true)
    
    try {
      // Fetch exam questions
      const questionsRes = await examQuestionsAPI.getAll({ examId: exam.id })
      setExamQuestions(Array.isArray(questionsRes?.data) ? questionsRes.data : [])
      
      // Fetch exam results/marks
      const marksRes = await marksAPI.get({ examId: exam.id })
      const marksData = Array.isArray(marksRes?.data?.data) ? marksRes.data.data : (Array.isArray(marksRes?.data) ? marksRes.data : [])
      setExamResults(marksData)
    } catch (error) {
      console.error('Error fetching exam details:', error)
      setExamQuestions([])
      setExamResults([])
    } finally {
      setLoadingDetails(false)
    }
  }

  const handleDownloadQuestionPaper = async (questionId) => {
    try {
      const response = await examQuestionsAPI.download(questionId)
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.download = `question-paper-${questionId}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Error downloading question paper:', error)
      alert('Failed to download question paper')
    }
  }

  const handleExportResults = () => {
    if (!selectedExam || examResults.length === 0) {
      alert('No results to export')
      return
    }

    // Create CSV content
    const headers = ['Student Name', 'Roll Number', 'Class', 'Obtained Marks', 'Total Marks', 'Percentage', 'Graded By', 'Date']
    const rows = examResults.map(result => {
      const student = students.find(s => s.id === result.studentId)
      return [
        student?.user?.name || student?.name || 'N/A',
        student?.rollNo || 'N/A',
        student?.grade || student?.class || 'N/A',
        result.obtainedMarks || 0,
        result.totalMarks || 0,
        result.totalMarks > 0 ? ((result.obtainedMarks || 0) / result.totalMarks * 100).toFixed(2) : '0.00',
        result.gradedBy || 'N/A',
        result.gradedAt ? formatDate(result.gradedAt) : 'N/A'
      ]
    })

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n')

    // Download CSV
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `exam-results-${selectedExam.name || selectedExam.title}-${new Date().toISOString().split('T')[0]}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const getStatusIcon = (exam) => {
    const examDate = new Date(exam.date || exam.startAt)
    if (examDate < new Date()) {
        return <CheckCircle className="w-5 h-5 text-green-500" />
    }
        return <Clock className="w-5 h-5 text-blue-500" />
  }

  const getStatusColor = (exam) => {
    const examDate = new Date(exam.date || exam.startAt)
    if (examDate < new Date()) {
        return 'bg-green-100 text-green-800'
    }
        return 'bg-blue-100 text-blue-800'
  }

  const getStatusText = (exam) => {
    const examDate = new Date(exam.date || exam.startAt)
    if (examDate < new Date()) {
      return 'Completed'
    }
    return 'Upcoming'
  }

  const getTeacherName = (teacherId) => {
    const teacher = Array.isArray(teachers) ? teachers.find(t => t.id === teacherId || t.userId === teacherId) : null
    return teacher?.user?.name || teacher?.name || 'Unknown Teacher'
  }

  // Calendar view helpers
  const getExamsByDate = () => {
    const examsByDate = {}
    filteredExams.forEach(exam => {
      const date = new Date(exam.date || exam.startAt).toISOString().split('T')[0]
      if (!examsByDate[date]) {
        examsByDate[date] = []
      }
      examsByDate[date].push(exam)
    })
    return examsByDate
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading exams data...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Exam Management</h1>
        <p className="text-gray-600">Monitor and manage all school examinations</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={viewMode === 'list' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setViewMode('list')}
            className="flex items-center gap-2"
          >
            <List className="w-4 h-4" />
            List View
          </Button>
          <Button
            variant={viewMode === 'calendar' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setViewMode('calendar')}
            className="flex items-center gap-2"
          >
            <CalendarIcon className="w-4 h-4" />
            Calendar View
          </Button>
        </div>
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
            <p className="text-xs text-muted-foreground">All examinations</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Upcoming</CardTitle>
            <Clock className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{examStats.upcoming}</div>
            <p className="text-xs text-muted-foreground">Scheduled exams</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{examStats.completed}</div>
            <p className="text-xs text-muted-foreground">Finished exams</p>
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

      {/* Enhanced Filters */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Filter className="h-5 w-5" />
                Filter Exams
              </CardTitle>
              <CardDescription>
                {filteredExams.length} exam{filteredExams.length !== 1 ? 's' : ''} found
              </CardDescription>
            </div>
            {(selectedStatus !== 'all' || selectedClass !== 'all' || selectedSubject !== 'all' || searchQuery) && (
              <Button
                onClick={() => {
                  setSelectedStatus('all')
                  setSelectedClass('all')
                  setSelectedSubject('all')
                  setSearchQuery('')
                }}
                variant="outline"
                size="sm"
                className="flex items-center gap-2"
              >
                <X className="h-4 w-4" />
                Clear Filters
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {/* Search Bar */}
          <div className="mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
              <Input
                type="text"
                placeholder="Search exams by name, subject, or class..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-11"
              />
            </div>
          </div>

          {/* Filter Dropdowns */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="filter-status" className="text-sm font-medium mb-1.5 block">
                Status
              </Label>
              <select
                id="filter-status"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full p-2.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Status</option>
                <option value="upcoming">Upcoming</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div>
              <Label htmlFor="filter-class" className="text-sm font-medium mb-1.5 block">
                Class
              </Label>
              <select
                id="filter-class"
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="w-full p-2.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Classes</option>
                {classes.map(cls => (
                  <option key={cls} value={cls}>Class {cls}</option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="filter-subject" className="text-sm font-medium mb-1.5 block">
                Subject
              </Label>
              <select
                id="filter-subject"
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full p-2.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Subjects</option>
                {subjects.map(subject => (
                  <option key={subject} value={subject}>{subject}</option>
                ))}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Exams List or Calendar View */}
      {viewMode === 'list' ? (
      <Card>
        <CardHeader>
          <CardTitle>Examination Schedule</CardTitle>
          <CardDescription>All scheduled and completed examinations</CardDescription>
        </CardHeader>
        <CardContent>
          {filteredExams.length > 0 ? (
            <div className="space-y-4">
              {filteredExams
                  .sort((a, b) => new Date(a.date || a.startAt) - new Date(b.date || b.startAt))
                .map(exam => (
                    <div key={exam.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors border border-gray-200">
                      <div className="flex items-center space-x-4 flex-1">
                        {getStatusIcon(exam)}
                        <div className="flex-1">
                          <h3 className="font-medium text-gray-900 text-lg">{exam.name || exam.title}</h3>
                          <div className="flex items-center flex-wrap gap-3 text-sm text-gray-600 mt-1">
                            <span className="flex items-center gap-1">
                              <BookOpen className="w-4 h-4" />
                              {exam.subject || exam.type}
                            </span>
                          <span>•</span>
                            <span className="flex items-center gap-1">
                              <Users className="w-4 h-4" />
                              Class {exam.class || 'N/A'}
                            </span>
                          <span>•</span>
                            <span className="flex items-center gap-1">
                              <Calendar className="w-4 h-4" />
                              {formatDate(exam.date || exam.startAt)}
                            </span>
                          <span>•</span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-4 h-4" />
                              {exam.duration || exam.durationMin || 'N/A'} mins
                            </span>
                          <span>•</span>
                            <span className="flex items-center gap-1">
                              <Award className="w-4 h-4" />
                              {exam.totalMarks || 'N/A'} marks
                            </span>
                        </div>
                        <p className="text-sm text-gray-500 mt-1">
                            Conducted by: {getTeacherName(exam.createdById || exam.teacherId)}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-3">
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(exam)}`}>
                          {getStatusText(exam)}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                          onClick={() => handleViewExam(exam)}
                        className="flex items-center space-x-1"
                      >
                        <Eye className="w-4 h-4" />
                          <span>View Details</span>
                      </Button>
                    </div>
                  </div>
                ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 text-lg mb-2">No exams found</p>
              <p className="text-gray-400">Adjust your filters to see more results</p>
            </div>
          )}
        </CardContent>
      </Card>
      ) : (
        <Card>
        <CardHeader>
            <CardTitle>Calendar View</CardTitle>
            <CardDescription>Exams organized by date</CardDescription>
        </CardHeader>
        <CardContent>
            <div className="space-y-6">
              {Object.entries(getExamsByDate())
                .sort(([a], [b]) => new Date(a) - new Date(b))
                .map(([date, dateExams]) => (
                  <div key={date} className="border-l-4 border-blue-500 pl-4">
                    <h3 className="font-semibold text-lg mb-3 text-gray-800">
                      {new Date(date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </h3>
                    <div className="space-y-2">
                      {dateExams.map(exam => (
                        <div
                          key={exam.id}
                          className="p-3 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors cursor-pointer"
                          onClick={() => handleViewExam(exam)}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="font-medium">{exam.name || exam.title}</p>
                              <p className="text-sm text-gray-600">
                                {exam.subject || exam.type} • Class {exam.class} • {exam.duration || exam.durationMin || 'N/A'} mins
                              </p>
                            </div>
                            <Button variant="ghost" size="sm">
                              <Eye className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              {Object.keys(getExamsByDate()).length === 0 && (
                <div className="text-center py-12">
                  <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No exams scheduled</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Exam Details Modal */}
      {showExamDetails && selectedExam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50 backdrop-blur-sm">
          <Card className="w-full max-w-5xl max-h-[90vh] overflow-y-auto bg-white shadow-2xl">
            <CardHeader className="relative">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-2xl">{selectedExam.name || selectedExam.title}</CardTitle>
                  <CardDescription>
                    {selectedExam.subject || selectedExam.type} • Class {selectedExam.class || 'N/A'}
                  </CardDescription>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setShowExamDetails(false)
                    setSelectedExam(null)
                    setActiveTab('details')
                  }}
                  className="absolute right-4 top-4"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {/* Tabs */}
              <div className="flex space-x-1 mt-4 border-b">
                <button
                  onClick={() => setActiveTab('details')}
                  className={`px-4 py-2 text-sm font-medium transition-colors ${
                    activeTab === 'details'
                      ? 'border-b-2 border-blue-500 text-blue-600'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  Details
                </button>
                <button
                  onClick={() => setActiveTab('questions')}
                  className={`px-4 py-2 text-sm font-medium transition-colors ${
                    activeTab === 'questions'
                      ? 'border-b-2 border-blue-500 text-blue-600'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  Question Papers ({examQuestions.length})
                </button>
                <button
                  onClick={() => setActiveTab('results')}
                  className={`px-4 py-2 text-sm font-medium transition-colors ${
                    activeTab === 'results'
                      ? 'border-b-2 border-blue-500 text-blue-600'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  Results ({examResults.length})
                </button>
              </div>
            </CardHeader>
            <CardContent className="mt-4">
              {loadingDetails ? (
                <div className="text-center py-8">Loading...</div>
              ) : (
                <>
                  {activeTab === 'details' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label className="text-sm font-medium text-gray-500">Exam Date</Label>
                          <p className="text-lg font-semibold">{formatDate(selectedExam.date || selectedExam.startAt)}</p>
                        </div>
                        <div>
                          <Label className="text-sm font-medium text-gray-500">Duration</Label>
                          <p className="text-lg font-semibold">{selectedExam.duration || selectedExam.durationMin || 'N/A'} minutes</p>
                        </div>
                        <div>
                          <Label className="text-sm font-medium text-gray-500">Total Marks</Label>
                          <p className="text-lg font-semibold">{selectedExam.totalMarks || 'N/A'}</p>
                        </div>
                        <div>
                          <Label className="text-sm font-medium text-gray-500">Status</Label>
                          <p className="text-lg font-semibold">
                            <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(selectedExam)}`}>
                              {getStatusText(selectedExam)}
                            </span>
                          </p>
                        </div>
                        <div>
                          <Label className="text-sm font-medium text-gray-500">Conducted By</Label>
                          <p className="text-lg font-semibold">{getTeacherName(selectedExam.createdById || selectedExam.teacherId)}</p>
                        </div>
                        {selectedExam.description && (
                          <div className="col-span-2">
                            <Label className="text-sm font-medium text-gray-500">Description</Label>
                            <p className="text-base">{selectedExam.description}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {activeTab === 'questions' && (
                    <div className="space-y-4">
                      {examQuestions.length > 0 ? (
            <div className="space-y-3">
                          {examQuestions.map((question, index) => (
                            <div key={question.id || index} className="p-4 border rounded-lg hover:bg-gray-50">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                  <FileText className="w-5 h-5 text-blue-500" />
                                  <div>
                                    <p className="font-medium">{question.title || question.fileName || `Question Paper ${index + 1}`}</p>
                                    {question.subject && (
                                      <p className="text-sm text-gray-500">Subject: {question.subject}</p>
                                    )}
                                  </div>
                                </div>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleDownloadQuestionPaper(question.id)}
                                  className="flex items-center gap-2"
                                >
                                  <Download className="w-4 h-4" />
                                  Download
                                </Button>
            </div>
          </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-8 text-gray-500">
                          <FileText className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                          <p>No question papers uploaded yet</p>
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === 'results' && (
                    <div className="space-y-4">
                      {examResults.length > 0 ? (
                        <>
                          <div className="flex justify-between items-center">
                            <p className="text-sm text-gray-600">
                              {examResults.length} student{examResults.length !== 1 ? 's' : ''} have taken this exam
                            </p>
                            <Button
                              onClick={handleExportResults}
                              variant="outline"
                              size="sm"
                              className="flex items-center gap-2"
                            >
                              <FileSpreadsheet className="w-4 h-4" />
                              Export CSV
                            </Button>
                          </div>
                          <div className="overflow-x-auto">
                            <table className="w-full">
                              <thead>
                                <tr className="border-b">
                                  <th className="text-left p-3">Student Name</th>
                                  <th className="text-left p-3">Roll No</th>
                                  <th className="text-left p-3">Class</th>
                                  <th className="text-right p-3">Obtained</th>
                                  <th className="text-right p-3">Total</th>
                                  <th className="text-right p-3">Percentage</th>
                                  <th className="text-left p-3">Graded By</th>
                                  <th className="text-left p-3">Date</th>
                                </tr>
                              </thead>
                              <tbody>
                                {examResults.map((result) => {
                                  const student = students.find(s => s.id === result.studentId)
                                  const percentage = result.totalMarks > 0 
                                    ? ((result.obtainedMarks || 0) / result.totalMarks * 100).toFixed(2)
                                    : '0.00'
                                  return (
                                    <tr key={result.id} className="border-b hover:bg-gray-50">
                                      <td className="p-3 font-medium">
                                        {student?.user?.name || student?.name || 'N/A'}
                                      </td>
                                      <td className="p-3">{student?.rollNo || 'N/A'}</td>
                                      <td className="p-3">{student?.grade || student?.class || 'N/A'}</td>
                                      <td className="p-3 text-right font-semibold">{result.obtainedMarks || 0}</td>
                                      <td className="p-3 text-right">{result.totalMarks || 0}</td>
                                      <td className="p-3 text-right">
                                        <span className={`font-semibold ${
                                          parseFloat(percentage) >= 80 ? 'text-green-600' :
                                          parseFloat(percentage) >= 60 ? 'text-blue-600' :
                                          parseFloat(percentage) >= 40 ? 'text-orange-600' :
                                          'text-red-600'
                                        }`}>
                                          {percentage}%
                                        </span>
                                      </td>
                                      <td className="p-3">{result.gradedBy || 'N/A'}</td>
                                      <td className="p-3">{result.gradedAt ? formatDate(result.gradedAt) : 'N/A'}</td>
                                    </tr>
                                  )
                                })}
                              </tbody>
                            </table>
                          </div>
                        </>
                      ) : (
                        <div className="text-center py-8 text-gray-500">
                          <Award className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                          <p>No results available yet</p>
                          <p className="text-sm mt-1">Results will appear here once students complete the exam</p>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
        </CardContent>
      </Card>
        </div>
      )}
    </div>
  )
}

export default AdminExams
