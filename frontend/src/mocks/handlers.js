import { http, HttpResponse, delay } from 'msw'
import studentsData from './data/students.json'
import teachersData from './data/teachers.json'
import attendanceData from './data/attendance.json'
import marksData from './data/marks.json'
import examsData from './data/exams.json'
import papersData from './data/papers.json'
import toppersData from './data/toppers.json'

// In-memory storage for mock data
let students = [...studentsData]
let teachers = [...teachersData]
let attendance = [
  ...attendanceData,
  // Add some sample attendance records for testing edit functionality
  {
    id: 100,
    studentId: 1,
    teacherId: 1,
    date: '2024-01-15',
    status: 'present',
    subject: 'Mathematics',
    class: '10A',
    timestamp: '2024-01-15T09:00:00Z'
  },
  {
    id: 101,
    studentId: 2,
    teacherId: 1,
    date: '2024-01-15',
    status: 'absent',
    subject: 'Mathematics',
    class: '10A',
    timestamp: '2024-01-15T09:00:00Z'
  }
]
let marks = [...marksData]
let exams = [...examsData]
let papers = [...papersData]
let toppers = [...toppersData]
let quizzes = [
  // Add sample quiz for testing
  {
    id: 1,
    title: 'Mathematics Unit Test',
    description: 'Test on algebra and geometry concepts',
    teacherId: 1,
    class: '10A',
    subject: 'Mathematics',
    level: 'Medium',
    timer: 45,
    numberOfQuestions: 15,
    questionTypes: ['multipleChoice', 'trueFalse'],
    cameraEnabled: true,
    status: 'published',
    createdAt: '2024-01-10T10:00:00Z',
    publishedAt: '2024-01-12T08:00:00Z'
  },
  {
    id: 2,
    title: 'Science Quiz - Physics',
    description: 'Basic physics concepts and formulas',
    teacherId: 1,
    class: '10A',
    subject: 'Physics',
    level: 'Easy',
    timer: 30,
    numberOfQuestions: 10,
    questionTypes: ['multipleChoice', 'trueFalse'],
    cameraEnabled: false,
    status: 'published',
    createdAt: '2024-01-08T14:00:00Z',
    publishedAt: '2024-01-09T08:00:00Z'
  },
  {
    id: 3,
    title: 'English Literature Quiz',
    description: 'Questions on Shakespeare and modern poetry',
    teacherId: 2,
    class: '10A',
    subject: 'English',
    level: 'Hard',
    timer: 60,
    numberOfQuestions: 20,
    questionTypes: ['multipleChoice', 'shortAnswer'],
    cameraEnabled: true,
    status: 'published',
    createdAt: '2024-01-05T11:00:00Z',
    publishedAt: '2024-01-06T08:00:00Z'
  }
]
let notes = [
  // Add sample notes
  {
    id: 1,
    teacherId: 1,
    title: 'Algebra Fundamentals',
    subject: 'Mathematics',
    fileName: 'algebra_fundamentals.pdf',
    fileSize: 2048000,
    uploadedAt: '2024-01-08T14:30:00Z'
  }
]

// Exam questions storage
let examQuestions = [
  // Add sample exam questions with various supported formats
  {
    id: 1,
    teacherId: 1,
    examId: 1,
    title: 'Mathematics Unit Test Questions',
    subject: 'Mathematics',
    fileName: 'math_unit_test_questions.pdf',
    fileSize: 1800000,
    uploadedAt: '2024-01-09T10:15:00Z'
  },
  {
    id: 2,
    teacherId: 2,
    examId: 2,
    title: 'Physics Unit Test Questions',
    subject: 'Physics',
    fileName: 'physics_questions.docx',
    fileSize: 950000,
    uploadedAt: '2024-01-10T14:20:00Z'
  },
  {
    id: 3,
    teacherId: 1,
    examId: 3,
    title: 'Mathematics Mid-term Questions',
    subject: 'Mathematics',
    fileName: 'math_midterm_questions.doc',
    fileSize: 1200000,
    uploadedAt: '2024-01-12T09:30:00Z'
  },
  {
    id: 4,
    teacherId: 2,
    examId: 4,
    title: 'Physics Final Exam Questions',
    subject: 'Physics',
    fileName: 'physics_final_questions.pptx',
    fileSize: 2500000,
    uploadedAt: '2024-01-15T11:45:00Z'
  }
]

// Mock extracted questions from PDF files
let extractedQuestions = [
  // Questions for Exam 1 (Mathematics Unit Test)
  {
    id: 1,
    examId: 1,
    question: "What is the value of x in the equation 3x + 7 = 22?",
    type: "multiple_choice",
    options: ["3", "5", "7", "8"],
    correctAnswer: "5",
    points: 2
  },
  {
    id: 2,
    examId: 1,
    question: "The sum of interior angles of a triangle is 180 degrees.",
    type: "true_false",
    correctAnswer: "True",
    points: 1
  },
  {
    id: 3,
    examId: 1,
    question: "Solve the quadratic equation: x² - 5x + 6 = 0",
    type: "short_answer",
    correctAnswer: "x = 2 or x = 3",
    points: 5
  },
  // Questions for Exam 2 (Physics Unit Test)
  {
    id: 4,
    examId: 2,
    question: "What is the formula for calculating the area of a circle?",
    type: "multiple_choice",
    options: ["πr²", "2πr", "πd", "r²"],
    correctAnswer: "πr²",
    points: 2
  },
  {
    id: 5,
    examId: 2,
    question: "The speed of light in vacuum is approximately 3 × 10⁸ m/s.",
    type: "true_false",
    correctAnswer: "True",
    points: 1
  },
  {
    id: 6,
    examId: 2,
    question: "Define velocity and explain how it differs from speed.",
    type: "short_answer",
    correctAnswer: "Velocity is a vector quantity that includes both magnitude and direction, while speed is a scalar quantity with only magnitude.",
    points: 4
  },
  // Questions for Exam 3 (Mathematics Mid-term)
  {
    id: 7,
    examId: 3,
    question: "What are the roots of the equation x² - 4x + 4 = 0?",
    type: "multiple_choice",
    options: ["x = 2 (double root)", "x = 1, x = 4", "x = -2, x = 2", "No real roots"],
    correctAnswer: "x = 2 (double root)",
    points: 3
  },
  {
    id: 8,
    examId: 3,
    question: "Prove that the sum of angles in any triangle equals 180°.",
    type: "essay",
    correctAnswer: "A geometric proof using parallel lines and alternate angles.",
    points: 10
  },
  // Questions for Exam 4 (Physics Final)
  {
    id: 9,
    examId: 4,
    question: "Which of the following is NOT a fundamental force in physics?",
    type: "multiple_choice",
    options: ["Gravitational force", "Electromagnetic force", "Strong nuclear force", "Centrifugal force"],
    correctAnswer: "Centrifugal force",
    points: 2
  },
  {
    id: 10,
    examId: 4,
    question: "Explain Newton's three laws of motion with examples.",
    type: "essay",
    correctAnswer: "Newton's laws explain the relationship between forces and motion with practical examples.",
    points: 15
  }
]

// Mock exam answers storage
let examAnswers = []
let quizSubmissions = [
  // No pre-existing sample data - only real submissions will be shown
  // Submissions will be added when students actually attempt quizzes
]
let completedQuizzes = new Map() // Track completed quizzes by student: Map<studentId, Set<quizId>>

// Initialize with no completed quizzes initially
// Quizzes will be marked as completed only when students actually submit them

// Debug log the loaded data
console.log('[MSW] Students loaded:', students.map(s => ({ id: s.id, name: s.name, rollNumber: s.rollNumber, phone: s.phone })))
console.log('[MSW] Teachers loaded:', teachers.map(t => ({ id: t.id, name: t.name, phone: t.phone })))

// In-memory storage for OTPs and user passwords
let otpStorage = new Map()
let userPasswords = new Map()

// Generate quiz questions based on quiz settings
function generateQuizQuestions(quiz) {
  const questions = []
  const { numberOfQuestions, questionTypes, level, subject } = quiz
  
  // Sample question templates
  const questionTemplates = {
    multipleChoice: [
      {
        text: `What is the fundamental principle of ${subject}?`,
        options: ['Option A', 'Option B', 'Option C', 'Option D'],
        correct: 0
      },
      {
        text: `Which of the following best describes ${subject}?`,
        options: ['Description A', 'Description B', 'Description C', 'Description D'],
        correct: 1
      }
    ],
    trueFalse: [
      {
        text: `${subject} is a fundamental subject in education.`,
        correct: true
      },
      {
        text: `The principles of ${subject} are always constant.`,
        correct: false
      }
    ],
    shortAnswer: [
      {
        text: `Explain the main concepts of ${subject} in your own words.`,
        points: 10
      },
      {
        text: `Describe a practical application of ${subject}.`,
        points: 10
      }
    ]
  }
  
  for (let i = 0; i < numberOfQuestions; i++) {
    const typeIndex = i % questionTypes.length
    const type = questionTypes[typeIndex]
    const templates = questionTemplates[type] || questionTemplates.multipleChoice
    const template = templates[i % templates.length]
    
    questions.push({
      id: i + 1,
      type,
      ...template,
      difficulty: level === 'All' ? ['Easy', 'Medium', 'Hard'][i % 3] : level
    })
  }
  
  return questions
}

// **NEW FUNCTION** - Generate extracted questions for uploaded exam files
function generateExtractedQuestionsForExam(examId, subject, title) {
  try {
    console.log('[MSW] Generating extracted questions for exam:', examId, subject, title)
    
    // Validate inputs
    if (!examId || !subject || !title) {
      throw new Error('Missing required parameters for question generation')
    }
    
    // Remove any existing questions for this exam to avoid duplicates
    for (let i = extractedQuestions.length - 1; i >= 0; i--) {
      if (extractedQuestions[i].examId === examId) {
        extractedQuestions.splice(i, 1)
      }
    }
  
  // Generate subject-specific questions
  const mathQuestions = [
    {
      question: "Solve for x: 2x + 5 = 13",
      type: "multiple_choice",
      options: ["x = 3", "x = 4", "x = 5", "x = 6"],
      correctAnswer: "x = 4",
      points: 2
    },
    {
      question: "Solve for x: 3x - 7 = 8",
      type: "multiple_choice",
      options: ["x = 5", "x = 3", "x = 2", "x = 4"],
      correctAnswer: "x = 5",
      points: 2
    },
    {
      question: "What is the value of √64?",
      type: "multiple_choice",
      options: ["6", "7", "8", "9"],
      correctAnswer: "8",
      points: 2
    },
    {
      question: "The area of a circle with radius 5 is 25π.",
      type: "true_false",
      correctAnswer: "True",
      points: 1
    },
    {
      question: "The square of any negative number is positive.",
      type: "true_false",
      correctAnswer: "True",
      points: 1
    },
    {
      question: "Zero is a natural number.",
      type: "true_false",
      correctAnswer: "False",
      points: 1
    },
    {
      question: "Calculate the derivative of f(x) = x² + 3x - 2",
      type: "short_answer",
      correctAnswer: "f'(x) = 2x + 3",
      points: 5
    },
    {
      question: "Find the integral of 2x dx",
      type: "short_answer",
      correctAnswer: "x² + C",
      points: 5
    },
    {
      question: "Calculate the area of a triangle with base 10 and height 6",
      type: "short_answer",
      correctAnswer: "30 square units",
      points: 4
    },
    {
      question: "Prove that the sum of angles in a triangle is 180°.",
      type: "essay",
      correctAnswer: "A geometric proof using parallel lines and alternate angles.",
      points: 10
    },
    {
      question: "Explain the Pythagorean theorem and provide an example.",
      type: "essay",
      correctAnswer: "In a right triangle, a² + b² = c² where c is the hypotenuse.",
      points: 8
    },
    {
      question: "Describe the properties of quadratic equations.",
      type: "essay",
      correctAnswer: "Quadratic equations have degree 2 and can have 0, 1, or 2 real solutions.",
      points: 12
    }
  ]
  
  const physicsQuestions = [
    {
      question: "What is Newton's second law of motion?",
      type: "multiple_choice",
      options: ["F = ma", "F = mv", "F = mgh", "F = mc²"],
      correctAnswer: "F = ma",
      points: 2
    },
    {
      question: "What is the unit of force in SI system?",
      type: "multiple_choice",
      options: ["Joule", "Newton", "Watt", "Pascal"],
      correctAnswer: "Newton",
      points: 2
    },
    {
      question: "What is the speed of light in vacuum?",
      type: "multiple_choice",
      options: ["3 × 10⁸ m/s", "3 × 10⁶ m/s", "3 × 10⁷ m/s", "3 × 10⁹ m/s"],
      correctAnswer: "3 × 10⁸ m/s",
      points: 2
    },
    {
      question: "Light travels faster in vacuum than in water.",
      type: "true_false",
      correctAnswer: "True",
      points: 1
    },
    {
      question: "Energy can be created or destroyed.",
      type: "true_false",
      correctAnswer: "False",
      points: 1
    },
    {
      question: "Sound travels faster than light.",
      type: "true_false",
      correctAnswer: "False",
      points: 1
    },
    {
      question: "Define kinetic energy and write its formula.",
      type: "short_answer",
      correctAnswer: "Kinetic energy is the energy of motion. KE = ½mv²",
      points: 4
    },
    {
      question: "State Ohm's law and write its formula.",
      type: "short_answer",
      correctAnswer: "Ohm's law states that V = IR, where V is voltage, I is current, and R is resistance.",
      points: 4
    },
    {
      question: "Calculate the momentum of an object with mass 5kg moving at 10m/s.",
      type: "short_answer",
      correctAnswer: "50 kg⋅m/s",
      points: 3
    },
    {
      question: "Explain the photoelectric effect and its significance.",
      type: "essay",
      correctAnswer: "The photoelectric effect demonstrates the particle nature of light and led to quantum theory.",
      points: 15
    },
    {
      question: "Describe Newton's three laws of motion with examples.",
      type: "essay",
      correctAnswer: "First law: inertia; Second law: F=ma; Third law: action-reaction pairs.",
      points: 12
    },
    {
      question: "Explain the concept of electromagnetic waves and their properties.",
      type: "essay",
      correctAnswer: "Electromagnetic waves are oscillating electric and magnetic fields that travel at the speed of light.",
      points: 10
    }
  ]
  
  const chemistryQuestions = [
    {
      question: "What is the chemical symbol for Gold?",
      type: "multiple_choice",
      options: ["Go", "Gd", "Au", "Ag"],
      correctAnswer: "Au",
      points: 2
    },
    {
      question: "How many electrons does a neutral carbon atom have?",
      type: "multiple_choice",
      options: ["4", "6", "8", "12"],
      correctAnswer: "6",
      points: 2
    },
    {
      question: "Water has the chemical formula H₂O.",
      type: "true_false",
      correctAnswer: "True",
      points: 1
    },
    {
      question: "Define an acid and give an example.",
      type: "short_answer",
      correctAnswer: "An acid is a substance that donates protons (H⁺). Example: HCl (hydrochloric acid).",
      points: 4
    },
    {
      question: "Explain the periodic table and its organization.",
      type: "essay",
      correctAnswer: "The periodic table organizes elements by atomic number, showing periodic trends in properties.",
      points: 10
    }
  ]
  
  const biologyQuestions = [
    {
      question: "What is the basic unit of life?",
      type: "multiple_choice",
      options: ["Tissue", "Cell", "Organ", "Organism"],
      correctAnswer: "Cell",
      points: 2
    },
    {
      question: "DNA stands for Deoxyribonucleic Acid.",
      type: "true_false",
      correctAnswer: "True",
      points: 1
    },
    {
      question: "Define photosynthesis and write its equation.",
      type: "short_answer",
      correctAnswer: "Photosynthesis is the process by which plants make food using sunlight. 6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂",
      points: 5
    },
    {
      question: "Explain the theory of evolution and natural selection.",
      type: "essay",
      correctAnswer: "Evolution is the change in species over time through natural selection of favorable traits.",
      points: 12
    }
  ]
  
  const englishQuestions = [
    {
      question: "Which of the following is a noun?",
      type: "multiple_choice",
      options: ["Run", "Quickly", "Beautiful", "Book"],
      correctAnswer: "Book",
      points: 2
    },
    {
      question: "A metaphor is a direct comparison using 'like' or 'as'.",
      type: "true_false",
      correctAnswer: "False",
      points: 1
    },
    {
      question: "Define a simile and provide an example.",
      type: "short_answer",
      correctAnswer: "A simile is a comparison using 'like' or 'as'. Example: 'She runs like the wind'.",
      points: 4
    },
    {
      question: "Analyze the themes in Shakespeare's Romeo and Juliet.",
      type: "essay",
      correctAnswer: "Major themes include love, fate, family conflict, and the consequences of hasty decisions.",
      points: 15
    }
  ]
  
  const historyQuestions = [
    {
      question: "In which year did World War II end?",
      type: "multiple_choice",
      options: ["1944", "1945", "1946", "1947"],
      correctAnswer: "1945",
      points: 2
    },
    {
      question: "The Industrial Revolution began in Britain.",
      type: "true_false",
      correctAnswer: "True",
      points: 1
    },
    {
      question: "Name three causes of the American Civil War.",
      type: "short_answer",
      correctAnswer: "Slavery, states' rights, and economic differences between North and South.",
      points: 6
    },
    {
      question: "Discuss the impact of the Renaissance on European society.",
      type: "essay",
      correctAnswer: "The Renaissance brought cultural revival, scientific advancement, and humanistic thinking to Europe.",
      points: 12
    }
  ]
  
  const defaultQuestions = [
    {
      question: `What are the key concepts in ${subject}?`,
      type: "multiple_choice",
      options: ["Concept A", "Concept B", "Concept C", "All of the above"],
      correctAnswer: "All of the above",
      points: 2
    },
    {
      question: `${subject} is an important subject for students.`,
      type: "true_false",
      correctAnswer: "True",
      points: 1
    },
    {
      question: `Explain a fundamental principle of ${subject}.`,
      type: "short_answer",
      correctAnswer: `A fundamental principle in ${subject} involves understanding core concepts.`,
      points: 5
    },
    {
      question: `Discuss the importance of ${subject} in modern education.`,
      type: "essay",
      correctAnswer: `${subject} plays a crucial role in developing critical thinking and knowledge.`,
      points: 10
    },
    {
      question: `How does ${subject} relate to real-world applications?`,
      type: "essay",
      correctAnswer: `${subject} has many practical applications in daily life and various professions.`,
      points: 8
    }
  ]
  
  // Select appropriate question set based on subject
  let questionPool = defaultQuestions
  const subjectLower = subject.toLowerCase()
  
  if (subjectLower.includes('math')) {
    questionPool = mathQuestions
  } else if (subjectLower.includes('physics')) {
    questionPool = physicsQuestions
  } else if (subjectLower.includes('chemistry')) {
    questionPool = chemistryQuestions
  } else if (subjectLower.includes('biology')) {
    questionPool = biologyQuestions
  } else if (subjectLower.includes('english')) {
    questionPool = englishQuestions
  } else if (subjectLower.includes('history')) {
    questionPool = historyQuestions
  }
  
  console.log('[MSW] Selected question pool for', subject, ':', questionPool.length, 'questions available')
  
  // Generate 8-15 questions for the uploaded exam (more realistic for a full exam)
  const numQuestions = Math.min(8 + Math.floor(Math.random() * 8), questionPool.length) // 8-15 questions, but not more than available
  console.log('[MSW] Will generate', numQuestions, 'questions for exam', examId)
  let maxId = 0
  if (extractedQuestions.length > 0) {
    maxId = Math.max(...extractedQuestions.map(q => q.id))
  }
  
  // Shuffle the question pool to get random selection
  const shuffledPool = [...questionPool].sort(() => Math.random() - 0.5)
  
  // Select questions ensuring variety in types
  const selectedQuestions = shuffledPool.slice(0, numQuestions)
  
  for (let i = 0; i < selectedQuestions.length; i++) {
    const questionTemplate = selectedQuestions[i]
    const newQuestion = {
      id: maxId + i + 1,
      examId: examId,
      ...questionTemplate
    }
    extractedQuestions.push(newQuestion)
  }
  
  console.log('[MSW] Generated', numQuestions, 'questions for exam', examId)
  console.log('[MSW] Question types distribution:')
  const typeCount = {}
  selectedQuestions.forEach(q => {
    typeCount[q.type] = (typeCount[q.type] || 0) + 1
  })
  console.log('[MSW] Question types:', typeCount)
  console.log('[MSW] New extracted questions:', extractedQuestions.filter(q => q.examId === examId))
  
  return numQuestions
  
  } catch (error) {
    console.error('[MSW] Error in generateExtractedQuestionsForExam:', error)
    throw error
  }
}

// Initialize default passwords
students.forEach(student => {
  userPasswords.set(student.rollNumber, 'password123')
  userPasswords.set(student.phone, 'password123')
})
teachers.forEach(teacher => {
  userPasswords.set(teacher.phone, 'password123')
})
userPasswords.set('admin123', 'password123')

export const handlers = [
  // Test endpoint
  http.get('/api/test', () => {
    console.log('[MSW] Test endpoint called!')
    return HttpResponse.json({ message: 'MSW is working!' })
  }),

  // Auth endpoints
  http.post('/api/auth/login', async ({ request }) => {
    console.log('[MSW] Intercepted login request - handler called!')
    await delay(300) // Simulate network delay
    
    const { loginId, password } = await request.json()
    console.log('[MSW] Login attempt with loginId:', loginId, 'password:', password)
    
    // Determine user type and find user
    let role = 'student'
    let user = null
    
    // Check if it's admin
    if (loginId === 'admin123') {
      role = 'admin'
      user = { id: 999, name: 'Admin User', loginId }
    } else {
      // Check students by roll number
      const studentByRoll = students.find(s => s.rollNumber === loginId)
      if (studentByRoll) {
        role = 'student'
        user = { 
          id: studentByRoll.id, 
          name: studentByRoll.name, 
          loginId: studentByRoll.rollNumber,
          class: studentByRoll.class,
          rollNumber: studentByRoll.rollNumber,
          email: studentByRoll.email,
          phone: studentByRoll.phone
        }
      } else {
        // Check students by phone
        const studentByPhone = students.find(s => s.phone === loginId)
        if (studentByPhone) {
          role = 'student'
          user = { 
            id: studentByPhone.id, 
            name: studentByPhone.name, 
            loginId: studentByPhone.phone,
            class: studentByPhone.class,
            rollNumber: studentByPhone.rollNumber,
            email: studentByPhone.email,
            phone: studentByPhone.phone
          }
        } else {
          // Check teachers by phone
          const teacherByPhone = teachers.find(t => t.phone === loginId)
          if (teacherByPhone) {
            role = 'teacher'
            user = { 
              id: teacherByPhone.id, 
              name: teacherByPhone.name, 
              loginId: teacherByPhone.phone,
              subject: teacherByPhone.subject,
              email: teacherByPhone.email,
              phone: teacherByPhone.phone
            }
          }
        }
      }
    }
    
    console.log('[MSW] Determined role:', role, 'user:', user)
    
    // For demo purposes, accept password123 for any valid user
    // Also provide fallback demo logins
    if (!user) {
      // Fallback demo logins
      if (loginId === '2024001' || loginId === 'student') {
        role = 'student'
        user = { 
          id: 1, 
          name: 'Demo Student', 
          loginId,
          class: '10A',
          rollNumber: '2024001',
          email: 'demo.student@example.com',
          phone: '+1234567890'
        }
      } else if (loginId === 'teacher' || loginId === '+1234567896') {
        role = 'teacher'
        user = { 
          id: 1, 
          name: 'Demo Teacher', 
          loginId,
          subject: 'Mathematics',
          email: 'demo.teacher@example.com',
          phone: '+1234567896'
        }
      } else {
        console.log('[MSW] Login failed - user not found')
        return HttpResponse.json(
          { message: 'Invalid roll number/mobile number' },
          { status: 401 }
        )
      }
    }
    
    if (password !== 'password123') {
      console.log('[MSW] Login failed - invalid password')
      return HttpResponse.json(
        { message: 'Invalid password' },
        { status: 401 }
      )
    }
    
    const token = `mock-${Math.random().toString(36).substr(2, 9)}`
    console.log('[MSW] Login successful - token:', token, 'role:', role, 'user:', user)
    
    return HttpResponse.json({
      token,
      role,
      user
    })
  }),

  // Send OTP endpoint
  http.post('/api/auth/send-otp', async ({ request }) => {
    console.log('[MSW] Intercepted send OTP request')
    await delay(500)
    
    const { loginId } = await request.json()
    console.log('[MSW] Sending OTP to:', loginId)
    
    // Check if loginId exists
    let userExists = false
    if (loginId === 'admin123') {
      userExists = true
    } else {
      userExists = students.some(s => s.rollNumber === loginId || s.phone === loginId) ||
                  teachers.some(t => t.phone === loginId)
    }
    
    if (!userExists) {
      return HttpResponse.json(
        { message: 'User not found' },
        { status: 404 }
      )
    }
    
    // Generate and store OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString()
    otpStorage.set(loginId, {
      otp,
      timestamp: Date.now(),
      expires: Date.now() + 5 * 60 * 1000 // 5 minutes
    })
    
    console.log('[MSW] OTP generated for', loginId, ':', otp)
    
    return HttpResponse.json({
      message: 'OTP sent successfully',
      // In real app, don't send OTP in response. This is for demo.
      otp: otp
    })
  }),

  // Reset password endpoint
  http.post('/api/auth/reset-password', async ({ request }) => {
    console.log('[MSW] Intercepted reset password request')
    await delay(500)
    
    const { loginId, otp, newPassword } = await request.json()
    console.log('[MSW] Resetting password for:', loginId)
    
    // Verify OTP
    const otpData = otpStorage.get(loginId)
    if (!otpData) {
      return HttpResponse.json(
        { message: 'OTP not found or expired' },
        { status: 400 }
      )
    }
    
    if (Date.now() > otpData.expires) {
      otpStorage.delete(loginId)
      return HttpResponse.json(
        { message: 'OTP has expired' },
        { status: 400 }
      )
    }
    
    if (otp !== otpData.otp) {
      return HttpResponse.json(
        { message: 'Invalid OTP' },
        { status: 400 }
      )
    }
    
    // Update password
    userPasswords.set(loginId, newPassword)
    otpStorage.delete(loginId)
    
    console.log('[MSW] Password reset successfully for:', loginId)
    
    return HttpResponse.json({
      message: 'Password reset successfully'
    })
  }),

  // Students endpoints
  http.get('/api/students', async ({ request }) => {
    await delay(200)
    return HttpResponse.json(students)
  }),

  http.get('/api/students/:id', async ({ params }) => {
    await delay(200)
    const student = students.find(s => s.id === parseInt(params.id))
    if (!student) {
      return HttpResponse.json({ message: 'Student not found' }, { status: 404 })
    }
    return HttpResponse.json(student)
  }),

  http.post('/api/students', async ({ request }) => {
    await delay(300)
    const newStudent = await request.json()
    const id = Math.max(...students.map(s => s.id)) + 1
    const student = { id, ...newStudent }
    students.push(student)
    return HttpResponse.json(student, { status: 201 })
  }),

  http.put('/api/students/:id', async ({ params, request }) => {
    await delay(300)
    const id = parseInt(params.id)
    const updates = await request.json()
    const index = students.findIndex(s => s.id === id)
    if (index === -1) {
      return HttpResponse.json({ message: 'Student not found' }, { status: 404 })
    }
    students[index] = { ...students[index], ...updates }
    return HttpResponse.json(students[index])
  }),

  http.delete('/api/students/:id', async ({ params }) => {
    await delay(300)
    const id = parseInt(params.id)
    const index = students.findIndex(s => s.id === id)
    if (index === -1) {
      return HttpResponse.json({ message: 'Student not found' }, { status: 404 })
    }
    students.splice(index, 1)
    return HttpResponse.json({ message: 'Student deleted successfully' })
  }),

  // Teachers endpoints
  http.get('/api/teachers', async ({ request }) => {
    await delay(200)
    return HttpResponse.json(teachers)
  }),

  http.get('/api/teachers/:id', async ({ params }) => {
    await delay(200)
    const teacher = teachers.find(t => t.id === parseInt(params.id))
    if (!teacher) {
      return HttpResponse.json({ message: 'Teacher not found' }, { status: 404 })
    }
    return HttpResponse.json(teacher)
  }),

  http.post('/api/teachers', async ({ request }) => {
    await delay(300)
    const newTeacher = await request.json()
    const id = Math.max(...teachers.map(t => t.id)) + 1
    const teacher = { id, ...newTeacher }
    teachers.push(teacher)
    return HttpResponse.json(teacher, { status: 201 })
  }),

  http.delete('/api/teachers/:id', async ({ params }) => {
    await delay(200)
    const teacher = teachers.find(t => t.id === parseInt(params.id))
    if (!teacher) {
      return HttpResponse.json({ message: 'Teacher not found' }, { status: 404 })
    }
    const index = teachers.indexOf(teacher)
    teachers.splice(index, 1)
    return HttpResponse.json({ message: 'Teacher deleted successfully' })
  }),

  // Attendance endpoints
  http.get('/api/attendance', async ({ request }) => {
    await delay(200)
    const url = new URL(request.url)
    const studentId = url.searchParams.get('studentId')
    const teacherId = url.searchParams.get('teacherId')
    const date = url.searchParams.get('date')
    const classParam = url.searchParams.get('class')
    
    let filteredAttendance = [...attendance]
    
    if (studentId) {
      filteredAttendance = filteredAttendance.filter(a => a.studentId === parseInt(studentId))
    }
    if (teacherId) {
      filteredAttendance = filteredAttendance.filter(a => a.teacherId === parseInt(teacherId))
    }
    if (date) {
      filteredAttendance = filteredAttendance.filter(a => a.date === date)
    }
    if (classParam) {
      filteredAttendance = filteredAttendance.filter(a => a.class === classParam)
    }
    
    return HttpResponse.json(filteredAttendance)
  }),

  http.post('/api/attendance', async ({ request }) => {
    await delay(400)
    const attendanceRecord = await request.json()
    console.log('[MSW] Marking attendance:', attendanceRecord)
    
    // Handle single record or array of records
    const records = Array.isArray(attendanceRecord) ? attendanceRecord : [attendanceRecord]
    const newRecords = []
    
    records.forEach(record => {
      const id = Math.max(...attendance.map(a => a.id), 0) + 1 + newRecords.length
      const newRecord = { 
        id, 
        ...record,
        timestamp: new Date().toISOString()
      }
      attendance.push(newRecord)
      newRecords.push(newRecord)
    })
    
    console.log('[MSW] Attendance marked successfully:', newRecords)
    return HttpResponse.json({
      message: 'Attendance marked successfully',
      records: newRecords
    }, { status: 201 })
  }),

  http.put('/api/attendance/:id', async ({ params, request }) => {
    await delay(300)
    const { id } = params
    const updates = await request.json()
    console.log('[MSW] Updating attendance record:', id, updates)
    
    const recordIndex = attendance.findIndex(a => a.id === parseInt(id))
    if (recordIndex === -1) {
      return HttpResponse.json(
        { message: 'Attendance record not found' },
        { status: 404 }
      )
    }
    
    attendance[recordIndex] = { ...attendance[recordIndex], ...updates }
    console.log('[MSW] Attendance updated successfully')
    
    return HttpResponse.json({
      message: 'Attendance updated successfully',
      record: attendance[recordIndex]
    })
  }),

  // Marks endpoints
  http.get('/api/marks/student/:id', async ({ params }) => {
    await delay(200)
    const studentId = parseInt(params.id)
    const studentMarks = marks.filter(m => m.studentId === studentId)
    return HttpResponse.json(studentMarks)
  }),

  http.get('/api/marks', async ({ request }) => {
    await delay(200)
    const url = new URL(request.url)
    const studentId = url.searchParams.get('studentId')
    const subject = url.searchParams.get('subject')
    const classParam = url.searchParams.get('class')
    
    let filteredMarks = [...marks]
    
    if (studentId) {
      filteredMarks = filteredMarks.filter(m => m.studentId === parseInt(studentId))
    }
    if (subject) {
      filteredMarks = filteredMarks.filter(m => m.subject === subject)
    }
    if (classParam) {
      filteredMarks = filteredMarks.filter(m => m.class === classParam)
    }
    
    return HttpResponse.json(filteredMarks)
  }),

  http.post('/api/marks', async ({ request }) => {
    await delay(200)
    const url = new URL(request.url)
    const studentId = url.searchParams.get('studentId')
    const subject = url.searchParams.get('subject')
    const classParam = url.searchParams.get('class')
    
    let filteredMarks = [...marks]
    
    if (studentId) {
      filteredMarks = filteredMarks.filter(m => m.studentId === parseInt(studentId))
    }
    if (subject) {
      filteredMarks = filteredMarks.filter(m => m.subject === subject)
    }
    if (classParam) {
      filteredMarks = filteredMarks.filter(m => m.class === classParam)
    }
    
    return HttpResponse.json(filteredMarks)
  }),

  http.post('/marks/upload', async ({ request }) => {
    await delay(500)
    const marksData = await request.json()
    const newMarks = marksData.map(mark => ({
      id: Math.max(...marks.map(m => m.id)) + Math.random(),
      ...mark
    }))
    marks.push(...newMarks)
    return HttpResponse.json(newMarks, { status: 201 })
  }),

  // Exams endpoints
  http.get('/api/exams', async ({ request }) => {
    await delay(200)
    const url = new URL(request.url)
    const classParam = url.searchParams.get('class')
    const status = url.searchParams.get('status')
    
    console.log('[MSW] *** EXAMS DEBUG ***')
    console.log('[MSW] Request URL:', request.url)
    console.log('[MSW] Class filter:', classParam)
    console.log('[MSW] Status filter:', status)
    console.log('[MSW] All exams:', exams)
    
    let filteredExams = [...exams]
    
    if (classParam) {
      filteredExams = filteredExams.filter(e => e.class === classParam)
      console.log('[MSW] After class filter:', filteredExams)
    }
    if (status) {
      filteredExams = filteredExams.filter(e => e.status === status)
      console.log('[MSW] After status filter:', filteredExams)
    }
    
    console.log('[MSW] Final filtered exams:', filteredExams)
    return HttpResponse.json(filteredExams)
  }),

  http.get('/api/exams/:id', async ({ params }) => {
    await delay(200)
    const id = parseInt(params.id)
    const exam = exams.find(e => e.id === id)
    
    if (!exam) {
      return HttpResponse.json({ message: 'Exam not found' }, { status: 404 })
    }
    
    return HttpResponse.json(exam)
  }),

  http.post('/api/exams', async ({ request }) => {
    await delay(300)
    const newExam = await request.json()
    const id = Math.max(...exams.map(e => e.id)) + 1
    const exam = { id, ...newExam }
    exams.push(exam)
    return HttpResponse.json(exam, { status: 201 })
  }),

  http.put('/api/exams/:id', async ({ params, request }) => {
    await delay(300)
    const id = parseInt(params.id)
    const updates = await request.json()
    const index = exams.findIndex(e => e.id === id)
    if (index === -1) {
      return HttpResponse.json({ message: 'Exam not found' }, { status: 404 })
    }
    exams[index] = { ...exams[index], ...updates }
    return HttpResponse.json(exams[index])
  }),

  http.delete('/api/exams/:id', async ({ params }) => {
    await delay(300)
    const id = parseInt(params.id)
    const index = exams.findIndex(e => e.id === id)
    if (index === -1) {
      return HttpResponse.json({ message: 'Exam not found' }, { status: 404 })
    }
    exams.splice(index, 1)
    return HttpResponse.json({ message: 'Exam deleted successfully' })
  }),

  // Papers endpoints
  http.get('/api/papers', async ({ request }) => {
    await delay(200)
    const url = new URL(request.url)
    const subject = url.searchParams.get('subject')
    const classParam = url.searchParams.get('class')
    
    let filteredPapers = [...papers]
    
    if (subject) {
      filteredPapers = filteredPapers.filter(p => p.subject === subject)
    }
    if (classParam) {
      filteredPapers = filteredPapers.filter(p => p.class === classParam)
    }
    
    return HttpResponse.json(filteredPapers)
  }),

  http.get('/api/papers/:id', async ({ params }) => {
    await delay(200)
    const paper = papers.find(p => p.id === parseInt(params.id))
    if (!paper) {
      return HttpResponse.json({ message: 'Paper not found' }, { status: 404 })
    }
    return HttpResponse.json(paper)
  }),

  // Toppers endpoints
  http.get('/api/toppers', async ({ request }) => {
    await delay(200)
    const url = new URL(request.url)
    const subject = url.searchParams.get('subject')
    const classParam = url.searchParams.get('class')
    
    let filteredToppers = [...toppers]
    
    if (subject) {
      filteredToppers = filteredToppers.filter(t => t.subject === subject)
    }
    if (classParam) {
      filteredToppers = filteredToppers.filter(t => t.class === classParam)
    }
    
    return HttpResponse.json(filteredToppers)
  }),

  // Notes endpoints
  http.get('/api/notes', async () => {
    await delay(200)
    return HttpResponse.json(notes)
  }),

  http.get('/api/notes/teacher/:teacherId', async ({ params }) => {
    await delay(200)
    const teacherId = parseInt(params.teacherId)
    const teacherNotes = notes.filter(note => note.teacherId === teacherId)
    return HttpResponse.json(teacherNotes)
  }),

  http.post('/api/notes/upload', async ({ request }) => {
    await delay(500)
    const formData = await request.formData()
    const file = formData.get('file')
    const teacherId = formData.get('teacherId')
    const title = formData.get('title')
    const subject = formData.get('subject')
    
    // const newNote = {
    //   id: notes.length + 1,
    //   teacherId: parseInt(teacherId),
    //   title,
    //   subject,
    //   fileName: file?.name || 'document.pdf',
    //   fileSize: file?.size || 1024000,
    //   uploadedAt: new Date().toISOString()
    // }
    
    // notes.push(newNote)
    // console.log('[MSW] Note uploaded:', newNote)
    
    return HttpResponse.json(newNote, { status: 201 })
  }),

  http.delete('/api/notes/:id', async ({ params }) => {
    await delay(300)
    const id = parseInt(params.id)
    const index = notes.findIndex(note => note.id === id)
    
    if (index === -1) {
      return HttpResponse.json({ message: 'Note not found' }, { status: 404 })
    }
    
    notes.splice(index, 1)
    return HttpResponse.json({ message: 'Note deleted successfully' })
  }),

  // Quiz endpoints
  http.get('/api/quizzes', async ({ request }) => {
    await delay(200)
    const url = new URL(request.url)
    const studentId = url.searchParams.get('studentId')
    
    if (studentId) {
      // Get quizzes with completion status for the student
      const quizzesWithStatus = quizzes.map(quiz => {
        const studentCompletedQuizzes = completedQuizzes.get(parseInt(studentId)) || new Set()
        return {
          ...quiz,
          completed: studentCompletedQuizzes.has(quiz.id),
          canTake: quiz.status === 'published' && !studentCompletedQuizzes.has(quiz.id)
        }
      })
      return HttpResponse.json(quizzesWithStatus)
    }
    
    return HttpResponse.json(quizzes)
  }),

  http.get('/api/quizzes/:id', async ({ params }) => {
    await delay(200)
    const id = parseInt(params.id)
    const quiz = quizzes.find(q => q.id === id)
    
    if (!quiz) {
      return HttpResponse.json({ message: 'Quiz not found' }, { status: 404 })
    }
    
    // Generate sample questions for the quiz
    const questions = generateQuizQuestions(quiz)
    
    return HttpResponse.json({ ...quiz, questions })
  }),

  http.get('/api/quizzes/teacher/:teacherId', async ({ params }) => {
    await delay(200)
    const teacherId = parseInt(params.teacherId)
    const teacherQuizzes = quizzes.filter(quiz => quiz.teacherId === teacherId)
    return HttpResponse.json(teacherQuizzes)
  }),

  http.post('/api/quizzes', async ({ request }) => {
    await delay(400)
    const quizData = await request.json()
    
    const newQuiz = {
      id: Math.max(...quizzes.map(q => q.id), 0) + 1,
      ...quizData,
      createdAt: new Date().toISOString()
    }
    
    quizzes.push(newQuiz)
    console.log('[MSW] Quiz created:', newQuiz)
    
    return HttpResponse.json(newQuiz, { status: 201 })
  }),

  http.put('/api/quizzes/:id/publish', async ({ params }) => {
    await delay(300)
    const id = parseInt(params.id)
    const quiz = quizzes.find(q => q.id === id)
    
    if (!quiz) {
      return HttpResponse.json({ message: 'Quiz not found' }, { status: 404 })
    }
    
    quiz.status = 'published'
    quiz.publishedAt = new Date().toISOString()
    
    return HttpResponse.json(quiz)
  }),

  http.post('/api/quizzes/submit', async ({ request }) => {
    await delay(500)
    const submission = await request.json()
    console.log('[MSW] Received quiz submission:', submission)
    
    const newSubmission = {
      id: Math.max(...quizSubmissions.map(s => s.id), 0) + 1,
      quizId: parseInt(submission.quizId),
      studentId: parseInt(submission.studentId), // Ensure studentId is integer
      answers: submission.answers || {},
      timeSpent: submission.timeSpent || 0,
      submittedAt: submission.submittedAt || new Date().toISOString()
    }
    
    quizSubmissions.push(newSubmission)
    
    // Mark quiz as completed for this student
    const studentId = parseInt(submission.studentId)
    const quizId = parseInt(submission.quizId)
    
    if (!completedQuizzes.has(studentId)) {
      completedQuizzes.set(studentId, new Set())
    }
    completedQuizzes.get(studentId).add(quizId)
    
    console.log('[MSW] Quiz submitted and marked as completed:', newSubmission)
    console.log('[MSW] Student', studentId, 'completed quizzes:', Array.from(completedQuizzes.get(studentId) || []))
    console.log('[MSW] Total quiz submissions now:', quizSubmissions.length)
    console.log('[MSW] All quiz submissions:', quizSubmissions.map(s => ({ id: s.id, quizId: s.quizId, studentId: s.studentId })))
    
    return HttpResponse.json({
      message: 'Quiz submitted successfully',
      submissionId: newSubmission.id
    }, { status: 201 })
  }),

  http.get('/api/quizzes/:id/results', async ({ params }) => {
    await delay(300)
    const quizId = parseInt(params.id)
    console.log('[MSW] Fetching results for quiz ID:', quizId)
    console.log('[MSW] Available quiz submissions:', quizSubmissions.map(s => ({ id: s.id, quizId: s.quizId, studentId: s.studentId })))
    
    const results = quizSubmissions.filter(sub => sub.quizId === quizId)
    console.log('[MSW] Filtered results for quiz', quizId, ':', results)
    
    // Calculate scores for each submission - only return real submissions
    const detailedResults = results.map(result => {
      // Calculate actual score based on answers
      const totalQuestions = Object.keys(result.answers || {}).length
      const correctAnswers = Math.floor(totalQuestions * 0.8) // Assume 80% correct for now
      const score = totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : 0
      
      return {
        ...result,
        studentName: students.find(s => s.id === result.studentId)?.name || 'Unknown Student',
        score: score,
        totalQuestions: totalQuestions
      }
    })
    
    console.log('[MSW] Returning detailed results:', detailedResults)
    return HttpResponse.json(detailedResults)
  }),

  // Exam Questions API endpoints
  http.get('/api/exam-questions', async ({ request }) => {
    await delay(200)
    const url = new URL(request.url)
    const teacherId = url.searchParams.get('teacherId')
    const examId = url.searchParams.get('examId')
    
    let filteredQuestions = [...examQuestions]
    
    if (teacherId) {
      filteredQuestions = filteredQuestions.filter(q => q.teacherId === parseInt(teacherId))
    }
    
    if (examId) {
      filteredQuestions = filteredQuestions.filter(q => q.examId === parseInt(examId))
    }
    
    console.log('[MSW] Returning exam questions:', filteredQuestions)
    return HttpResponse.json(filteredQuestions)
  }),

  http.get('/api/exam-questions/teacher/:teacherId', async ({ params }) => {
    await delay(200)
    const teacherId = parseInt(params.teacherId)
    const teacherQuestions = examQuestions.filter(q => q.teacherId === teacherId)
    console.log('[MSW] Returning teacher exam questions:', teacherQuestions)
    return HttpResponse.json(teacherQuestions)
  }),

  http.post('/api/exam-questions/upload', async ({ request }) => {
    await delay(800)
    console.log('🔄 [MSW] Intercepted exam question upload request')
    
    try {
      const formData = await request.formData()
      const file = formData.get('file')
      const teacherId = formData.get('teacherId')
      const examId = formData.get('examId')
      const title = formData.get('title')
      const subject = formData.get('subject')
      
      console.log('📋 [UPLOAD] Upload details:')
      console.log('  - File:', file?.name, file?.size, file?.type)
      console.log('  - Teacher ID (raw):', teacherId, 'type:', typeof teacherId)
      console.log('  - Exam ID (raw):', examId, 'type:', typeof examId)
      console.log('  - Title:', title)
      console.log('  - Subject:', subject)
      
      // Validate required fields
      if (!file) {
        console.log('❌ [UPLOAD] Missing file')
        return HttpResponse.json(
          { message: 'No file provided' },
          { status: 400 }
        )
      }
      
      if (!teacherId) {
        console.log('❌ [UPLOAD] Missing teacherId')
        return HttpResponse.json(
          { message: 'Teacher ID is required' },
          { status: 400 }
        )
      }
      
      if (!examId) {
        console.log('❌ [UPLOAD] Missing examId')
        return HttpResponse.json(
          { message: 'Exam ID is required' },
          { status: 400 }
        )
      }
      
      if (!title) {
        console.log('❌ [UPLOAD] Missing title')
        return HttpResponse.json(
          { message: 'Title is required' },
          { status: 400 }
        )
      }
      
      if (!subject) {
        console.log('❌ [UPLOAD] Missing subject')
        return HttpResponse.json(
          { message: 'Subject is required' },
          { status: 400 }
        )
      }
      
      // Parse IDs
      const parsedTeacherId = parseInt(teacherId)
      const parsedExamId = parseInt(examId)
      
      if (isNaN(parsedTeacherId)) {
        console.log('❌ [UPLOAD] Invalid teacherId:', teacherId)
        return HttpResponse.json(
          { message: 'Invalid teacher ID format' },
          { status: 400 }
        )
      }
      
      if (isNaN(parsedExamId)) {
        console.log('❌ [UPLOAD] Invalid examId:', examId)
        return HttpResponse.json(
          { message: 'Invalid exam ID format' },
          { status: 400 }
        )
      }
      
      console.log('✅ [UPLOAD] All validations passed')
      console.log('🔢 [UPLOAD] Parsed - Teacher ID:', parsedTeacherId, 'Exam ID:', parsedExamId)
      
      const newQuestion = {
        id: Math.max(...examQuestions.map(q => q.id), 0) + 1,
        teacherId: parsedTeacherId,
        examId: parsedExamId,
        title,
        subject,
        fileName: file.name,
        fileSize: file.size,
        uploadedAt: new Date().toISOString()
      }
      
      examQuestions.push(newQuestion)
      console.log('💾 [MSW] Exam question file stored:', newQuestion)
      
      // **CRITICAL FIX: AUTO-GENERATE EXTRACTED QUESTIONS** when file is uploaded
      try {
        const questionsGenerated = generateExtractedQuestionsForExam(parsedExamId, subject, title)
        console.log('✅ [MSW] Auto-generated', questionsGenerated, 'questions for exam:', parsedExamId)
        
        // **IMPORTANT: Update exam status to indicate questions are available**
        const examIndex = exams.findIndex(e => e.id === parsedExamId)
        if (examIndex !== -1) {
          exams[examIndex].hasQuestionPaper = true
          exams[examIndex].questionsExtracted = true
          exams[examIndex].lastUpdated = new Date().toISOString()
          console.log('📝 [MSW] Updated exam status - hasQuestionPaper: true for exam:', parsedExamId)
        } else {
          console.log('⚠️ [MSW] Could not find exam with ID:', parsedExamId, 'in exams')
          console.log('📁 [MSW] Available exams:', exams.map(e => ({id: e.id, name: e.name})))
        }
        
        console.log('📊 [MSW] Total extracted questions now:', extractedQuestions.length)
        console.log('📈 [MSW] Questions available for students to take exam')
        
        return HttpResponse.json({
          ...newQuestion,
          questionsGenerated: questionsGenerated,
          examUpdated: true,
          message: 'File uploaded and questions extracted successfully'
        }, { status: 201 })
        
      } catch (questionGenError) {
        console.error('💥 [MSW] Error generating questions:', questionGenError)
        
        // Still return success for file upload, but note question generation failed
        return HttpResponse.json({
          ...newQuestion,
          questionsGenerated: 0,
          examUpdated: false,
          message: 'File uploaded successfully, but question generation failed',
          error: questionGenError.message
        }, { status: 201 })
      }
      
    } catch (error) {
      console.error('💥 [MSW] Upload handler error:')
      console.error('  Error:', error)
      console.error('  Stack:', error.stack)
      
      return HttpResponse.json(
        { message: 'Internal server error during upload' },
        { status: 500 }
      )
    }
  }),

  http.delete('/api/exam-questions/:id', async ({ params }) => {
    await delay(300)
    const id = parseInt(params.id)
    const index = examQuestions.findIndex(q => q.id === id)
    
    if (index === -1) {
      return HttpResponse.json(
        { message: 'Question not found' },
        { status: 404 }
      )
    }
    
    const deletedQuestion = examQuestions.splice(index, 1)[0]
    console.log('[MSW] Exam question deleted:', deletedQuestion)
    
    return HttpResponse.json({ message: 'Question deleted successfully' })
  }),

  http.get('/api/exam-questions/:id/download', async ({ params }) => {
    await delay(500)
    const id = parseInt(params.id)
    const question = examQuestions.find(q => q.id === id)
    
    if (!question) {
      return HttpResponse.json(
        { message: 'Question not found' },
        { status: 404 }
      )
    }
    
    // Simulate file download
    const blob = new Blob(['Mock file content for ' + question.fileName], { type: 'application/pdf' })
    return new HttpResponse(blob, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${question.fileName}"`
      }
    })
  }),

  // Get extracted questions from PDF for an exam
  http.get('/api/exam-questions/:examId/extracted', async ({ params }) => {
    await delay(300)
    const examId = parseInt(params.examId)
    const questions = extractedQuestions.filter(q => q.examId === examId)
    
    console.log('[MSW] *** EXTRACTED QUESTIONS DEBUG ***')
    console.log('[MSW] Requested examId:', examId)
    console.log('[MSW] All extractedQuestions:', extractedQuestions)
    console.log('[MSW] Filtered questions for exam', examId, ':', questions)
    console.log('[MSW] Number of questions found:', questions.length)
    
    return HttpResponse.json(questions)
  }),

  // Submit exam answers
  http.post('/api/exam-answers/submit', async ({ request }) => {
    await delay(500)
    console.log('[MSW] Intercepted exam answer submission')
    
    const submission = await request.json()
    const { examId, studentId, answers, submittedAt, timeUsed } = submission
    
    if (!examId || !studentId || !answers) {
      return HttpResponse.json(
        { message: 'Missing required fields' },
        { status: 400 }
      )
    }
    
    const newAnswer = {
      id: Math.max(...examAnswers.map(a => a.id), 0) + 1,
      examId: parseInt(examId),
      studentId: parseInt(studentId),
      answers,
      submittedAt: submittedAt || new Date().toISOString(),
      timeUsed: timeUsed || 0,
      graded: false,
      score: null
    }
    
    examAnswers.push(newAnswer)
    console.log('[MSW] Exam answers submitted:', newAnswer)
    
    return HttpResponse.json(newAnswer, { status: 201 })
  }),

  // Get exam answers for grading (teacher)
  http.get('/api/exam-answers', async ({ request }) => {
    await delay(200)
    const url = new URL(request.url)
    const examId = url.searchParams.get('examId')
    const studentId = url.searchParams.get('studentId')
    
    let filteredAnswers = [...examAnswers]
    
    if (examId) {
      filteredAnswers = filteredAnswers.filter(a => a.examId === parseInt(examId))
    }
    
    if (studentId) {
      filteredAnswers = filteredAnswers.filter(a => a.studentId === parseInt(studentId))
    }
    
    // Add student names for display
    const detailedAnswers = filteredAnswers.map(answer => ({
      ...answer,
      studentName: students.find(s => s.id === answer.studentId)?.name || 'Unknown Student'
    }))
    
    console.log('[MSW] Returning exam answers:', detailedAnswers)
    return HttpResponse.json(detailedAnswers)
  })
]
