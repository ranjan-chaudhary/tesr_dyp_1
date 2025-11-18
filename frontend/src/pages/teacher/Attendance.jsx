import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { selectUser } from '../../features/selectors'
import { useForm } from 'react-hook-form'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { attendanceAPI, studentsAPI, teachersAPI } from '../../services/api'
import { formatDate } from '../../utils/formatters'
import socketService from '../../services/socket.service'
import { UserCheck, Users, Calendar, Save, CheckCircle, XCircle, Edit, Eye, FileSpreadsheet } from 'lucide-react'
import { parseExcelOrCsv, downloadTemplateCsv } from '../../utils/excelParser'

const TeacherAttendance = () => {
  const user = useSelector(selectUser)
  const [students, setStudents] = useState([])
  const [attendance, setAttendance] = useState({})
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [selectedClass, setSelectedClass] = useState('')
  const [selectedSubject, setSelectedSubject] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [showHistory, setShowHistory] = useState(false)
  const [attendanceHistory, setAttendanceHistory] = useState([])
  const [editingRecord, setEditingRecord] = useState(null)
  const [historyFilter, setHistoryFilter] = useState({ date: '', status: 'all', query: '' })

  const { register, handleSubmit, watch, setValue } = useForm({
    defaultValues: {
      date: new Date().toISOString().split('T')[0],
      class: '',
      subject: user?.subject || ''
    }
  })

  const watchedValues = watch()

  useEffect(() => {
    const fetchStudents = async () => {
      if (!watchedValues.class) return
      
      setLoading(true)
      try {
        // Get teacher's students from the teacher API
        const response = await teachersAPI.getMyStudents(user.id)
        const studentsData = response?.data?.data || response?.data || []
        
        // Filter by selected class
        const filteredStudents = studentsData.filter(student => student.grade === watchedValues.class)
        setStudents(filteredStudents)
        
        // Initialize attendance state
        const initialAttendance = {}
        filteredStudents.forEach(student => {
          initialAttendance[student.id] = 'present'
        })
        setAttendance(initialAttendance)
      } catch (error) {
        console.error('Error fetching students:', error)
        setMessage('Error loading students')
        setStudents([])
      } finally {
        setLoading(false)
      }
    }

    fetchStudents()
  }, [watchedValues.class, user])

  const classes = ['10A', '10B', '11A', '11B', '12A', '12B'] // Mock classes
  const subjects = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English', 'History']

  const handleAttendanceChange = (studentId, status) => {
    setAttendance(prev => ({
      ...prev,
      [studentId]: status
    }))
  }

  const handleMarkAllPresent = () => {
    const allPresent = {}
    students.forEach(student => {
      allPresent[student.id] = 'present'
    })
    setAttendance(allPresent)
  }

  const handleMarkAllAbsent = () => {
    const allAbsent = {}
    students.forEach(student => {
      allAbsent[student.id] = 'absent'
    })
    setAttendance(allAbsent)
  }

  const fetchAttendanceHistory = async () => {
    try {
      console.log('🔍 Fetching attendance history for user:', user)
      console.log('🔍 User ID:', user?.id)
      const response = await attendanceAPI.get({ teacherId: user.id })
      console.log('🔍 API Response:', response)
      console.log('🔍 Response data:', response?.data)
      console.log('🔍 Response data type:', typeof response?.data)
      console.log('🔍 Response data length:', response?.data?.length)
      console.log('🔍 Response data array check:', Array.isArray(response?.data))
      console.log('🔍 Full response structure:', JSON.stringify(response, null, 2))
      // Handle different response structures
      let attendanceData = []
      if (response?.data?.data && Array.isArray(response.data.data)) {
        // Backend response: { success: true, data: [...] }
        attendanceData = response.data.data
      } else if (Array.isArray(response?.data)) {
        // Direct array response
        attendanceData = response.data
      } else if (response?.data?.success && Array.isArray(response.data.data)) {
        // Alternative structure
        attendanceData = response.data.data
      }
      
      console.log('🔍 Processed attendance data:', attendanceData)
      console.log('🔍 Attendance data length:', attendanceData.length)
      setAttendanceHistory(attendanceData)
    } catch (error) {
      console.error('❌ Error fetching attendance history:', error)
      console.error('❌ Error details:', error.response?.data)
      setAttendanceHistory([])
    }
  }

  const handleEditAttendance = async (recordId, updates) => {
    try {
      await attendanceAPI.update(recordId, updates)
      setMessage('Attendance updated successfully!')
      setEditingRecord(null)
      fetchAttendanceHistory()
    } catch (error) {
      console.error('Error updating attendance:', error)
      setMessage('Error updating attendance')
    }
  }

  const handleDeleteAttendance = async (recordId) => {
    if (!window.confirm('Are you sure you want to delete this attendance record?')) {
      return
    }

    try {
      await attendanceAPI.delete(recordId)
      setMessage('Attendance deleted successfully!')
      fetchAttendanceHistory()
    } catch (error) {
      console.error('Error deleting attendance:', error)
      setMessage('Error deleting attendance')
    }
  }

  const startEditing = (record) => {
    setEditingRecord({
      id: record.id,
      present: record.present,
      date: record.date
    })
  }

  const saveEdit = () => {
    if (editingRecord) {
      handleEditAttendance(editingRecord.id, {
        present: editingRecord.present
      })
    }
  }

  const cancelEdit = () => {
    setEditingRecord(null)
  }

  const onSubmit = async (data) => {
    if (students.length === 0) {
      setMessage('Please select a class first')
      return
    }

    setSaving(true)
    setMessage('')

    try {
      const attendanceRecords = students.map(student => ({
        studentId: student.id,
        teacherId: user.id,
        date: data.date,
        present: attendance[student.id] === 'present',
        markedBy: user.id,
        class: data.class
      }))

      // Mark attendance for each student
      console.log('Submitting attendance records:', attendanceRecords)
      for (const record of attendanceRecords) {
        try {
          const response = await attendanceAPI.mark({
            studentId: record.studentId,
            date: record.date,
            present: record.present,
            markedBy: record.markedBy
          })
          console.log('Attendance marked for student:', record.studentId, response)
        } catch (error) {
          console.error('Error marking attendance for student:', record.studentId, error.response?.data)
          throw error
        }
      }
      setMessage('Attendance marked successfully!')
      
      // Refresh attendance history
      console.log('🔄 Refreshing attendance history after marking...')
      if (showHistory) {
        await fetchAttendanceHistory()
      }
      
      // Reset form
      setStudents([])
      setAttendance({})
      setValue('class', '')
    } catch (error) {
      console.error('Error marking attendance:', error)
      setMessage('Error marking attendance. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const presentCount = Object.values(attendance).filter(status => status === 'present').length
  const absentCount = Object.values(attendance).filter(status => status === 'absent').length
  const attendancePercentage = students.length > 0 ? (presentCount / students.length) * 100 : 0

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Mark Attendance</h1>
          <p className="text-gray-600">Record student attendance for your classes</p>
        </div>
        <Button
          onClick={() => {
            console.log('🔍 View History button clicked!')
            console.log('🔍 Current showHistory state:', showHistory)
            setShowHistory(!showHistory)
            if (!showHistory) {
              console.log('🔍 Fetching attendance history...')
              fetchAttendanceHistory()
            } else {
              console.log('🔍 Hiding history')
            }
          }}
          variant="outline"
          className="flex items-center space-x-2"
        >
          <Eye className="w-4 h-4" />
          <span>{showHistory ? 'Hide History' : 'View History'}</span>
        </Button>
      </div>

      {/* Stats Cards */}
      {students.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Students</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{students.length}</div>
              <p className="text-xs text-muted-foreground">In selected class</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Present</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{presentCount}</div>
              <p className="text-xs text-muted-foreground">Students present</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Absent</CardTitle>
              <XCircle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{absentCount}</div>
              <p className="text-xs text-muted-foreground">Students absent</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Attendance %</CardTitle>
              <UserCheck className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{attendancePercentage.toFixed(1)}%</div>
              <p className="text-xs text-muted-foreground">Class attendance</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Attendance Form */}
      <Card>
        <CardHeader>
          <CardTitle>Attendance Details</CardTitle>
          <CardDescription>Select class and date to mark attendance</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="date">Date</Label>
                <Input
                  id="date"
                  type="date"
                  {...register('date', { required: true })}
                />
              </div>

              <div>
                <Label htmlFor="class">Class</Label>
                <select
                  id="class"
                  {...register('class', { required: true })}
                  className="w-full p-2 border border-gray-300 rounded-md"
                >
                  <option value="">Select Class</option>
                  {classes.map(cls => (
                    <option key={cls} value={cls}>{cls}</option>
                  ))}
                </select>
              </div>

              <div>
                <Label htmlFor="subject">Subject</Label>
                <select
                  id="subject"
                  {...register('subject', { required: true })}
                  className="w-full p-2 border border-gray-300 rounded-md"
                >
                  <option value="">Select Subject</option>
                  {subjects.map(subject => (
                    <option key={subject} value={subject}>{subject}</option>
                  ))}
                </select>
              </div>
            </div>

            {message && (
              <div className={`p-3 rounded-md ${
                message.includes('Error') 
                  ? 'bg-red-50 text-red-700 border border-red-200' 
                  : 'bg-green-50 text-green-700 border border-green-200'
              }`}>
                {message}
              </div>
            )}

            {/* Student List */}
            {loading ? (
              <div className="text-center py-8">
                <div className="text-lg">Loading students...</div>
              </div>
            ) : students.length > 0 ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">Mark Attendance</h3>
                  <div className="flex items-center space-x-6 text-sm">
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                      <span className="font-medium">Present: {presentCount}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                      <span className="font-medium">Absent: {absentCount}</span>
                    </div>
                    <div className="text-gray-600">
                      Total: {students.length}
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-3 pb-3 border-b">
                  <Button
                    type="button"
                    onClick={handleMarkAllPresent}
                    variant="outline"
                    className="flex items-center space-x-2 bg-green-50 hover:bg-green-100 text-green-700 border-green-300"
                    disabled={saving}
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>Mark All Present</span>
                  </Button>
                  <Button
                    type="button"
                    onClick={handleMarkAllAbsent}
                    variant="outline"
                    className="flex items-center space-x-2 bg-red-50 hover:bg-red-100 text-red-700 border-red-300"
                    disabled={saving}
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Mark All Absent</span>
                  </Button>
                </div>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {students.map(student => (
                    <div key={student.id} className="flex items-center justify-between p-4 bg-white border rounded-lg shadow-sm hover:shadow-md transition-shadow">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                          <span className="font-medium text-blue-600 text-lg">
                            {(student.name || student.user?.name || 'N/A').split(' ').map(n => n[0] || '').join('')}
                          </span>
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900 text-lg">{student.name || student.user?.name || 'Unknown'}</p>
                          <p className="text-sm text-gray-500">Roll: {student.rollNo || student.rollNumber || 'N/A'}</p>
                        </div>
                      </div>
                      
                      <div className="flex space-x-3">
                        <button
                          type="button"
                          onClick={() => handleAttendanceChange(student.id, 'present')}
                          className={`px-6 py-2 rounded-lg font-medium transition-all flex items-center space-x-2 ${
                            attendance[student.id] === 'present'
                              ? 'bg-green-500 hover:bg-green-600 text-white shadow-md'
                              : 'bg-gray-100 hover:bg-green-100 text-gray-700 border border-gray-300'
                          }`}
                          disabled={saving}
                        >
                          <CheckCircle className="w-4 h-4" />
                          <span>Present</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAttendanceChange(student.id, 'absent')}
                          className={`px-6 py-2 rounded-lg font-medium transition-all flex items-center space-x-2 ${
                            attendance[student.id] === 'absent'
                              ? 'bg-red-500 hover:bg-red-600 text-white shadow-md'
                              : 'bg-gray-100 hover:bg-red-100 text-gray-700 border border-gray-300'
                          }`}
                          disabled={saving}
                        >
                          <XCircle className="w-4 h-4" />
                          <span>Absent</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t pt-6 mt-6">
                  <div className="bg-gray-50 p-4 rounded-lg mb-4">
                    <div className="flex justify-between items-center text-sm">
                      <span className="font-medium text-gray-700">Attendance Summary:</span>
                      <div className="flex space-x-4">
                        <span className="text-green-600 font-medium">✓ Present: {presentCount}</span>
                        <span className="text-red-600 font-medium">✗ Absent: {absentCount}</span>
                        <span className="text-gray-600 font-medium">Total: {students.length}</span>
                      </div>
                    </div>
                  </div>

                  {/* Excel/CSV Upload Section */}
                  <Card className="bg-gray-50 mb-4">
                    <CardHeader>
                      <CardTitle className="text-md">Upload from Excel/CSV</CardTitle>
                      <CardDescription>
                        Columns supported: studentId or roll, present (true/false or 1/0 or present/absent)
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
                              const byId = Object.fromEntries(students.map(s => [String(s.id), s]))
                              const byRoll = Object.fromEntries(students.map(s => [String(s.rollNo || s.rollNumber || ''), s]).filter(([k]) => !!k))
                              const nextAttendance = {}
                              let loadedCount = 0
                              
                              for (const r of rows) {
                                const sidRaw = r.studentid || r.student_id || r.id || ''
                                const rollRaw = r.roll || r.rollno || r.roll_number || ''
                                const presentRaw = r.present || r.status || ''
                                
                                // Parse present status - support multiple formats
                                let isPresent = true // default
                                if (presentRaw !== '') {
                                  const presentStr = String(presentRaw).toLowerCase().trim()
                                  isPresent = presentStr === 'true' || 
                                            presentStr === '1' || 
                                            presentStr === 'yes' || 
                                            presentStr === 'present' ||
                                            presentStr === 'p'
                                }
                                
                                const match = (sidRaw && byId[String(sidRaw)]) ||
                                            (rollRaw && byRoll[String(rollRaw)])
                                
                                if (match) {
                                  nextAttendance[match.id] = isPresent ? 'present' : 'absent'
                                  loadedCount++
                                }
                              }
                              
                              if (loadedCount === 0) {
                                setMessage('No matching students found in the uploaded file for the selected class.')
                                return
                              }
                              
                              // Merge with existing attendance (don't overwrite students not in file)
                              setAttendance(prev => ({
                                ...prev,
                                ...nextAttendance
                              }))
                              setMessage(`Loaded attendance for ${loadedCount} students from file`)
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
                            // Generate sample data with actual student data if available
                            const sampleRows = students.slice(0, 3).map(s => ({
                              studentId: s.id,
                              roll: s.rollNo || s.rollNumber || '',
                              present: 'true'
                            }))
                            
                            // If no students, use placeholder
                            if (sampleRows.length === 0) {
                              sampleRows.push(
                                { studentId: 'student_id_1', roll: '12345', present: 'true' },
                                { studentId: 'student_id_2', roll: '12346', present: 'false' }
                              )
                            }
                            
                            downloadTemplateCsv('attendance_template.csv', ['studentId', 'roll', 'present'], sampleRows)
                          }}
                        >
                          <FileSpreadsheet className="w-4 h-4 mr-2" />
                          Download Template
                        </Button>
                      </div>
                    </CardContent>
                  </Card>

                  <Button
                    type="submit"
                    disabled={saving}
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
                        <span>Submit Attendance</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ) : watchedValues.class ? (
              <div className="text-center py-8">
                <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No students found for the selected class</p>
              </div>
            ) : null}
          </form>
        </CardContent>
      </Card>

      {/* Instructions */}
      <Card className="bg-blue-50 border-blue-200">
        <CardHeader>
          <CardTitle className="text-blue-800">Instructions</CardTitle>
          <CardDescription className="text-blue-700">
            How to mark attendance effectively
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-blue-800">
            <li className="flex items-start space-x-2">
              <span className="text-blue-600 mt-1">•</span>
              <span>Select the date, class, and subject before marking attendance</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-blue-600 mt-1">•</span>
              <span>All students are marked as "Present" by default</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-blue-600 mt-1">•</span>
              <span>Use "Mark All Present" or "Mark All Absent" for bulk actions</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-blue-600 mt-1">•</span>
              <span>Upload from Excel/CSV: Download template, fill in studentId/roll and present status, then upload</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-blue-600 mt-1">•</span>
              <span>Review the attendance summary before saving</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-blue-600 mt-1">•</span>
              <span>Use 'View History' to edit previously submitted attendance</span>
            </li>
          </ul>
        </CardContent>
      </Card>

      {/* Attendance History */}
      {showHistory && (
        <Card>
          <CardHeader>
            <CardTitle>Attendance History</CardTitle>
            <CardDescription>Edit previously submitted attendance records</CardDescription>
          </CardHeader>
          <CardContent>
            {console.log('🔍 Rendering history section. attendanceHistory length:', attendanceHistory.length)}
            {console.log('🔍 attendanceHistory data:', attendanceHistory)}
            {/* Filters */}
            <div className="mb-4 grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <Label htmlFor="history-date">Date</Label>
                <Input
                  id="history-date"
                  type="date"
                  value={historyFilter.date}
                  onChange={(e) => setHistoryFilter(prev => ({ ...prev, date: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="history-status">Status</Label>
                <select
                  id="history-status"
                  className="w-full p-2 border border-gray-300 rounded-md"
                  value={historyFilter.status}
                  onChange={(e) => setHistoryFilter(prev => ({ ...prev, status: e.target.value }))}
                >
                  <option value="all">All</option>
                  <option value="present">Present</option>
                  <option value="absent">Absent</option>
                </select>
              </div>
              <div>
                <Label htmlFor="history-query">Student name</Label>
                <Input
                  id="history-query"
                  type="text"
                  placeholder="Search by name"
                  value={historyFilter.query}
                  onChange={(e) => setHistoryFilter(prev => ({ ...prev, query: e.target.value }))}
                />
              </div>
            </div>
            {(() => {
              const filtered = attendanceHistory.filter(r => {
                const matchesDate = historyFilter.date
                  ? (r.date ? new Date(r.date).toISOString().split('T')[0] === historyFilter.date : false)
                  : true
                const matchesStatus = historyFilter.status === 'all'
                  ? true
                  : (historyFilter.status === 'present' ? !!r.present : !r.present)
                const studentName = (r.Student?.user?.name || r.Student?.name || '').toLowerCase()
                const matchesQuery = historyFilter.query
                  ? studentName.includes(historyFilter.query.toLowerCase())
                  : true
                return matchesDate && matchesStatus && matchesQuery
              })
              return filtered.length > 0 ? (
              <div className="space-y-4">
                {Object.values(
                  filtered.reduce((acc, record) => {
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
                                    {record.markedByInfo ? `Marked by: ${record.markedByInfo.name}` : record.markedBy ? `Marked by: Teacher (${record.markedBy.substring(0, 8)})` : 'Marked by: System'}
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
                                        Delete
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
                <p className="text-sm text-gray-400">Adjust filters or mark attendance to see records here</p>
              </div>
              )
            })()}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default TeacherAttendance
