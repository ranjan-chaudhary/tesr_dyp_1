import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { attendanceAPI } from '../../services/api'
import socketService from '../../services/socket.service'
import { formatDate, calculateAttendancePercentage } from '../../utils/formatters'
import { Calendar, CheckCircle, XCircle, Clock } from 'lucide-react'

const StudentAttendance = () => {
  const { user } = useSelector(state => state.auth)
  const [attendance, setAttendance] = useState([])
  const [filteredAttendance, setFilteredAttendance] = useState([])
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth())
  const [selectedYear, setSelectedYear] = useState('all')
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedSubject, setSelectedSubject] = useState('all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchAttendance = async () => {
      try {
        // Backend does not filter by studentId; fetch all and filter on client
        const response = await attendanceAPI.get({})
        const raw = Array.isArray(response?.data)
          ? response.data
          : (Array.isArray(response?.data?.data) ? response.data.data : [])

        // Keep only current student's records and normalize fields
        const mine = raw
          .filter(r => (r.Student?.user?.id === user.id) || (r.Student?.id === user.studentId) || (r.studentId === user.studentId))
          .map(r => ({
            id: r.id,
            date: r.date,
            subject: r.Student?.subject || 'General',
            status: r.present === true ? 'present' : 'absent'
          }))

        setAttendance(mine)
        setFilteredAttendance(mine)
      } catch (error) {
        console.error('Error fetching attendance:', error)
        setAttendance([])
        setFilteredAttendance([])
      } finally {
        setLoading(false)
      }
    }

    if (user?.id) {
      fetchAttendance()
    }

    // Realtime updates: refresh when attendance is updated
    const onUpdate = () => fetchAttendance()
    socketService.on('attendance_updated', onUpdate)
    socketService.on('attendance_deleted', onUpdate)
    return () => {
      socketService.off('attendance_updated', onUpdate)
      socketService.off('attendance_deleted', onUpdate)
    }
  }, [user])

  useEffect(() => {
    let filtered = Array.isArray(attendance) ? [...attendance] : []

    // Filter by exact date (takes precedence)
    if (selectedDate) {
      const dateStr = selectedDate
      filtered = filtered.filter(record => new Date(record.date).toISOString().split('T')[0] === dateStr)
    }

    // Filter by year
    if (selectedYear !== 'all') {
      filtered = filtered.filter(record => new Date(record.date).getFullYear() === parseInt(selectedYear))
    }

    // Filter by month
    if (selectedMonth !== 'all') {
      filtered = filtered.filter(record => {
        const recordMonth = new Date(record.date).getMonth()
        return recordMonth === parseInt(selectedMonth)
      })
    }

    // Filter by subject
    if (selectedSubject !== 'all') {
      filtered = filtered.filter(record => record.subject === selectedSubject)
    }

    setFilteredAttendance(filtered)
  }, [attendance, selectedMonth, selectedYear, selectedDate, selectedSubject])

  const subjects = [...new Set(Array.isArray(attendance) ? attendance.map(record => record.subject) : [])]
  const years = [...new Set(Array.isArray(attendance) ? attendance.map(record => new Date(record.date).getFullYear()) : [])].sort((a,b) => b - a)
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]

  const attendanceStats = {
    total: filteredAttendance.length,
    present: filteredAttendance.filter(r => r.status === 'present').length,
    absent: filteredAttendance.filter(r => r.status === 'absent').length,
    percentage: calculateAttendancePercentage(filteredAttendance)
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'present':
        return <CheckCircle className="w-5 h-5 text-green-500" />
      case 'absent':
        return <XCircle className="w-5 h-5 text-red-500" />
      default:
        return <Clock className="w-5 h-5 text-yellow-500" />
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'present':
        return 'bg-green-100 text-green-800'
      case 'absent':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-yellow-100 text-yellow-800'
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading attendance...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Attendance</h1>
        <p className="text-gray-600">Track your class attendance</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overall Attendance</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{attendanceStats.percentage.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">
              {attendanceStats.present} of {attendanceStats.total} classes
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Present</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{attendanceStats.present}</div>
            <p className="text-xs text-muted-foreground">Classes attended</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Absent</CardTitle>
            <XCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{attendanceStats.absent}</div>
            <p className="text-xs text-muted-foreground">Classes missed</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Classes</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{attendanceStats.total}</div>
            <p className="text-xs text-muted-foreground">This period</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Filter Attendance</CardTitle>
          <CardDescription>Filter by date, month, year, and subject</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Date</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Month</label>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md"
              >
                <option value="all">All Months</option>
                {months.map((month, index) => (
                  <option key={index} value={index}>{month}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Year</label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md"
              >
                <option value="all">All Years</option>
                {years.map(y => (
                  <option key={y} value={y}>{y}</option>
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
          </div>
          <div className="mt-4">
            <button
              className="px-3 py-2 border rounded-md text-sm"
              onClick={() => { setSelectedDate(''); setSelectedMonth('all'); setSelectedYear('all'); setSelectedSubject('all') }}
            >
              Clear Filters
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Attendance Records */}
      <Card>
        <CardHeader>
          <CardTitle>Attendance Records</CardTitle>
          <CardDescription>Your detailed attendance history</CardDescription>
        </CardHeader>
        <CardContent>
          {filteredAttendance.length > 0 ? (
            <div className="space-y-3">
              {filteredAttendance
                .sort((a, b) => new Date(b.date) - new Date(a.date))
                .map(record => (
                  <div key={record.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-4">
                      {getStatusIcon(record.status)}
                      <div>
                        <p className="font-medium">{record.subject}</p>
                        <p className="text-sm text-gray-600">{formatDate(record.date)}</p>
                      </div>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(record.status)}`}>
                      {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                    </span>
                  </div>
                ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">No attendance records found</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default StudentAttendance
