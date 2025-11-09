import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { examsAPI, studentsAPI, teachersAPI } from '../../services/api'
import { formatDate } from '../../utils/formatters'
import { Calendar, Clock, CheckCircle, Users, BookOpen, Filter, Eye } from 'lucide-react'

const AdminExams = () => {
  const [exams, setExams] = useState([])
  const [filteredExams, setFilteredExams] = useState([])
  const [students, setStudents] = useState([])
  const [teachers, setTeachers] = useState([])
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [selectedClass, setSelectedClass] = useState('all')
  const [selectedSubject, setSelectedSubject] = useState('all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [examsRes, studentsRes, teachersRes] = await Promise.all([
          examsAPI.getAll({}),
          studentsAPI.getAll(),
          teachersAPI.getAll()
        ])
        
        // Ensure we always have arrays, even if API calls fail
        setExams(Array.isArray(examsRes?.data) ? examsRes.data : [])
        setStudents(Array.isArray(studentsRes?.data) ? studentsRes.data : [])
        setTeachers(Array.isArray(teachersRes?.data) ? teachersRes.data : [])
      } catch (error) {
        console.error('Error fetching data:', error)
        // Set empty arrays as fallback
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

    // Filter by status
    if (selectedStatus !== 'all') {
      filtered = filtered.filter(exam => exam.status === selectedStatus)
    }

    // Filter by class
    if (selectedClass !== 'all') {
      filtered = filtered.filter(exam => exam.class === selectedClass)
    }

    // Filter by subject
    if (selectedSubject !== 'all') {
      filtered = filtered.filter(exam => exam.subject === selectedSubject)
    }

    setFilteredExams(filtered)
  }, [exams, selectedStatus, selectedClass, selectedSubject])

  const classes = [...new Set(Array.isArray(students) ? students.map(student => student.class) : [])]
  const subjects = [...new Set(Array.isArray(teachers) ? teachers.map(teacher => teacher.subject) : [])]

  // Calculate statistics
  const examStats = {
    total: Array.isArray(exams) ? exams.length : 0,
    upcoming: Array.isArray(exams) ? exams.filter(exam => exam.status === 'upcoming').length : 0,
    completed: Array.isArray(exams) ? exams.filter(exam => exam.status === 'completed').length : 0,
    thisWeek: Array.isArray(exams) ? exams.filter(exam => {
      const examDate = new Date(exam.date)
      const today = new Date()
      const weekFromNow = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000)
      return examDate >= today && examDate <= weekFromNow
    }).length : 0
  }

  // Subject-wise exam distribution
  const subjectWiseExams = Array.isArray(subjects) ? subjects.map(subject => {
    const subjectExams = Array.isArray(filteredExams) ? filteredExams.filter(exam => exam.subject === subject) : []
    return {
      subject,
      total: subjectExams.length,
      upcoming: subjectExams.filter(exam => exam.status === 'upcoming').length,
      completed: subjectExams.filter(exam => exam.status === 'completed').length
    }
  }) : []

  // Class-wise exam distribution
  const classWiseExams = Array.isArray(classes) ? classes.map(className => {
    const classExams = Array.isArray(filteredExams) ? filteredExams.filter(exam => exam.class === className) : []
    return {
      class: className,
      total: classExams.length,
      upcoming: classExams.filter(exam => exam.status === 'upcoming').length,
      completed: classExams.filter(exam => exam.status === 'completed').length
    }
  }) : []

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-500" />
      case 'upcoming':
        return <Clock className="w-5 h-5 text-blue-500" />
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
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getTeacherName = (teacherId) => {
    const teacher = Array.isArray(teachers) ? teachers.find(t => t.id === teacherId) : null
    return teacher ? teacher.name : 'Unknown'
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
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Exam Management</h1>
        <p className="text-gray-600">Monitor and manage all school examinations</p>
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

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Filter Exams</CardTitle>
          <CardDescription>Filter examinations by various criteria</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Status</label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md"
              >
                <option value="all">All Status</option>
                <option value="upcoming">Upcoming</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Class</label>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md"
              >
                <option value="all">All Classes</option>
                {classes.map(cls => (
                  <option key={cls} value={cls}>{cls}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Subject</label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md"
              >
                <option value="all">All Subjects</option>
                {subjects.map(subject => (
                  <option key={subject} value={subject}>{subject}</option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <Button
                onClick={() => {
                  setSelectedStatus('all')
                  setSelectedClass('all')
                  setSelectedSubject('all')
                }}
                variant="outline"
                className="w-full"
              >
                Clear Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Subject-wise Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Subject-wise Exams</CardTitle>
            <CardDescription>Exam distribution by subject</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {subjectWiseExams.map(subjectData => (
                <div key={subjectData.subject} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <BookOpen className="w-5 h-5 text-blue-500" />
                    <div>
                      <p className="font-medium">{subjectData.subject}</p>
                      <p className="text-sm text-gray-600">
                        {subjectData.upcoming} upcoming, {subjectData.completed} completed
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-bold">{subjectData.total}</span>
                    <p className="text-xs text-gray-500">Total</p>
                  </div>
                </div>
              ))}
              {subjectWiseExams.length === 0 && (
                <p className="text-gray-500 text-center py-4">No data available</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Class-wise Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Class-wise Exams</CardTitle>
            <CardDescription>Exam distribution by class</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {classWiseExams.map(classData => (
                <div key={classData.class} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <Users className="w-5 h-5 text-green-500" />
                    <div>
                      <p className="font-medium">Class {classData.class}</p>
                      <p className="text-sm text-gray-600">
                        {classData.upcoming} upcoming, {classData.completed} completed
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-bold">{classData.total}</span>
                    <p className="text-xs text-gray-500">Total</p>
                  </div>
                </div>
              ))}
              {classWiseExams.length === 0 && (
                <p className="text-gray-500 text-center py-4">No data available</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Exams List */}
      <Card>
        <CardHeader>
          <CardTitle>Examination Schedule</CardTitle>
          <CardDescription>All scheduled and completed examinations</CardDescription>
        </CardHeader>
        <CardContent>
          {filteredExams.length > 0 ? (
            <div className="space-y-4">
              {filteredExams
                .sort((a, b) => new Date(a.date) - new Date(b.date))
                .map(exam => (
                  <div key={exam.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                    <div className="flex items-center space-x-4">
                      {getStatusIcon(exam.status)}
                      <div>
                        <h3 className="font-medium text-gray-900">{exam.name}</h3>
                        <div className="flex items-center space-x-4 text-sm text-gray-600">
                          <span className="font-medium">{exam.subject}</span>
                          <span>•</span>
                          <span>Class {exam.class}</span>
                          <span>•</span>
                          <span>{formatDate(exam.date)}</span>
                          <span>•</span>
                          <span>{exam.duration} mins</span>
                          <span>•</span>
                          <span>{exam.totalMarks} marks</span>
                        </div>
                        <p className="text-sm text-gray-500 mt-1">
                          Conducted by: {getTeacherName(exam.teacherId)}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-3">
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(exam.status)}`}>
                        {exam.status.charAt(0).toUpperCase() + exam.status.slice(1)}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex items-center space-x-1"
                      >
                        <Eye className="w-4 h-4" />
                        <span>View</span>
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

      {/* Exam Schedule Insights */}
      <Card className="bg-gradient-to-r from-purple-50 to-pink-50 border-purple-200">
        <CardHeader>
          <CardTitle className="text-purple-800">Exam Schedule Insights</CardTitle>
          <CardDescription className="text-purple-700">
            Key observations and scheduling recommendations
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <h4 className="font-semibold text-purple-800">Schedule Overview</h4>
              <ul className="space-y-2 text-purple-700">
                <li className="flex items-start space-x-2">
                  <span className="text-purple-600 mt-1">•</span>
                  <span>
                    Total examinations scheduled: {examStats.total}
                  </span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-purple-600 mt-1">•</span>
                  <span>
                    Upcoming exams this week: {examStats.thisWeek}
                  </span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-purple-600 mt-1">•</span>
                  <span>
                    Most active subject: {subjects.length > 0 && subjectWiseExams.length > 0 ? 
                      subjectWiseExams.reduce((max, current) => 
                        current.total > max.total ? current : max
                      ).subject : 'N/A'}
                  </span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-purple-600 mt-1">•</span>
                  <span>
                    Completion rate: {examStats.total > 0 ? 
                      ((examStats.completed / examStats.total) * 100).toFixed(1) : 0}%
                  </span>
                </li>
              </ul>
            </div>
            <div className="space-y-3">
              <h4 className="font-semibold text-purple-800">Management Tips</h4>
              <ul className="space-y-2 text-purple-700">
                <li className="flex items-start space-x-2">
                  <span className="text-purple-600 mt-1">•</span>
                  <span>Ensure adequate spacing between exams</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-purple-600 mt-1">•</span>
                  <span>Coordinate with teachers for exam preparation</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-purple-600 mt-1">•</span>
                  <span>Monitor exam completion and results</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-purple-600 mt-1">•</span>
                  <span>Plan make-up exams for absent students</span>
                </li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default AdminExams
