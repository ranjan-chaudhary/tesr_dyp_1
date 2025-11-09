import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { FileText, Upload, Trash2 } from 'lucide-react'

const TeacherPapers = () => {
  const { user } = useSelector(state => state.auth)
  const [papers, setPapers] = useState([])
  const [title, setTitle] = useState('')
  const [subject, setSubject] = useState('')
  const [className, setClassName] = useState('')
  const [file, setFile] = useState(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    const teacherLocal = JSON.parse(localStorage.getItem('teacherPapers') || '[]')
    setPapers(teacherLocal)
  }, [])

  const handleUpload = async (e) => {
    e.preventDefault()
    if (!title || !subject || !className || !file) {
      setMessage('Please fill all fields and choose a file')
      return
    }

    const newPaper = {
      id: `tp_${Date.now()}`,
      title,
      subject,
      class: className,
      uploadDate: new Date().toISOString(),
      fileName: file.name,
      teacherId: user?.id || 'unknown'
    }

    const teacherLocal = JSON.parse(localStorage.getItem('teacherPapers') || '[]')
    const updated = [newPaper, ...teacherLocal]
    localStorage.setItem('teacherPapers', JSON.stringify(updated))
    setPapers(updated)
    setMessage('Paper uploaded locally. Students can now view it under Papers.')

    // reset
    setTitle('')
    setSubject('')
    setClassName('')
    setFile(null)
  }

  const handleDelete = (id) => {
    const teacherLocal = JSON.parse(localStorage.getItem('teacherPapers') || '[]')
    const updated = teacherLocal.filter(p => p.id !== id)
    localStorage.setItem('teacherPapers', JSON.stringify(updated))
    setPapers(updated)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Upload Papers</h1>
          <p className="text-gray-600">Share papers with students (local demo)</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>New Paper</CardTitle>
          <CardDescription>Fill details and upload a file</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid grid-cols-1 md:grid-cols-2 gap-4" onSubmit={handleUpload}>
            <div>
              <Label htmlFor="title">Title</Label>
              <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="subject">Subject</Label>
              <Input id="subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="class">Class</Label>
              <Input id="class" value={className} onChange={(e) => setClassName(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="file">File</Label>
              <Input id="file" type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            </div>
            <div className="md:col-span-2 flex justify-end">
              <Button type="submit" className="flex items-center space-x-2">
                <Upload className="w-4 h-4" />
                <span>Upload</span>
              </Button>
            </div>
          </form>
          {message && (
            <div className="mt-3 text-sm text-blue-700 bg-blue-50 border border-blue-200 p-2 rounded">{message}</div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Your Uploaded Papers</CardTitle>
          <CardDescription>Visible to students in Papers</CardDescription>
        </CardHeader>
        <CardContent>
          {papers.length > 0 ? (
            <div className="space-y-3">
              {papers.map(p => (
                <div key={p.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <FileText className="w-5 h-5 text-blue-500" />
                    <div>
                      <p className="font-medium">{p.title}</p>
                      <p className="text-sm text-gray-600">{p.subject} • Class {p.class}</p>
                    </div>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => handleDelete(p.id)} className="text-red-600 hover:text-red-700">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500">No papers uploaded yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default TeacherPapers



