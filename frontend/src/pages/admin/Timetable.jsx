import { useEffect, useMemo, useState } from 'react'
import { timetableAPI } from '../../services/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { Loader2, Plus, Upload } from 'lucide-react'

const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const apiHost = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/api$/, '')

const buildFileUrl = (publicPath) => {
  if (!publicPath) return '#'
  if (publicPath.startsWith('http')) return publicPath
  return `${apiHost}${publicPath}`
}

const defaultEntry = (day = 'Monday', period = 1) => ({
  id: `${day}-${period}-${Date.now()}`,
  dayOfWeek: day,
  periodNumber: period,
  startTime: '',
  endTime: '',
  subjectId: '',
  subjectName: '',
  teacherId: '',
  room: '',
  notes: ''
})

const AdminTimetable = () => {
  const [classes, setClasses] = useState([])
  const [sections, setSections] = useState([])
  const [teachers, setTeachers] = useState([])
  const [subjects, setSubjects] = useState([])
  const [selectedClass, setSelectedClass] = useState('')
  const [selectedSection, setSelectedSection] = useState('')
  const [academicYear, setAcademicYear] = useState('')
  const [manualEntries, setManualEntries] = useState(daysOfWeek.map((day) => defaultEntry(day, 1)))
  const [fileForm, setFileForm] = useState({ title: '', weekOf: '' })
  const [fileToUpload, setFileToUpload] = useState(null)
  const [manualPreview, setManualPreview] = useState(null)
  const [uploadedFiles, setUploadedFiles] = useState([])
  const [loading, setLoading] = useState(false)
  const [manualSaving, setManualSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState(null)
  const [successMessage, setSuccessMessage] = useState('')

  useEffect(() => {
    const fetchClasses = async () => {
      try {
        setLoading(true)
        const response = await timetableAPI.listClasses()
        setClasses(Array.isArray(response?.data?.data) ? response.data.data : [])
      } catch (err) {
        console.error('Failed to load classes', err)
        setError('Unable to fetch classes')
      } finally {
        setLoading(false)
      }
    }
    fetchClasses()
  }, [])

  useEffect(() => {
    if (!selectedClass) {
      setSections([])
      setSelectedSection('')
      return
    }
    const fetchSections = async () => {
      try {
        const response = await timetableAPI.listSections(selectedClass)
        setSections(Array.isArray(response?.data?.data) ? response.data.data : [])
      } catch (err) {
        console.error('Failed to load sections', err)
      }
    }
    fetchSections()
  }, [selectedClass])

  useEffect(() => {
    if (!selectedClass) return
    const fetchMappings = async () => {
      try {
        const response = await timetableAPI.getMappings(selectedClass, selectedSection || undefined)
        setTeachers(response?.data?.data?.teachers || [])
        setSubjects(response?.data?.data?.subjects || [])
      } catch (err) {
        console.error('Failed to load teacher/subject data', err)
      }
    }
    fetchMappings()
  }, [selectedClass, selectedSection])

  useEffect(() => {
    if (!selectedClass) {
      setManualPreview(null)
      setUploadedFiles([])
      return
    }

    const fetchExisting = async () => {
      try {
        const [manualRes, fileRes] = await Promise.all([
          timetableAPI.getManual({
            classId: selectedClass,
            sectionId: selectedSection || undefined,
            academicYear: academicYear || undefined
          }),
          timetableAPI.getFiles({
            classId: selectedClass,
            sectionId: selectedSection || undefined
          })
        ])
        setManualPreview(manualRes?.data?.data || null)
        setUploadedFiles(Array.isArray(fileRes?.data?.data) ? fileRes.data.data : [])
      } catch (err) {
        console.error('Failed to load timetable assets', err)
      }
    }

    fetchExisting()
  }, [selectedClass, selectedSection, academicYear])

  const handleAddEntry = (day) => {
    const periodNumber =
      manualEntries
        .filter((entry) => entry.dayOfWeek === day)
        .reduce((max, entry) => Math.max(max, entry.periodNumber || 0), 0) + 1
    setManualEntries((prev) => [...prev, defaultEntry(day, periodNumber)])
  }

  const handleEntryChange = (id, field, value) => {
    setManualEntries((prev) =>
      prev.map((entry) =>
        entry.id === id
          ? {
              ...entry,
              [field]: value,
              ...(field === 'subjectId'
                ? {
                    subjectName:
                      subjects.find((subject) => subject.id === value)?.name ||
                      subjects.find((subject) => subject.name === value)?.name ||
                      ''
                  }
                : {}),
              ...(field === 'subjectName'
                ? { subjectId: '' }
                : {}),
              ...(field === 'teacherId'
                ? {
                    teacherName:
                      teachers.find((teacher) => teacher.teacherId === value)?.teacherName || ''
                  }
                : {})
            }
          : entry
      )
    )
  }

  const handleRemoveEntry = (id) => {
    setManualEntries((prev) => prev.filter((entry) => entry.id !== id))
  }

  const manualPayload = useMemo(
    () =>
      manualEntries
        .filter((entry) => entry.dayOfWeek && entry.startTime && entry.endTime)
        .map((entry, index) => ({
          dayOfWeek: entry.dayOfWeek,
          periodNumber: entry.periodNumber || index + 1,
          startTime: entry.startTime,
          endTime: entry.endTime,
          subjectId: entry.subjectId || undefined,
          subjectName: entry.subjectName || undefined,
          teacherId: entry.teacherId || undefined,
          room: entry.room || undefined,
          notes: entry.notes || undefined
        })),
    [manualEntries]
  )

  const handleManualSubmit = async () => {
    if (!selectedClass || manualPayload.length === 0) {
      setError('Please select a class and add at least one entry')
      return
    }
    try {
      setManualSaving(true)
      setError(null)
      const response = await timetableAPI.saveManual({
        classId: selectedClass,
        sectionId: selectedSection || undefined,
        sectionName:
          sections.find((section) => section.id === selectedSection)?.name ||
          classes.find((cls) => cls.id === selectedClass)?.section ||
          '',
        academicYear: academicYear || undefined,
        entries: manualPayload,
        weekType: 'regular',
        status: 'published'
      })
      setManualPreview(response?.data?.data || null)
      setSuccessMessage('Manual timetable saved successfully')
      setTimeout(() => setSuccessMessage(''), 4000)
      setManualEntries(daysOfWeek.map((day) => defaultEntry(day, 1)))
    } catch (err) {
      console.error('Failed to save manual timetable', err)
      setError(err?.response?.data?.message || 'Unable to save timetable')
    } finally {
      setManualSaving(false)
    }
  }

  const handleFileUpload = async (event) => {
    event.preventDefault()
    if (!selectedClass || !fileToUpload) {
      setError('Please select a class and file to upload')
      return
    }
    try {
      setUploading(true)
      setError(null)
      const formData = new FormData()
      formData.append('classId', selectedClass)
      if (selectedSection) formData.append('sectionId', selectedSection)
      formData.append(
        'sectionName',
        sections.find((section) => section.id === selectedSection)?.name ||
          classes.find((cls) => cls.id === selectedClass)?.section ||
          ''
      )
      formData.append('title', fileForm.title || fileToUpload.name)
      if (fileForm.weekOf) formData.append('weekOf', fileForm.weekOf)
      if (academicYear) formData.append('academicYear', academicYear)
      formData.append('file', fileToUpload)

      await timetableAPI.uploadFile(formData)
      const refreshed = await timetableAPI.getFiles({
        classId: selectedClass,
        sectionId: selectedSection || undefined
      })
      setUploadedFiles(Array.isArray(refreshed?.data?.data) ? refreshed.data.data : [])
      setSuccessMessage('Timetable file uploaded successfully')
      setTimeout(() => setSuccessMessage(''), 4000)
      setFileForm({ title: '', weekOf: '' })
      setFileToUpload(null)
    } catch (err) {
      console.error('Failed to upload timetable file', err)
      setError(err?.response?.data?.message || 'Unable to upload file')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Timetable Management</h1>
          <p className="text-muted-foreground">
            Upload timetable files or create fully digital timetables for each class and section.
          </p>
        </div>
        {(loading || manualSaving || uploading) && (
          <div className="inline-flex items-center text-sm text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Working...
          </div>
        )}
      </div>

      {(error || successMessage) && (
        <Card className={error ? 'border-red-300 bg-red-50' : 'border-green-300 bg-green-50'}>
          <CardContent className="py-3 text-sm">
            {error && <p className="text-red-600">{error}</p>}
            {successMessage && <p className="text-green-600">{successMessage}</p>}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Class & Section</CardTitle>
          <CardDescription>Select the class before configuring the timetable.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-2">
            <Label>Class</Label>
            <select
              value={selectedClass}
              onChange={(event) => {
                setSelectedClass(event.target.value)
                setSelectedSection('')
              }}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="">Select class</option>
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name} {cls.section ? `(${cls.section})` : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label>Section</Label>
            <select
              value={selectedSection}
              onChange={(event) => setSelectedSection(event.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              disabled={!sections.length}
            >
              <option value="">All sections</option>
              {sections.map((section) => (
                <option key={section.id} value={section.id}>
                  {section.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label>Academic Year</Label>
            <Input
              placeholder="2024-2025"
              value={academicYear}
              onChange={(event) => setAcademicYear(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Default Week Of (optional)</Label>
            <Input
              type="date"
              value={fileForm.weekOf}
              onChange={(event) => setFileForm((prev) => ({ ...prev, weekOf: event.target.value }))}
            />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Upload Timetable File</CardTitle>
            <CardDescription>Accepts .xlsx, .pdf, .ppt, .pptx, and images.</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={handleFileUpload}>
              <div className="space-y-2">
                <Label>File Title</Label>
                <Input
                  placeholder="Mid-term Timetable"
                  value={fileForm.title}
                  onChange={(event) => setFileForm((prev) => ({ ...prev, title: event.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Choose file</Label>
                <Input type="file" accept=".pdf,.ppt,.pptx,.xlsx,.xls,.png,.jpg,.jpeg,.webp" onChange={(event) => setFileToUpload(event.target.files?.[0] || null)} />
              </div>
              <Button type="submit" disabled={uploading || !fileToUpload} className="w-full">
                {uploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                {uploading ? 'Uploading...' : 'Upload Timetable'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Manual Timetable Builder</CardTitle>
            <CardDescription>Define day-wise periods, teachers, and subjects.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {daysOfWeek.map((day) => (
              <div key={day} className="rounded-md border p-3">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-sm font-semibold">{day}</h3>
                  <Button type="button" size="sm" variant="outline" onClick={() => handleAddEntry(day)}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add period
                  </Button>
                </div>
                <div className="space-y-3">
                  {manualEntries
                    .filter((entry) => entry.dayOfWeek === day)
                    .map((entry) => (
                      <div key={entry.id} className="grid gap-3 rounded-md border p-3 md:grid-cols-4">
                        <div className="space-y-1">
                          <Label className="text-xs">Start</Label>
                          <Input
                            type="time"
                            value={entry.startTime}
                            onChange={(event) => handleEntryChange(entry.id, 'startTime', event.target.value)}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">End</Label>
                          <Input
                            type="time"
                            value={entry.endTime}
                            onChange={(event) => handleEntryChange(entry.id, 'endTime', event.target.value)}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Subject</Label>
                          <select
                            value={entry.subjectId || ''}
                            onChange={(event) => handleEntryChange(entry.id, 'subjectId', event.target.value)}
                            className="w-full rounded-md border border-input bg-background px-2 py-2 text-sm"
                          >
                            <option value="">Select subject</option>
                            {subjects.map((subject) => (
                              <option key={subject.id} value={subject.id}>
                                {subject.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Teacher</Label>
                          <select
                            value={entry.teacherId || ''}
                            onChange={(event) => handleEntryChange(entry.id, 'teacherId', event.target.value)}
                            className="w-full rounded-md border border-input bg-background px-2 py-2 text-sm"
                          >
                            <option value="">Select teacher</option>
                            {teachers.map((teacher) => (
                              <option key={`${teacher.assignmentId}-${teacher.teacherId}`} value={teacher.teacherId}>
                                {teacher.teacherName} {teacher.subject ? `(${teacher.subject})` : ''}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1 md:col-span-4">
                          <Label className="text-xs">Notes / Room</Label>
                          <div className="flex gap-2">
                            <Input
                              placeholder="Room / Lab"
                              value={entry.room}
                              onChange={(event) => handleEntryChange(entry.id, 'room', event.target.value)}
                            />
                            <Input
                              placeholder="Notes"
                              value={entry.notes}
                              onChange={(event) => handleEntryChange(entry.id, 'notes', event.target.value)}
                            />
                            <Button type="button" variant="ghost" onClick={() => handleRemoveEntry(entry.id)}>
                              Remove
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            ))}
            <Button onClick={handleManualSubmit} disabled={manualSaving || manualPayload.length === 0}>
              {manualSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
              {manualSaving ? 'Saving...' : 'Save Manual Timetable'}
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Manual Timetable Preview</CardTitle>
          <CardDescription>Latest published timetable for the selected class & section.</CardDescription>
        </CardHeader>
        <CardContent>
          {manualPreview ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-border text-sm">
                <thead>
                  <tr className="bg-muted/40">
                    <th className="px-3 py-2 text-left font-semibold">Day</th>
                    <th className="px-3 py-2 text-left font-semibold">Time</th>
                    <th className="px-3 py-2 text-left font-semibold">Subject</th>
                    <th className="px-3 py-2 text-left font-semibold">Teacher</th>
                    <th className="px-3 py-2 text-left font-semibold">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {manualPreview.entries?.map((entry) => (
                    <tr key={entry.id}>
                      <td className="px-3 py-2">{entry.dayOfWeek}</td>
                      <td className="px-3 py-2">
                        {entry.startTime} - {entry.endTime}
                      </td>
                      <td className="px-3 py-2">{entry.subjectName || '—'}</td>
                      <td className="px-3 py-2">{entry.teacherName || '—'}</td>
                      <td className="px-3 py-2">{entry.notes || entry.room || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No manual timetable saved yet for this selection.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Uploaded Timetable Files</CardTitle>
          <CardDescription>Files shared with teachers and students.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {uploadedFiles.length ? (
            uploadedFiles.map((file) => (
              <div key={file.id} className="flex flex-col rounded-md border p-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-medium">{file.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {file.fileType} • {(file.fileSize / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                <Button asChild variant="outline" size="sm" className="mt-2 sm:mt-0">
                  <a href={buildFileUrl(file.publicPath)} target="_blank" rel="noopener noreferrer">
                    Download
                  </a>
                </Button>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">No files uploaded for this class yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default AdminTimetable


