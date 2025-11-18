import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '@/components/ui/button'
import { attendanceAPI } from '../../services/api'
import socketService from '../../services/socket.service'
import { formatDate, calculateAttendancePercentage } from '../../utils/formatters'
import { Calendar, CheckCircle, XCircle, Clock, Filter, X } from 'lucide-react'

const StudentAttendance = () => {
  const { user } = useSelector(state => state.auth)
  const [attendance, setAttendance] = useState([])
  const [filteredAttendance, setFilteredAttendance] = useState([])
  const [selectedMonth, setSelectedMonth] = useState('all')
  const [selectedYear, setSelectedYear] = useState('all')
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedSubject, setSelectedSubject] = useState('all')
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [dateRange, setDateRange] = useState({ start: '', end: '' })
  const [showFilters, setShowFilters] = useState(true)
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

    // Filter by exact date (takes precedence over date range)
    if (selectedDate) {
      const dateStr = selectedDate
      filtered = filtered.filter(record => new Date(record.date).toISOString().split('T')[0] === dateStr)
    } else if (dateRange.start || dateRange.end) {
      // Filter by date range
      if (dateRange.start) {
        const startDate = new Date(dateRange.start)
        startDate.setHours(0, 0, 0, 0)
        filtered = filtered.filter(record => new Date(record.date) >= startDate)
      }
      if (dateRange.end) {
        const endDate = new Date(dateRange.end)
        endDate.setHours(23, 59, 59, 999)
        filtered = filtered.filter(record => new Date(record.date) <= endDate)
      }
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

    // Filter by status
    if (selectedStatus !== 'all') {
      filtered = filtered.filter(record => record.status === selectedStatus)
    }

    setFilteredAttendance(filtered)
  }, [attendance, selectedMonth, selectedYear, selectedDate, selectedSubject, selectedStatus, dateRange])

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
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center space-x-2">
                <Filter className="w-5 h-5" />
                <span>Filter Attendance</span>
              </CardTitle>
              <CardDescription>Filter by date, month, year, subject, and status</CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center space-x-1"
            >
              {showFilters ? <X className="w-4 h-4" /> : <Filter className="w-4 h-4" />}
              <span>{showFilters ? 'Hide' : 'Show'} Filters</span>
            </Button>
          </div>
        </CardHeader>
        {showFilters && (
          <CardContent>
            <div className="space-y-4">
              {/* Date Filters */}
              <div className="border-b pb-4">
                <h4 className="text-sm font-semibold text-gray-700 mb-3">Date Filters</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2 text-gray-700">Single Date</label>
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => {
                        setSelectedDate(e.target.value)
                        if (e.target.value) {
                          setDateRange({ start: '', end: '' })
                        }
                      }}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Select a specific date"
                    />
                    <p className="text-xs text-gray-500 mt-1">Select a specific date</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2 text-gray-700">Start Date</label>
                    <input
                      type="date"
                      value={dateRange.start}
                      onChange={(e) => {
                        setDateRange({ ...dateRange, start: e.target.value })
                        if (e.target.value) {
                          setSelectedDate('')
                        }
                      }}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                    <p className="text-xs text-gray-500 mt-1">From date</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2 text-gray-700">End Date</label>
                    <input
                      type="date"
                      value={dateRange.end}
                      onChange={(e) => {
                        setDateRange({ ...dateRange, end: e.target.value })
                        if (e.target.value) {
                          setSelectedDate('')
                        }
                      }}
                      min={dateRange.start || undefined}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                    <p className="text-xs text-gray-500 mt-1">To date</p>
                  </div>
                </div>
              </div>

              {/* Time Period Filters */}
              <div className="border-b pb-4">
                <h4 className="text-sm font-semibold text-gray-700 mb-3">Time Period</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2 text-gray-700">Month</label>
                    <select
                      value={selectedMonth}
                      onChange={(e) => setSelectedMonth(e.target.value)}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="all">All Months</option>
                      {months.map((month, index) => (
                        <option key={index} value={index}>{month}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2 text-gray-700">Year</label>
                    <select
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(e.target.value)}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="all">All Years</option>
                      {years.map(y => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Subject and Status Filters */}
              <div>
                <h4 className="text-sm font-semibold text-gray-700 mb-3">Subject & Status</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2 text-gray-700">Subject</label>
                    <select
                      value={selectedSubject}
                      onChange={(e) => setSelectedSubject(e.target.value)}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="all">All Subjects</option>
                      {subjects.map(subject => (
                        <option key={subject} value={subject}>{subject}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2 text-gray-700">Status</label>
                    <select
                      value={selectedStatus}
                      onChange={(e) => setSelectedStatus(e.target.value)}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="all">All Status</option>
                      <option value="present">Present Only</option>
                      <option value="absent">Absent Only</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Active Filters Display */}
              {(selectedDate || dateRange.start || dateRange.end || selectedMonth !== 'all' || selectedYear !== 'all' || selectedSubject !== 'all' || selectedStatus !== 'all') && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="text-sm font-medium text-blue-800">Active Filters:</span>
                      <div className="flex flex-wrap gap-2">
                        {selectedDate && (
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium">
                            Date: {new Date(selectedDate).toLocaleDateString()}
                          </span>
                        )}
                        {dateRange.start && (
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium">
                            From: {new Date(dateRange.start).toLocaleDateString()}
                          </span>
                        )}
                        {dateRange.end && (
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium">
                            To: {new Date(dateRange.end).toLocaleDateString()}
                          </span>
                        )}
                        {selectedMonth !== 'all' && (
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium">
                            Month: {months[parseInt(selectedMonth)]}
                          </span>
                        )}
                        {selectedYear !== 'all' && (
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium">
                            Year: {selectedYear}
                          </span>
                        )}
                        {selectedSubject !== 'all' && (
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium">
                            Subject: {selectedSubject}
                          </span>
                        )}
                        {selectedStatus !== 'all' && (
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium">
                            Status: {selectedStatus.charAt(0).toUpperCase() + selectedStatus.slice(1)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-2 border-t">
                <div className="text-sm text-gray-600">
                  Showing <span className="font-semibold text-gray-900">{filteredAttendance.length}</span> of{' '}
                  <span className="font-semibold text-gray-900">{attendance.length}</span> records
                </div>
                <Button
                  variant="outline"
                  onClick={() => {
                    setSelectedDate('')
                    setSelectedMonth('all')
                    setSelectedYear('all')
                    setSelectedSubject('all')
                    setSelectedStatus('all')
                    setDateRange({ start: '', end: '' })
                  }}
                  className="flex items-center space-x-2"
                >
                  <X className="w-4 h-4" />
                  <span>Clear All Filters</span>
                </Button>
              </div>
            </div>
          </CardContent>
        )}
      </Card>

      {/* Attendance Records - Subject Wise */}
      <Card>
        <CardHeader>
          <CardTitle>Attendance Records</CardTitle>
          <CardDescription>Your detailed attendance history grouped by subject</CardDescription>
        </CardHeader>
        <CardContent>
          {filteredAttendance.length > 0 ? (
            (() => {
              // Group attendance by subject
              const groupedBySubject = filteredAttendance.reduce((acc, record) => {
                const subject = record.subject || 'General'
                if (!acc[subject]) {
                  acc[subject] = []
                }
                acc[subject].push(record)
                return acc
              }, {})

              // Calculate stats for each subject
              const subjectStats = Object.keys(groupedBySubject).map(subject => {
                const records = groupedBySubject[subject]
                const present = records.filter(r => r.status === 'present').length
                const absent = records.filter(r => r.status === 'absent').length
                const total = records.length
                const percentage = total > 0 ? (present / total) * 100 : 0

                return {
                  subject,
                  records: records.sort((a, b) => new Date(b.date) - new Date(a.date)),
                  present,
                  absent,
                  total,
                  percentage
                }
              }).sort((a, b) => a.subject.localeCompare(b.subject))

              return (
                <div className="space-y-6">
                  {subjectStats.map(({ subject, records, present, absent, total, percentage }) => (
                    <div key={subject} className="border rounded-lg p-4 bg-white">
                      {/* Subject Header with Stats */}
                      <div className="flex items-center justify-between mb-4 pb-3 border-b">
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900">{subject}</h3>
                          <p className="text-sm text-gray-500">{total} {total === 1 ? 'class' : 'classes'} total</p>
                        </div>
                        <div className="flex items-center space-x-6 text-sm">
                          <div className="text-center">
                            <div className="text-lg font-bold text-green-600">{present}</div>
                            <div className="text-xs text-gray-500">Present</div>
                          </div>
                          <div className="text-center">
                            <div className="text-lg font-bold text-red-600">{absent}</div>
                            <div className="text-xs text-gray-500">Absent</div>
                          </div>
                          <div className="text-center">
                            <div className="text-lg font-bold text-blue-600">{percentage.toFixed(1)}%</div>
                            <div className="text-xs text-gray-500">Attendance</div>
                          </div>
                        </div>
                      </div>

                      {/* Subject Records */}
                      <div className="space-y-2">
                        {records.map(record => (
                          <div key={record.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                            <div className="flex items-center space-x-3">
                              {getStatusIcon(record.status)}
                              <div>
                                <p className="text-sm font-medium text-gray-900">{formatDate(record.date)}</p>
                                <p className="text-xs text-gray-500">
                                  {new Date(record.date).toLocaleDateString('en-US', { weekday: 'long' })}
                                </p>
                              </div>
                            </div>
                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(record.status)}`}>
                              {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )
            })()
          ) : (
            <p className="text-gray-500 text-center py-8">No attendance records found</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default StudentAttendance
