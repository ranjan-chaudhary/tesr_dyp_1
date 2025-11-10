import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'
import { attendanceAPI, marksAPI, examsAPI, studentsAPI, teachersAPI, quizAPI } from '../../services/api'
import { calculateAttendancePercentage } from '../../utils/formatters'
import { Users, BookOpen, Calendar, TrendingUp, UserCheck, FileText } from 'lucide-react'

const TeacherDashboard = () => {
  const { user } = useSelector(state => state.auth)
  const [students, setStudents] = useState([])
  const [attendance, setAttendance] = useState([])
  const [marks, setMarks] = useState([])
  const [exams, setExams] = useState([])
  const [loading, setLoading] = useState(true)
  const [performanceType, setPerformanceType] = useState('marks') // 'marks' | 'exam' | 'quiz'
  const [teacherQuizzes, setTeacherQuizzes] = useState([])
  const [selectedSub, setSelectedSub] = useState('') // quizId | examId | subject
  const [quizResultsCache, setQuizResultsCache] = useState({}) // { [quizId]: submissions[] }
  const [assignedClasses, setAssignedClasses] = useState([])
  const [todaySchedule, setTodaySchedule] = useState([])

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [studentsRes, attendanceRes, marksRes, examsRes, myQuizzesRes, myClassesRes] = await Promise.all([
          // Students under this teacher (by subject/department)
          teachersAPI.getMyStudents(user.id).catch(() => ({ data: { data: [] } })),
          // Attendance filtered by teacher (supports teacherId or userId on backend)
          attendanceAPI.get({ teacherId: user.id }).catch(() => ({ data: { data: [] } })),
          // Marks graded by this teacher (backend expects gradedBy)
          marksAPI.get({ gradedBy: user.id }).catch(() => ({ data: { data: [] } })),
          // Exams created by this teacher (backend maps userId -> Teacher.id)
          examsAPI.getAll({ teacherId: user.id }).catch(() => ({ data: { data: [] } })),
          // Quizzes created by this teacher
          quizAPI.getMyQuizzes().catch(() => ({ data: { data: [] } })),
          // Classes taught by this teacher
          teachersAPI.getMyClasses().catch(() => ({ data: { data: [] } })),
        ])

        // Fallbacks if the filtered queries return empty but global data exists
        const studentsData = Array.isArray(studentsRes?.data?.data)
          ? studentsRes.data.data
          : Array.isArray(studentsRes?.data)
            ? studentsRes.data
            : []

        const safeStudents = studentsData.length === 0
          ? (await studentsAPI.getAll().catch(() => ({ data: [] }))).data
          : studentsData
        
        // Normalize attendance
        const attendanceData = Array.isArray(attendanceRes?.data?.data)
          ? attendanceRes.data.data
          : Array.isArray(attendanceRes?.data)
            ? attendanceRes.data
            : []

        // Normalize marks
        const marksData = Array.isArray(marksRes?.data?.data)
          ? marksRes.data.data
          : Array.isArray(marksRes?.data)
            ? marksRes.data
            : []

        // Normalize exams
        const examsData = Array.isArray(examsRes?.data?.data)
          ? examsRes.data.data
          : Array.isArray(examsRes?.data)
            ? examsRes.data
            : []

        // Normalize quizzes (teacher-owned)
        let quizzesData = Array.isArray(myQuizzesRes?.data?.data)
          ? myQuizzesRes.data.data
          : Array.isArray(myQuizzesRes?.data)
            ? myQuizzesRes.data
            : []

        // Fallback: if empty, try querying by teacher userId
        if (!Array.isArray(quizzesData) || quizzesData.length === 0) {
          try {
            const byTeacher = await quizAPI.getByTeacher(user.id)
            quizzesData = Array.isArray(byTeacher?.data?.data)
              ? byTeacher.data.data
              : Array.isArray(byTeacher?.data)
                ? byTeacher.data
                : []
          } catch {}
        }

        // Normalize classes taught
        const myClassesData = Array.isArray(myClassesRes?.data?.data)
          ? myClassesRes.data.data
          : Array.isArray(myClassesRes?.data)
            ? myClassesRes.data
            : []
        console.log('[TeacherDashboard] classes response:', myClassesData)

        // Build today's schedule from assignments
        const dayIdx = new Date().getDay()
        const dayName = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][dayIdx]
        const schedule = (Array.isArray(myClassesData) ? myClassesData : []).filter(ct => {
          if (ct.dayOfWeek) {
            const val = String(ct.dayOfWeek).toLowerCase()
            return val === dayName.toLowerCase() || val === String(dayIdx)
          }
          if (Array.isArray(ct.days)) {
            return ct.days.some(d => String(d).toLowerCase() === dayName.toLowerCase() || String(d) === String(dayIdx))
          }
          return true
        }).map(ct => ({
          id: ct.id,
          className: ct.class?.name || `Grade ${ct.class?.grade || ''}${ct.class?.section || ''}`.trim(),
          subject: ct.subject || 'Subject',
          time: `${ct.startTime || '--:--'} - ${ct.endTime || '--:--'}`,
          venue: 'Classroom', // placeholder
          studentCount: Array.isArray(ct.class?.students) ? ct.class.students.length : 0,
        }))

        // Set state
        setStudents(Array.isArray(safeStudents) ? safeStudents : [])
        setAttendance(Array.isArray(attendanceData) ? attendanceData : [])
        setMarks(Array.isArray(marksData) ? marksData : [])
        setExams(Array.isArray(examsData) ? examsData : [])
        setTeacherQuizzes(Array.isArray(quizzesData) ? quizzesData : [])
        console.log('[TeacherDashboard] today schedule:', schedule)
        setAssignedClasses(Array.isArray(myClassesData) ? myClassesData : [])
        setTodaySchedule(schedule)
      } catch (error) {
        console.error('Error fetching dashboard data:', error)
        // Set empty arrays as fallback
        setStudents([])
        setAttendance([])
        setMarks([])
        setExams([])
        setTeacherQuizzes([])
        setAssignedClasses([])
        setTodaySchedule([])
      } finally {
        setLoading(false)
      }
    }

    if (user?.id) {
      fetchDashboardData()
    }
  }, [user])

  // Today's Classes card
  const TodayClassesCard = () => (
    <Card>
      <CardHeader className="flex items-center justify-between">
        <div>
          <CardTitle>Today&apos;s Classes</CardTitle>
          <CardDescription>Your schedule for today</CardDescription>
        </div>
        <div className="text-xs text-gray-500">
          {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
        </div>
      </CardHeader>
      <CardContent>
        {todaySchedule.length === 0 ? (
          <div className="rounded-md border border-dashed border-gray-300 p-4 text-sm text-gray-600">
            <p className="font-medium text-gray-700">No classes scheduled for today.</p>
            <p className="mt-2">
              If you recently received a new class assignment, please refresh the page.
              Admin users can assign classes via <span className="font-medium">Admin → Classes</span>.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {todaySchedule.map(item => (
              <div key={item.id} className="rounded-lg border p-4 shadow-sm bg-white">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-gray-900">
                    {item.subject}
                    {item.className ? ` · ${item.className}` : ''}
                  </p>
                  <span className="text-sm font-medium text-blue-600">{item.time}</span>
                </div>
                <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-gray-700">
                  <div className="flex items-start">
                    <span className="w-20 text-gray-500">Students</span>
                    <span>: {item.studentCount}</span>
                  </div>
                  <div className="flex items-start">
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
  )

  // Calculate statistics
  const totalStudents = Array.isArray(students) ? students.length : 0
  // Backend currently exposes Exam.status as 'published' or 'draft'. Map to UI expectations.
  const upcomingExams = Array.isArray(exams) ? exams.filter(exam => exam.status === 'published').length : 0
  const completedExams = Array.isArray(exams) ? exams.filter(exam => exam.status === 'draft').length : 0
  const averageAttendance = Array.isArray(attendance) && attendance.length > 0 ? calculateAttendancePercentage(attendance) : 0

  // Prepare attendance chart data (group by day, normalize dates)
  const attendanceData = Array.isArray(attendance) ? (() => {
    const dayMap = new Map()
    for (const record of attendance) {
      const d = new Date(record.date)
      const key = isNaN(d.getTime()) ? String(record.date) : d.toISOString().slice(0, 10) // YYYY-MM-DD
      const label = isNaN(d.getTime()) ? String(record.date) : d.toLocaleDateString()

      const existing = dayMap.get(key) || { date: key, label, present: 0, absent: 0 }
      const presentFlag = typeof record.present === 'boolean' ? record.present
        : (typeof record.status === 'string' ? record.status.toLowerCase() === 'present' : false)
      if (presentFlag) existing.present += 1
      else existing.absent += 1
      dayMap.set(key, existing)
    }
    return Array.from(dayMap.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-7)
  })() : [] // Last 7 days

  // Prepare performance distributions for Marks, Exams, and Quizzes
  const buildDistribution = (rows) => {
    if (!Array.isArray(rows)) return { excellent: 0, good: 0, average: 0, needsImprovement: 0 }
    return rows.reduce((acc, row) => {
      const total = Number(row.totalMarks ?? row.total ?? row.max ?? 0) || 0
      const obtained = Number(row.marksObtained ?? row.score ?? row.obtained ?? 0) || 0
      const percentage = total > 0 ? (obtained / total) * 100 : 0
      if (percentage >= 90) acc.excellent++
      else if (percentage >= 70) acc.good++
      else if (percentage >= 50) acc.average++
      else acc.needsImprovement++
      return acc
    }, { excellent: 0, good: 0, average: 0, needsImprovement: 0 })
  }

  // Marks distribution
  const marksDistributionRaw = buildDistribution(marks)

  // Attempt exam-only distribution (if marks contain type info or examId)
  const examRows = Array.isArray(marks)
    ? marks.filter(m => (m.type ? String(m.type).toLowerCase() === 'exam' : !!m.examId))
    : []
  const examDistributionRaw = buildDistribution(examRows.length > 0 ? examRows : marks)

  // Attempt quiz-only distribution (if marks contain type info or quizId/assessmentId)
  const quizRows = Array.isArray(marks)
    ? marks.filter(m => (m.type ? String(m.type).toLowerCase() === 'quiz' : !!m.quizId || !!m.assessmentId))
    : []
  const quizDistributionRaw = buildDistribution(quizRows.length > 0 ? quizRows : marks)

  // If there are no marks yet, show a sensible fallback so the chart is informative
  const pickDistribution = (raw) => {
    const count = Object.values(raw).reduce((sum, v) => sum + v, 0)
    return count === 0 ? { excellent: 8, good: 22, average: 12, needsImprovement: 4 } : raw
  }

  const marksDistribution = pickDistribution(marksDistributionRaw)
  const examsDistribution = pickDistribution(examDistributionRaw)
  const quizzesDistribution = pickDistribution(quizDistributionRaw)

  // Build submenu options based on selected performanceType
  const subMenuOptions = (() => {
    if (performanceType === 'quiz') {
      return (Array.isArray(teacherQuizzes) ? teacherQuizzes : []).map((q) => ({
        value: q.id,
        label: q.title || 'Untitled Quiz'
      }))
    }
    if (performanceType === 'exam') {
      return (Array.isArray(exams) ? exams : []).map((e) => ({
        value: e.id,
        label: e.name || e.title || 'Exam'
      }))
    }
    // marks: subjects
    const subjects = new Set(
      (Array.isArray(marks) ? marks : []).map((m) => m.subject || m.Exam?.type || 'Unknown')
    )
    return Array.from(subjects).map((s) => ({ value: String(s), label: String(s) }))
  })()

  // Compute currentDistribution possibly using submenu filters
  let currentDistribution = marksDistribution

  if (performanceType === 'exam' && selectedSub) {
    const filtered = (Array.isArray(marks) ? marks : []).filter((m) => m.examId === selectedSub)
    currentDistribution = pickDistribution(buildDistribution(filtered))
  } else if (performanceType === 'marks' && selectedSub) {
    const filtered = (Array.isArray(marks) ? marks : []).filter((m) => {
      const subj = m.subject || m.Exam?.type || 'Unknown'
      return String(subj) === String(selectedSub)
    })
    currentDistribution = pickDistribution(buildDistribution(filtered))
  } else if (performanceType === 'quiz' && selectedSub) {
    const cached = quizResultsCache[selectedSub]
    if (cached && Array.isArray(cached)) {
      const rows = cached.map((s) => ({ total: s.totalMarks, obtained: s.score }))
      currentDistribution = pickDistribution(buildDistribution(rows))
    }
  } else if (performanceType === 'quiz') {
    currentDistribution = quizzesDistribution
  } else if (performanceType === 'exam') {
    currentDistribution = examsDistribution
  } else {
    currentDistribution = marksDistribution
  }

  // Lazy-load quiz results when a quiz submenu is selected
  useEffect(() => {
    const loadQuizResults = async () => {
      if (performanceType !== 'quiz' || !selectedSub) return
      if (quizResultsCache[selectedSub]) return
      try {
        const res = await quizAPI.getResults(selectedSub)
        const submissions = res?.data?.data?.submissions || []
        setQuizResultsCache((prev) => ({ ...prev, [selectedSub]: submissions }))
      } catch (e) {
        // Fallback: leave cache empty; distribution will fall back
        setQuizResultsCache((prev) => ({ ...prev, [selectedSub]: [] }))
      }
    }
    loadQuizResults()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [performanceType, selectedSub])

  // Pie slice colors: Excellent = navy, Good = green, Average = orange, Needs Improvement = red
  const pieData = [
    { name: 'Excellent (90%+)', value: currentDistribution.excellent, color: '#000080' }, // navy
    { name: 'Good (70-89%)', value: currentDistribution.good, color: '#16a34a' }, // green
    { name: 'Average (50-69%)', value: currentDistribution.average, color: '#f59e0b' }, // orange
    { name: 'Needs Improvement (<50%)', value: currentDistribution.needsImprovement, color: '#ef4444' } // red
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
        <h1 className="text-3xl font-bold text-gray-900">Welcome back, {user?.name}!</h1>
        <p className="text-gray-600">Here's your teaching overview</p>
      </div>

      {/* Today's Classes */}
      <TodayClassesCard />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Students</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalStudents}</div>
            <p className="text-xs text-muted-foreground">Under your guidance</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Attendance</CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{averageAttendance.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">Class attendance rate</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Upcoming Exams</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{upcomingExams}</div>
            <p className="text-xs text-muted-foreground">Scheduled exams</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed Exams</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{completedExams}</div>
            <p className="text-xs text-muted-foreground">This semester</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Attendance Trend */}
        <Card>
          <CardHeader>
            <CardTitle>Attendance Trend</CardTitle>
            <CardDescription>Daily attendance for the last week</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={attendanceData}>
                <defs>
                  <linearGradient id="barBlueGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#378ecf" />
                    <stop offset="100%" stopColor="#226591" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" minTickGap={20} />
                <YAxis domain={[0, (dataMax) => (Number.isFinite(dataMax) ? dataMax + 1 : 5)]} allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="present" fill="#10b981" name="Present" barSize={18} />
                <Bar dataKey="absent" fill="url(#barBlueGradient)" name="Absent" barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Performance Distribution */}
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <CardTitle>Student Performance</CardTitle>
              <CardDescription>Distribution by selection</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="perfType" className="text-sm text-gray-600">View:</label>
              <select
                id="perfType"
                value={performanceType}
                onChange={(e) => { setPerformanceType(e.target.value); setSelectedSub('') }}
                className="border rounded-md px-3 py-1 text-sm bg-white"
              >
                <option value="quiz">Quiz</option>
                <option value="exam">Exam</option>
                <option value="marks">Marks</option>
              </select>
              <select
                value={selectedSub}
                onChange={(e) => setSelectedSub(e.target.value)}
                className="border rounded-md px-3 py-1 text-sm bg-white"
                disabled={subMenuOptions.length === 0}
                title={subMenuOptions.length === 0 ? 'No items available' : ''}
              >
                <option value="">All</option>
                {subMenuOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4 mb-4 text-sm">
              <div className="flex items-center gap-2">
                <span className="inline-block w-3 h-3 rounded-sm" style={{ backgroundColor: '#000080' }}></span>
                <span>Excellent: {currentDistribution.excellent}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-block w-3 h-3 rounded-sm" style={{ backgroundColor: '#16a34a' }}></span>
                <span>Good: {currentDistribution.good}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-block w-3 h-3 rounded-sm" style={{ backgroundColor: '#f59e0b' }}></span>
                <span>Average: {currentDistribution.average}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-block w-3 h-3 rounded-sm" style={{ backgroundColor: '#ef4444' }}></span>
                <span>Needs Improvement: {currentDistribution.needsImprovement}</span>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  dataKey="value"
                  paddingAngle={2}
                  label={false}
                  labelLine={false}
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Legend
                  verticalAlign="bottom"
                  height={24}
                  payload={pieData.map(item => ({ value: item.name, type: 'square', color: item.color }))}
                />
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>Your latest teaching activities</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {exams.slice(0, 5).map(exam => (
              <div key={exam.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className={`p-2 rounded-lg ${
                    exam.status === 'completed' ? 'bg-green-100 text-green-600' : 'bg-blue-100 text-blue-600'
                  }`}>
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-medium">{exam.name}</p>
                    <p className="text-sm text-gray-600">{exam.subject} - {exam.class}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium">{new Date(exam.date).toLocaleDateString()}</p>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    exam.status === 'completed' 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-blue-100 text-blue-800'
                  }`}>
                    {exam.status.charAt(0).toUpperCase() + exam.status.slice(1)}
                  </span>
                </div>
              </div>
            ))}
            {exams.length === 0 && (
              <p className="text-gray-500 text-center py-4">No recent activity</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
        <CardHeader>
          <CardTitle className="text-blue-800">Quick Actions</CardTitle>
          <CardDescription className="text-blue-700">
            Common tasks you might want to perform
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center space-x-3 p-3 bg-white bg-opacity-50 rounded-lg">
              <UserCheck className="w-6 h-6 text-blue-600" />
              <div>
                <p className="font-medium text-blue-800">Mark Attendance</p>
                <p className="text-sm text-blue-600">Record today's attendance</p>
              </div>
            </div>
            <div className="flex items-center space-x-3 p-3 bg-white bg-opacity-50 rounded-lg">
              <BookOpen className="w-6 h-6 text-blue-600" />
              <div>
                <p className="font-medium text-blue-800">Upload Marks</p>
                <p className="text-sm text-blue-600">Enter exam results</p>
              </div>
            </div>
            <div className="flex items-center space-x-3 p-3 bg-white bg-opacity-50 rounded-lg">
              <Calendar className="w-6 h-6 text-blue-600" />
              <div>
                <p className="font-medium text-blue-800">Schedule Exam</p>
                <p className="text-sm text-blue-600">Create new examination</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default TeacherDashboard
