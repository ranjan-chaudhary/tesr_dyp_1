// frontend/src/services/api.js
import axios from 'axios'
import { store } from '../features/store'
import { logout } from '../features/authSlice'
import { attemptTokenRefresh, isTokenExpired } from '../utils/tokenManager'

// Create axios instance
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

// Request interceptor to add auth token (reads localStorage token)
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers = config.headers || {}
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    const status = error.response?.status
    const requestUrl = error.config?.url || ''
    const isAuthAttempt = requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register') || requestUrl.includes('/auth/refresh')
    const isOnLoginPage = window.location.pathname === '/login'
    const isTokenExpiredError = error.response?.data?.message?.includes('expired') || 
                               error.response?.data?.message?.includes('invalid token')

    if (status === 401 && !isAuthAttempt && !isOnLoginPage && !originalRequest._retry) {
      originalRequest._retry = true
      
      try {
        console.log('[API] Attempting token refresh for 401 error')
        await attemptTokenRefresh()
        
        // Retry the original request with new token
        const newToken = localStorage.getItem('token')
        if (newToken) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`
          return api(originalRequest)
        }
      } catch (refreshError) {
        console.error('[API] Token refresh failed, logging out user')
        store.dispatch(logout())
        window.location.href = '/login'
        return Promise.reject(refreshError)
      }
    } else if (status === 401 && !isAuthAttempt && !isOnLoginPage) {
      // For other 401 errors, just log but don't logout immediately
      console.warn('[API] Authentication error:', error.response?.data?.message)
    }
    
    return Promise.reject(error)
  }
)

// Auth API
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  sendOTP: (data) => api.post('/auth/send-otp', data),
  resetPassword: (data) => api.post('/auth/reset-password', data),
  refreshToken: () => api.post('/auth/refresh'),
}

// Students API
export const studentsAPI = {
  getAll: () => api.get('/students'),
  getById: (id) => api.get(`/students/${id}`),
  getMyClass: () => api.get('/students/me/class'),
  create: (student) => api.post('/students', student),
  update: (id, student) => api.put(`/students/${id}`, student),
  delete: (id) => api.delete(`/students/${id}`),
}

// Teachers API
export const teachersAPI = {
  getAll: () => api.get('/teachers'),
  getById: (id) => api.get(`/teachers/${id}`),
  getMyStudents: (teacherId) => api.get(`/teachers/${teacherId}/students`),
  getMyClasses: () => api.get('/teachers/me/classes'),
  create: (teacher) => api.post('/teachers', teacher),
  update: (id, teacher) => api.put(`/teachers/${id}`, teacher),
  delete: (id) => api.delete(`/teachers/${id}`),
}

// Attendance API (named export required by Dashboard.jsx)
export const attendanceAPI = {
  get: (params) => api.get('/attendance', { params }),
  mark: (attendance) => api.post('/attendance', attendance),
  update: (id, data) => api.put(`/attendance/${id}`, data),
  delete: (id) => api.delete(`/attendance/${id}`),
}

// Marks API
export const marksAPI = {
  getByStudent: async (studentUserId) => {
    // Query by student's auth userId; backend maps to Student via relation
    const res = await api.get('/marks', { params: { userId: studentUserId } })
    const raw = Array.isArray(res?.data?.data) ? res.data.data : (Array.isArray(res?.data) ? res.data : [])
    // Map backend Mark shape -> UI shape expected by Student pages
    const normalized = raw.map((m) => ({
      id: m.id,
      // Prefer explicit mark.subject; then Exam.name (often the subject like Chemistry);
      // then Student.subject; finally Exam.type.
      subject: m.subject || m.Exam?.name || m.Student?.subject || m.Exam?.type || 'Unknown',
      examType: m.Exam?.type || m.Exam?.name || 'Exam',
      date: m.gradedAt || m.createdAt || new Date().toISOString(),
      marksObtained: m.obtainedMarks ?? m.marksObtained ?? 0,
      totalMarks: m.totalMarks ?? 100,
    }))
    return { data: normalized }
  },
  get: (params) => api.get('/marks', { params }),
  create: (mark) => api.post('/marks', mark),
  upload: async (marksArray) => {
    // Bulk upload by creating marks one by one on backend POST /marks
    const results = []
    for (const mark of (Array.isArray(marksArray) ? marksArray : [])) {
      // eslint-disable-next-line no-await-in-loop
      const res = await api.post('/marks', mark)
      results.push(res)
    }
    return results
  },
  update: (id, data) => api.put(`/marks/${id}`, data),
  delete: (id) => api.delete(`/marks/${id}`),
}

// Exams API
export const examsAPI = {
  getAll: (params) => api.get('/exams', { params }),
  getById: (id) => api.get(`/exams/${id}`),
  create: (exam) => api.post('/exams', exam),
  update: (id, exam) => api.put(`/exams/${id}`, exam),
  delete: (id) => api.delete(`/exams/${id}`),
}

// Papers API
export const papersAPI = {
  getAll: (params) => api.get('/papers', { params }),
  getById: (id) => api.get(`/papers/${id}`),
}

// Toppers API
export const toppersAPI = {
  get: (params) => api.get('/toppers', { params }),
}

// Quiz API
export const quizAPI = {
  getAll: (studentId) => api.get('/quizzes', { params: studentId ? { studentId } : {} }),
  getById: (id) => api.get(`/quizzes/${id}`),
  getByTeacher: (teacherId) => api.get(`/quizzes/teacher/${teacherId}`),
  getMyQuizzes: () => api.get('/quizzes/teacher/me'), // Add this method
  create: (quiz) => api.post('/quizzes', quiz),
  generateFromNotes: (quizData) => api.post('/quizzes/generate-from-notes', quizData),
  publish: (quizId) => api.post(`/quizzes/${quizId}/publish`),
  update: (id, quiz) => api.put(`/quizzes/${id}`, quiz),
  delete: (id) => api.delete(`/quizzes/${id}`),
  submit: (submission) => api.post('/quizzes/submit', submission),
  getResults: (quizId) => api.get(`/quizzes/${quizId}/results`),
  getStudentResult: (quizId) => api.get(`/quizzes/${quizId}/student-result`), // Add this method
}

// Activity API
export const activityAPI = {
  getMyActivities: (filters = {}) => api.get('/activities', { params: filters }),
  getQuizActivities: (quizId) => api.get(`/activities/quiz/${quizId}`),
  getStats: (days = 30) => api.get('/activities/stats', { params: { days } }),
}

// Fees API
export const feesAPI = {
  getAll: () => api.get('/fees'), // Get all fee structures
  getMyAlerts: (daysAhead = 7) => api.get('/fees/alerts/my', { params: { daysAhead } }),
  getAllAlerts: (daysAhead = 7) => api.get('/fees/alerts/all', { params: { daysAhead } }),
  getMyFees: () => api.get('/fees/my'),
  createFee: (feeData) => api.post('/fees', feeData),
  allocateFee: (allocationData) => api.post('/fees/allocate', allocationData),
  recordPayment: (paymentData) => api.post('/fees/payment', paymentData),
}

// Notes API
export const notesAPI = {
  getAll: () => api.get('/notes'),
  getMine: () => api.get('/notes/mine'),   // ✅ safer for teachers
  getByTeacher: (teacherIdOrUserId) => api.get(`/notes/teacher/${teacherIdOrUserId}`),
  upload: (formData) =>
    api.post('/notes/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  delete: (id) => api.delete(`/notes/${id}`),
  download: (id) =>
    api.get(`/notes/${id}/download`, {
      responseType: 'blob',
    }),
}


// Exam Questions API
export const examQuestionsAPI = {
  getAll: (params) => api.get('/exam-questions', { params }),
  getByTeacher: (teacherId) => api.get(`/exam-questions/teacher/${teacherId}`),
  upload: (formData) =>
    api.post('/exam-questions/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
  delete: (id) => api.delete(`/exam-questions/${id}`),
  download: (id) => api.get(`/exam-questions/${id}/download`, { responseType: 'blob' }),
  getExtractedQuestions: (examId) => api.get(`/exam-questions/${examId}/extracted`),
  submitExamAnswers: (data) => api.post('/exam-answers/submit', data),
}

// Classes API
export const classesAPI = {
  getAll: () => api.get('/classes'),
  getById: (id) => api.get(`/classes/${id}`),
  create: (classData) => api.post('/classes', classData),
  update: (id, classData) => api.put(`/classes/${id}`, classData),
  delete: (id) => api.delete(`/classes/${id}`),
  assignTeacher: (assignmentData) => api.post(`/classes/${assignmentData.classId}/teachers`, assignmentData),
  getClassTeachers: (classId) => api.get(`/classes/${classId}/teachers`),
  removeTeacher: (assignmentId) => api.delete(`/classes/teachers/${assignmentId}`),
  assignStudent: (studentId, classId) => api.post('/classes/students/assign', { studentId, classId }),
  getClassStudents: (classId) => api.get(`/classes/${classId}/students`),
}

// Events API
export const eventsAPI = {
  getAll: (params = {}) => api.get('/events', { params }),
  create: (data) => api.post('/events', data),
  delete: (id) => api.delete(`/events/${id}`),
}

// Notices API
export const noticesAPI = {
  getAll: (params = {}) => api.get('/notices', { params }),
  create: (data) => api.post('/notices', data),
  delete: (id) => api.delete(`/notices/${id}`),
}

export const timetableAPI = {
  listClasses: () => api.get('/timetable/classes'),
  listSections: (classId) => api.get(`/timetable/classes/${classId}/sections`),
  getMappings: (classId, sectionId) => api.get(`/timetable/classes/${classId}/mappings`, {
    params: sectionId ? { sectionId } : undefined
  }),
  uploadFile: (formData) =>
    api.post('/timetable/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  saveManual: (data) => api.post('/timetable/manual', data),
  getManual: (params) => api.get('/timetable/manual', { params }),
  getFiles: (params) => api.get('/timetable/files', { params }),
  getTeacherTimetable: () => api.get('/timetable/teacher/me'),
  getStudentTimetable: () => api.get('/timetable/student/me'),
}
