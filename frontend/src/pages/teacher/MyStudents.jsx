import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { teachersAPI } from '../../services/api'
import { formatDate } from '../../utils/formatters'
import { Users, UserCheck, BookOpen, TrendingUp, Phone, Mail, Calendar, Edit, Trash2 } from 'lucide-react'

const MyStudents = () => {
  const { user } = useSelector(state => state.auth)
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedClass, setSelectedClass] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    const fetchMyStudents = async () => {
      try {
        setLoading(true)
        console.log('Fetching students for teacher ID:', user.id)
        // Get teacher's students based on subject
        const response = await teachersAPI.getMyStudents(user.id)
        console.log('API Response:', response)
        const studentsData = response?.data?.data || response?.data || []
        console.log('Students data:', studentsData)
        setStudents(Array.isArray(studentsData) ? studentsData : [])
      } catch (error) {
        console.error('Error fetching my students:', error)
        console.error('Error details:', error.response?.data)
        setStudents([])
      } finally {
        setLoading(false)
      }
    }

    if (user?.id) {
      fetchMyStudents()
    }
  }, [user])

  // Filter students by class and search term
  const filteredStudents = students.filter(student => {
    const matchesClass = selectedClass === 'all' || student.grade === selectedClass
    const matchesSearch = searchTerm === '' || 
      student.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.rollNo?.toLowerCase().includes(searchTerm.toLowerCase())
    return matchesClass && matchesSearch
  })

  // Get unique classes from students
  const classes = [...new Set(students.map(student => student.grade).filter(Boolean))]

  // Calculate statistics
  const totalStudents = filteredStudents.length
  const presentToday = filteredStudents.filter(student => 
    student.Attendance?.some(att => 
      att.date === new Date().toISOString().split('T')[0] && att.present
    )
  ).length
  const averageAttendance = students.length > 0 ? 
    students.reduce((sum, student) => {
      const attendanceRecords = student.Attendance || []
      const presentCount = attendanceRecords.filter(att => att.present).length
      return sum + (attendanceRecords.length > 0 ? (presentCount / attendanceRecords.length) * 100 : 0)
    }, 0) / students.length : 0

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading my students...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">My Students</h1>
        <p className="text-gray-600">Students taking your subject - {user?.subject || 'Mathematics'}</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Students</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalStudents}</div>
            <p className="text-xs text-muted-foreground">In your subject</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Present Today</CardTitle>
            <UserCheck className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{presentToday}</div>
            <p className="text-xs text-muted-foreground">Attended today</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Attendance</CardTitle>
            <TrendingUp className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{averageAttendance.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">Class average</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Classes</CardTitle>
            <BookOpen className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">{classes.length}</div>
            <p className="text-xs text-muted-foreground">Different classes</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Filter Students</CardTitle>
          <CardDescription>Filter by class and search by name or roll number</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium mb-2">Class</label>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md"
              >
                <option value="all">All Classes</option>
                {classes.map(cls => (
                  <option key={cls} value={cls}>Class {cls}</option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium mb-2">Search</label>
              <input
                type="text"
                placeholder="Search by name or roll number..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Students List */}
      <Card>
        <CardHeader>
          <CardTitle>Students List</CardTitle>
          <CardDescription>Students taking your subject</CardDescription>
        </CardHeader>
        <CardContent>
          {filteredStudents.length > 0 ? (
            <div className="space-y-4">
              {filteredStudents.map(student => (
                <div key={student.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="font-medium text-blue-600 text-lg">
                        {student.name?.split(' ').map(n => n[0]).join('') || 'N/A'}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900 text-lg">{student.name || 'N/A'}</h3>
                      <div className="flex items-center space-x-4 text-sm text-gray-600">
                        <span>Roll: {student.rollNo || 'N/A'}</span>
                        <span>•</span>
                        <span>Class: {student.grade || 'N/A'}</span>
                        <span>•</span>
                        <span>DOB: {student.dateOfBirth ? formatDate(student.dateOfBirth) : 'N/A'}</span>
                      </div>
                      <div className="flex items-center space-x-4 text-sm text-gray-500 mt-1">
                        <div className="flex items-center space-x-1">
                          <Phone className="w-3 h-3" />
                          <span>{student.phone || 'N/A'}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Mail className="w-3 h-3" />
                          <span>{student.user?.email || 'N/A'}</span>
                        </div>
                      </div>
                      {student.parentName && (
                        <div className="text-sm text-gray-500 mt-1">
                          Parent: {student.parentName} ({student.parentPhone || 'N/A'})
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    {/* Attendance Status */}
                    <div className="text-right">
                      <div className="text-sm text-gray-600">Recent Attendance</div>
                      <div className="flex space-x-2">
                        {student.Attendance?.slice(0, 3).map((att, index) => (
                          <span
                            key={index}
                            className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                              att.present 
                                ? 'bg-green-100 text-green-600' 
                                : 'bg-red-100 text-red-600'
                            }`}
                            title={`${formatDate(att.date)} - ${att.present ? 'Present' : 'Absent'}`}
                          >
                            {att.present ? 'P' : 'A'}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Recent Marks */}
                    {student.Mark && student.Mark.length > 0 && (
                      <div className="text-right">
                        <div className="text-sm text-gray-600">Recent Marks</div>
                        <div className="text-sm font-medium">
                          {student.Mark[0].obtainedMarks}/{student.Mark[0].totalMarks}
                        </div>
                      </div>
                    )}

                    <div className="flex space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          // Navigate to student details or edit
                          console.log('Edit student:', student.id)
                        }}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          // Navigate to student's detailed view
                          console.log('View student details:', student.id)
                        }}
                      >
                        <UserCheck className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 text-lg mb-2">No students found</p>
              <p className="text-gray-400">
                {searchTerm || selectedClass !== 'all' 
                  ? 'Try adjusting your filters' 
                  : 'No students are enrolled in your subject yet'
                }
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Instructions */}
      <Card className="bg-blue-50 border-blue-200">
        <CardHeader>
          <CardTitle className="text-blue-800">My Students Overview</CardTitle>
          <CardDescription className="text-blue-700">
            This page shows all students taking your subject
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-blue-800">
            <li className="flex items-start space-x-2">
              <span className="text-blue-600 mt-1">•</span>
              <span>Students are filtered by your assigned subject: <strong>{user?.subject || 'Mathematics'}</strong></span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-blue-600 mt-1">•</span>
              <span>View recent attendance and marks for each student</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-blue-600 mt-1">•</span>
              <span>Use filters to find specific students or classes</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-blue-600 mt-1">•</span>
              <span>All exams, attendance, and marks are automatically filtered by subject</span>
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}

export default MyStudents


