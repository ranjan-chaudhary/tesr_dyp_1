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

const TeacherTimetable = () => {
  const [manuals, setManuals] = useState([])
  const [files, setFiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const fetchTimetable = async () => {
      try {
        setLoading(true)
        const response = await timetableAPI.getTeacherTimetable()
        setManuals(response?.data?.data?.manuals || [])
        setFiles(response?.data?.data?.files || [])
      } catch (err) {
        console.error('Unable to load timetable', err)
        setError('Unable to fetch timetable right now')
      } finally {
        setLoading(false)
      }
    }

    fetchTimetable()
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">My Timetable</h1>
        <p className="text-muted-foreground">Your assigned periods and shared timetable files.</p>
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

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Manual Timetables</CardTitle>
            <CardDescription>Only the periods assigned to you are shown here.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {manuals.length === 0 && !loading ? (
              <p className="text-sm text-muted-foreground">No manual timetable entries found.</p>
            ) : (
              manuals.map((manual) => (
                <div key={manual.id} className="rounded-md border p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <div>
                      <p className="font-semibold">
                        {manual.class?.name} {manual.section?.name ? `• Section ${manual.section.name}` : ''}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Academic year: {manual.academicYear || 'Not specified'}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-3">
                    {manual.entries?.map((entry) => (
                      <div key={entry.id} className="rounded-md border border-dashed p-2 text-sm">
                        <p className="font-medium">
                          {entry.dayOfWeek} • {entry.startTime} - {entry.endTime}
                        </p>
                        <p>{entry.subjectName || 'Subject TBD'}</p>
                        <p className="text-xs text-muted-foreground">
                          Room: {entry.room || '—'} {entry.notes ? `• ${entry.notes}` : ''}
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
            <CardTitle>Shared Timetable Files</CardTitle>
            <CardDescription>Download the latest official copies shared by admin.</CardDescription>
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
                    {file.class?.name} {file.section?.name ? `• Section ${file.section.name}` : ''} •{' '}
                    {(file.fileSize / 1024 / 1024).toFixed(2)} MB
                  </span>
                </a>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default TeacherTimetable


