import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { papersAPI } from '../../services/api'
import { useSelector } from 'react-redux'
import { formatDate } from '../../utils/formatters'
import { FileText, Download, Search, Filter } from 'lucide-react'

const StudentPapers = () => {
  const [papers, setPapers] = useState([])
  const [filteredPapers, setFilteredPapers] = useState([])
  const [selectedSubject, setSelectedSubject] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(true)

  const { role } = useSelector(state => state.auth)

  useEffect(() => {
    const fetchPapers = async () => {
      // If API is known to be unavailable, skip network call
      const apiUnavailable = localStorage.getItem('papersApiUnavailable') === 'true'
      if (apiUnavailable) {
        const teacherLocalOnly = JSON.parse(localStorage.getItem('teacherPapers') || '[]')
        setPapers(teacherLocalOnly)
        setFilteredPapers(teacherLocalOnly)
        setLoading(false)
        return
      }
      try {
        const response = await papersAPI.getAll()
        const apiPapers = Array.isArray(response?.data) ? response.data : (Array.isArray(response?.data?.data) ? response.data.data : [])
        const teacherLocal = JSON.parse(localStorage.getItem('teacherPapers') || '[]')
        const merged = [...apiPapers, ...teacherLocal]
        setPapers(merged)
        setFilteredPapers(merged)
      } catch (error) {
        // Mark API as unavailable to avoid repeated 404 calls/logs
        if (error?.response?.status === 404) {
          localStorage.setItem('papersApiUnavailable', 'true')
        }
        const teacherLocal = JSON.parse(localStorage.getItem('teacherPapers') || '[]')
        setPapers(teacherLocal)
        setFilteredPapers(teacherLocal)
      } finally {
        setLoading(false)
      }
    }

    fetchPapers()
  }, [])

  useEffect(() => {
    let filtered = [...papers]

    // Filter by subject
    if (selectedSubject !== 'all') {
      filtered = filtered.filter(paper => paper.subject === selectedSubject)
    }

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(paper =>
        paper.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        paper.subject.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    setFilteredPapers(filtered)
  }, [papers, selectedSubject, searchTerm])

  const subjects = [...new Set(papers.map(paper => paper.subject))]

  const handleDownload = (paper) => {
    // In a real app, this would trigger an actual download
    alert(`Downloading: ${paper.title}`)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading papers...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Question Papers</h1>
        <p className="text-gray-600">Access previous year papers and study materials</p>
        {role === 'teacher' && (
          <p className="text-sm text-blue-600 mt-1">Tip: Use Teacher &gt; Upload Papers to add new papers</p>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Papers</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{papers.length}</div>
            <p className="text-xs text-muted-foreground">Available for download</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Subjects</CardTitle>
            <Filter className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{subjects.length}</div>
            <p className="text-xs text-muted-foreground">Different subjects</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Recent Papers</CardTitle>
            <Download className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {papers.filter(p => {
                const uploadDate = new Date(p.uploadDate)
                const thirtyDaysAgo = new Date()
                thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
                return uploadDate > thirtyDaysAgo
              }).length}
            </div>
            <p className="text-xs text-muted-foreground">Last 30 days</p>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filter */}
      <Card>
        <CardHeader>
          <CardTitle>Search & Filter</CardTitle>
          <CardDescription>Find specific papers quickly</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <input
                  type="text"
                  placeholder="Search papers..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
            <div className="sm:w-48">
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
        </CardContent>
      </Card>

      {/* Papers List */}
      <Card>
        <CardHeader>
          <CardTitle>Available Papers</CardTitle>
          <CardDescription>Click to download question papers</CardDescription>
        </CardHeader>
        <CardContent>
          {filteredPapers.length > 0 ? (
            <div className="space-y-4">
              {filteredPapers
                .sort((a, b) => new Date(b.uploadDate) - new Date(a.uploadDate))
                .map(paper => (
                  <div key={paper.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                    <div className="flex items-center space-x-4">
                      <div className="p-2 bg-blue-100 rounded-lg">
                        <FileText className="w-6 h-6 text-blue-600" />
                      </div>
                      <div>
                        <h3 className="font-medium text-gray-900">{paper.title}</h3>
                        <div className="flex items-center space-x-4 text-sm text-gray-600">
                          <span>{paper.subject}</span>
                          <span>•</span>
                          <span>{paper.class}</span>
                          <span>•</span>
                          <span>Uploaded: {formatDate(paper.uploadDate)}</span>
                        </div>
                      </div>
                    </div>
                    <Button
                      onClick={() => handleDownload(paper)}
                      variant="outline"
                      size="sm"
                      className="flex items-center space-x-2"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download</span>
                    </Button>
                  </div>
                ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 text-lg mb-2">No papers found</p>
              <p className="text-gray-400">Try adjusting your search or filter criteria</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Study Tips */}
      <Card className="bg-blue-50 border-blue-200">
        <CardHeader>
          <CardTitle className="text-blue-800">Study Tips</CardTitle>
          <CardDescription className="text-blue-700">
            Make the most of these question papers
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-blue-800">
            <li className="flex items-start space-x-2">
              <span className="text-blue-600 mt-1">•</span>
              <span>Practice papers under timed conditions to improve speed</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-blue-600 mt-1">•</span>
              <span>Analyze question patterns to understand exam format</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-blue-600 mt-1">•</span>
              <span>Focus on frequently asked topics and question types</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-blue-600 mt-1">•</span>
              <span>Review your answers and identify areas for improvement</span>
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}

export default StudentPapers
