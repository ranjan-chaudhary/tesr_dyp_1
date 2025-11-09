import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Legend, Tooltip, ResponsiveContainer } from 'recharts'
import { marksAPI } from '../../services/api'
import { formatDate, calculateGrade } from '../../utils/formatters'
import { BarChart3, TrendingUp, Award, BookOpen } from 'lucide-react'

const StudentMarks = () => {
  const { user } = useSelector(state => state.auth)
  const [marks, setMarks] = useState([])
  const [filteredMarks, setFilteredMarks] = useState([])
  const [selectedSubject, setSelectedSubject] = useState('all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchMarks = async () => {
      try {
        const response = await marksAPI.getByStudent(user.id)
        setMarks(response.data)
        setFilteredMarks(response.data)
      } catch (error) {
        console.error('Error fetching marks:', error)
      } finally {
        setLoading(false)
      }
    }

    if (user?.id) {
      fetchMarks()
    }
  }, [user])

  useEffect(() => {
    if (selectedSubject === 'all') {
      setFilteredMarks(marks)
    } else {
      setFilteredMarks(marks.filter(mark => mark.examType === selectedSubject))
    }
  }, [marks, selectedSubject])

  const subjects = [...new Set(marks.map(mark => mark.examType).filter(Boolean))]
  
  // Calculate statistics
  const totalMarks = filteredMarks.reduce((sum, mark) => sum + mark.marksObtained, 0)
  const totalPossible = filteredMarks.reduce((sum, mark) => sum + mark.totalMarks, 0)
  const averagePercentage = totalPossible > 0 ? (totalMarks / totalPossible) * 100 : 0
  const overallGrade = calculateGrade(averagePercentage)

  // Subject-wise performance
  const subjectPerformance = subjects.map(subject => {
    const subjectMarks = marks.filter(mark => mark.examType === subject)
    const subjectTotal = subjectMarks.reduce((sum, mark) => sum + mark.marksObtained, 0)
    const subjectPossible = subjectMarks.reduce((sum, mark) => sum + mark.totalMarks, 0)
    const percentage = subjectPossible > 0 ? (subjectTotal / subjectPossible) * 100 : 0
    
    return {
      subject,
      percentage: percentage.toFixed(1),
      grade: calculateGrade(percentage),
      exams: subjectMarks.length
    }
  })

  // Prepare radar chart data (subject-wise percentage)
  const chartData = subjectPerformance.map(item => ({
    subject: item.subject,
    percentage: Number(item.percentage),
  }))

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading marks...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Marks & Results</h1>
        <p className="text-gray-600">Track your academic performance</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overall Average</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{averagePercentage.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">
              Grade: {overallGrade}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Marks</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalMarks}</div>
            <p className="text-xs text-muted-foreground">
              Out of {totalPossible}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Subjects</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{subjects.length}</div>
            <p className="text-xs text-muted-foreground">
              Total subjects
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Exams Taken</CardTitle>
            <Award className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{marks.length}</div>
            <p className="text-xs text-muted-foreground">
              Total exams
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Performance Radar Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Subject Performance Radar</CardTitle>
            <CardDescription>Your percentage across subjects</CardDescription>
          </CardHeader>
          <CardContent>
            {chartData.length >= 3 ? (
              <ResponsiveContainer width="100%" height={320}>
                <RadarChart data={chartData} outerRadius="75%">
                  <PolarGrid stroke="rgba(0,0,0,0.1)" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: '#374151', fontSize: 12 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#6B7280', fontSize: 10 }} />
                  <Tooltip formatter={(val) => [`${val}%`, 'Percentage']} />
                  <Legend />
                  <Radar name="You" dataKey="percentage" stroke="#16a34a" fill="#84cc16" fillOpacity={0.45} />
                </RadarChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-gray-600 py-10">
                <p>Radar chart needs at least 3 subjects to visualize properly.</p>
                <p className="text-sm text-gray-500">Current subjects: {subjects.length}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Subject-wise Summary */}
        <Card>
          <CardHeader>
            <CardTitle>Subject Summary</CardTitle>
            <CardDescription>Performance breakdown by subject</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {subjectPerformance.map(subject => (
                <div key={subject.subject} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium">{subject.subject}</p>
                    <p className="text-sm text-gray-600">{subject.exams} exam(s)</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold">{subject.percentage}%</p>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      subject.grade === 'A+' || subject.grade === 'A' ? 'bg-green-100 text-green-800' :
                      subject.grade === 'B+' || subject.grade === 'B' ? 'bg-blue-100 text-blue-800' :
                      subject.grade === 'C+' || subject.grade === 'C' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {subject.grade}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter */}
      <Card>
        <CardHeader>
          <CardTitle>Filter by Subject</CardTitle>
          <CardDescription>View marks for specific subjects</CardDescription>
        </CardHeader>
        <CardContent>
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="w-full sm:w-auto p-2 border border-gray-300 rounded-md"
          >
            <option value="all">All Subjects</option>
            {subjects.map(subject => (
              <option key={subject} value={subject}>{subject}</option>
            ))}
          </select>
        </CardContent>
      </Card>

      {/* Detailed Marks */}
      <Card>
        <CardHeader>
          <CardTitle>Detailed Marks</CardTitle>
          <CardDescription>Your exam results in detail</CardDescription>
        </CardHeader>
        <CardContent>
          {filteredMarks.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3">Subject</th>
                    <th className="text-left p-3">Exam Type</th>
                    <th className="text-left p-3">Date</th>
                    <th className="text-right p-3">Marks</th>
                    <th className="text-right p-3">Percentage</th>
                    <th className="text-right p-3">Grade</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMarks
                    .sort((a, b) => new Date(b.date) - new Date(a.date))
                    .map(mark => {
                      const percentage = (mark.marksObtained / mark.totalMarks) * 100
                      const grade = calculateGrade(percentage)
                      
                      return (
                        <tr key={mark.id} className="border-b hover:bg-gray-50">
                          <td className="p-3 font-medium">{mark.subject}</td>
                          <td className="p-3">{mark.examType}</td>
                          <td className="p-3">{formatDate(mark.date)}</td>
                          <td className="p-3 text-right">
                            {mark.marksObtained}/{mark.totalMarks}
                          </td>
                          <td className="p-3 text-right font-medium">
                            {percentage.toFixed(1)}%
                          </td>
                          <td className="p-3 text-right">
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              grade === 'A+' || grade === 'A' ? 'bg-green-100 text-green-800' :
                              grade === 'B+' || grade === 'B' ? 'bg-blue-100 text-blue-800' :
                              grade === 'C+' || grade === 'C' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-red-100 text-red-800'
                            }`}>
                              {grade}
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">No marks found</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default StudentMarks
