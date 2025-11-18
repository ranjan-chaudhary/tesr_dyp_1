import React, { useState, useEffect, useRef } from 'react'
import { useSelector } from 'react-redux'
import { useParams, useNavigate } from 'react-router-dom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { quizAPI, marksAPI } from '../../services/api'
import { 
  Clock, 
  Camera, 
  Send, 
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Flag,
  Home,
  CheckCircle2
} from 'lucide-react'

const QuizTaking = () => {
  const { quizId } = useParams()
  const navigate = useNavigate()
  const { user } = useSelector(state => state.auth)
  const videoRef = useRef(null)
  
  const [quiz, setQuiz] = useState(null)
  const [questions, setQuestions] = useState([])
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [answers, setAnswers] = useState({})
  const [timeRemaining, setTimeRemaining] = useState(0)
  const [quizStarted, setQuizStarted] = useState(false)
  const [quizCompleted, setQuizCompleted] = useState(false)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [cameraStream, setCameraStream] = useState(null)
  const [flaggedQuestions, setFlaggedQuestions] = useState(new Set())
  const [error, setError] = useState('')
  const [notStarted, setNotStarted] = useState(false)

  useEffect(() => {
    fetchQuiz()
  }, [quizId])

  useEffect(() => {
    if (quizStarted && timeRemaining > 0) {
      const timer = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            handleAutoSubmit()
            return 0
          }
          return prev - 1
        })
      }, 1000)
      return () => clearInterval(timer)
    }
  }, [quizStarted, timeRemaining])

  useEffect(() => {
    return () => {
      // Cleanup camera stream when component unmounts
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop())
      }
    }
  }, [cameraStream])

  const fetchQuiz = async () => {
    try {
      setLoading(true)
      console.log('Fetching quiz details for:', quizId)
      const response = await quizAPI.getById(quizId)
      const quizData = response?.data?.data || response?.data
      console.log('Quiz data:', quizData)
      
      if (!quizData) {
        throw new Error('Quiz not found')
      }

      // Check if quiz is available
      const now = new Date()
      const start = new Date(quizData.startDateTime)
      const end = new Date(quizData.endDateTime)
      
      if (now < start) {
        // Show "not started yet" screen with timing & rules
        setQuiz(quizData)
        setNotStarted(true)
        return
      }
      
      if (now > end) {
        setError('This quiz has already ended. You can no longer take it.')
        return
      }

      setQuiz(quizData)
      setQuestions(quizData.questions || [])
      setTimeRemaining(quizData.timer * 60) // Convert minutes to seconds
      
      // Initialize answers object
      const initialAnswers = {}
      if (quizData.questions) {
        quizData.questions.forEach((_, index) => {
          initialAnswers[index] = ''
        })
      }
      setAnswers(initialAnswers)
    } catch (error) {
      console.error('Error fetching quiz:', error)
      setError(error.response?.data?.message || error.message || 'Failed to load quiz')
    } finally {
      setLoading(false)
    }
  }

  const startQuiz = async () => {
    // Initialize camera if enabled
    if (quiz?.cameraEnabled) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: true, 
          audio: false 
        })
        setCameraStream(stream)
        if (videoRef.current) {
          videoRef.current.srcObject = stream
        }
      } catch (error) {
        console.error('Error accessing camera:', error)
        alert('Camera access is required for this quiz. Please allow camera access and try again.')
        return
      }
    }
    
    setQuizStarted(true)
  }

  const handleAnswerChange = (value) => {
    setAnswers(prev => ({
      ...prev,
      [currentQuestion]: value
    }))
  }

  const handleMultipleChoiceAnswer = (optionIndex) => {
    setAnswers(prev => ({
      ...prev,
      [currentQuestion]: optionIndex
    }))
  }

  const handleTrueFalseAnswer = (value) => {
    setAnswers(prev => ({
      ...prev,
      [currentQuestion]: value
    }))
  }

  const toggleFlag = () => {
    setFlaggedQuestions(prev => {
      const newSet = new Set(prev)
      if (newSet.has(currentQuestion)) {
        newSet.delete(currentQuestion)
      } else {
        newSet.add(currentQuestion)
      }
      return newSet
    })
  }

  const nextQuestion = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(prev => prev + 1)
    }
  }

  const prevQuestion = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(prev => prev - 1)
    }
  }

  const goToQuestion = (index) => {
    setCurrentQuestion(index)
  }

  const handleAutoSubmit = async () => {
    if (quizCompleted) return
    await submitQuiz(true)
  }

  const submitQuiz = async (isAutoSubmit = false) => {
    if (submitting) return
    
    setSubmitting(true)
    try {
      const submissionData = {
        quizId,
        studentId: user.id,
        answers,
        timeSpent: (quiz.timer * 60) - timeRemaining,
        submittedAt: new Date().toISOString(),
        isAutoSubmit
      }
      
      console.log('Submitting quiz data:', submissionData)
      const response = await quizAPI.submit(submissionData)
      console.log('Submission response:', response)
      // Auto-store marks for teacher side (best-effort auto-grading)
      try {
        const autoGrade = () => {
          let obtained = 0
          let total = 0
          ;(quiz?.questions || []).forEach((q, idx) => {
            // Only auto-grade supported types
            if (q?.type === 'multipleChoice') {
              total += 1
              const correct =
                q.correctIndex !== undefined ? q.correctIndex :
                q.correctOption !== undefined ? q.correctOption :
                q.answerIndex !== undefined ? q.answerIndex :
                q.correctAnswer !== undefined ? q.correctAnswer : null
              if (correct !== null && answers[idx] === correct) {
                obtained += 1
              }
            } else if (q?.type === 'trueFalse') {
              total += 1
              const correctTF =
                typeof q.correct === 'boolean' ? q.correct :
                typeof q.correctAnswer === 'boolean' ? q.correctAnswer :
                typeof q.answer === 'boolean' ? q.answer : null
              if (correctTF !== null && answers[idx] === correctTF) {
                obtained += 1
              }
            } else {
              // shortAnswer or others - skip auto-grading
            }
          })
          // If nothing was gradable, fall back to 0/len
          if (total === 0) {
            total = (quiz?.questions || []).length || 0
          }
          return { obtained, total }
        }
        const { obtained, total } = autoGrade()
        // Only create a mark record if we have a total > 0
        if (total > 0) {
          const markPayload = {
            studentId: user.id,
            examId: quizId,                    // reuse quizId as examId reference
            totalMarks: total,
            obtainedMarks: obtained,
            gradedBy: quiz?.createdBy || quiz?.teacherId || undefined,
            subject: quiz?.subject || 'Quiz'
          }
          console.log('[QuizTaking] Storing marks for teacher:', markPayload)
          await marksAPI.create(markPayload)
        }
      } catch (e) {
        console.warn('[QuizTaking] Failed to store marks automatically:', e?.response?.data || e?.message)
        // Continue silently - do not block student flow
      }
      
      setQuizCompleted(true)
      
      // Stop camera
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop())
      }
      
      // Navigate to quizzes page with completed tab active after a delay
      setTimeout(() => {
        navigate('/student/quizzes?tab=completed')
      }, 5000)
    } catch (error) {
      console.error('Error submitting quiz:', error)
      alert('Failed to submit quiz. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
  }

  const getAnsweredCount = () => {
    return Object.values(answers).filter(answer => answer !== '' && answer !== null && answer !== undefined).length
  }

  const getProgressPercentage = () => {
    return ((currentQuestion + 1) / questions.length) * 100
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex items-center space-x-2">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
          <span className="text-lg">Loading quiz...</span>
        </div>
      </div>
    )
  }

  if (error && !notStarted) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="max-w-md w-full">
          <CardContent className="text-center py-12">
            <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Quiz Unavailable</h2>
            <p className="text-gray-600 mb-4">
              {error}
            </p>
            <Button onClick={() => navigate('/student/quizzes')}>
              <Home className="w-4 h-4 mr-2" />
              Back to Quizzes
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (notStarted && quiz) {
    const startLocal = new Date(quiz.startDateTime).toLocaleString()
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="max-w-xl w-full">
          <CardHeader className="text-center">
            <AlertTriangle className="w-12 h-12 text-yellow-500 mx-auto mb-2" />
            <CardTitle className="text-2xl">Quiz Unavailable</CardTitle>
            <CardDescription>This quiz has not started yet.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 bg-blue-50 rounded-lg">
              <p className="font-medium">Scheduled Start Time</p>
              <p className="text-sm text-gray-700">{startLocal}</p>
            </div>
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-medium mb-2">Rules & Regulations</h3>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Join exactly at or after the scheduled time; early access is not allowed.</li>
                <li>• Do not refresh or close the tab during the quiz.</li>
                <li>• Avoid switching tabs or windows; this action may be logged.</li>
                <li>• Ensure a stable internet connection and sufficient device charge.</li>
                {quiz?.cameraEnabled && <li>• Camera monitoring is enabled; keep your camera on throughout.</li>}
                <li>• Once started, the timer will continue and the quiz will auto-submit on timeout.</li>
              </ul>
            </div>
          </CardContent>
          <div className="px-6 pb-6">
            <Button onClick={() => navigate('/student/quizzes')} className="w-full">
              <Home className="w-4 h-4 mr-2" />
              Back to Quizzes
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  if (quizCompleted) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="max-w-md w-full">
          <CardContent className="text-center py-12">
            <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Quiz Submitted!</h2>
            <p className="text-gray-600 mb-4">
              Your answers have been submitted successfully. You answered {getAnsweredCount()} out of {questions.length} questions.
            </p>
            <p className="text-sm text-gray-500 mb-4">
              Redirecting to quizzes page...
            </p>
            <Button onClick={() => navigate('/student/quizzes')} variant="outline">
              Go to Quizzes Now
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!quizStarted) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">{quiz?.title}</CardTitle>
            <CardDescription>{quiz?.description}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center space-x-3 p-4 bg-blue-50 rounded-lg">
                <Clock className="w-6 h-6 text-blue-600" />
                <div>
                  <p className="font-medium">Duration</p>
                  <p className="text-sm text-gray-600">{quiz?.timer} minutes</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-3 p-4 bg-green-50 rounded-lg">
                <AlertTriangle className="w-6 h-6 text-green-600" />
                <div>
                  <p className="font-medium">Questions</p>
                  <p className="text-sm text-gray-600">{questions.length} questions</p>
                </div>
              </div>
              
              {quiz?.cameraEnabled && (
                <div className="flex items-center space-x-3 p-4 bg-yellow-50 rounded-lg col-span-2">
                  <Camera className="w-6 h-6 text-yellow-600" />
                  <div>
                    <p className="font-medium">Camera Monitoring</p>
                    <p className="text-sm text-gray-600">Camera will be enabled during the quiz</p>
                  </div>
                </div>
              )}
            </div>
            
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-medium mb-2">Instructions:</h3>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Read each question carefully before answering</li>
                <li>• You can navigate between questions using the navigation buttons</li>
                <li>• Use the flag feature to mark questions for review</li>
                <li>• The quiz will auto-submit when time runs out</li>
                <li>• You cannot pause or restart the quiz once started</li>
                {quiz?.cameraEnabled && <li>• Keep your camera on throughout the quiz</li>}
              </ul>
            </div>
            
            <Button onClick={startQuiz} className="w-full" size="lg">
              Start Quiz
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const question = questions[currentQuestion]

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Main Quiz Area */}
        <div className="lg:col-span-3 space-y-6">
          {/* Timer and Progress */}
          <Card>
            <CardContent className="p-4">
              <div className="flex justify-between items-center">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <Clock className="w-5 h-5 text-blue-600" />
                    <span className={`font-mono text-lg font-medium ${
                      timeRemaining < 300 ? 'text-red-600' : 'text-blue-600'
                    }`}>
                      {formatTime(timeRemaining)}
                    </span>
                  </div>
                  <div className="text-sm text-gray-600">
                    Question {currentQuestion + 1} of {questions.length}
                  </div>
                  <div className="text-sm text-gray-600">
                    {getAnsweredCount()} answered
                  </div>
                </div>
                <Button
                  onClick={toggleFlag}
                  variant="outline"
                  size="sm"
                  className={flaggedQuestions.has(currentQuestion) ? 'text-orange-600 border-orange-300' : ''}
                >
                  <Flag className="w-4 h-4" />
                  {flaggedQuestions.has(currentQuestion) ? 'Flagged' : 'Flag'}
                </Button>
              </div>
              <div className="mt-3">
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all"
                    style={{ width: `${getProgressPercentage()}%` }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Question */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                Question {currentQuestion + 1}
                {flaggedQuestions.has(currentQuestion) && (
                  <span className="ml-2 text-orange-600 text-sm">(Flagged)</span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-lg leading-relaxed">{question?.question}</p>
              
              {/* Multiple Choice */}
              {question?.type === 'multipleChoice' && (
                <div className="space-y-3">
                  {question.options?.map((option, index) => (
                    <label 
                      key={index}
                      className={`flex items-center space-x-3 p-3 border rounded-lg cursor-pointer transition-colors ${
                        answers[currentQuestion] === index 
                          ? 'bg-blue-50 border-blue-300' 
                          : 'hover:bg-gray-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`question-${currentQuestion}`}
                        checked={answers[currentQuestion] === index}
                        onChange={() => handleMultipleChoiceAnswer(index)}
                        className="text-blue-600 focus:ring-blue-500"
                      />
                      <span className="flex-1">{option}</span>
                    </label>
                  ))}
                </div>
              )}
              
              {/* True/False */}
              {question?.type === 'trueFalse' && (
                <div className="space-y-3">
                  <label className={`flex items-center space-x-3 p-3 border rounded-lg cursor-pointer transition-colors ${
                    answers[currentQuestion] === true 
                      ? 'bg-blue-50 border-blue-300' 
                      : 'hover:bg-gray-50'
                  }`}>
                    <input
                      type="radio"
                      name={`question-${currentQuestion}`}
                      checked={answers[currentQuestion] === true}
                      onChange={() => handleTrueFalseAnswer(true)}
                      className="text-blue-600 focus:ring-blue-500"
                    />
                    <span>True</span>
                  </label>
                  <label className={`flex items-center space-x-3 p-3 border rounded-lg cursor-pointer transition-colors ${
                    answers[currentQuestion] === false 
                      ? 'bg-blue-50 border-blue-300' 
                      : 'hover:bg-gray-50'
                  }`}>
                    <input
                      type="radio"
                      name={`question-${currentQuestion}`}
                      checked={answers[currentQuestion] === false}
                      onChange={() => handleTrueFalseAnswer(false)}
                      className="text-blue-600 focus:ring-blue-500"
                    />
                    <span>False</span>
                  </label>
                </div>
              )}
              
              {/* Short Answer */}
              {question?.type === 'shortAnswer' && (
                <textarea
                  value={answers[currentQuestion] || ''}
                  onChange={(e) => handleAnswerChange(e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg h-32 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Enter your answer here..."
                />
              )}
              
              {/* Navigation */}
              <div className="flex justify-between items-center pt-4 border-t">
                <Button
                  onClick={prevQuestion}
                  disabled={currentQuestion === 0}
                  variant="outline"
                >
                  <ChevronLeft className="w-4 h-4 mr-1" />
                  Previous
                </Button>
                
                <div className="flex space-x-2">
                  <Button
                    onClick={() => submitQuiz(false)}
                    disabled={submitting}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    {submitting ? (
                      <div className="flex items-center space-x-2">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        <span>Submitting...</span>
                      </div>
                    ) : (
                      <div className="flex items-center space-x-2">
                        <Send className="w-4 h-4" />
                        <span>Submit Quiz</span>
                      </div>
                    )}
                  </Button>
                </div>
                
                <Button
                  onClick={nextQuestion}
                  disabled={currentQuestion === questions.length - 1}
                  variant="outline"
                >
                  Next
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Camera Feed */}
          {quiz?.cameraEnabled && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center space-x-2">
                  <Camera className="w-4 h-4" />
                  <span>Camera Monitor</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full rounded-lg bg-black aspect-video"
                />
                <p className="text-xs text-gray-500 mt-2 text-center">
                  Camera is being recorded for integrity purposes
                </p>
              </CardContent>
            </Card>
          )}
          
          {/* Question Navigation */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Questions Navigation</CardTitle>
              <CardDescription>
                {getAnsweredCount()} of {questions.length} answered
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-5 gap-2">
                {questions.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => goToQuestion(index)}
                    className={`w-8 h-8 rounded text-xs font-medium transition-colors ${
                      index === currentQuestion
                        ? 'bg-blue-600 text-white ring-2 ring-blue-300'
                        : answers[index] !== '' && answers[index] !== null && answers[index] !== undefined
                        ? 'bg-green-100 text-green-800 border border-green-300'
                        : flaggedQuestions.has(index)
                        ? 'bg-orange-100 text-orange-800 border border-orange-300'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-300'
                    }`}
                  >
                    {index + 1}
                  </button>
                ))}
              </div>
              <div className="mt-4 space-y-2 text-xs">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-blue-600 rounded"></div>
                  <span>Current</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-green-100 border border-green-300 rounded"></div>
                  <span>Answered</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-orange-100 border border-orange-300 rounded"></div>
                  <span>Flagged</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-gray-100 border border-gray-300 rounded"></div>
                  <span>Unanswered</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button
                onClick={() => submitQuiz(false)}
                disabled={submitting}
                className="w-full bg-green-600 hover:bg-green-700"
                size="sm"
              >
                <Send className="w-4 h-4 mr-2" />
                Submit Quiz
              </Button>
              <Button
                onClick={() => navigate('/student/quizzes')}
                variant="outline"
                className="w-full"
                size="sm"
              >
                <Home className="w-4 h-4 mr-2" />
                Exit Quiz
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

export default QuizTaking