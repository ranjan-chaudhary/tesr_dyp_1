import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useForm, useFieldArray } from 'react-hook-form'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { marksAPI, studentsAPI, examsAPI } from '../../services/api'
import { Upload, Plus, Trash2, Save, FileSpreadsheet, Eye, Edit } from 'lucide-react'
import { parseExcelOrCsv, downloadTemplateCsv } from '../../utils/excelParser'

const TeacherMarksUpload = () => {
  const { user } = useSelector(state => state.auth)
  const [students, setStudents] = useState([])
  const [exams, setExams] = useState([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [showHistory, setShowHistory] = useState(false)
  const [marksHistory, setMarksHistory] = useState([])
  const [editingMark, setEditingMark] = useState(null)
  const [historyFilter, setHistoryFilter] = useState({ date: '', subject: 'all' })

  const { register, handleSubmit, watch, control, setValue, reset } = useForm({
    defaultValues: {
      examId: '',
      class: '',
      subject: user?.subject || '',
      marks: []
    }
  })

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'marks'
  })

  const watchedValues = watch()

  useEffect(() => {
    const fetchExams = async () => {
      try {
        const response = await examsAPI.getAll({ teacherId: user.id })
        const list = Array.isArray(response?.data)
          ? response.data
          : (Array.isArray(response?.data?.data) ? response.data.data : [])
        setExams(list)
      } catch (error) {
        console.error('Error fetching exams:', error)
        setExams([])
      }
    }

    if (user?.id) {
      fetchExams()
    }
  }, [user])

  useEffect(() => {
    const fetchStudents = async () => {
      if (!watchedValues.class) return

      setLoading(true)
      try {
        const response = await studentsAPI.getAll()
        const all = Array.isArray(response?.data)
          ? response.data
          : (Array.isArray(response?.data?.data) ? response.data.data : [])
        const filteredStudents = Array.isArray(all)
          ? all.filter(student => (
              (student.class === watchedValues.class) || (student.grade === watchedValues.class)
            ))
          : []
        setStudents(filteredStudents)

        // Initialize marks array with students
        const marksArray = Array.isArray(filteredStudents) ? filteredStudents.map(student => ({
          studentId: student.id,
          studentName: student.name || student.user?.name || `Student ${student.id}`,
          marksObtained: '',
          totalMarks: 100
        })) : []
        setValue('marks', marksArray)
      } catch (error) {
        console.error('Error fetching students:', error)
        setMessage('Error loading students')
        setStudents([])
      } finally {
        setLoading(false)
      }
    }

    fetchStudents()
  }, [watchedValues.class, setValue])

  const classes = ['10A', '10B', '11A', '11B', '12A', '12B']
  const subjects = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English', 'History']

  const onSubmit = async (data) => {
    if (data.marks.length === 0) {
      setMessage('Please add marks for students')
      return
    }

    // Validate marks
    const invalidMarks = data.marks.some(mark => 
      !mark.marksObtained || 
      isNaN(mark.marksObtained) || 
      parseInt(mark.marksObtained) < 0 || 
      parseInt(mark.marksObtained) > parseInt(mark.totalMarks)
    )

    if (invalidMarks) {
      setMessage('Please enter valid marks for all students')
      return
    }

    setSaving(true)
    setMessage('')

    try {
      // Prepare payloads for backend /marks (single create per record)
      const marksData = Array.isArray(data.marks) ? data.marks.map(mark => ({
        studentId: mark.studentId,
        examId: data.examId, // Exam ids are strings (cuid) on backend
        totalMarks: parseInt(mark.totalMarks),
        obtainedMarks: parseInt(mark.marksObtained),
        gradedBy: user.id,
        subject: user?.subject || data.subject,
      })) : []

      await marksAPI.upload(marksData)
      setMessage('Marks uploaded successfully!')
      
      // Reset form
      reset()
      setStudents([])
    } catch (error) {
      console.error('Error uploading marks:', error)
      setMessage('Error uploading marks. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const handleBulkTotalMarks = (totalMarks) => {
    const updatedMarks = Array.isArray(watchedValues.marks) ? watchedValues.marks.map(mark => ({
      ...mark,
      totalMarks: totalMarks
    })) : []
    setValue('marks', updatedMarks)
  }

  const calculateStats = () => {
    const validMarks = Array.isArray(watchedValues.marks) ? watchedValues.marks.filter(mark => mark.marksObtained && !isNaN(mark.marksObtained)) : []
    if (validMarks.length === 0) return { average: 0, highest: 0, lowest: 0, passCount: 0 }

    const marks = validMarks.map(mark => parseInt(mark.marksObtained))
    const totalMarks = validMarks.length > 0 ? parseInt(validMarks[0].totalMarks) : 100
    const passMarks = totalMarks * 0.4 // 40% pass criteria

    return {
      average: (marks.reduce((sum, mark) => sum + mark, 0) / marks.length).toFixed(1),
      highest: Math.max(...marks),
      lowest: Math.min(...marks),
      passCount: marks.filter(mark => mark >= passMarks).length
    }
  }

  const stats = calculateStats()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Upload Marks</h1>
          <p className="text-gray-600">Enter and upload student marks for examinations</p>
        </div>
        <Button
          variant="outline"
          className="flex items-center space-x-2"
          onClick={async () => {
            const next = !showHistory
            setShowHistory(next)
            if (next) {
              try {
                const res = await marksAPI.get({ gradedBy: user.id })
                const list = Array.isArray(res?.data?.data) ? res.data.data : (Array.isArray(res?.data) ? res.data : [])
                setMarksHistory(list)
              } catch (e) {
                setMarksHistory([])
              }
            }
          }}
        >
          <Eye className="w-4 h-4" />
          <span>{showHistory ? 'Hide History' : 'View History'}</span>
        </Button>
      </div>

      {/* Upload Form */}
      <Card>
        <CardHeader>
          <CardTitle>Marks Entry</CardTitle>
          <CardDescription>Select exam and enter marks for students, or upload from Excel/CSV</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Exam Details */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="examId">Exam</Label>
                <select
                  id="examId"
                  {...register('examId', { required: true })}
                  className="w-full p-2 border border-gray-300 rounded-md"
                >
                  <option value="">Select Exam</option>
                  {Array.isArray(exams) ? exams.map(exam => (
                    <option key={exam.id} value={exam.id}>{exam.name}</option>
                  )) : []}
                </select>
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
                {user?.subject ? (
                  <input
                    id="subject"
                    value={user.subject}
                    readOnly
                    className="w-full p-2 border border-gray-300 rounded-md bg-gray-100 text-gray-700"
                  />
                ) : (
                  <select
                    id="subject"
                    {...register('subject', { required: true })}
                    className="w-full p-2 border border-gray-300 rounded-md"
                    defaultValue=""
                  >
                    <option value="" disabled>Select Subject</option>
                    {subjects.map(subject => (
                      <option key={subject} value={subject}>{subject}</option>
                    ))}
                  </select>
                )}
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

            

            {/* Bulk Actions */}
            {fields.length > 0 && (
              <Card className="bg-gray-50">
                <CardHeader>
                  <CardTitle className="text-lg">Bulk Actions</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center space-x-4">
                    <Label htmlFor="bulkTotal">Set Total Marks for All:</Label>
                    <Input
                      id="bulkTotal"
                      type="number"
                      placeholder="100"
                      className="w-24"
                      onChange={(e) => e.target.value && handleBulkTotalMarks(parseInt(e.target.value))}
                    />
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Marks Entry */}
            {loading ? (
              <div className="text-center py-8">
                <div className="text-lg">Loading students...</div>
              </div>
            ) : fields.length > 0 ? (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold">Student Marks</h3>
                  <div className="text-sm text-gray-600">
                    {fields.length} students
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b bg-gray-50">
                        <th className="text-left p-3 font-medium">Student Name</th>
                        <th className="text-center p-3 font-medium">Marks Obtained</th>
                        <th className="text-center p-3 font-medium">Total Marks</th>
                        <th className="text-center p-3 font-medium">Percentage</th>
                      </tr>
                    </thead>
                    <tbody>
                      {fields.map((field, index) => {
                        const marksObtained = watchedValues.marks[index]?.marksObtained || ''
                        const totalMarks = watchedValues.marks[index]?.totalMarks || 100
                        const percentage = marksObtained && totalMarks ? 
                          ((parseInt(marksObtained) / parseInt(totalMarks)) * 100).toFixed(1) : '0'

                        return (
                          <tr key={field.id} className="border-b hover:bg-gray-50">
                            <td className="p-3">
                              <div className="flex items-center space-x-3">
                                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                                  <span className="text-xs font-medium text-blue-600">
                                    {field.studentName ? field.studentName.split(' ').map(n => n[0]).join('') : 'N/A'}
                                  </span>
                                </div>
                                <span className="font-medium">{field.studentName}</span>
                              </div>
                            </td>
                            <td className="p-3">
                              <Input
                                type="number"
                                min="0"
                                max={totalMarks}
                                {...register(`marks.${index}.marksObtained`, { required: true })}
                                className="w-20 text-center"
                              />
                            </td>
                            <td className="p-3">
                              <Input
                                type="number"
                                min="1"
                                {...register(`marks.${index}.totalMarks`, { required: true })}
                                className="w-20 text-center"
                              />
                            </td>
                            <td className="p-3 text-center">
                              <span className={`px-2 py-1 rounded text-sm font-medium ${
                                parseFloat(percentage) >= 70 ? 'bg-green-100 text-green-800' :
                                parseFloat(percentage) >= 40 ? 'bg-yellow-100 text-yellow-800' :
                                'bg-red-100 text-red-800'
                              }`}>
                                {percentage}%
                              </span>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Statistics */}
                {watchedValues.marks.some(mark => mark.marksObtained) && (
                  <Card className="bg-blue-50 border-blue-200">
                    <CardHeader>
                      <CardTitle className="text-blue-800">Class Statistics</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-blue-800">{stats.average}</div>
                          <div className="text-sm text-blue-600">Average</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-green-800">{stats.highest}</div>
                          <div className="text-sm text-green-600">Highest</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-red-800">{stats.lowest}</div>
                          <div className="text-sm text-red-600">Lowest</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-purple-800">{stats.passCount}</div>
                          <div className="text-sm text-purple-600">Passed</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Excel/CSV Upload moved to bottom, above submit */}
                <Card className="bg-gray-50">
                  <CardHeader>
                    <CardTitle className="text-md">Upload from Excel/CSV</CardTitle>
                    <CardDescription>
                      Columns supported: studentId or roll, marksObtained, totalMarks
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
                            const next = []
                            for (const r of rows) {
                              const sidRaw = r.studentid || r.student_id || r.id || ''
                              const rollRaw = r.roll || r.rollno || r.roll_number || ''
                              const marksObtained = Number(r.marksobtained ?? r.obtained ?? r.marks ?? '')
                              const totalMarks = Number(r.totalmarks ?? r.total ?? 100)
                              const match =
                                (sidRaw && byId[String(sidRaw)]) ||
                                (rollRaw && byRoll[String(rollRaw)])
                              if (match) {
                                next.push({
                                  studentId: match.id,
                                  studentName: match.name || match.user?.name || `Student ${match.id}`,
                                  marksObtained: Number.isFinite(marksObtained) ? String(marksObtained) : '',
                                  totalMarks: Number.isFinite(totalMarks) ? totalMarks : 100
                                })
                              }
                            }
                            if (next.length === 0) {
                              setMessage('No matching students found in the uploaded file for the selected class.')
                              return
                            }
                            setValue('marks', next)
                            setMessage(`Loaded ${next.length} rows from file`)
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
                        onClick={() =>
                          downloadTemplateCsv('marks_template.csv', ['studentId', 'marksObtained', 'totalMarks'], [
                            { studentId: 'cuid_123', marksObtained: '78', totalMarks: '100' },
                            { studentId: 'cuid_456', marksObtained: '65', totalMarks: '100' }
                          ])
                        }
                      >
                        Download Template
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                <Button
                  type="submit"
                  disabled={saving}
                  className="w-full flex items-center justify-center space-x-2"
                >
                  {saving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Uploading...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      <span>Upload Marks</span>
                    </>
                  )}
                </Button>
              </div>
            ) : watchedValues.class ? (
              <div className="text-center py-8">
                <FileSpreadsheet className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No students found for the selected class</p>
              </div>
            ) : null}
          </form>
        </CardContent>
      </Card>

      {/* Instructions */}
      <Card className="bg-yellow-50 border-yellow-200">
        <CardHeader>
          <CardTitle className="text-yellow-800">Instructions</CardTitle>
          <CardDescription className="text-yellow-700">
            Guidelines for uploading marks
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-yellow-800">
            <li className="flex items-start space-x-2">
              <span className="text-yellow-600 mt-1">•</span>
              <span>Select the exam, class, and subject before entering marks</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-yellow-600 mt-1">•</span>
              <span>Use bulk actions to set the same total marks for all students</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-yellow-600 mt-1">•</span>
              <span>Marks obtained cannot exceed total marks</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-yellow-600 mt-1">•</span>
              <span>Review the statistics before uploading</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-yellow-600 mt-1">•</span>
              <span>Ensure all marks are entered correctly as they cannot be modified after upload</span>
            </li>
          </ul>
        </CardContent>
      </Card>

      {/* Marks History */}
      {showHistory && (
        <Card>
          <CardHeader>
            <CardTitle>Marks History</CardTitle>
            <CardDescription>Edit or delete previously uploaded marks</CardDescription>
          </CardHeader>
          <CardContent>
            {/* Filters */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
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
                <Label htmlFor="history-subject">Subject</Label>
                <select
                  id="history-subject"
                  className="w-full p-2 border border-gray-300 rounded-md"
                  value={historyFilter.subject}
                  onChange={(e) => setHistoryFilter(prev => ({ ...prev, subject: e.target.value }))}
                >
                  <option value="all">All</option>
                  {Array.from(new Set(marksHistory.map(m => m.Student?.subject || m.Exam?.title || 'Unknown')))
                    .filter(Boolean)
                    .map((subj) => (
                      <option key={subj} value={subj}>{subj}</option>
                  ))}
                </select>
              </div>
            </div>
            {marksHistory.length > 0 ? (
              <div className="space-y-3">
                {marksHistory.filter(m => {
                  const matchesDate = historyFilter.date
                    ? (m.createdAt ? new Date(m.createdAt).toISOString().split('T')[0] === historyFilter.date : false)
                    : true
                  const subj = m.Student?.subject || m.Exam?.title || 'Unknown'
                  const matchesSubject = historyFilter.subject === 'all' ? true : subj === historyFilter.subject
                  return matchesDate && matchesSubject
                }).map((m) => {
                  const isEditing = editingMark?.id === m.id
                  const percentage = m.obtainedMarks && m.totalMarks ? ((Number(m.obtainedMarks) / Number(m.totalMarks)) * 100).toFixed(1) : '0'
                  return (
                    <div key={m.id} className="p-4 border rounded-lg flex items-center justify-between">
                      <div className="flex-1">
                        <div className="font-medium">
                          {m.Student?.user?.name || m.Student?.name || 'Student'}
                          <span className="text-gray-500 text-sm ml-2">Exam: {m.Exam?.title || m.Exam?.name || 'Exam'}</span>
                          <span className="text-gray-500 text-sm ml-2">Subject: {m.Student?.subject || m.Exam?.title || 'Unknown'}</span>
                        </div>
                        <div className="text-sm text-gray-600">{new Date(m.createdAt).toLocaleDateString()}</div>
                      </div>
                      <div className="flex items-center space-x-2">
                        {isEditing ? (
                          <>
                            <Input
                              type="number"
                              className="w-20 text-center"
                              value={editingMark.obtainedMarks}
                              onChange={(e) => setEditingMark({ ...editingMark, obtainedMarks: e.target.value })}
                            />
                            <Input
                              type="number"
                              className="w-20 text-center"
                              value={editingMark.totalMarks}
                              onChange={(e) => setEditingMark({ ...editingMark, totalMarks: e.target.value })}
                            />
                            <Button
                              size="sm"
                              onClick={async () => {
                                try {
                                  await marksAPI.update(editingMark.id, {
                                    obtainedMarks: Number(editingMark.obtainedMarks),
                                    totalMarks: Number(editingMark.totalMarks),
                                  })
                                  const res = await marksAPI.get({ gradedBy: user.id })
                                  const list = Array.isArray(res?.data?.data) ? res.data.data : (Array.isArray(res?.data) ? res.data : [])
                                  setMarksHistory(list)
                                  setEditingMark(null)
                                  setMessage('Mark updated successfully!')
                                } catch (e) {
                                  setMessage('Error updating mark')
                                }
                              }}
                            >
                              <Save className="w-3 h-3 mr-1" /> Save
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => setEditingMark(null)}>Cancel</Button>
                          </>
                        ) : (
                          <>
                            <span className="px-2 py-1 rounded text-sm bg-gray-100">{m.obtainedMarks}/{m.totalMarks} ({percentage}%)</span>
                            <Button size="sm" variant="outline" onClick={() => setEditingMark({ id: m.id, obtainedMarks: m.obtainedMarks ?? 0, totalMarks: m.totalMarks ?? 100 })}>
                              <Edit className="w-3 h-3 mr-1" /> Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              onClick={async () => {
                                if (!window.confirm('Delete this mark record?')) return
                                try {
                                  await marksAPI.delete(m.id)
                                  setMarksHistory(marksHistory.filter(x => x.id !== m.id))
                                } catch {}
                              }}
                            >
                              <Trash2 className="w-3 h-3 mr-1" /> Delete
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="text-center text-gray-500 py-8">No marks found</div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default TeacherMarksUpload
