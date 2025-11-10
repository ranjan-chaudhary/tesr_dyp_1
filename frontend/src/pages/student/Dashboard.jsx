import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { attendanceAPI, marksAPI, examsAPI, studentsAPI } from '../../services/api'
import { calculateAttendancePercentage, formatPercentage } from '../../utils/formatters'
import socketService from '../../services/socket.service'
import { UserCheck, BookOpen, Calendar, TrendingUp } from 'lucide-react'

const StudentDashboard = () => {
  const { user } = useSelector(state => state.auth)
  const [attendance, setAttendance] = useState([])
  const [marks, setMarks] = useState([])
  const [upcomingExams, setUpcomingExams] = useState([])
  const [loading, setLoading] = useState(true)
  const [assignedClass, setAssignedClass] = useState(null)
  const [todayAssignments, setTodayAssignments] = useState([])

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [attendanceRes, marksRes, examsRes, myClassRes] = await Promise.all([
          attendanceAPI.get({ studentId: user.id }),
          marksAPI.getByStudent(user.id),
          examsAPI.getAll({ status: 'upcoming' }),
          studentsAPI.getMyClass()
        ])
        
        // Ensure we always have arrays, even if API calls fail
        setAttendance(Array.isArray(attendanceRes?.data) ? attendanceRes.data : [])
        setMarks(Array.isArray(marksRes?.data) ? marksRes.data : [])
        setUpcomingExams(Array.isArray(examsRes?.data) ? examsRes.data : [])

        // Assigned class directly from backend
        const myClass = myClassRes?.data?.data || myClassRes?.data || null
        setAssignedClass(myClass || null)

        // Build today's timetable-style items from classTeachers
        if (myClass?.classTeachers && Array.isArray(myClass.classTeachers)) {
          const todayIdx = new Date().getDay() // 0=Sun ... 6=Sat
          const dayMap = { 0: 'Sunday', 1: 'Monday', 2: 'Tuesday', 3: 'Wednesday', 4: 'Thursday', 5: 'Friday', 6: 'Saturday' }
          const todayName = dayMap[todayIdx]
          
          const items = myClass.classTeachers.filter(ct => {
            // Match if explicit single day, or days array contains today, or no day specified (treat as everyday)
            if (ct.dayOfWeek && typeof ct.dayOfWeek === 'string') {
              return ct.dayOfWeek.toLowerCase() === todayName.toLowerCase() || ct.dayOfWeek === String(todayIdx)
            }
            if (Array.isArray(ct.days)) {
              return ct.days.some(d => String(d).toLowerCase() === todayName.toLowerCase() || String(d) === String(todayIdx))
            }
            return true
          }).map(ct => ({
            id: ct.id,
            title: `${ct.subject || 'Class'} ${myClass.name ? `(${myClass.name})` : ''}`.trim(),
            time: `${ct.startTime || '--:--'} - ${ct.endTime || '--:--'}`,
            type: 'Lecture',
            faculty: ct.teacher?.user?.name || 'TBD',
            venue: 'Classroom', // Placeholder (no room field in schema)
          }))

          setTodayAssignments(items)
        } else {
          setTodayAssignments([])
        }
      } catch (error) {
        console.error('Error fetching dashboard data:', error)
        // Set empty arrays as fallback
        setAttendance([])
        setMarks([])
        setUpcomingExams([])
        setAssignedClass(null)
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
        {assignedClass ? (
          <div className="mt-3 inline-flex items-center px-3 py-1 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
            <span className="font-medium mr-2">Your Class:</span>
            <span>
              {assignedClass.name || `Grade ${assignedClass.grade}${assignedClass.section || ''}`}
            </span>
          </div>
        ) : (
          <div className="mt-3 inline-flex items-center px-3 py-1 rounded-md bg-yellow-50 text-yellow-700 border border-yellow-200">
            <span className="font-medium">No class assigned yet. Please contact your admin.</span>
          </div>
        )}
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

      {/* Today's Classes */}
      <div>
        <Card>
          <CardHeader className="flex items-center justify-between">
            <div>
              <CardTitle>Classes</CardTitle>
              <CardDescription>Today</CardDescription>
            </div>
            {/* View All could route to a timetable page in the future */}
            {/* <Button variant="link" className="p-0">View All</Button> */}
          </CardHeader>
          <CardContent>
            {todayAssignments.length === 0 ? (
              <div className="text-sm text-gray-600">No classes scheduled for today.</div>
            ) : (
              <div className="space-y-4">
                {todayAssignments.map(item => (
                  <div key={item.id} className="rounded-lg border p-4 shadow-sm">
                    <p className="font-semibold">{item.title}</p>
                    <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                      <div className="flex">
                        <span className="w-20 text-gray-500">Time</span>
                        <span>: {item.time}</span>
                      </div>
                      <div className="flex">
                        <span className="w-20 text-gray-500">Type</span>
                        <span>: {item.type}</span>
                      </div>
                      <div className="flex">
                        <span className="w-20 text-gray-500">Faculty</span>
                        <span>: {item.faculty}</span>
                      </div>
                      <div className="flex">
                        <span className="w-20 text-gray-500">Venue</span>
                        <span>: {item.venue}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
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
