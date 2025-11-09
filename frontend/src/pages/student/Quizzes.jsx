import React, { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useNavigate, useLocation } from 'react-router-dom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { quizAPI } from '../../services/api'
import { 
  Clock, 
  FileText, 
  Camera, 
  Play,
  Calendar,
  User,
  Trophy,
  BookOpen,
  Eye,
  CheckCircle
} from 'lucide-react'

const Quizzes = () => {
  const { user } = useSelector(state => state.auth)
  const navigate = useNavigate()
  const location = useLocation()
  const [quizzes, setQuizzes] = useState([])
  const [completedQuizzes, setCompletedQuizzes] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all') // all, available, completed
  const [showResults, setShowResults] = useState(false)
  const [selectedQuizResult, setSelectedQuizResult] = useState(null)
  const [loadingResults, setLoadingResults] = useState(false)

  useEffect(() => {
    fetchQuizzes()
    
    // Check for tab parameter in URL
    const urlParams = new URLSearchParams(location.search)
    const tabParam = urlParams.get('tab')
    if (tabParam && ['all', 'available', 'completed'].includes(tabParam)) {
      setFilter(tabParam)
    }
  }, [location]) // Refetch when location changes

  // Also refetch when coming back to this page
  useEffect(() => {
    const handleFocus = () => {
      fetchQuizzes()
    }
    window.addEventListener('focus', handleFocus)
    return () => window.removeEventListener('focus', handleFocus)
  }, [])

  const fetchQuizzes = async () => {
    try {
      const response = await quizAPI.getAll(user.id) // Pass student ID
      console.log('Quiz API response:', response)
      
      // The backend returns { success: true, data: quizzes, message: "..." }
      const quizzesData = response.data?.data || response.data || []
      console.log('Quizzes data:', quizzesData)
      
      // Filter quizzes that are published
      const publishedQuizzes = Array.isArray(quizzesData) ? quizzesData.filter(quiz => 
        quiz.status === 'published'
      ) : []
      
      console.log('Published quizzes:', publishedQuizzes)
      setQuizzes(publishedQuizzes)
      
      // Fetch completed quizzes (quizzes with submissions)
      await fetchCompletedQuizzes(publishedQuizzes)
    } catch (error) {
      console.error('Error fetching quizzes:', error)
      setQuizzes([])
    } finally {
      setLoading(false)
    }
  }

  const fetchCompletedQuizzes = async (allQuizzes) => {
    try {
      const completed = []
      
      // For each quiz, check if student has submitted it
      for (const quiz of allQuizzes) {
        try {
          const resultResponse = await quizAPI.getStudentResult(quiz.id)
          if (resultResponse.data?.success && resultResponse.data?.data) {
            completed.push({
              ...quiz,
              completed: true,
              submission: resultResponse.data.data.submission,
              result: resultResponse.data.data
            })
          }
        } catch (error) {
          // If no result found, quiz is not completed
          console.log(`No submission found for quiz ${quiz.id}`)
        }
      }
      
      setCompletedQuizzes(completed)
    } catch (error) {
      console.error('Error fetching completed quizzes:', error)
      setCompletedQuizzes([])
    }
  }

  const startQuiz = (quizId) => {
    navigate(`/student/quiz/${quizId}`)
  }

  const viewQuizResult = async (quizId) => {
    setLoadingResults(true)
    try {
      const response = await quizAPI.getStudentResult(quizId)
      if (response.data?.success) {
        setSelectedQuizResult(response.data.data)
        setShowResults(true)
      }
    } catch (error) {
      console.error('Error fetching quiz result:', error)
      alert('Failed to load quiz results. Please try again.')
    } finally {
      setLoadingResults(false)
    }
  }

  const closeResults = () => {
    setShowResults(false)
    setSelectedQuizResult(null)
  }

  const filteredQuizzes = () => {
    if (filter === 'all') return quizzes
    if (filter === 'available') return quizzes.filter(quiz => !completedQuizzes.find(cq => cq.id === quiz.id))
    if (filter === 'completed') return completedQuizzes
    return quizzes
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading quizzes...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Quizzes</h1>
        <p className="text-gray-600">Take quizzes assigned by your teachers</p>
      </div>

      {/* Filter Tabs */}
      <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg w-fit">
        {[
          { id: 'all', label: 'All Quizzes' },
          { id: 'available', label: 'Available' },
          { id: 'completed', label: 'Completed' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setFilter(tab.id)}
            className={`px-4 py-2 rounded-md transition-colors text-sm font-medium ${
              filter === tab.id
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Quiz Grid */}
      {filteredQuizzes().length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredQuizzes().map(quiz => (
            <Card key={quiz.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">{quiz.title}</CardTitle>
                    <CardDescription className="mt-1">
                      {quiz.class} - {quiz.subject}
                    </CardDescription>
                  </div>
                  <div className="flex flex-col items-end space-y-1">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      quiz.difficulty === 'easy' ? 'bg-green-100 text-green-800' :
                      quiz.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                      quiz.difficulty === 'hard' ? 'bg-red-100 text-red-800' :
                      'bg-blue-100 text-blue-800'
                    }`}>
                      {quiz.difficulty?.charAt(0)?.toUpperCase() + quiz.difficulty?.slice(1)}
                    </span>
                    {quiz.completed && (
                      <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        ✓ Completed
                      </span>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {quiz.description && (
                  <p className="text-sm text-gray-600">{quiz.description}</p>
                )}
                
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center space-x-2">
                    <Clock className="w-4 h-4 text-blue-500" />
                    <span>{quiz.timer} mins</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <FileText className="w-4 h-4 text-green-500" />
                    <span>{quiz.numberOfQuestions} questions</span>
                  </div>
                  {quiz.cameraEnabled && (
                    <div className="flex items-center space-x-2">
                      <Camera className="w-4 h-4 text-yellow-500" />
                      <span>Camera Required</span>
                    </div>
                  )}
                  <div className="flex items-center space-x-2">
                    <User className="w-4 h-4 text-purple-500" />
                    <span>Teacher Quiz</span>
                  </div>
                </div>

                {/* Show score for completed quizzes */}
                {quiz.completed && quiz.submission && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <CheckCircle className="w-5 h-5 text-green-600" />
                        <span className="text-sm font-medium text-green-800">Quiz Completed</span>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-green-800">
                          {quiz.submission.score}/{quiz.submission.totalMarks}
                        </div>
                        <div className="text-xs text-green-600">
                          {Math.round((quiz.submission.score / quiz.submission.totalMarks) * 100)}%
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="border-t pt-4">
                  <div className="flex justify-between items-center">
                    <div className="text-xs text-gray-500">
                      Created: {new Date(quiz.createdAt).toLocaleDateString()}
                    </div>
                    {quiz.completed ? (
                      <Button 
                        onClick={() => viewQuizResult(quiz.id)}
                        disabled={loadingResults}
                        className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700"
                      >
                        <Eye className="w-4 h-4" />
                        <span>{loadingResults ? 'Loading...' : 'View Score'}</span>
                      </Button>
                    ) : (
                      <Button 
                        onClick={() => startQuiz(quiz.id)}
                        className="flex items-center space-x-2"
                      >
                        <Play className="w-4 h-4" />
                        <span>Start Quiz</span>
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="text-center py-12">
            <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No quizzes available</h3>
            <p className="text-gray-600">
              {filter === 'all' 
                ? 'Your teachers haven\'t published any quizzes yet.' 
                : `No ${filter} quizzes found.`
              }
            </p>
          </CardContent>
        </Card>
      )}

      {/* Instructions Card */}
      <Card className="bg-blue-50 border-blue-200">
        <CardHeader>
          <CardTitle className="text-blue-800 flex items-center space-x-2">
            <Trophy className="w-5 h-5" />
            <span>Quiz Instructions</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-blue-800 text-sm">
            <li className="flex items-start space-x-2">
              <span className="text-blue-600 mt-1">•</span>
              <span>Read all questions carefully before answering</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-blue-600 mt-1">•</span>
              <span>Make sure you have a stable internet connection</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-blue-600 mt-1">•</span>
              <span>If camera is required, ensure good lighting and positioning</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-blue-600 mt-1">•</span>
              <span>Submit your quiz before the timer runs out</span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-blue-600 mt-1">•</span>
              <span>You can flag questions for review and navigate between them</span>
            </li>
          </ul>
        </CardContent>
      </Card>

      {/* Quiz Results Modal */}
      {showResults && selectedQuizResult && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Quiz Results</h2>
                <Button
                  onClick={closeResults}
                  variant="outline"
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </Button>
              </div>

              {/* Quiz Info */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <h3 className="text-lg font-semibold text-blue-900 mb-2">
                  {selectedQuizResult.quiz.title}
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <span className="text-blue-700 font-medium">Subject:</span>
                    <p className="text-blue-600">{selectedQuizResult.quiz.subject}</p>
                  </div>
                  <div>
                    <span className="text-blue-700 font-medium">Class:</span>
                    <p className="text-blue-600">{selectedQuizResult.quiz.class}</p>
                  </div>
                  <div>
                    <span className="text-blue-700 font-medium">Teacher:</span>
                    <p className="text-blue-600">{selectedQuizResult.quiz.teacher}</p>
                  </div>
                  <div>
                    <span className="text-blue-700 font-medium">Submitted:</span>
                    <p className="text-blue-600">
                      {new Date(selectedQuizResult.submission.submittedAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>

              {/* Score Summary */}
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-lg font-semibold text-green-900">Your Score</h4>
                    <p className="text-green-700">
                      {selectedQuizResult.submission.score} out of {selectedQuizResult.submission.totalMarks} 
                      ({selectedQuizResult.submission.percentage}%)
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-bold text-green-800">
                      {selectedQuizResult.submission.percentage}%
                    </div>
                    <div className="text-sm text-green-600">
                      {selectedQuizResult.submission.percentage >= 80 ? 'Excellent!' :
                       selectedQuizResult.submission.percentage >= 60 ? 'Good!' :
                       selectedQuizResult.submission.percentage >= 40 ? 'Fair' : 'Needs Improvement'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Detailed Results */}
              <div className="space-y-4">
                <h4 className="text-lg font-semibold text-gray-900">Question-by-Question Review</h4>
                {selectedQuizResult.detailedResults.map((result, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-start justify-between mb-3">
                      <h5 className="font-medium text-gray-900">
                        Question {result.questionNumber}
                      </h5>
                      <div className="flex items-center space-x-2">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          result.isCorrect 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {result.isCorrect ? 'Correct' : 'Incorrect'}
                        </span>
                        <span className="text-sm text-gray-600">
                          {result.earnedMarks}/{result.marks} marks
                        </span>
                      </div>
                    </div>
                    
                    <p className="text-gray-800 mb-3">{result.question}</p>
                    
                    {result.type === 'multipleChoice' && result.options && (
                      <div className="space-y-2 mb-3">
                        <p className="text-sm font-medium text-gray-700">Options:</p>
                        <div className="grid grid-cols-2 gap-2">
                          {result.options.map((option, optIndex) => (
                            <div key={optIndex} className={`p-2 rounded text-sm ${
                              option === result.correctAnswer 
                                ? 'bg-green-100 text-green-800 border border-green-300'
                                : option === result.studentAnswer && !result.isCorrect
                                ? 'bg-red-100 text-red-800 border border-red-300'
                                : 'bg-gray-100 text-gray-700'
                            }`}>
                              {option}
                              {option === result.correctAnswer && ' ✓'}
                              {option === result.studentAnswer && !result.isCorrect && ' ✗'}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="font-medium text-gray-700">Your Answer:</span>
                        <p className={`${
                          result.isCorrect ? 'text-green-800' : 'text-red-800'
                        }`}>
                          {result.studentAnswer || 'Not answered'}
                        </p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Correct Answer:</span>
                        <p className="text-green-800">{result.correctAnswer}</p>
                      </div>
                    </div>
                    
                    {result.explanation && (
                      <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded">
                        <span className="font-medium text-blue-900">Explanation:</span>
                        <p className="text-blue-800 text-sm mt-1">{result.explanation}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex justify-end mt-6">
                <Button
                  onClick={closeResults}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Quizzes