import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { selectUser } from '../../features/selectors'
import { useForm } from 'react-hook-form'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { attendanceAPI, studentsAPI, teachersAPI } from '../../services/api'
import { formatDate, calculateAttendancePercentage } from '../../utils/formatters'
import socketService from '../../services/socket.service'
import { UserCheck, Users, Calendar, TrendingUp, CheckCircle, XCircle, Filter, Search, Save, Edit, Eye, Trash2, FileSpreadsheet, X } from 'lucide-react'
import { parseExcelOrCsv, downloadTemplateCsv } from '../../utils/excelParser'

const AdminAttendance = () => {
  const user = useSelector(selectUser)
  const [attendance, setAttendance] = useState([])
  const [filteredAttendance, setFilteredAttendance] = useState([])
  const [students, setStudents] = useState([])
  const [teachers, setTeachers] = useState([])
  const [selectedClass, setSelectedClass] = useState('all')
  const [selectedStudent, setSelectedStudent] = useState('all')
  const [selectedTeacher, setSelectedTeacher] = useState('all')
  const [selectedDate, setSelectedDate] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)
  
  // New state for marking attendance
  const [markingAttendance, setMarkingAttendance] = useState(false)
  const [attendanceForm, setAttendanceForm] = useState({})
  const [selectedStudents, setSelectedStudents] = useState([])
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [showHistory, setShowHistory] = useState(false)
  const [attendanceHistory, setAttendanceHistory] = useState([])
  const [editingRecord, setEditingRecord] = useState(null)
  
  // Teacher attendance state
  const [markingTeacherAttendance, setMarkingTeacherAttendance] = useState(false)
  const [teacherAttendanceForm, setTeacherAttendanceForm] = useState({})
  const [selectedTeachers, setSelectedTeachers] = useState([])
  const [teacherAttendanceHistory, setTeacherAttendanceHistory] = useState([])
  const [editingTeacherRecord, setEditingTeacherRecord] = useState(null)
  const [teacherSearchQuery, setTeacherSearchQuery] = useState('')
  const [teacherFilterDepartment, setTeacherFilterDepartment] = useState('all')

  const { register, handleSubmit, watch, setValue } = useForm({
    defaultValues: {
      date: new Date().toISOString().split('T')[0],
      class: '',
      subject: '',
      markedBy: user?.name || 'Admin',
      teacherDate: new Date().toISOString().split('T')[0],
      teacherNotes: '',
      teacherMarkedBy: user?.name || 'Admin'
    }
  })

  const watchedValues = watch()

  // Update form values when user data becomes available
  useEffect(() => {
    console.log('🔍 Admin user data:', user)
    if (user?.name) {
      console.log('🔍 Setting markedBy fields to:', user.name)
      setValue('markedBy', user.name)
      setValue('teacherMarkedBy', user.name)
    } else {
      console.log('🔍 User name not available, using default')
      setValue('markedBy', 'Admin')
      setValue('teacherMarkedBy', 'Admin')
    }
  }, [user, setValue])

  // Fetch attendance history
  const fetchAttendanceHistory = async () => {
    try {
      console.log('🔍 Admin fetching attendance history...')
      const response = await attendanceAPI.get({})
      console.log('🔍 Admin API Response:', response)
      
      // Handle different response structures
      let attendanceData = []
      if (response?.data?.data && Array.isArray(response.data.data)) {
        attendanceData = response.data.data
      } else if (Array.isArray(response?.data)) {
        attendanceData = response.data
      } else if (response?.data?.success && Array.isArray(response.data.data)) {
        attendanceData = response.data.data
      }
      
      console.log('🔍 Admin processed attendance data:', attendanceData)
      setAttendanceHistory(attendanceData)
    } catch (error) {
      console.error('❌ Error fetching attendance history:', error)
      setAttendanceHistory([])
    }
  }

  // Handle attendance status change
  const handleAttendanceChange = (studentId, status) => {
    setAttendanceForm(prev => ({
      ...prev,
      [studentId]: status
    }))
  }

  // Mark attendance
  const handleMarkAttendance = async (data) => {
    if (selectedStudents.length === 0) {
      setMessage('Please select students first')
      return
    }

    setSaving(true)
    setMessage('')

    try {
      const attendanceRecords = selectedStudents.map(student => ({
        studentId: student.id,
        teacherId: user.id, // Admin marking as teacher
        date: data.date,
        present: attendanceForm[student.id] === 'present',
        markedBy: data.markedBy || user.name || 'Admin',
        class: data.class
      }))

      console.log('Admin submitting attendance records:', attendanceRecords)
      for (const record of attendanceRecords) {
        try {
          const response = await attendanceAPI.mark({
            studentId: record.studentId,
            date: record.date,
            present: record.present,
            markedBy: record.markedBy
          })
          console.log('Admin attendance marked for student:', record.studentId, response)
        } catch (error) {
          console.error('Error marking attendance for student:', record.studentId, error.response?.data)
          throw error
        }
      }
      
      setMessage('Attendance marked successfully!')
      
      // Refresh attendance history
      console.log('🔄 Admin refreshing attendance history after marking...')
      if (showHistory) {
        await fetchAttendanceHistory()
      }
      
      // Reset form
      setSelectedStudents([])
      setAttendanceForm({})
      setValue('class', '')
      setValue('subject', '')
    } catch (error) {
      console.error('Error marking attendance:', error)
      setMessage('Error marking attendance. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  // Delete attendance record
  const handleDeleteAttendance = async (recordId) => {
    if (!window.confirm('Are you sure you want to delete this attendance record?')) {
      return
    }

    try {
      await attendanceAPI.delete(recordId)
      setMessage('Attendance record deleted successfully!')
      
      // Refresh data
      await fetchData()
      if (showHistory) {
        await fetchAttendanceHistory()
      }
    } catch (error) {
      console.error('Error deleting attendance:', error)
      setMessage('Error deleting attendance record.')
    }
  }

  // Start editing attendance record
  const startEditing = (record) => {
    setEditingRecord({
      id: record.id,
      present: record.present
    })
  }

  // Save edited attendance record
  const saveEdit = async () => {
    if (!editingRecord) return

    try {
      await attendanceAPI.update(editingRecord.id, {
        present: editingRecord.present
      })
      setMessage('Attendance updated successfully!')
      setEditingRecord(null)
      
      // Refresh data
      await fetchData()
      if (showHistory) {
        await fetchAttendanceHistory()
      }
    } catch (error) {
      console.error('Error updating attendance:', error)
      setMessage('Error updating attendance record.')
    }
  }

  // Cancel editing
  const cancelEdit = () => {
    setEditingRecord(null)
  }

  // Teacher attendance functions
  const handleTeacherAttendanceChange = (teacherId, status) => {
    setTeacherAttendanceForm(prev => ({
      ...prev,
      [teacherId]: status
    }))
  }

  const handleMarkAllTeachersPresent = () => {
    const allPresent = {}
    selectedTeachers.forEach(teacher => {
      allPresent[teacher.id] = 'present'
    })
    setTeacherAttendanceForm(allPresent)
  }

  const handleMarkAllTeachersAbsent = () => {
    const allAbsent = {}
    selectedTeachers.forEach(teacher => {
      allAbsent[teacher.id] = 'absent'
    })
    setTeacherAttendanceForm(allAbsent)
  }

  // Filter teachers based on search and department
  const filteredTeachersForSelection = Array.isArray(teachers) ? teachers.filter(teacher => {
    const name = (teacher.user?.name || teacher.name || '').toLowerCase()
    const department = (teacher.department || teacher.subject || '').toLowerCase()
    const searchLower = teacherSearchQuery.toLowerCase()
    
    const matchesSearch = !searchLower || name.includes(searchLower) || department.includes(searchLower)
    const matchesDepartment = teacherFilterDepartment === 'all' || 
      (teacher.department || teacher.subject || '') === teacherFilterDepartment
    
    return matchesSearch && matchesDepartment
  }) : []

  const handleMarkTeacherAttendance = async (data) => {
    if (selectedTeachers.length === 0) {
      setMessage('Please select teachers first')
      return
    }

    setSaving(true)
    setMessage('')

    try {
      const teacherAttendanceRecords = selectedTeachers.map(teacher => ({
        teacherId: teacher.id,
        date: data.date,
        present: teacherAttendanceForm[teacher.id] === 'present',
        markedBy: data.teacherMarkedBy || user.name || 'Admin',
        notes: data.teacherNotes || ''
      }))

      console.log('Admin submitting teacher attendance records:', teacherAttendanceRecords)
      
      // For now, we'll store teacher attendance in localStorage or a simple array
      // In a real app, you'd have a separate teacher attendance API endpoint
      const existingRecords = JSON.parse(localStorage.getItem('teacherAttendance') || '[]')
      const newRecords = teacherAttendanceRecords.map(record => ({
        id: `teacher_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        ...record,
        createdAt: new Date().toISOString()
      }))
      
      localStorage.setItem('teacherAttendance', JSON.stringify([...existingRecords, ...newRecords]))
      
      setMessage('Teacher attendance marked successfully!')
      
      // Refresh teacher attendance history
      if (markingTeacherAttendance) {
        await fetchTeacherAttendanceHistory()
      }
      
      // Reset form
      setSelectedTeachers([])
      setTeacherAttendanceForm({})
      setValue('teacherDate', '')
      setValue('teacherNotes', '')
    } catch (error) {
      console.error('Error marking teacher attendance:', error)
      setMessage('Error marking teacher attendance. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const fetchTeacherAttendanceHistory = async () => {
    try {
      const records = JSON.parse(localStorage.getItem('teacherAttendance') || '[]')
      setTeacherAttendanceHistory(records)
    } catch (error) {
      console.error('Error fetching teacher attendance history:', error)
      setTeacherAttendanceHistory([])
    }
  }

  // Teacher attendance history edit/delete helpers (localStorage persistence)
  const startEditingTeacher = (record) => {
    setEditingTeacherRecord({ id: record.id, present: record.present })
  }

  const saveEditTeacher = async () => {
    if (!editingTeacherRecord) return
    try {
      const records = JSON.parse(localStorage.getItem('teacherAttendance') || '[]')
      const updated = records.map(r => r.id === editingTeacherRecord.id ? { ...r, present: editingTeacherRecord.present } : r)
      localStorage.setItem('teacherAttendance', JSON.stringify(updated))
      setEditingTeacherRecord(null)
      await fetchTeacherAttendanceHistory()
      setMessage('Teacher attendance updated successfully!')
    } catch (error) {
      console.error('Error updating teacher attendance:', error)
      setMessage('Error updating teacher attendance.')
    }
  }

  const deleteTeacherAttendance = async (recordId) => {
    if (!window.confirm('Are you sure you want to delete this teacher attendance record?')) return
    try {
      const records = JSON.parse(localStorage.getItem('teacherAttendance') || '[]')
      const updated = records.filter(r => r.id !== recordId)
      localStorage.setItem('teacherAttendance', JSON.stringify(updated))
      await fetchTeacherAttendanceHistory()
      setMessage('Teacher attendance record deleted successfully!')
    } catch (error) {
      console.error('Error deleting teacher attendance:', error)
      setMessage('Error deleting teacher attendance record.')
    }
  }

  // Fetch data function
  const fetchData = async () => {
    try {
      const [attendanceRes, studentsRes, teachersRes] = await Promise.all([
        attendanceAPI.get({}),
        studentsAPI.getAll(),
        teachersAPI.getAll()
      ])
      
      // Handle different response structures for attendance
      let attendanceData = []
      if (attendanceRes?.data?.data && Array.isArray(attendanceRes.data.data)) {
        attendanceData = attendanceRes.data.data
      } else if (Array.isArray(attendanceRes?.data)) {
        attendanceData = attendanceRes.data
      } else if (attendanceRes?.data?.success && Array.isArray(attendanceRes.data.data)) {
        attendanceData = attendanceRes.data.data
      }
      
      setAttendance(attendanceData)
      const studentsData = Array.isArray(studentsRes?.data)
        ? studentsRes.data
        : (Array.isArray(studentsRes?.data?.data) ? studentsRes.data.data : [])
      const teachersData = Array.isArray(teachersRes?.data)
        ? teachersRes.data
        : (Array.isArray(teachersRes?.data?.data) ? teachersRes.data.data : [])

      setStudents(studentsData)
      setTeachers(teachersData)
      
      console.log('🔍 Admin fetchData - students loaded:', studentsData)
      console.log('🔍 Admin fetchData - teachers loaded:', teachersData)
    } catch (error) {
      console.error('Error fetching data:', error)
      setAttendance([])
      setStudents([])
      setTeachers([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  // Socket.io real-time updates
  useEffect(() => {
    const handleAttendanceUpdate = (data) => {
      console.log('🔔 Admin received attendance update:', data)
      // Refresh data when attendance is updated
      fetchData()
      if (showHistory) {
        fetchAttendanceHistory()
      }
    }

    const handleAttendanceDelete = (data) => {
      console.log('🔔 Admin received attendance delete:', data)
      // Refresh data when attendance is deleted
      fetchData()
      if (showHistory) {
        fetchAttendanceHistory()
      }
    }

    // Listen for attendance updates
    socketService.on('attendance_updated', handleAttendanceUpdate)
    socketService.on('attendance_deleted', handleAttendanceDelete)

    return () => {
      socketService.off('attendance_updated', handleAttendanceUpdate)
      socketService.off('attendance_deleted', handleAttendanceDelete)
    }
  }, [showHistory])

  useEffect(() => {
    let filtered = Array.isArray(attendance) ? [...attendance] : []

    // Filter by class
    if (selectedClass !== 'all') {
      filtered = filtered.filter(record => 
        (record.Student?.grade === selectedClass) || (record.Student?.class === selectedClass)
      )
    }

    // Filter by student
    if (selectedStudent !== 'all') {
      filtered = filtered.filter(record => record.studentId === selectedStudent)
    }

    // Filter by teacher (who marked)
    if (selectedTeacher !== 'all') {
      filtered = filtered.filter(record => {
        const byInfoMatches = record.markedByInfo?.id === selectedTeacher
        const byIdMatches = record.markedBy === selectedTeacher
        return byInfoMatches || byIdMatches
      })
    }

    // Filter by date
    if (selectedDate) {
      const dateStr = selectedDate
      filtered = filtered.filter(record => {
        const recordDate = new Date(record.date).toISOString().split('T')[0]
        return recordDate === dateStr
      })
    }

    // Filter by search query (student name)
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(record => {
        const studentName = record.Student?.user?.name || record.Student?.name || ''
        const rollNo = record.Student?.rollNo || ''
        return studentName.toLowerCase().includes(query) || rollNo.toLowerCase().includes(query)
      })
    }

    setFilteredAttendance(filtered)
  }, [attendance, selectedClass, selectedStudent, selectedTeacher, selectedDate, searchQuery])

  const classes = [...new Set(Array.isArray(students) ? students.map(student => student.grade || student.class) : [])]
  const subjects = [...new Set(Array.isArray(teachers) ? teachers.map(teacher => teacher.department || teacher.subject) : [])]
  
  // Debug: Log class generation
  console.log('🔍 Generated classes:', classes)
  console.log('🔍 Sample student data structure:', students.slice(0, 2))

  // Teacher-wise attendance summary
  const teacherWiseAttendance = Array.isArray(filteredAttendance) ? Object.values(
    filteredAttendance.reduce((acc, record) => {
      const teacherId = record.markedByInfo?.id || record.markedBy || 'unknown'
      const teacherName = record.markedByInfo?.name || (record.markedBy ? `User ${String(record.markedBy).substring(0,8)}` : 'System')
      if (!acc[teacherId]) {
        acc[teacherId] = { teacherId, teacherName, total: 0, present: 0 }
      }
      acc[teacherId].total += 1
      if (record.present === true) acc[teacherId].present += 1
      return acc
    }, {})
  ).map(t => ({
    teacherId: t.teacherId,
    teacherName: t.teacherName,
    total: t.total,
    present: t.present,
    percentage: t.total > 0 ? (t.present / t.total) * 100 : 0
  })) : []

  // Calculate statistics
  const attendanceStats = {
    total: filteredAttendance.length,
    present: filteredAttendance.filter(record => record.present === true).length,
    absent: filteredAttendance.filter(record => record.present === false).length,
    percentage: filteredAttendance.length > 0 
      ? (filteredAttendance.filter(record => record.present === true).length / filteredAttendance.length) * 100 
      : 0
  }

  // Class-wise attendance summary
  const classWiseAttendance = Array.isArray(classes) ? classes.map(className => {
    const classRecords = Array.isArray(filteredAttendance) ? filteredAttendance.filter(record => 
      (record.Student?.grade === className) || (record.Student?.class === className)
    ) : []
    const presentCount = classRecords.filter(record => record.present === true).length
    return {
      class: className,
      total: classRecords.length,
      present: presentCount,
      percentage: classRecords.length > 0 ? (presentCount / classRecords.length) * 100 : 0
    }
  }) : []

  // Subject-wise attendance summary (if subjects are available in attendance records)
  const subjectWiseAttendance = Array.isArray(subjects) ? subjects.map(subject => {
    const subjectRecords = Array.isArray(filteredAttendance) ? filteredAttendance.filter(record => {
      const studentSubject = record.Student?.subject
      return studentSubject === subject
    }) : []
    const presentCount = subjectRecords.filter(record => record.present === true).length
    return {
      subject,
      total: subjectRecords.length,
      present: presentCount,
      percentage: subjectRecords.length > 0 ? (presentCount / subjectRecords.length) * 100 : 0
    }
  }) : []

  // Daily attendance summary
  const dailyAttendance = Array.isArray(filteredAttendance) ? filteredAttendance.reduce((acc, record) => {
    const dateStr = new Date(record.date).toISOString().split('T')[0]
    if (!acc[dateStr]) {
      acc[dateStr] = { date: dateStr, total: 0, present: 0, absent: 0 }
    }
    acc[dateStr].total++
    if (record.present === true) acc[dateStr].present++
    else acc[dateStr].absent++
    return acc
  }, {}) : {}

  const dailyAttendanceArray = Object.values(dailyAttendance)
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 10)

  const getAttendanceColor = (percentage) => {
    if (percentage >= 90) return 'text-green-600 bg-green-100'
    if (percentage >= 75) return 'text-blue-600 bg-blue-100'
    if (percentage >= 60) return 'text-yellow-600 bg-yellow-100'
    return 'text-red-600 bg-red-100'
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading attendance data...</div>
      </div>
    )
  }

  // Debug info
  console.log('🔍 Admin component render - user:', user)
  console.log('🔍 Admin component render - watchedValues:', watchedValues)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Attendance Overview</h1>
        <p className="text-gray-600">Monitor school-wide attendance patterns</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Records</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{attendanceStats.total}</div>
            <p className="text-xs text-muted-foreground">Attendance entries</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Present</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{attendanceStats.present}</div>
            <p className="text-xs text-muted-foreground">Students present</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Absent</CardTitle>
            <XCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{attendanceStats.absent}</div>
            <p className="text-xs text-muted-foreground">Students absent</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Attendance Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{attendanceStats.percentage.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">Overall percentage</p>
          </CardContent>
        </Card>
      </div>

      {/* Mark Student Attendance Section */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Mark Student Attendance</CardTitle>
              <CardDescription>Record attendance for students</CardDescription>
            </div>
            <Button
              onClick={() => {
                setMarkingAttendance(!markingAttendance)
                if (markingAttendance) {
                  setSelectedStudents([])
                  setAttendanceForm({})
                } else {
                  // Reset form and set default values when opening
                  setValue('markedBy', user?.name || 'Admin')
                  setValue('date', new Date().toISOString().split('T')[0])
                  setValue('class', '')
                  setValue('subject', '')
                }
              }}
              variant="outline"
              className="flex items-center space-x-2"
            >
              <UserCheck className="w-4 h-4" />
              <span>{markingAttendance ? 'Cancel' : 'Mark Student Attendance'}</span>
            </Button>
          </div>
        </CardHeader>
        {markingAttendance && (
          <CardContent>
            <form onSubmit={handleSubmit(handleMarkAttendance)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <Label htmlFor="date">Date</Label>
                  <Input
                    {...register('date', { required: true })}
                    type="date"
                    id="date"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="class">Class</Label>
                  <select
                    {...register('class', { required: true })}
                    id="class"
                    className="w-full p-2 border border-gray-300 rounded-md mt-1"
                    onChange={(e) => {
                      setValue('class', e.target.value)
                      // Filter students by class (check both grade and class fields)
                      const classStudents = students.filter(student => 
                        (student.grade === e.target.value) || (student.class === e.target.value)
                      )
                      console.log('🔍 Selected class:', e.target.value)
                      console.log('🔍 All students:', students)
                      console.log('🔍 Student fields check:', students.map(s => ({
                        id: s.id,
                        name: s.name || s.user?.name,
                        grade: s.grade,
                        class: s.class,
                        hasGrade: !!s.grade,
                        hasClass: !!s.class
                      })))
                      console.log('🔍 Filtered students for class:', classStudents)
                      setSelectedStudents(classStudents)
                    }}
                  >
                    <option value="">Select Class</option>
                    {classes.map(cls => (
                      <option key={cls} value={cls}>{cls}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="subject">Subject (Optional)</Label>
                  <Input
                    {...register('subject')}
                    type="text"
                    id="subject"
                    placeholder="Enter subject"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="markedBy">Marked By</Label>
                  <Input
                    {...register('markedBy', { required: true })}
                    type="text"
                    id="markedBy"
                    placeholder="Enter name"
                    className="mt-1"
                    value={watchedValues.markedBy || user?.name || 'Admin'}
                  />
                </div>
              </div>

              {selectedStudents.length > 0 && (
                <div className="space-y-4">
                  <h4 className="font-medium">Mark Attendance for {selectedStudents.length} Students</h4>
                  {console.log('🔍 Rendering students:', selectedStudents)}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {selectedStudents.map(student => {
                      console.log('🔍 Rendering student:', student)
                      return (
                        <div key={student.id} className="flex items-center justify-between p-4 border rounded-lg">
                          <div>
                            <p className="font-medium">{student.user?.name || student.name || `Student ${student.id}`}</p>
                            <p className="text-sm text-gray-600">Roll: {student.rollNo || 'N/A'}</p>
                            <p className="text-xs text-gray-500">Class: {student.grade || student.class || 'N/A'}</p>
                          </div>
                        <div className="flex space-x-2">
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleAttendanceChange(student.id, 'present')}
                            className={attendanceForm[student.id] === 'present' ? 'bg-green-500 hover:bg-green-600 text-white' : ''}
                          >
                            Present
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant={attendanceForm[student.id] === 'present' ? 'outline' : 'default'}
                            onClick={() => handleAttendanceChange(student.id, 'absent')}
                            className={attendanceForm[student.id] === 'absent' ? 'bg-red-500 hover:bg-red-600 text-white' : ''}
                          >
                            Absent
                          </Button>
                        </div>
                      </div>
                      )
                    })}
                  </div>
                  
                  <div className="flex justify-between items-center pt-4">
                    <div className="text-sm text-gray-600">
                      Present: {Object.values(attendanceForm).filter(status => status === 'present').length} | 
                      Absent: {Object.values(attendanceForm).filter(status => status === 'absent').length}
                    </div>
                    <Button
                      type="submit"
                      disabled={saving || Object.keys(attendanceForm).length === 0}
                      className="flex items-center space-x-2"
                    >
                      <Save className="w-4 h-4" />
                      <span>{saving ? 'Saving...' : 'Save Attendance'}</span>
                    </Button>
                  </div>
                </div>
              )}

              {message && (
                <div className={`p-3 rounded-md ${message.includes('Error') ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
                  {message}
                </div>
              )}
            </form>
          </CardContent>
        )}
      </Card>

      {/* Mark Teacher Attendance Section */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Mark Teacher Attendance</CardTitle>
              <CardDescription>Record attendance for teachers</CardDescription>
            </div>
            <Button
              onClick={() => {
                setMarkingTeacherAttendance(!markingTeacherAttendance)
                if (markingTeacherAttendance) {
                  setSelectedTeachers([])
                  setTeacherAttendanceForm({})
                  setTeacherSearchQuery('')
                  setTeacherFilterDepartment('all')
                } else {
                  // Reset form and set default values when opening
                  setValue('teacherMarkedBy', user?.name || 'Admin')
                  setValue('teacherDate', new Date().toISOString().split('T')[0])
                  setValue('teacherNotes', '')
                }
              }}
              variant="outline"
              className="flex items-center space-x-2"
            >
              <UserCheck className="w-4 h-4" />
              <span>{markingTeacherAttendance ? 'Cancel' : 'Mark Teacher Attendance'}</span>
            </Button>
          </div>
        </CardHeader>
        {markingTeacherAttendance && (
          <CardContent>
            <form onSubmit={handleSubmit(handleMarkTeacherAttendance)} className="space-y-6">
              {/* Statistics Cards */}
              {selectedTeachers.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Total Teachers</CardTitle>
                      <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{selectedTeachers.length}</div>
                      <p className="text-xs text-muted-foreground">Selected</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Present</CardTitle>
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-green-600">
                        {Object.values(teacherAttendanceForm).filter(s => s === 'present').length}
                      </div>
                      <p className="text-xs text-muted-foreground">Marked present</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Absent</CardTitle>
                      <XCircle className="h-4 w-4 text-red-500" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-red-600">
                        {Object.values(teacherAttendanceForm).filter(s => s === 'absent').length}
                      </div>
                      <p className="text-xs text-muted-foreground">Marked absent</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Attendance %</CardTitle>
                      <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">
                        {selectedTeachers.length > 0
                          ? ((Object.values(teacherAttendanceForm).filter(s => s === 'present').length / selectedTeachers.length) * 100).toFixed(1)
                          : 0}%
                      </div>
                      <p className="text-xs text-muted-foreground">Current rate</p>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Form Fields */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="teacherDate">Date <span className="text-red-500">*</span></Label>
                  <Input
                    {...register('teacherDate', { required: true })}
                    type="date"
                    id="teacherDate"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="teacherNotes">Notes (Optional)</Label>
                  <Input
                    {...register('teacherNotes')}
                    type="text"
                    id="teacherNotes"
                    placeholder="Enter notes"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="teacherMarkedBy">Marked By</Label>
                  <Input
                    {...register('teacherMarkedBy', { required: true })}
                    type="text"
                    id="teacherMarkedBy"
                    placeholder="Enter name"
                    className="mt-1"
                    value={watchedValues.teacherMarkedBy || user?.name || 'Admin'}
                  />
                </div>
              </div>

              {/* Teacher Selection Section */}
              <div className="border-t pt-4">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-semibold text-lg">Select Teachers</h4>
                  <div className="flex items-center space-x-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedTeachers(filteredTeachersForSelection)
                        setTeacherAttendanceForm({})
                      }}
                      disabled={filteredTeachersForSelection.length === 0}
                    >
                      Select All ({filteredTeachersForSelection.length})
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedTeachers([])
                        setTeacherAttendanceForm({})
                      }}
                      disabled={selectedTeachers.length === 0}
                    >
                      Clear Selection
                    </Button>
                  </div>
                </div>

                {/* Search and Filter */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <Label htmlFor="teacherSearch">Search Teachers</Label>
                    <div className="relative mt-1">
                      <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
                      <Input
                        id="teacherSearch"
                        type="text"
                        placeholder="Search by name or department"
                        value={teacherSearchQuery}
                        onChange={(e) => setTeacherSearchQuery(e.target.value)}
                        className="pl-8"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="teacherDepartment">Filter by Department</Label>
                    <select
                      id="teacherDepartment"
                      value={teacherFilterDepartment}
                      onChange={(e) => setTeacherFilterDepartment(e.target.value)}
                      className="w-full p-2 border border-gray-300 rounded-md mt-1"
                    >
                      <option value="all">All Departments</option>
                      {[...new Set(Array.isArray(teachers) ? teachers.map(t => t.department || t.subject).filter(Boolean) : [])].map(dept => (
                        <option key={dept} value={dept}>{dept}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Available Teachers List */}
                {filteredTeachersForSelection.length > 0 ? (
                  <div className="space-y-2 max-h-64 overflow-y-auto border rounded-lg p-3 bg-gray-50">
                    {filteredTeachersForSelection.map(teacher => {
                      const isSelected = selectedTeachers.some(t => t.id === teacher.id)
                      return (
                        <div
                          key={teacher.id}
                          className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors ${
                            isSelected ? 'bg-blue-50 border border-blue-200' : 'bg-white border border-gray-200 hover:bg-gray-50'
                          }`}
                          onClick={() => {
                            if (isSelected) {
                              setSelectedTeachers(selectedTeachers.filter(t => t.id !== teacher.id))
                              const newForm = { ...teacherAttendanceForm }
                              delete newForm[teacher.id]
                              setTeacherAttendanceForm(newForm)
                            } else {
                              setSelectedTeachers([...selectedTeachers, teacher])
                            }
                          }}
                        >
                          <div className="flex items-center space-x-3">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => {}}
                              className="w-4 h-4 text-blue-600 rounded"
                            />
                            <div>
                              <p className="font-medium">{teacher.user?.name || teacher.name}</p>
                              <p className="text-sm text-gray-600">
                                {teacher.department || teacher.subject || 'N/A'} 
                                {teacher.user?.email && ` • ${teacher.user.email}`}
                              </p>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8 border rounded-lg bg-gray-50">
                    <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">No teachers found matching your criteria</p>
                  </div>
                )}
              </div>

              {/* Mark Attendance Section */}
              {selectedTeachers.length > 0 && (
                <div className="border-t pt-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-lg">Mark Attendance for {selectedTeachers.length} Teachers</h4>
                    <div className="flex items-center space-x-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleMarkAllTeachersPresent}
                        className="flex items-center space-x-2 bg-green-50 hover:bg-green-100 text-green-700 border-green-300"
                      >
                        <CheckCircle className="w-4 h-4" />
                        <span>Mark All Present</span>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleMarkAllTeachersAbsent}
                        className="flex items-center space-x-2 bg-red-50 hover:bg-red-100 text-red-700 border-red-300"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>Mark All Absent</span>
                      </Button>
                    </div>
                  </div>

                  {/* Excel/CSV Upload Section */}
                  <Card className="bg-gray-50">
                    <CardHeader>
                      <CardTitle className="text-md">Upload from Excel/CSV</CardTitle>
                      <CardDescription>
                        Columns supported: teacherId or name, present (true/false or 1/0 or present/absent)
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-col md:flex-row md:items-center md:space-x-4 space-y-3 md:space-y-0">
                        <input
                          type="file"
                          accept=".xlsx,.xls,.csv"
                          onChange={async (e) => {
                            const file = e.target.files?.[0]
                            if (!file) return
                            try {
                              const rows = await parseExcelOrCsv(file)
                              const byId = Object.fromEntries(selectedTeachers.map(t => [String(t.id), t]))
                              const byName = Object.fromEntries(selectedTeachers.map(t => [String(t.user?.name || t.name || '').toLowerCase(), t]).filter(([k]) => !!k))
                              const nextAttendance = {}
                              let loadedCount = 0
                              
                              for (const r of rows) {
                                const tidRaw = r.teacherid || r.teacher_id || r.id || ''
                                const nameRaw = (r.name || r.teachername || '').toLowerCase()
                                const presentRaw = r.present || r.status || ''
                                
                                // Parse present status
                                let isPresent = true
                                if (presentRaw !== '') {
                                  const presentStr = String(presentRaw).toLowerCase().trim()
                                  isPresent = presentStr === 'true' || 
                                            presentStr === '1' || 
                                            presentStr === 'yes' || 
                                            presentStr === 'present' ||
                                            presentStr === 'p'
                                }
                                
                                const match = (tidRaw && byId[String(tidRaw)]) ||
                                            (nameRaw && byName[nameRaw])
                                
                                if (match) {
                                  nextAttendance[match.id] = isPresent ? 'present' : 'absent'
                                  loadedCount++
                                }
                              }
                              
                              if (loadedCount === 0) {
                                setMessage('No matching teachers found in the uploaded file.')
                                return
                              }
                              
                              setTeacherAttendanceForm(prev => ({
                                ...prev,
                                ...nextAttendance
                              }))
                              setMessage(`Loaded attendance for ${loadedCount} teachers from file`)
                            } catch (err) {
                              console.error('Parse error:', err)
                              setMessage('Failed to parse file. Please use the template.')
                            }
                          }}
                          className="w-full md:w-auto"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            const sampleRows = selectedTeachers.slice(0, 3).map(t => ({
                              teacherId: t.id,
                              name: t.user?.name || t.name || '',
                              present: 'true'
                            }))
                            
                            if (sampleRows.length === 0) {
                              sampleRows.push(
                                { teacherId: 'teacher_id_1', name: 'Teacher Name', present: 'true' },
                                { teacherId: 'teacher_id_2', name: 'Another Teacher', present: 'false' }
                              )
                            }
                            
                            downloadTemplateCsv('teacher_attendance_template.csv', ['teacherId', 'name', 'present'], sampleRows)
                          }}
                        >
                          <FileSpreadsheet className="w-4 h-4 mr-2" />
                          Download Template
                        </Button>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Teacher List with Attendance Buttons */}
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {selectedTeachers.map(teacher => (
                      <div key={teacher.id} className="flex items-center justify-between p-4 bg-white border rounded-lg shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex items-center space-x-4">
                          <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                            <span className="font-medium text-purple-600 text-lg">
                              {(teacher.user?.name || teacher.name || 'T').split(' ').map(n => n[0] || '').join('').substring(0, 2)}
                            </span>
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900 text-lg">{teacher.user?.name || teacher.name}</p>
                            <p className="text-sm text-gray-600">
                              {teacher.department || teacher.subject || 'N/A'}
                              {teacher.user?.email && ` • ${teacher.user.email}`}
                            </p>
                          </div>
                        </div>
                        <div className="flex space-x-3">
                          <Button
                            type="button"
                            onClick={() => handleTeacherAttendanceChange(teacher.id, 'present')}
                            className={`px-6 py-2 rounded-lg font-medium transition-all flex items-center space-x-2 ${
                              teacherAttendanceForm[teacher.id] === 'present'
                                ? 'bg-green-500 hover:bg-green-600 text-white shadow-md'
                                : 'bg-gray-100 hover:bg-green-100 text-gray-700 border border-gray-300'
                            }`}
                            disabled={saving}
                          >
                            <CheckCircle className="w-4 h-4" />
                            <span>Present</span>
                          </Button>
                          <Button
                            type="button"
                            onClick={() => handleTeacherAttendanceChange(teacher.id, 'absent')}
                            className={`px-6 py-2 rounded-lg font-medium transition-all flex items-center space-x-2 ${
                              teacherAttendanceForm[teacher.id] === 'absent'
                                ? 'bg-red-500 hover:bg-red-600 text-white shadow-md'
                                : 'bg-gray-100 hover:bg-red-100 text-gray-700 border border-gray-300'
                            }`}
                            disabled={saving}
                          >
                            <XCircle className="w-4 h-4" />
                            <span>Absent</span>
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  {/* Summary and Submit */}
                  <div className="border-t pt-4">
                    <div className="bg-gray-50 p-4 rounded-lg mb-4">
                      <div className="flex justify-between items-center text-sm">
                        <span className="font-medium text-gray-700">Attendance Summary:</span>
                        <div className="flex space-x-4">
                          <span className="text-green-600 font-medium">
                            ✓ Present: {Object.values(teacherAttendanceForm).filter(status => status === 'present').length}
                          </span>
                          <span className="text-red-600 font-medium">
                            ✗ Absent: {Object.values(teacherAttendanceForm).filter(status => status === 'absent').length}
                          </span>
                          <span className="text-gray-600 font-medium">
                            Total: {selectedTeachers.length}
                          </span>
                        </div>
                      </div>
                    </div>
                    <Button
                      type="submit"
                      disabled={saving || Object.keys(teacherAttendanceForm).length === 0}
                      className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-lg flex items-center justify-center space-x-2 rounded-lg"
                    >
                      {saving ? (
                        <>
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Saving Attendance...</span>
                        </>
                      ) : (
                        <>
                          <Save className="w-5 h-5" />
                          <span>Save Teacher Attendance</span>
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )}

              {message && (
                <div className={`p-3 rounded-md ${
                  message.includes('Error') 
                    ? 'bg-red-50 text-red-700 border border-red-200' 
                    : 'bg-green-50 text-green-700 border border-green-200'
                }`}>
                  {message}
                </div>
              )}
            </form>
          </CardContent>
        )}
      </Card>

      {/* View History Button */}
      <div className="flex justify-end">
        <Button
          onClick={() => {
            setShowHistory(!showHistory)
            if (!showHistory) {
              fetchAttendanceHistory()
              fetchTeacherAttendanceHistory()
            }
          }}
          variant="outline"
          className="flex items-center space-x-2"
        >
          <Eye className="w-4 h-4" />
          <span>{showHistory ? 'Hide History' : 'View History'}</span>
        </Button>
      </div>

      {/* Filters - Simplified UX */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Filter className="h-5 w-5" />
                Filter Attendance
              </CardTitle>
              <CardDescription>
                {(() => {
                  const activeFilters = [
                    selectedClass !== 'all' && 'Class',
                    selectedStudent !== 'all' && 'Student',
                    selectedTeacher !== 'all' && 'Teacher',
                    selectedDate && 'Date',
                    searchQuery && 'Search'
                  ].filter(Boolean)
                  return activeFilters.length > 0 
                    ? `${activeFilters.length} filter${activeFilters.length > 1 ? 's' : ''} active • ${filteredAttendance.length} record${filteredAttendance.length !== 1 ? 's' : ''} found`
                    : `Showing all ${filteredAttendance.length} attendance record${filteredAttendance.length !== 1 ? 's' : ''}`
                })()}
              </CardDescription>
            </div>
            {((selectedClass !== 'all') || (selectedStudent !== 'all') || (selectedTeacher !== 'all') || selectedDate || searchQuery) && (
              <Button
                onClick={() => {
                  setSelectedClass('all')
                  setSelectedStudent('all')
                  setSelectedTeacher('all')
                  setSelectedDate('')
                  setSearchQuery('')
                }}
                variant="outline"
                size="sm"
                className="flex items-center gap-2"
              >
                <X className="h-4 w-4" />
                Clear All
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {/* Primary Search - Most Important */}
          <div className="mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
              <Input
                type="text"
                placeholder="Search by student name or roll number..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-11 text-base"
              />
            </div>
          </div>

          {/* Active Filter Badges */}
          {(selectedClass !== 'all' || selectedStudent !== 'all' || selectedTeacher !== 'all' || selectedDate || searchQuery) && (
            <div className="flex flex-wrap gap-2 mb-4">
              {selectedClass !== 'all' && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-100 text-blue-800 text-sm font-medium rounded-full">
                  Class: {selectedClass}
                  <button
                    onClick={() => {
                      setSelectedClass('all')
                      setSelectedStudent('all')
                    }}
                    className="hover:bg-blue-200 rounded-full p-0.5"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
              {selectedStudent !== 'all' && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-100 text-green-800 text-sm font-medium rounded-full">
                  Student: {students.find(s => s.id === selectedStudent)?.user?.name || students.find(s => s.id === selectedStudent)?.name || 'Selected'}
                  <button
                    onClick={() => setSelectedStudent('all')}
                    className="hover:bg-green-200 rounded-full p-0.5"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
              {selectedTeacher !== 'all' && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-100 text-purple-800 text-sm font-medium rounded-full">
                  Teacher: {teachers.find(t => t.id === selectedTeacher)?.user?.name || teachers.find(t => t.id === selectedTeacher)?.name || 'Selected'}
                  <button
                    onClick={() => setSelectedTeacher('all')}
                    className="hover:bg-purple-200 rounded-full p-0.5"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
              {selectedDate && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-orange-100 text-orange-800 text-sm font-medium rounded-full">
                  Date: {new Date(selectedDate).toLocaleDateString()}
                  <button
                    onClick={() => setSelectedDate('')}
                    className="hover:bg-orange-200 rounded-full p-0.5"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
              {searchQuery && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 text-gray-800 text-sm font-medium rounded-full">
                  Search: "{searchQuery}"
                  <button
                    onClick={() => setSearchQuery('')}
                    className="hover:bg-gray-200 rounded-full p-0.5"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
            </div>
          )}

          {/* Secondary Filters - Grouped */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Class Filter */}
            <div>
              <Label htmlFor="filter-class" className="text-sm font-medium mb-1.5 block">
                Class
              </Label>
              <select
                id="filter-class"
                value={selectedClass}
                onChange={(e) => {
                  setSelectedClass(e.target.value)
                  setSelectedStudent('all') // Reset student when class changes
                }}
                className="w-full p-2.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="all">All Classes</option>
                {classes.map(cls => (
                  <option key={cls} value={cls}>Class {cls}</option>
                ))}
              </select>
            </div>

            {/* Date Filter */}
            <div>
              <Label htmlFor="filter-date" className="text-sm font-medium mb-1.5 block">
                Date
              </Label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4 pointer-events-none" />
                <input
                  id="filter-date"
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full p-2.5 pl-10 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>

            {/* Student Filter - Only show if class is selected */}
            {selectedClass !== 'all' && (
              <div>
                <Label htmlFor="filter-student" className="text-sm font-medium mb-1.5 block">
                  Student
                </Label>
              <select
                  id="filter-student"
                value={selectedStudent}
                onChange={(e) => setSelectedStudent(e.target.value)}
                  className="w-full p-2.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="all">All Students</option>
                  {Array.isArray(students) && students
                    .filter(s => s.grade === selectedClass || s.class === selectedClass)
                    .map(student => (
                  <option key={student.id} value={student.id}>
                    {student.user?.name || student.name} ({student.rollNo || 'N/A'})
                  </option>
                ))}
              </select>
            </div>
            )}

            {/* Teacher Filter */}
            <div>
              <Label htmlFor="filter-teacher" className="text-sm font-medium mb-1.5 block">
                Marked By
              </Label>
              <select
                id="filter-teacher"
                value={selectedTeacher}
                onChange={(e) => setSelectedTeacher(e.target.value)}
                className="w-full p-2.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="all">All Teachers</option>
                {Array.isArray(teachers) && teachers.map(teacher => (
                  <option key={teacher.id} value={teacher.id}>
                    {teacher.user?.name || teacher.name || `Teacher ${teacher.id.substring(0,8)}`}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Detailed Student Attendance Table */}
      <Card>
        <CardHeader>
          <CardTitle>Student Attendance Details</CardTitle>
          <CardDescription>Individual student attendance records</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Student Name</th>
                  <th className="px-4 py-3">Roll No</th>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Marked By</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredAttendance.length > 0 ? (
                  filteredAttendance.map((record) => {
                    const studentName = record.Student?.user?.name || record.Student?.name || 'Unknown'
                    const rollNo = record.Student?.rollNo || 'N/A'
                    const grade = record.Student?.grade || record.Student?.class || 'N/A'
                    
                    const isEditing = editingRecord?.id === record.id
                    const currentPresent = isEditing ? editingRecord.present : record.present
                    return (
                      <tr key={record.id} className="bg-white border-b hover:bg-gray-50">
                        <td className="px-4 py-3">{formatDate(record.date)}</td>
                        <td className="px-4 py-3 font-medium">{studentName}</td>
                        <td className="px-4 py-3">{rollNo}</td>
                        <td className="px-4 py-3">{grade}</td>
                        <td className="px-4 py-3">
                          {isEditing ? (
                            <div className="flex space-x-2">
                              <Button
                                size="sm"
                                onClick={() => setEditingRecord({ ...editingRecord, present: true })}
                                className={currentPresent ? 'bg-green-500 hover:bg-green-600 text-white' : ''}
                              >
                                Present
                              </Button>
                              <Button
                                size="sm"
                                variant={currentPresent ? 'outline' : 'default'}
                                onClick={() => setEditingRecord({ ...editingRecord, present: false })}
                                className={!currentPresent ? 'bg-red-500 hover:bg-red-600 text-white' : ''}
                              >
                                Absent
                              </Button>
                            </div>
                          ) : (
                            currentPresent ? (
                              <span className="flex items-center text-green-600">
                                <CheckCircle className="w-4 h-4 mr-1" />
                                Present
                              </span>
                            ) : (
                              <span className="flex items-center text-red-600">
                                <XCircle className="w-4 h-4 mr-1" />
                                Absent
                              </span>
                            )
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {record.markedByInfo?.name || 'System'}
                          {record.markedByInfo && (
                            <span className="text-xs text-gray-500 ml-2">(Teacher)</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {isEditing ? (
                            <div className="flex space-x-2">
                              <Button
                                size="sm"
                                onClick={saveEdit}
                                className="bg-blue-500 hover:bg-blue-600 text-white"
                              >
                                Save
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={cancelEdit}
                              >
                                Cancel
                              </Button>
                            </div>
                          ) : (
                            <div className="flex space-x-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => startEditing(record)}
                                className="flex items-center space-x-1"
                              >
                                <Edit className="w-3 h-3" />
                                <span>Edit</span>
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleDeleteAttendance(record.id)}
                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="w-3 h-3" />
                              </Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    )
                  })
                ) : (
                  <tr>
                    <td colSpan="6" className="px-4 py-8 text-center text-gray-500">
                      No attendance records found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Class-wise Attendance */}
        <Card>
          <CardHeader>
            <CardTitle>Class-wise Attendance</CardTitle>
            <CardDescription>Attendance percentage by class</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {classWiseAttendance.map(classData => (
                <div key={classData.class} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium">Class {classData.class}</p>
                    <p className="text-sm text-gray-600">
                      {classData.present} of {classData.total} present
                    </p>
                  </div>
                  <div className="text-right">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getAttendanceColor(classData.percentage)}`}>
                      {classData.percentage.toFixed(1)}%
                    </span>
                  </div>
                </div>
              ))}
              {classWiseAttendance.length === 0 && (
                <p className="text-gray-500 text-center py-4">No data available</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Subject-wise Attendance */}
        <Card>
          <CardHeader>
            <CardTitle>Subject-wise Attendance</CardTitle>
            <CardDescription>Attendance percentage by subject</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {subjectWiseAttendance.map(subjectData => (
                <div key={subjectData.subject} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium">{subjectData.subject}</p>
                    <p className="text-sm text-gray-600">
                      {subjectData.present} of {subjectData.total} present
                    </p>
                  </div>
                  <div className="text-right">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getAttendanceColor(subjectData.percentage)}`}>
                      {subjectData.percentage.toFixed(1)}%
                    </span>
                  </div>
                </div>
              ))}
              {subjectWiseAttendance.length === 0 && (
                <p className="text-gray-500 text-center py-4">No data available</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Teacher-wise Attendance */}
      <Card>
        <CardHeader>
          <CardTitle>Teacher-wise Attendance</CardTitle>
          <CardDescription>Attendance percentage by marking teacher</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {teacherWiseAttendance.map(t => (
              <div key={t.teacherId} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium">{t.teacherName}</p>
                  <p className="text-sm text-gray-600">
                    {t.present} of {t.total} present
                  </p>
                </div>
                <div className="text-right">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getAttendanceColor(t.percentage)}`}>
                    {t.percentage.toFixed(1)}%
                  </span>
                </div>
              </div>
            ))}
            {teacherWiseAttendance.length === 0 && (
              <p className="text-gray-500 text-center py-4">No data available</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Daily Attendance */}
      <Card>
        <CardHeader>
          <CardTitle>Daily Attendance Summary</CardTitle>
          <CardDescription>Recent daily attendance records</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {dailyAttendanceArray.map(day => {
              const percentage = day.total > 0 ? (day.present / day.total) * 100 : 0
              return (
                <div key={day.date} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-4">
                    <Calendar className="w-5 h-5 text-gray-500" />
                    <div>
                      <p className="font-medium">{formatDate(day.date)}</p>
                      <p className="text-sm text-gray-600">
                        {day.present} present, {day.absent} absent
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <div className="text-right">
                      <p className="text-sm text-gray-600">Total: {day.total}</p>
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${getAttendanceColor(percentage)}`}>
                        {percentage.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </div>
              )
            })}
            {dailyAttendanceArray.length === 0 && (
              <p className="text-gray-500 text-center py-8">No attendance records found</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Attendance Insights */}
      <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
        <CardHeader>
          <CardTitle className="text-blue-800">Attendance Insights</CardTitle>
          <CardDescription className="text-blue-700">
            Key observations and recommendations
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <h4 className="font-semibold text-blue-800">Performance Indicators</h4>
              <ul className="space-y-2 text-blue-700">
                <li className="flex items-start space-x-2">
                  <span className="text-blue-600 mt-1">•</span>
                  <span>
                    Overall attendance rate: {attendanceStats.percentage.toFixed(1)}%
                    {attendanceStats.percentage >= 90 ? ' (Excellent)' : 
                     attendanceStats.percentage >= 75 ? ' (Good)' : 
                     attendanceStats.percentage >= 60 ? ' (Needs Improvement)' : ' (Poor)'}
                  </span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-blue-600 mt-1">•</span>
                  <span>
                    Best performing class: {classWiseAttendance.length > 0 ? 
                      classWiseAttendance.reduce((best, current) => 
                        current.percentage > best.percentage ? current : best
                      ).class : 'N/A'}
                  </span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-blue-600 mt-1">•</span>
                  <span>
                    Most attended subject: {subjectWiseAttendance.length > 0 ? 
                      subjectWiseAttendance.reduce((best, current) => 
                        current.percentage > best.percentage ? current : best
                      ).subject : 'N/A'}
                  </span>
                </li>
              </ul>
            </div>
            <div className="space-y-3">
              <h4 className="font-semibold text-blue-800">Recommendations</h4>
              <ul className="space-y-2 text-blue-700">
                <li className="flex items-start space-x-2">
                  <span className="text-blue-600 mt-1">•</span>
                  <span>Monitor classes with attendance below 75%</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-blue-600 mt-1">•</span>
                  <span>Follow up with frequently absent students</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-blue-600 mt-1">•</span>
                  <span>Implement attendance improvement strategies</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-blue-600 mt-1">•</span>
                  <span>Regular parent-teacher meetings for low attendance</span>
                </li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Attendance History Section */}
      {showHistory && (
        <Card>
          <CardHeader>
            <CardTitle>Attendance History</CardTitle>
            <CardDescription>View and manage all attendance records</CardDescription>
          </CardHeader>
          <CardContent>
            {console.log('🔍 Admin rendering history section. attendanceHistory length:', attendanceHistory.length)}
            {console.log('🔍 Admin attendanceHistory data:', attendanceHistory)}
            {attendanceHistory.length > 0 ? (
              <div className="space-y-4">
                {Object.values(
                  attendanceHistory.reduce((acc, record) => {
                    const dateKey = record.date ? new Date(record.date).toDateString() : 'unknown'
                    if (!acc[dateKey]) {
                      acc[dateKey] = {
                        date: record.date,
                        records: []
                      }
                    }
                    acc[dateKey].records.push(record)
                    return acc
                  }, {})
                ).map((group, index) => (
                  <Card key={index} className="border-l-4 border-blue-500">
                    <CardHeader className="pb-3">
                      <div className="flex justify-between items-center">
                        <div>
                          <CardTitle className="text-lg">
                            Attendance on {new Date(group.date).toLocaleDateString()}
                          </CardTitle>
                          <CardDescription>
                            {group.records.length} students
                          </CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {group.records.map(record => {
                          const isEditing = editingRecord?.id === record.id
                          const currentPresent = isEditing ? editingRecord.present : record.present
                          
                          return (
                            <div
                              key={record.id}
                              className={`p-4 rounded-lg border ${
                                currentPresent
                                  ? 'border-green-200 bg-green-50'
                                  : 'border-red-200 bg-red-50'
                              }`}
                            >
                              <div className="flex justify-between items-start">
                                <div className="flex-1">
                                  <p className="font-medium text-lg">{record.Student?.user?.name || record.Student?.name || `Student ${record.studentId}`}</p>
                                  <p className="text-sm text-gray-600">Roll: {record.Student?.rollNo || `Roll: ${record.studentId}`}</p>
                                  <p className="text-xs text-gray-500 mt-1">
                                    {record.markedByInfo ? `Marked by: ${record.markedByInfo.name}` : record.markedBy ? `Marked by: Admin (${record.markedBy.substring(0, 8)})` : 'Marked by: System'}
                                  </p>
                                </div>
                                
                                <div className="flex items-center space-x-2">
                                  {isEditing ? (
                                    <>
                                      <Button
                                        size="sm"
                                        onClick={() => setEditingRecord({...editingRecord, present: true})}
                                        className={currentPresent ? 'bg-green-500 hover:bg-green-600 text-white' : ''}
                                      >
                                        Present
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant={currentPresent ? 'outline' : 'default'}
                                        onClick={() => setEditingRecord({...editingRecord, present: false})}
                                        className={!currentPresent ? 'bg-red-500 hover:bg-red-600 text-white' : ''}
                                      >
                                        Absent
                                      </Button>
                                      <Button
                                        size="sm"
                                        onClick={saveEdit}
                                        className="bg-blue-500 hover:bg-blue-600 text-white"
                                      >
                                        Save
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={cancelEdit}
                                      >
                                        Cancel
                                      </Button>
                                    </>
                                  ) : (
                                    <>
                                      <span
                                        className={`px-3 py-1 rounded-full text-sm font-medium ${
                                          currentPresent
                                            ? 'bg-green-100 text-green-800'
                                            : 'bg-red-100 text-red-800'
                                        }`}
                                      >
                                        {currentPresent ? 'Present' : 'Absent'}
                                      </span>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => startEditing(record)}
                                        className="flex items-center space-x-1"
                                      >
                                        <Edit className="w-3 h-3" />
                                        <span>Edit</span>
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => handleDeleteAttendance(record.id)}
                                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </Button>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No attendance records found</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Teacher Attendance History Section */}
      {showHistory && (
        <Card>
          <CardHeader>
            <CardTitle>Teacher Attendance History</CardTitle>
            <CardDescription>View teacher attendance records</CardDescription>
          </CardHeader>
          <CardContent>
            {teacherAttendanceHistory.length > 0 ? (
              <div className="space-y-4">
                {Object.values(
                  teacherAttendanceHistory.reduce((acc, record) => {
                    const dateKey = record.date ? new Date(record.date).toDateString() : 'unknown'
                    if (!acc[dateKey]) {
                      acc[dateKey] = {
                        date: record.date,
                        records: []
                      }
                    }
                    acc[dateKey].records.push(record)
                    return acc
                  }, {})
                ).map((group, index) => (
                  <Card key={index} className="border-l-4 border-purple-500">
                    <CardHeader className="pb-3">
                      <div className="flex justify-between items-center">
                        <div>
                          <CardTitle className="text-lg">
                            Teacher Attendance on {new Date(group.date).toLocaleDateString()}
                          </CardTitle>
                          <CardDescription>
                            {group.records.length} teachers
                          </CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {group.records.map(record => {
                          const teacher = teachers.find(t => t.id === record.teacherId)
                          const teacherName = teacher?.user?.name || teacher?.name || `Teacher ${record.teacherId.substring(0,8)}`
                          const isEditing = editingTeacherRecord?.id === record.id
                          
                          return (
                            <div
                              key={record.id}
                              className={`p-4 rounded-lg border ${
                                (isEditing ? editingTeacherRecord.present : record.present)
                                  ? 'border-green-200 bg-green-50'
                                  : 'border-red-200 bg-red-50'
                              }`}
                            >
                              <div className="flex justify-between items-start">
                                <div className="flex-1">
                                  <p className="font-medium text-lg">{teacherName}</p>
                                  <p className="text-sm text-gray-600">Subject: {teacher?.subject || teacher?.department || 'N/A'}</p>
                                  {record.notes && (
                                    <p className="text-xs text-gray-500 mt-1">Notes: {record.notes}</p>
                                  )}
                                  <p className="text-xs text-gray-500 mt-1">
                                    Marked by: {record.markedBy || 'Admin'}
                                  </p>
                                </div>
                                
                                <div className="flex items-center space-x-2">
                                  {isEditing ? (
                                    <>
                                      <Button
                                        size="sm"
                                        onClick={() => setEditingTeacherRecord({ ...editingTeacherRecord, present: true })}
                                        className={editingTeacherRecord.present ? 'bg-green-500 hover:bg-green-600 text-white' : ''}
                                      >
                                        Present
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant={editingTeacherRecord.present ? 'outline' : 'default'}
                                        onClick={() => setEditingTeacherRecord({ ...editingTeacherRecord, present: false })}
                                        className={!editingTeacherRecord.present ? 'bg-red-500 hover:bg-red-600 text-white' : ''}
                                      >
                                        Absent
                                      </Button>
                                      <Button size="sm" onClick={saveEditTeacher} className="bg-blue-500 hover:bg-blue-600 text-white">Save</Button>
                                      <Button size="sm" variant="outline" onClick={() => setEditingTeacherRecord(null)}>Cancel</Button>
                                    </>
                                  ) : (
                                    <>
                                      <span
                                        className={`px-3 py-1 rounded-full text-sm font-medium ${
                                          record.present ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                                        }`}
                                      >
                                        {record.present ? 'Present' : 'Absent'}
                                      </span>
                                      <Button size="sm" variant="outline" onClick={() => startEditingTeacher(record)}>Edit</Button>
                                      <Button size="sm" variant="outline" onClick={() => deleteTeacherAttendance(record.id)} className="text-red-600 hover:text-red-700 hover:bg-red-50">Delete</Button>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No teacher attendance records found</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default AdminAttendance
