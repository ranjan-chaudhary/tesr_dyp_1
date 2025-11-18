import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts'
import { studentsAPI, teachersAPI, attendanceAPI, examsAPI } from '../../services/api'
import { calculateAttendancePercentage } from '../../utils/formatters'
import socketService from '../../services/socket.service'
import { 
  Users, 
  GraduationCap, 
  Calendar, 
  TrendingUp, 
  UserCheck, 
  BookOpen,
  Plus,
  Bell,
  CalendarDays,
  CreditCard,
  Settings,
  BarChart3,
  FileText,
  Eye
} from 'lucide-react'

const AdminDashboard = () => {
  const { user } = useSelector(state => state.auth)
  const [students, setStudents] = useState([])
  const [teachers, setTeachers] = useState([])
  const [attendance, setAttendance] = useState([])
  const [exams, setExams] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [studentsRes, teachersRes, attendanceRes, examsRes] = await Promise.all([
          studentsAPI.getAll(),
          teachersAPI.getAll(),
          attendanceAPI.get({}),
          examsAPI.getAll({})
        ])
        
        // Extract data from nested response structure (handle both .data and .data.data)
        const studentsData = Array.isArray(studentsRes?.data?.data) 
          ? studentsRes.data.data 
          : (Array.isArray(studentsRes?.data) ? studentsRes.data : [])
        
        const teachersData = Array.isArray(teachersRes?.data?.data) 
          ? teachersRes.data.data 
          : (Array.isArray(teachersRes?.data) ? teachersRes.data : [])
        
        const attendanceData = Array.isArray(attendanceRes?.data?.data) 
          ? attendanceRes.data.data 
          : (Array.isArray(attendanceRes?.data) ? attendanceRes.data : [])
        
        const examsData = Array.isArray(examsRes?.data?.data) 
          ? examsRes.data.data 
          : (Array.isArray(examsRes?.data) ? examsRes.data : [])
        
        setStudents(studentsData)
        setTeachers(teachersData)
        setAttendance(attendanceData)
        setExams(examsData)
      } catch (error) {
        console.error('Error fetching dashboard data:', error)
        // Set empty arrays as fallback
        setStudents([])
        setTeachers([])
        setAttendance([])
        setExams([])
      } finally {
        setLoading(false)
      }
    }

    fetchDashboardData()

    // Set up real-time listeners
    const socket = socketService.getSocket()
    if (socket) {
      socket.on('attendance_updated', (data) => {
        console.log('Real-time attendance update:', data)
        // Refresh attendance data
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
        socket.off('attendance_updated')
        socket.off('exam_created')
      }
    }
  }, [])

  // Calculate statistics
  const totalStudents = students.length
  const totalTeachers = teachers.length
  const totalExams = exams.length
  const averageAttendance = attendance.length > 0 ? calculateAttendancePercentage(attendance) : 0

  // Class distribution - use grade field for students
  const classDistribution = Array.isArray(students) ? students.reduce((acc, student) => {
    const className = student.grade || student.class || 'Unknown'
    acc[className] = (acc[className] || 0) + 1
    return acc
  }, {}) : {}

  const classData = Object.entries(classDistribution).map(([className, count]) => ({
    class: className,
    students: count
  }))

  // Subject distribution from teachers - handle subjects array
  const subjectDistribution = Array.isArray(teachers) ? teachers.reduce((acc, teacher) => {
    // Handle both subjects array and single department field
    let teacherSubjects = []
    if (teacher.subjects) {
      try {
        teacherSubjects = Array.isArray(teacher.subjects) 
          ? teacher.subjects 
          : (typeof teacher.subjects === 'string' ? JSON.parse(teacher.subjects) : [])
      } catch (e) {
        teacherSubjects = teacher.department ? [teacher.department] : []
      }
    } else if (teacher.department) {
      teacherSubjects = [teacher.department]
    }
    
    // Count each subject
    teacherSubjects.forEach(subject => {
      if (subject) {
        acc[subject] = (acc[subject] || 0) + 1
      }
    })
    return acc
  }, {}) : {}

  // Generate consistent colors for subjects
  const subjectColors = [
    '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', 
    '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1'
  ]
  
  const subjectData = Object.entries(subjectDistribution).map(([subject, count], index) => ({
    name: subject,
    value: count,
    color: subjectColors[index % subjectColors.length]
  }))

  // Monthly attendance trend - calculate from real attendance data
  const calculateMonthlyAttendance = () => {
    if (!Array.isArray(attendance) || attendance.length === 0) {
      // Return empty trend if no data
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
      return months.slice(0, 6).map(month => ({ month, percentage: 0 }))
    }

    // Group attendance by month
    const monthlyData = attendance.reduce((acc, record) => {
      if (!record.date) return acc
      
      const date = new Date(record.date)
      const monthKey = date.toLocaleString('default', { month: 'short' })
      const year = date.getFullYear()
      const fullKey = `${monthKey} ${year}`
      
      if (!acc[fullKey]) {
        acc[fullKey] = { present: 0, total: 0 }
      }
      
      acc[fullKey].total++
      if (record.present) {
        acc[fullKey].present++
      }
      
      return acc
    }, {})

    // Convert to array and calculate percentages
    const trendData = Object.entries(monthlyData)
      .map(([month, data]) => ({
        month,
        percentage: Math.round((data.present / data.total) * 100)
      }))
      .sort((a, b) => {
        // Sort by month order
        const monthOrder = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
        const aMonth = a.month.split(' ')[0]
        const bMonth = b.month.split(' ')[0]
        return monthOrder.indexOf(aMonth) - monthOrder.indexOf(bMonth)
      })
      .slice(-6) // Get last 6 months

    // If we have less than 6 months, pad with zeros
    if (trendData.length < 6) {
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']
      const existingMonths = trendData.map(t => t.month.split(' ')[0])
      const missingMonths = months.slice(0, 6 - trendData.length)
      missingMonths.forEach(month => {
        trendData.unshift({ month, percentage: 0 })
      })
    }

    return trendData.length > 0 ? trendData : [
      { month: 'Jan', percentage: 0 },
      { month: 'Feb', percentage: 0 },
      { month: 'Mar', percentage: 0 },
      { month: 'Apr', percentage: 0 },
      { month: 'May', percentage: 0 },
      { month: 'Jun', percentage: 0 }
    ]
  }

  const attendanceTrend = calculateMonthlyAttendance()

  // Recent activities
  const recentActivities = [
    { type: 'exam', message: 'Mathematics Unit Test scheduled for Class 10A', time: '2 hours ago' },
    { type: 'student', message: 'New student admission: John Doe in Class 10B', time: '5 hours ago' },
    { type: 'teacher', message: 'Dr. Sarah Wilson updated exam schedule', time: '1 day ago' },
    { type: 'attendance', message: 'Attendance marked for all classes today', time: '1 day ago' },
    { type: 'notice', message: 'New notice published: School holiday announcement', time: '2 days ago' },
    { type: 'fee', message: 'Fee allocation completed for Grade 10 students', time: '3 days ago' },
    { type: 'event', message: 'Parent-Teacher Conference scheduled for March 22', time: '4 days ago' },
    { type: 'calendar', message: 'Academic calendar updated for next semester', time: '1 week ago' }
  ]

  // Navigation helper function
  const navigateToPage = (href) => {
    window.location.href = href
  }

  // Quick action buttons for admin management
  const quickActions = [
    { 
      title: 'Manage Students', 
      description: 'Add, edit, or view student records',
      icon: Users, 
      href: '/admin/students',
      color: 'bg-blue-500 hover:bg-blue-600'
    },
    { 
      title: 'Manage Teachers', 
      description: 'Add, edit, or view teacher records',
      icon: GraduationCap, 
      href: '/admin/teachers',
      color: 'bg-green-500 hover:bg-green-600'
    },
    { 
      title: 'Attendance Management', 
      description: 'View and manage attendance records',
      icon: UserCheck, 
      href: '/admin/attendance',
      color: 'bg-purple-500 hover:bg-purple-600'
    },
    { 
      title: 'Exam Management', 
      description: 'Schedule and manage examinations',
      icon: Calendar, 
      href: '/admin/exams',
      color: 'bg-orange-500 hover:bg-orange-600'
    },
    { 
      title: 'Notice Management', 
      description: 'Create and manage school notices',
      icon: Bell, 
      href: '/admin/notice',
      color: 'bg-red-500 hover:bg-red-600'
    },
    { 
      title: 'Event Management', 
      description: 'Organize and manage school events',
      icon: CalendarDays, 
      href: '/admin/event',
      color: 'bg-indigo-500 hover:bg-indigo-600'
    },
    { 
      title: 'Fee Allocation', 
      description: 'Allocate fees to students',
      icon: CreditCard, 
      href: '/admin/fee-allocation',
      color: 'bg-yellow-500 hover:bg-yellow-600'
    },
    { 
      title: 'Student Fees', 
      description: 'View and manage student fee records',
      icon: BarChart3, 
      href: '/admin/student-fees',
      color: 'bg-pink-500 hover:bg-pink-600'
    },
    { 
      title: 'Calendar View', 
      description: 'View school calendar and events',
      icon: CalendarDays, 
      href: '/admin/calendar',
      color: 'bg-teal-500 hover:bg-teal-600'
    }
  ]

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
        <h1 className="text-3xl font-bold text-gray-900">Welcome back, {user?.name || 'Admin'}!</h1>
        <p className="text-gray-600">School management overview</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Students</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalStudents}</div>
            <p className="text-xs text-muted-foreground">Enrolled students</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Teachers</CardTitle>
            <GraduationCap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalTeachers}</div>
            <p className="text-xs text-muted-foreground">Teaching staff</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Attendance</CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{averageAttendance.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">School-wide</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Exams</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalExams}</div>
            <p className="text-xs text-muted-foreground">Scheduled & completed</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Class Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Student Distribution by Class</CardTitle>
            <CardDescription>Number of students in each class</CardDescription>
          </CardHeader>
          <CardContent>
            {classData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={classData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="class" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="students" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-gray-400">
                <p>No student data available</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Subject Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Teacher Distribution by Subject</CardTitle>
            <CardDescription>Number of teachers per subject</CardDescription>
          </CardHeader>
          <CardContent>
            {subjectData.length > 0 ? (
              <ResponsiveContainer width="100%" height={320}>
                <PieChart>
                  <Pie
                    data={subjectData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={110}
                    paddingAngle={2}
                    stroke="#fff"
                    strokeWidth={2}
                    isAnimationActive
                    dataKey="value"
                    label={({ percent }) => `${Math.round(percent * 100)}%`}
                    labelStyle={{ fill: '#111827', fontSize: 12 }}
                  >
                    {subjectData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val, name, props) => [
                      String(val),
                      props?.payload?.name || name,
                    ]}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-gray-400">
                <p>No teacher subject data available</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Attendance Trend */}
      <Card>
        <CardHeader>
          <CardTitle>Attendance Trend</CardTitle>
          <CardDescription>Monthly attendance percentage</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart
              data={attendanceTrend}
              margin={{ left: 12, right: 12 }}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="month"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                tickFormatter={(value) => String(value).slice(0, 3)}
              />
              <Tooltip formatter={(value) => [`${value}%`, 'Attendance']} />
              <Line 
                type="natural"
                dataKey="percentage" 
                stroke="#60a5fa"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activities */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Activities</CardTitle>
            <CardDescription>Latest school activities and updates</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentActivities.map((activity, index) => (
                <div key={index} className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg">
                  <div className={`p-2 rounded-lg ${
                    activity.type === 'exam' ? 'bg-blue-100 text-blue-600' :
                    activity.type === 'student' ? 'bg-green-100 text-green-600' :
                    activity.type === 'teacher' ? 'bg-purple-100 text-purple-600' :
                    activity.type === 'attendance' ? 'bg-orange-100 text-orange-600' :
                    activity.type === 'notice' ? 'bg-red-100 text-red-600' :
                    activity.type === 'fee' ? 'bg-yellow-100 text-yellow-600' :
                    activity.type === 'event' ? 'bg-indigo-100 text-indigo-600' :
                    activity.type === 'calendar' ? 'bg-teal-100 text-teal-600' :
                    'bg-gray-100 text-gray-600'
                  }`}>
                    {activity.type === 'exam' && <Calendar className="w-4 h-4" />}
                    {activity.type === 'student' && <Users className="w-4 h-4" />}
                    {activity.type === 'teacher' && <GraduationCap className="w-4 h-4" />}
                    {activity.type === 'attendance' && <UserCheck className="w-4 h-4" />}
                    {activity.type === 'notice' && <Bell className="w-4 h-4" />}
                    {activity.type === 'fee' && <CreditCard className="w-4 h-4" />}
                    {activity.type === 'event' && <CalendarDays className="w-4 h-4" />}
                    {activity.type === 'calendar' && <CalendarDays className="w-4 h-4" />}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">{activity.message}</p>
                    <p className="text-xs text-gray-500">{activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Quick Stats */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Statistics</CardTitle>
            <CardDescription>Key performance indicators</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <BookOpen className="w-5 h-5 text-blue-600" />
                  <span className="font-medium">Active Classes</span>
                </div>
                <span className="text-2xl font-bold text-blue-600">{Object.keys(classDistribution).length}</span>
              </div>

              <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <TrendingUp className="w-5 h-5 text-green-600" />
                  <span className="font-medium">Subjects Offered</span>
                </div>
                <span className="text-2xl font-bold text-green-600">{Object.keys(subjectDistribution).length}</span>
              </div>

              <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <Calendar className="w-5 h-5 text-purple-600" />
                  <span className="font-medium">Upcoming Exams</span>
                </div>
                <span className="text-2xl font-bold text-purple-600">
                  {Array.isArray(exams) ? exams.filter(exam => exam.status === 'upcoming').length : 0}
                </span>
              </div>

              <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <UserCheck className="w-5 h-5 text-orange-600" />
                  <span className="font-medium">Today's Attendance</span>
                </div>
                <span className="text-2xl font-bold text-orange-600">
                  {Array.isArray(attendance) ? attendance.filter(a => a.date === new Date().toISOString().split('T')[0]).length : 0}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions - Admin Management */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Settings className="w-5 h-5" />
            <span>Admin Management Center</span>
          </CardTitle>
          <CardDescription>
            Quick access to all administrative functions and management tools
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {quickActions.map((action, index) => {
              const IconComponent = action.icon
              return (
                <Button
                  key={index}
                  variant="outline"
                  className={`h-auto p-4 flex flex-col items-start space-y-2 ${action.color} text-white border-0`}
                  onClick={() => navigateToPage(action.href)}
                >
                  <div className="flex items-center space-x-2 w-full">
                    <IconComponent className="w-5 h-5" />
                    <span className="font-semibold">{action.title}</span>
                  </div>
                  <p className="text-sm opacity-90 text-left">{action.description}</p>
                </Button>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* System Overview */}
      <Card className="bg-gradient-to-r from-indigo-50 to-purple-50 border-indigo-200">
        <CardHeader>
          <CardTitle className="text-indigo-800">System Overview</CardTitle>
          <CardDescription className="text-indigo-700">
            School management system status and module availability
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="flex items-center space-x-3 p-3 bg-white bg-opacity-50 rounded-lg">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <div>
                <p className="font-medium text-indigo-800">Student Management</p>
                <p className="text-sm text-indigo-600">All systems operational</p>
              </div>
            </div>
            <div className="flex items-center space-x-3 p-3 bg-white bg-opacity-50 rounded-lg">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <div>
                <p className="font-medium text-indigo-800">Teacher Management</p>
                <p className="text-sm text-indigo-600">Running smoothly</p>
              </div>
            </div>
            <div className="flex items-center space-x-3 p-3 bg-white bg-opacity-50 rounded-lg">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <div>
                <p className="font-medium text-indigo-800">Attendance System</p>
                <p className="text-sm text-indigo-600">Fully functional</p>
              </div>
            </div>
            <div className="flex items-center space-x-3 p-3 bg-white bg-opacity-50 rounded-lg">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <div>
                <p className="font-medium text-indigo-800">Exam Management</p>
                <p className="text-sm text-indigo-600">All features active</p>
              </div>
            </div>
            <div className="flex items-center space-x-3 p-3 bg-white bg-opacity-50 rounded-lg">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <div>
                <p className="font-medium text-indigo-800">Notice System</p>
                <p className="text-sm text-indigo-600">Publishing active</p>
              </div>
            </div>
            <div className="flex items-center space-x-3 p-3 bg-white bg-opacity-50 rounded-lg">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <div>
                <p className="font-medium text-indigo-800">Event Management</p>
                <p className="text-sm text-indigo-600">Scheduling ready</p>
              </div>
            </div>
            <div className="flex items-center space-x-3 p-3 bg-white bg-opacity-50 rounded-lg">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <div>
                <p className="font-medium text-indigo-800">Fee Management</p>
                <p className="text-sm text-indigo-600">Allocation active</p>
              </div>
            </div>
            <div className="flex items-center space-x-3 p-3 bg-white bg-opacity-50 rounded-lg">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <div>
                <p className="font-medium text-indigo-800">Calendar System</p>
                <p className="text-sm text-indigo-600">Synchronized</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default AdminDashboard
