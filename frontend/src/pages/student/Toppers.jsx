import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { toppersAPI } from '../../services/api'
import { Trophy, Medal, Award, Star } from 'lucide-react'

const StudentToppers = () => {
  const [toppers, setToppers] = useState([])
  const [filteredToppers, setFilteredToppers] = useState([])
  const [selectedSubject, setSelectedSubject] = useState('all')
  const [selectedClass, setSelectedClass] = useState('all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchToppers = async () => {
      try {
        const response = await toppersAPI.get()
        setToppers(response.data)
        setFilteredToppers(response.data)
      } catch (error) {
        console.error('Error fetching toppers:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchToppers()
  }, [])

  useEffect(() => {
    let filtered = [...toppers]

    // Filter by subject
    if (selectedSubject !== 'all') {
      filtered = filtered.filter(topper => topper.subject === selectedSubject)
    }

    // Filter by class
    if (selectedClass !== 'all') {
      filtered = filtered.filter(topper => topper.class === selectedClass)
    }

    setFilteredToppers(filtered)
  }, [toppers, selectedSubject, selectedClass])

  const subjects = [...new Set(toppers.map(topper => topper.subject))]
  const classes = [...new Set(toppers.map(topper => topper.class))]

  const getRankIcon = (rank) => {
    switch (rank) {
      case 1:
        return <Trophy className="w-6 h-6 text-yellow-500" />
      case 2:
        return <Medal className="w-6 h-6 text-gray-400" />
      case 3:
        return <Award className="w-6 h-6 text-amber-600" />
      default:
        return <Star className="w-6 h-6 text-blue-500" />
    }
  }

  const getRankColor = (rank) => {
    switch (rank) {
      case 1:
        return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 2:
        return 'bg-gray-100 text-gray-800 border-gray-200'
      case 3:
        return 'bg-amber-100 text-amber-800 border-amber-200'
      default:
        return 'bg-blue-100 text-blue-800 border-blue-200'
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading toppers...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Top Performers</h1>
        <p className="text-gray-600">Celebrate academic excellence and get inspired</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Toppers</CardTitle>
            <Trophy className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{toppers.length}</div>
            <p className="text-xs text-muted-foreground">Across all subjects</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Subjects</CardTitle>
            <Award className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{subjects.length}</div>
            <p className="text-xs text-muted-foreground">With top performers</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Highest Score</CardTitle>
            <Star className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Math.max(...toppers.map(t => t.percentage))}%
            </div>
            <p className="text-xs text-muted-foreground">Best performance</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Score</CardTitle>
            <Medal className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {(toppers.reduce((sum, t) => sum + t.percentage, 0) / toppers.length).toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground">Among toppers</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Filter Toppers</CardTitle>
          <CardDescription>Filter by subject and class</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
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
            <div className="flex-1">
              <label className="block text-sm font-medium mb-2">Class</label>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md"
              >
                <option value="all">All Classes</option>
                {classes.map(cls => (
                  <option key={cls} value={cls}>{cls}</option>
                ))}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Toppers List */}
      <Card>
        <CardHeader>
          <CardTitle>Hall of Fame</CardTitle>
          <CardDescription>Outstanding academic achievements</CardDescription>
        </CardHeader>
        <CardContent>
          {filteredToppers.length > 0 ? (
            <div className="space-y-4">
              {filteredToppers
                .sort((a, b) => a.rank - b.rank)
                .map(topper => (
                  <div key={topper.id} className={`p-6 rounded-lg border-2 ${getRankColor(topper.rank)}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        {getRankIcon(topper.rank)}
                        <div>
                          <h3 className="text-xl font-bold">{topper.studentName}</h3>
                          <p className="text-sm opacity-75">Class {topper.class}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-3xl font-bold">{topper.percentage}%</div>
                        <p className="text-sm opacity-75">
                          {topper.marksObtained}/{topper.totalMarks} marks
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between">
                      <div>
                        <p className="font-medium">{topper.subject}</p>
                        <p className="text-sm opacity-75">{topper.examType}</p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="px-3 py-1 bg-white bg-opacity-50 rounded-full text-sm font-medium">
                          Rank #{topper.rank}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Trophy className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 text-lg mb-2">No toppers found</p>
              <p className="text-gray-400">Try adjusting your filter criteria</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Motivation Section */}
      <Card className="bg-gradient-to-r from-purple-50 to-pink-50 border-purple-200">
        <CardHeader>
          <CardTitle className="text-purple-800">Get Inspired!</CardTitle>
          <CardDescription className="text-purple-700">
            Tips to join the hall of fame
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <h4 className="font-semibold text-purple-800">Study Strategies</h4>
              <ul className="space-y-2 text-purple-700">
                <li className="flex items-start space-x-2">
                  <span className="text-purple-600 mt-1">•</span>
                  <span>Create a consistent study schedule</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-purple-600 mt-1">•</span>
                  <span>Practice previous year papers regularly</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-purple-600 mt-1">•</span>
                  <span>Focus on understanding concepts, not memorizing</span>
                </li>
              </ul>
            </div>
            <div className="space-y-3">
              <h4 className="font-semibold text-purple-800">Success Habits</h4>
              <ul className="space-y-2 text-purple-700">
                <li className="flex items-start space-x-2">
                  <span className="text-purple-600 mt-1">•</span>
                  <span>Set specific, achievable goals</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-purple-600 mt-1">•</span>
                  <span>Seek help when you need it</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-purple-600 mt-1">•</span>
                  <span>Stay motivated and celebrate small wins</span>
                </li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default StudentToppers
