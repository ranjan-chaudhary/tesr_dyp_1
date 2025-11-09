import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { attendanceAPI, marksAPI, examsAPI } from '../../services/api'
import { calculateAttendancePercentage, formatPercentage } from '../../utils/formatters'
import socketService from '../../services/socket.service'
import { UserCheck, BookOpen, Calendar, TrendingUp } from 'lucide-react'

const StudentDashboard = () => {
  const { user } = useSelector(state => state.auth)
  const [attendance, setAttendance] = useState([])
  const [marks, setMarks] = useState([])
  const [upcomingExams, setUpcomingExams] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [attendanceRes, marksRes, examsRes] = await Promise.all([
          attendanceAPI.get({ studentId: user.id }),
          marksAPI.getByStudent(user.id),
          examsAPI.getAll({ status: 'upcoming' })
        ])
        
        // Ensure we always have arrays, even if API calls fail
        setAttendance(Array.isArray(attendanceRes?.data) ? attendanceRes.data : [])
        setMarks(Array.isArray(marksRes?.data) ? marksRes.data : [])
        setUpcomingExams(Array.isArray(examsRes?.data) ? examsRes.data : [])
      } catch (error) {
        console.error('Error fetching dashboard data:', error)
        // Set empty arrays as fallback
        setAttendance([])
        setMarks([])
        setUpcomingExams([])
      } finally {
        setLoading(false)
      }
    }

    if (user?.id) {
      fetchDashboardData()

      // Set up real-time listeners
      const socket = socketService.getSocket()
      if (socket) {
        socket.on('marks_updated', (data) => {
          console.log('Real-time marks update:', data)
          // Refresh marks data
          fetchDashboardData()
        })

        socket.on('exam_created', (data) => {
          console.log('Real-time exam creation:', data)
          // Refresh exams data
          fetchDashboardData()
        })
      }

      // Cleanup listeners on unmount
      return () => {
        if (socket) {
          socket.off('marks_updated')
          socket.off('exam_created')
        }
      }
    }
  }, [user])

  const attendancePercentage = Array.isArray(attendance) ? calculateAttendancePercentage(attendance) : 0
  
  // Calculate average marks
  const averageMarks = Array.isArray(marks) && marks.length > 0 
    ? marks.reduce((sum, mark) => sum + (mark.marksObtained / mark.totalMarks * 100), 0) / marks.length
    : 0

  // Prepare chart data
  const chartData = Array.isArray(marks) ? marks.map(mark => ({
    subject: mark.subject,
    percentage: (mark.marksObtained / mark.totalMarks * 100).toFixed(1)
  })) : []

  // Find weak subjects (below 70%)
  const weakSubjects = Array.isArray(marks) ? marks
    .filter(mark => (mark.marksObtained / mark.totalMarks * 100) < 70)
    .map(mark => mark.subject) : []

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading dashboard...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Welcome back, {user?.name}!</h1>
        <p className="text-gray-600">Here's your academic overview</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Attendance</CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{attendancePercentage.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">
              {attendance.filter(a => a.status === 'present').length} of {attendance.length} classes
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Marks</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{averageMarks.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">
              Across {marks.length} subjects
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Weak Subjects</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{weakSubjects.length}</div>
            <p className="text-xs text-muted-foreground">
              Need improvement
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Upcoming Exams</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{upcomingExams.length}</div>
            <p className="text-xs text-muted-foreground">
              This month
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Marks Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Subject Performance</CardTitle>
            <CardDescription>Your marks across different subjects</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="subject" />
                <YAxis />
                <Tooltip />
                <Line 
                  type="monotone" 
                  dataKey="percentage" 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Upcoming Exams */}
        <Card>
          <CardHeader>
            <CardTitle>Upcoming Exams</CardTitle>
            <CardDescription>Your scheduled examinations</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {upcomingExams.length > 0 ? (
                upcomingExams.slice(0, 5).map(exam => (
                  <div key={exam.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium">{exam.name}</p>
                      <p className="text-sm text-gray-600">{exam.subject}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">{new Date(exam.date).toLocaleDateString()}</p>
                      <p className="text-xs text-gray-500">{exam.duration} mins</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-gray-500 text-center py-4">No upcoming exams</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Weak Subjects Alert */}
      {weakSubjects.length > 0 && (
        <Card className="border-orange-200 bg-orange-50">
          <CardHeader>
            <CardTitle className="text-orange-800">Areas for Improvement</CardTitle>
            <CardDescription className="text-orange-700">
              Focus on these subjects to improve your overall performance
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {weakSubjects.map(subject => (
                <span 
                  key={subject}
                  className="px-3 py-1 bg-orange-200 text-orange-800 rounded-full text-sm"
                >
                  {subject}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default StudentDashboard
