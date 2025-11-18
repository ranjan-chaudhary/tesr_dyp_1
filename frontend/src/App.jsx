// frontend/src/App.jsx
import { useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { restoreAuth, logout } from './features/authSlice'   // <- use logout instead of clearAuth
import { selectIsAuthenticated, selectUserRole } from './features/selectors'
import ProtectedRoute from './components/ProtectedRoute'
import RealtimeNotification from './components/RealtimeNotification'

// Layouts
import StudentLayout from './layouts/StudentLayout'
import TeacherLayout from './layouts/TeacherLayout'
import AdminLayout from './layouts/AdminLayout'

// Auth Pages
import Login from './pages/auth/Login'

// Student Pages
import StudentDashboard from './pages/student/Dashboard'
import StudentAttendance from './pages/student/Attendance'
import StudentMarks from './pages/student/Marks'
import StudentExams from './pages/student/Exams'
import StudentExamTaking from './pages/student/ExamTaking'
import StudentToppers from './pages/student/Toppers'
import StudentCareer from './pages/student/Career'
import Notice from './pages/student/Notice'
import Event from './pages/student/Event'
import Myfees from './pages/student/Myfees'
import Calendar from './pages/student/Calendar'
import StudentTimetable from './pages/student/Timetable'

// Teacher Pages
import TeacherDashboard from './pages/teacher/Dashboard'
import MyStudents from './pages/teacher/MyStudents'
import TeacherAttendance from './pages/teacher/Attendance'
import TeacherMarksUpload from './pages/teacher/MarksUpload'
import TeacherExams from './pages/teacher/Exams'
import QuizManagement from './pages/teacher/QuizManagement'
import TeacherCalendar from './pages/teacher/Calendar'
import TeacherNotice from './pages/teacher/Notice'
import TeacherEvent from './pages/teacher/Event'
import StudentPapers from './pages/student/Papers'
import TeacherPapers from './pages/teacher/Papers'
import TeacherTimetable from './pages/teacher/Timetable'

// Student Pages - Quiz
import QuizTaking from './pages/student/QuizTaking'
import Quizzes from './pages/student/Quizzes'

// Admin Pages
import AdminDashboard from './pages/admin/Dashboard'
import AdminStudents from './pages/admin/Students'
import AdminTeachers from './pages/admin/Teachers'
import AdminAttendance from './pages/admin/Attendance'
import AdminExams from './pages/admin/Exams'
import AdminCalendar from './pages/admin/Calendar'
import AdminNotice from './pages/admin/Notice'
import AdminEvent from './pages/admin/Event'
import AdminStudentFees from './pages/admin/StudentFees'
import FeeAllocation from './pages/admin/FeeAllocation'
import Classes from './pages/admin/Classes'
import AdminTimetable from './pages/admin/Timetable'

function App() {
  const dispatch = useDispatch()
  const isAuthenticated = useSelector(selectIsAuthenticated)
  const role = useSelector(selectUserRole)

  console.log('[App] Rendering App - isAuthenticated:', isAuthenticated, 'role:', role)

  useEffect(() => {
    // Restore authentication state from localStorage on app start
    dispatch(restoreAuth())
  }, [dispatch])

  // Handle incomplete auth state
  useEffect(() => {
    if (isAuthenticated && !role) {
      console.log('[App] Detected incomplete auth state, clearing...')
      dispatch(logout()) // <- was clearAuth()
    }
  }, [isAuthenticated, role, dispatch])

  // Redirect authenticated users to their respective dashboards
  const getDefaultRoute = () => {
    console.log('[App] getDefaultRoute called - isAuthenticated:', isAuthenticated, 'role:', role)
    if (!isAuthenticated) return '/login'

    switch (role) {
      case 'student':
        return '/student/dashboard'
      case 'teacher':
        return '/teacher/dashboard'
      case 'admin':
        return '/admin/dashboard'
      default:
        console.log('[App] Unknown role, redirecting to login:', role)
        return '/login'
    }
  }

  return (
    <Router>
      <div className="min-h-screen bg-background">
        <RealtimeNotification />
        <Routes>
          {/* Root redirect */}
          <Route path="/" element={<Navigate to={getDefaultRoute()} replace />} />

          {/* Auth Routes */}
          <Route
            path="/login"
            element={
              isAuthenticated ? (
                <Navigate to={getDefaultRoute()} replace />
              ) : (
                <Login />
              )
            }
          />

          {/* Student Routes */}
          <Route
            path="/student/*"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <StudentLayout />
              </ProtectedRoute>
            }
          >
            <Route path="dashboard" element={<StudentDashboard />} />
            <Route path="attendance" element={<StudentAttendance />} />
            <Route path="marks" element={<StudentMarks />} />
            <Route path="papers" element={<StudentPapers />} />
            <Route path="exams" element={<StudentExams />} />
            <Route path="exam/:examId" element={<StudentExamTaking />} />
            <Route path="quizzes" element={<Quizzes />} />
            <Route path="toppers" element={<StudentToppers />} />
            <Route path="career" element={<StudentCareer />} />
            <Route path="notice" element={<Notice />} />
            <Route path="event" element={<Event />} />
            <Route path="myfees" element={<Myfees />} />
            <Route path="calendar" element={<Calendar />} />
            <Route path="timetable" element={<StudentTimetable />} />
            <Route path="quiz/:quizId" element={<QuizTaking />} />
            <Route path="" element={<Navigate to="dashboard" replace />} />
          </Route>

          {/* Teacher Routes */}
          <Route
            path="/teacher/*"
            element={
              <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                <TeacherLayout />
              </ProtectedRoute>
            }
          >
            <Route path="dashboard" element={<TeacherDashboard />} />
            <Route path="my-students" element={<MyStudents />} />
            <Route path="attendance" element={<TeacherAttendance />} />
            <Route path="marks-upload" element={<TeacherMarksUpload />} />
            <Route path="exams" element={<TeacherExams />} />
            <Route path="papers" element={<TeacherPapers />} />
            <Route path="quiz-management" element={<QuizManagement />} />
            <Route path="notice" element={<TeacherNotice />} />
            <Route path="event" element={<TeacherEvent />} />
            <Route path="calendar" element={<TeacherCalendar />} />
            <Route path="timetable" element={<TeacherTimetable />} />
            <Route path="" element={<Navigate to="dashboard" replace />} />
          </Route>

          {/* Admin Routes */}
          <Route
            path="/admin/*"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="students" element={<AdminStudents />} />
            <Route path="teachers" element={<AdminTeachers />} />
            <Route path="attendance" element={<AdminAttendance />} />
            <Route path="exams" element={<AdminExams />} />
            <Route path="notice" element={<AdminNotice />} />
            <Route path="event" element={<AdminEvent />} />
            <Route path="fee-allocation" element={<FeeAllocation />} />
            <Route path="student-fees" element={<AdminStudentFees />} />
            <Route path="classes" element={<Classes />} />
            <Route path="calendar" element={<AdminCalendar />} />
            <Route path="timetable" element={<AdminTimetable />} />
            <Route path="" element={<Navigate to="dashboard" replace />} />
          </Route>

          {/* Catch all route */}
          <Route path="*" element={<Navigate to={getDefaultRoute()} replace />} />
        </Routes>
      </div>
    </Router>
  )
}

export default App
