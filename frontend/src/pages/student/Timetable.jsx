import { useEffect, useState } from 'react'
import { timetableAPI } from '../../services/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Loader2 } from 'lucide-react'

const apiHost = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/api$/, '')
const buildFileUrl = (publicPath) => {
  if (!publicPath) return '#'
  if (publicPath.startsWith('http')) return publicPath
  return `${apiHost}${publicPath}`
}

const StudentTimetable = () => {
  const [manuals, setManuals] = useState([])
  const [files, setFiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const fetchTimetable = async () => {
      try {
        setLoading(true)
        const response = await timetableAPI.getStudentTimetable()
        setManuals(response?.data?.data?.manuals || [])
        setFiles(response?.data?.data?.files || [])
      } catch (err) {
        console.error('Unable to load student timetable', err)
        setError('Unable to fetch your timetable right now')
      } finally {
        setLoading(false)
      }
    }

    fetchTimetable()
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">My Class Timetable</h1>
        <p className="text-muted-foreground">Review the weekly schedule and download shared files.</p>
      </div>

      {loading && (
        <div className="flex items-center text-sm text-muted-foreground">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Loading timetable...
        </div>
      )}

      {error && (
        <Card className="border-red-300 bg-red-50">
          <CardContent className="py-3 text-sm text-red-700">{error}</CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Weekly Schedule</CardTitle>
          <CardDescription>Stay on top of your daily periods.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {manuals.length === 0 && !loading ? (
            <p className="text-sm text-muted-foreground">No timetable published yet.</p>
          ) : (
            manuals.map((manual) => (
              <div key={manual.id} className="rounded-md border p-3">
                <p className="text-sm text-muted-foreground">
                  Academic year: {manual.academicYear || 'Not specified'}
                </p>
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  {manual.entries?.map((entry) => (
                    <div key={entry.id} className="rounded-md border border-dashed p-2 text-sm">
                      <p className="font-semibold">
                        {entry.dayOfWeek} • {entry.startTime} - {entry.endTime}
                      </p>
                      <p>{entry.subjectName || 'Subject TBD'}</p>
                      <p className="text-xs text-muted-foreground">
                        Teacher: {entry.teacherName || 'To be updated'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Timetable Files</CardTitle>
          <CardDescription>Download official copies shared by school.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {files.length === 0 && !loading ? (
            <p className="text-sm text-muted-foreground">No files shared yet.</p>
          ) : (
            files.map((file) => (
              <a
                key={file.id}
                href={buildFileUrl(file.publicPath)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col rounded-md border p-3 hover:bg-muted/50"
              >
                <span className="font-medium">{file.title}</span>
                <span className="text-xs text-muted-foreground">
                  {(file.fileSize / 1024 / 1024).toFixed(2)} MB • {file.fileType}
                </span>
              </a>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default StudentTimetable


