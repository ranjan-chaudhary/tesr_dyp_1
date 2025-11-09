import React, { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { examsAPI, examQuestionsAPI } from '../../services/api'
import { formatDate } from '../../utils/formatters'
import socketService from '../../services/socket.service'
import { 
  Clock, 
  AlertTriangle, 
  CheckCircle,
  FileText,
  User,
  ArrowLeft,
  ArrowRight,
  Send,
  Flag,
  Timer,
  Camera
} from 'lucide-react'

const StudentExamTaking = () => {
  const { examId } = useParams()
  const navigate = useNavigate()
  const { user } = useSelector(state => state.auth)
  
  const [exam, setExam] = useState(null)
  const [examQuestions, setExamQuestions] = useState([])
  const [extractedQuestions, setExtractedQuestions] = useState([])
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [flaggedQuestions, setFlaggedQuestions] = useState(new Set())
  const [loading, setLoading] = useState(true)
  const [timeRemaining, setTimeRemaining] = useState(null)
  const [examStarted, setExamStarted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [cameraStream, setCameraStream] = useState(null)
  const videoRef = useRef(null)

  useEffect(() => {
    fetchExamData()
    
    // Cleanup on unmount
    return () => {
      socketService.leaveExam(examId)
    }
  }, [examId])

  useEffect(() => {
    if (timeRemaining !== null && timeRemaining > 0 && examStarted) {
      const timer = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            handleSubmitExam()
            return 0
          }
          return prev - 1
        })
      }, 1000)

      return () => clearInterval(timer)
    }
  }, [timeRemaining, examStarted])

  useEffect(() => {
    // Initialize camera if exam requires it and exam has started
    if (examStarted && exam?.cameraEnabled) {
      initializeCamera()
    }
    
    // Cleanup camera stream on unmount
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop())
      }
    }
  }, [examStarted, exam?.cameraEnabled])

  const fetchExamData = async () => {
    try {
      setLoading(true)
      console.log('[EXAM TAKING] 🔍 Fetching exam data for examId:', examId)
      
      // Fetch exam details
      const examResponse = await examsAPI.getById(examId)
      setExam(examResponse.data)
      console.log('[EXAM TAKING] 📚 Exam details loaded:', examResponse.data)
      
      // Fetch exam question files
      const questionsResponse = await examQuestionsAPI.getAll({ examId })
      setExamQuestions(questionsResponse.data)
      console.log('[EXAM TAKING] 📄 Question files found:', questionsResponse.data.length)
      
      // **CRITICAL FIX: Always try to fetch extracted questions**
      // Don't depend on question files being present - questions might be auto-generated
      try {
        console.log('[EXAM TAKING] 🔍 Attempting to fetch extracted questions for exam:', examId)
        const extractedResponse = await examQuestionsAPI.getExtractedQuestions(examId)
        console.log('[EXAM TAKING] 📋 Extracted questions response:', extractedResponse.data)
        console.log('[EXAM TAKING] 🔢 Number of extracted questions:', extractedResponse.data?.length || 0)
        
        if (extractedResponse.data && extractedResponse.data.length > 0) {
          setExtractedQuestions(extractedResponse.data)
          console.log('[EXAM TAKING] ✅ Successfully loaded', extractedResponse.data.length, 'questions')
        } else {
          console.log('[EXAM TAKING] ⚠️ No extracted questions found for exam:', examId)
          
          // **FALLBACK: If no questions found, try to trigger generation**
          if (questionsResponse.data.length > 0) {
            console.log('[EXAM TAKING] 🔄 Question files exist but no extracted questions. This suggests a generation issue.')
            console.log('[EXAM TAKING] 📁 Available question files:', questionsResponse.data.map(q => ({ id: q.id, title: q.title, subject: q.subject })))
          } else {
            console.log('[EXAM TAKING] 📝 No question files uploaded yet for this exam')
          }
          
          setExtractedQuestions([])
        }
      } catch (extractError) {
        console.error('[EXAM TAKING] 💥 Error fetching extracted questions:', extractError)
        setExtractedQuestions([])
      }
      
      // Set exam duration (default 120 minutes if not specified)
      const duration = examResponse.data.duration || 120
      setTimeRemaining(duration * 60) // Convert to seconds
      console.log('[EXAM TAKING] ⏱️ Exam duration set to:', duration, 'minutes')
      
    } catch (error) {
      console.error('[EXAM TAKING] 💥 Error fetching exam data:', error)
      alert('Failed to load exam data')
      navigate('/student/exams')
    } finally {
      setLoading(false)
    }
  }

  const startExam = () => {
    setExamStarted(true)
    // Join exam room for real-time updates
    socketService.joinExam(examId)
  }

  const initializeCamera = async () => {
    if (!exam?.cameraEnabled) return
    
    try {
      console.log('[EXAM TAKING] 🔍 Initializing camera for exam:', examId)
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: true, 
        audio: false 
      })
      setCameraStream(stream)
      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }
      console.log('[EXAM TAKING] ✅ Camera initialized successfully')
    } catch (error) {
      console.error('[EXAM TAKING] 💥 Error accessing camera:', error)
      alert('Camera access is required for this exam. Please allow camera access and refresh the page.')
    }
  }

  const handleAnswerChange = (questionId, answer) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }))
    
    // Send real-time progress update
    socketService.updateExamProgress(examId, currentQuestionIndex, {
      ...answers,
      [questionId]: answer
    })
  }

  const toggleFlag = (questionId) => {
    setFlaggedQuestions(prev => {
      const newFlags = new Set(prev)
      if (newFlags.has(questionId)) {
        newFlags.delete(questionId)
      } else {
        newFlags.add(questionId)
      }
      return newFlags
    })
  }

  const navigateToQuestion = (index) => {
    setCurrentQuestionIndex(index)
  }

  const nextQuestion = () => {
    if (currentQuestionIndex < extractedQuestions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1)
    }
  }

  const previousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1)
    }
  }

  const handleSubmitExam = async () => {
    if (submitting) return
    
    const confirmSubmit = window.confirm(
      'Are you sure you want to submit your exam? This action cannot be undone.'
    )
    
    if (!confirmSubmit) return
    
    try {
      setSubmitting(true)
      
      // Submit exam answers
      await examQuestionsAPI.submitExamAnswers({
        examId: parseInt(examId),
        studentId: user.id,
        answers,
        submittedAt: new Date().toISOString(),
        timeUsed: exam?.duration ? (exam.duration * 60 - timeRemaining) : 0
      })
      
      alert('Exam submitted successfully!')
      navigate('/student/exams')
      
    } catch (error) {
      console.error('Error submitting exam:', error)
      alert('Failed to submit exam. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`
  }

  const getTimeColor = () => {
    if (timeRemaining <= 300) return 'text-red-600' // Last 5 minutes
    if (timeRemaining <= 900) return 'text-orange-600' // Last 15 minutes
    return 'text-green-600'
  }

  const currentQuestion = extractedQuestions[currentQuestionIndex]
  const answeredCount = Object.keys(answers).length
  const progressPercentage = extractedQuestions.length > 0 ? (answeredCount / extractedQuestions.length) * 100 : 0

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading exam...</div>
      </div>
    )
  }

  if (!exam) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-4" />
        <p className="text-gray-500 text-lg mb-4">Exam not found</p>
        <Button onClick={() => navigate('/student/exams')} variant="outline">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Exams
        </Button>
      </div>
    )
  }

  if (!examStarted) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <FileText className="w-6 h-6" />
              <span>{exam.name || exam.title}</span>
            </CardTitle>
            <CardDescription>
              Exam Instructions and Information
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-gray-900">Exam Details</h3>
                  <div className="mt-2 space-y-2 text-sm">
                    <p><span className="font-medium">Subject:</span> {exam.subject}</p>
                    <p><span className="font-medium">Date:</span> {formatDate(exam.date)}</p>
                    <p><span className="font-medium">Duration:</span> {exam.duration || 120} minutes</p>
                    <p><span className="font-medium">Total Questions:</span> {extractedQuestions.length}</p>
                  </div>
                </div>
              </div>
              
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-gray-900">Instructions</h3>
                  <ul className="mt-2 space-y-1 text-sm text-gray-600">
                    <li>• Read all questions carefully before answering</li>
                    <li>• You can navigate between questions freely</li>
                    <li>• Flag questions for review if needed</li>
                    <li>• Submit before time expires to avoid auto-submission</li>
                    <li>• Ensure stable internet connection throughout</li>
                  </ul>
                </div>
              </div>
            </div>
            
            {extractedQuestions.length === 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <div className="flex items-center space-x-2">
                  <AlertTriangle className="w-5 h-5 text-yellow-600" />
                  <span className="font-medium text-yellow-800">No Questions Available</span>
                </div>
                <p className="mt-1 text-yellow-700">
                  No questions have been extracted from the uploaded files yet. Please contact your teacher.
                </p>
              </div>
            )}
            
            {exam?.cameraEnabled && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center space-x-2">
                  <Camera className="w-5 h-5 text-blue-600" />
                  <span className="font-medium text-blue-800">Camera Monitoring Required</span>
                </div>
                <p className="mt-1 text-blue-700">
                  This exam requires camera monitoring. Your camera will be activated when you start the exam.
                </p>
              </div>
            )}
            
            <div className="flex justify-between items-center pt-4 border-t">
              <Button
                variant="outline"
                onClick={() => navigate('/student/exams')}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Exams
              </Button>
              
              <Button
                onClick={startExam}
                disabled={extractedQuestions.length === 0}
                className="bg-green-600 hover:bg-green-700"
              >
                Start Exam
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header with Timer */}
      <Card className="border-2 border-blue-200">
        <CardContent className="p-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-4">
              <h1 className="text-xl font-bold">{exam.name || exam.title}</h1>
              <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                {exam.subject}
              </span>
            </div>
            
            <div className="flex items-center space-x-6">
              <div className="text-center">
                <div className="text-sm text-gray-600">Progress</div>
                <div className="font-semibold">
                  {answeredCount}/{extractedQuestions.length}
                </div>
              </div>
              
              <div className="text-center">
                <div className="text-sm text-gray-600">Time Remaining</div>
                <div className={`font-bold text-lg ${getTimeColor()}`}>
                  <Timer className="w-4 h-4 inline mr-1" />
                  {formatTime(timeRemaining)}
                </div>
              </div>
              
              <Button
                onClick={handleSubmitExam}
                disabled={submitting}
                className="bg-green-600 hover:bg-green-700"
              >
                <Send className="w-4 h-4 mr-2" />
                Submit Exam
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar with Camera Feed and Question Navigator */}
        <div className="space-y-6">
          {/* Camera Feed */}
          {exam?.cameraEnabled && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Camera Monitor</CardTitle>
                <CardDescription>Active monitoring</CardDescription>
              </CardHeader>
              <CardContent>
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  className="w-full rounded-lg"
                />
              </CardContent>
            </Card>
          )}
          
          {/* Question Navigator */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Questions</CardTitle>
              <CardDescription>
                Navigate through questions
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-5 lg:grid-cols-3 gap-2">
                {extractedQuestions.map((q, index) => (
                  <button
                    key={q.id}
                    onClick={() => navigateToQuestion(index)}
                    className={`p-2 text-sm rounded border ${
                      index === currentQuestionIndex
                        ? 'bg-blue-600 text-white border-blue-600'
                        : answers[q.id]
                        ? 'bg-green-100 text-green-800 border-green-300'
                        : 'bg-gray-50 text-gray-700 border-gray-300 hover:bg-gray-100'
                    } ${flaggedQuestions.has(q.id) ? 'ring-2 ring-orange-400' : ''}`}
                  >
                    {index + 1}
                    {flaggedQuestions.has(q.id) && (
                      <Flag className="w-3 h-3 ml-1 inline" />
                    )}
                  </button>
                ))}
              </div>
              
              <div className="mt-4 space-y-2 text-sm">
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 bg-green-100 border border-green-300 rounded"></div>
                  <span>Answered</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 bg-gray-50 border border-gray-300 rounded"></div>
                  <span>Not Answered</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 bg-gray-50 border border-gray-300 rounded ring-2 ring-orange-400"></div>
                  <span>Flagged</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Question Content */}
        <Card className="lg:col-span-3">
          <CardHeader>
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="text-lg">
                  Question {currentQuestionIndex + 1} of {extractedQuestions.length}
                </CardTitle>
                <CardDescription>
                  {currentQuestion?.type || 'Multiple Choice'}
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => toggleFlag(currentQuestion?.id)}
                className={flaggedQuestions.has(currentQuestion?.id) ? 'bg-orange-50 border-orange-300' : ''}
              >
                <Flag className="w-4 h-4" />
                {flaggedQuestions.has(currentQuestion?.id) ? 'Unflag' : 'Flag'}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {currentQuestion && (
              <div className="space-y-6">
                <div className="prose max-w-none">
                  <h3 className="text-lg font-medium mb-4">
                    {currentQuestion.question}
                  </h3>
                  
                  {currentQuestion.image && (
                    <img
                      src={currentQuestion.image}
                      alt="Question image"
                      className="max-w-full h-auto rounded-lg border"
                    />
                  )}
                </div>

                <div className="space-y-3">
                  {currentQuestion.type === 'multiple_choice' && (
                    <div className="space-y-2">
                      {currentQuestion.options?.map((option, index) => (
                        <label
                          key={index}
                          className="flex items-center space-x-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50"
                        >
                          <input
                            type="radio"
                            name={`question-${currentQuestion.id}`}
                            value={option}
                            checked={answers[currentQuestion.id] === option}
                            onChange={(e) => handleAnswerChange(currentQuestion.id, e.target.value)}
                            className="text-blue-600"
                          />
                          <span>{option}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  {currentQuestion.type === 'true_false' && (
                    <div className="space-y-2">
                      {['True', 'False'].map((option) => (
                        <label
                          key={option}
                          className="flex items-center space-x-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50"
                        >
                          <input
                            type="radio"
                            name={`question-${currentQuestion.id}`}
                            value={option}
                            checked={answers[currentQuestion.id] === option}
                            onChange={(e) => handleAnswerChange(currentQuestion.id, e.target.value)}
                            className="text-blue-600"
                          />
                          <span>{option}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  {currentQuestion.type === 'short_answer' && (
                    <div>
                      <textarea
                        value={answers[currentQuestion.id] || ''}
                        onChange={(e) => handleAnswerChange(currentQuestion.id, e.target.value)}
                        placeholder="Enter your answer here..."
                        className="w-full p-3 border rounded-lg resize-none h-32"
                      />
                    </div>
                  )}

                  {currentQuestion.type === 'essay' && (
                    <div>
                      <textarea
                        value={answers[currentQuestion.id] || ''}
                        onChange={(e) => handleAnswerChange(currentQuestion.id, e.target.value)}
                        placeholder="Write your essay here..."
                        className="w-full p-3 border rounded-lg resize-none h-48"
                      />
                    </div>
                  )}
                </div>

                <div className="flex justify-between items-center pt-4 border-t">
                  <Button
                    variant="outline"
                    onClick={previousQuestion}
                    disabled={currentQuestionIndex === 0}
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Previous
                  </Button>

                  <div className="text-sm text-gray-600">
                    Question {currentQuestionIndex + 1} of {extractedQuestions.length}
                  </div>

                  <Button
                    onClick={nextQuestion}
                    disabled={currentQuestionIndex === extractedQuestions.length - 1}
                  >
                    Next
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default StudentExamTaking
