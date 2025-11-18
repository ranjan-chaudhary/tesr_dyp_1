import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { classesAPI, teachersAPI, studentsAPI } from '../../services/api'
import { 
  Plus, 
  Edit, 
  Trash2, 
  Users, 
  UserCheck, 
  Clock,
  Calendar,
  BookOpen,
  X,
  CheckCircle,
  AlertCircle,
  CheckSquare
} from 'lucide-react'

const Classes = () => {
  const [classes, setClasses] = useState([])
  const [teachers, setTeachers] = useState([])
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showAssignStudentModal, setShowAssignStudentModal] = useState(false)
  const [editingClass, setEditingClass] = useState(null)
  const [successMessage, setSuccessMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [formErrors, setFormErrors] = useState({})

  // Form states
  const [classForm, setClassForm] = useState({
    class_name: '',
    classLevel: '', // 1-12
    section: '',
    academicYear: '',
    capacity: '',
    teacher_id: '',
    subjects: [''],
    start_time: '',
    end_time: '',
    days: [],
    grade: '',
    description: ''
  })

  // Multiple teacher assignments
  const [teacherAssignments, setTeacherAssignments] = useState([
    { teacher_id: '', subject: '', start_time: '', end_time: '', days: [] }
  ])
  const [showMultipleTeachers, setShowMultipleTeachers] = useState(false)

  const [studentAssignment, setStudentAssignment] = useState({
    studentId: '',
    classId: ''
  })
  // Multi-select assignment state
  const [selectedStudentIds, setSelectedStudentIds] = useState([])
  const [selectAllStudents, setSelectAllStudents] = useState(false)

  const daysOfWeek = [
    { value: 'Monday', label: 'Monday' },
    { value: 'Tuesday', label: 'Tuesday' },
    { value: 'Wednesday', label: 'Wednesday' },
    { value: 'Thursday', label: 'Thursday' },
    { value: 'Friday', label: 'Friday' },
    { value: 'Saturday', label: 'Saturday' },
    { value: 'Sunday', label: 'Sunday' }
  ]

  useEffect(() => {
    fetchData()
  }, [])

  // Auto-fill capacity when grade and section are selected
  useEffect(() => {
    if ((classForm.grade || classForm.classLevel) && classForm.section) {
      // Find existing class with same grade and section
      const existingClass = classes.find(
        c => (c.grade === (classForm.grade || classForm.classLevel)) && c.section === classForm.section
      )
      
      if (existingClass) {
        // Get student count from existing class
        const studentCount = existingClass.students?.length || 0
        setClassForm(prev => ({
          ...prev,
          capacity: studentCount > 0 ? studentCount.toString() : prev.capacity
        }))
      } else {
        // If no existing class, check students directly by matching class name pattern
        // Students have class names like "10A", "10B", "11A" which combine grade + section
        const level = classForm.grade || classForm.classLevel
        const expectedClassName = `${level}${classForm.section}` // e.g., "10A"
        
        const studentsInClass = students.filter(student => {
          // Method 1: Check if student has a class object with matching name/grade/section
          if (student.class) {
            // Match by class name (e.g., "10A")
            if (student.class.name === expectedClassName) return true
            // Match by grade + section
            if (student.class.grade === level && student.class.section === classForm.section) return true
          }
          
          // Method 2: Check student's grade field - it might contain class name like "10A"
          if (student.grade) {
            // If grade is exactly the expected class name (e.g., "10A")
            if (student.grade === expectedClassName) return true
            // If grade matches the numeric part and we can check section
            if (student.grade === level) {
              // Check if there's additional info that indicates the section
              // Some systems store "10A" in grade field
              const gradeStr = String(student.grade)
              if (gradeStr.includes(classForm.section)) return true
            }
          }
          
          // Method 3: Check if student's class name (from any source) matches
          const studentClassName = student.class?.name || student.grade || ''
          if (studentClassName) {
            // Direct match
            if (studentClassName === expectedClassName) return true
            // Pattern match: contains both grade and section
            const gradeStr = String(level)
            const sectionStr = String(classForm.section)
            if (String(studentClassName).includes(gradeStr) && 
                String(studentClassName).includes(sectionStr)) {
              return true
            }
          }
          
          return false
        })
        
        console.log('[Classes] Auto-fill capacity:', {
          grade: level,
          section: classForm.section,
          expectedClassName,
          studentsInClass: studentsInClass.length,
          totalStudents: students.length
        })
        
        if (studentsInClass.length > 0) {
          setClassForm(prev => ({
            ...prev,
            capacity: studentsInClass.length.toString()
          }))
        } else {
          // Clear capacity if no students found
          setClassForm(prev => ({
            ...prev,
            capacity: ''
          }))
        }
      }
    }
  }, [classForm.grade, classForm.classLevel, classForm.section, classes, students])

  // Get unique grades and sections from existing classes and students
  const gradeOptions = Array.from({ length: 12 }, (_, i) => String(i + 1))
  const sectionOptions = Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i))

  const selectedClassLevel = classForm.classLevel || classForm.grade

  const handleClassLevelSelect = (level) => {
    console.log('[Classes] Class level selected:', level)
    setClassForm((prev) => {
      const next = { ...prev, classLevel: level, grade: level }
      if (prev.section) {
        next.class_name = `${level}${prev.section}`
      } else if (!prev.class_name || /^\d+[A-Z]?$/.test(prev.class_name)) {
        next.class_name = `${level}`
      }
      return next
    })
  }

  const handleSectionSelect = (section) => {
    console.log('[Classes] Section selected:', section)
    setClassForm((prev) => {
      const level = prev.classLevel || prev.grade
      const next = { ...prev, section }
      if (level) {
        next.class_name = `${level}${section}`
      }
      return next
    })
  }

  const fetchTeachers = async () => {
    try {
      const res = await teachersAPI.getAll()
      const raw = Array.isArray(res?.data?.data) ? res.data.data : (Array.isArray(res?.data) ? res.data : [])
      if (Array.isArray(raw)) setTeachers(raw)
    } catch (err) {
      console.error('[Classes] Failed to fetch teachers (on-demand):', err?.response?.data || err)
    }
  }

  const fetchData = async () => {
    try {
      setLoading(true)
      console.log('[Classes] Starting data fetch...')

      const [classesRes, teachersRes, studentsRes] = await Promise.allSettled([
        classesAPI.getAll(),
        teachersAPI.getAll(),
        studentsAPI.getAll()
      ])

      const parseResponse = (response) => {
        if (!response) return []
        if (Array.isArray(response?.data?.data)) return response.data.data
        if (Array.isArray(response?.data)) return response.data
        if (response?.data?.success && Array.isArray(response?.data?.data)) return response.data.data
        return []
      }

      let classesData = []
      if (classesRes.status === 'fulfilled') {
        classesData = parseResponse(classesRes.value)
      } else {
        console.error('[Classes] Failed to fetch class list:', classesRes.reason?.response?.data || classesRes.reason)
      }

      let teachersData = undefined
      if (teachersRes.status === 'fulfilled') {
        teachersData = parseResponse(teachersRes.value)
      } else {
        console.error('[Classes] Failed to fetch teachers:', teachersRes.reason?.response?.data || teachersRes.reason)
      }

      let studentsData = []
      if (studentsRes.status === 'fulfilled') {
        studentsData = parseResponse(studentsRes.value)
      } else {
        console.error('[Classes] Failed to fetch students:', studentsRes.reason?.response?.data || studentsRes.reason)
      }

      console.log('[Classes] Parsed data:', {
        classes: classesData.length,
        teachers: Array.isArray(teachersData) ? teachersData.length : (teachers?.length || 0),
        students: studentsData.length
      })

      if (teachersData?.length > 0) {
        console.log('[Classes] Sample teacher:', JSON.stringify(teachersData[0], null, 2))
      } else if (teachersRes.status === 'fulfilled') {
        console.warn('[Classes] Teachers response empty:', teachersRes.value?.data)
      }

      if (studentsData.length > 0) {
        console.log('[Classes] Sample student:', {
          name: studentsData[0].name,
          grade: studentsData[0].grade,
          class: studentsData[0].class,
          classId: studentsData[0].classId
        })
      }

      setClasses(classesData)
      if (Array.isArray(teachersData)) setTeachers(teachersData) // do not overwrite with [] on failure
      setStudents(studentsData)

      console.log('[Classes] State updated:', {
        classes: classesData.length,
        teachers: Array.isArray(teachersData) ? teachersData.length : (teachers?.length || 0),
        students: studentsData.length
      })

      if (classesRes.status === 'rejected') {
        showError('Unable to load classes list. You may not have permission.')
      }
      if (teachersRes.status === 'rejected') {
        showError('Unable to load teachers. Please check your permissions.')
      }
    } catch (error) {
      console.error('[Classes] Error fetching data:', error)
      console.error('[Classes] Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
      })
      showError('Failed to load data: ' + (error.message || 'Unknown error'))
    } finally {
      setLoading(false)
    }
  }

  // If modal opens and no teachers loaded yet, refetch teachers on-demand
  useEffect(() => {
    if (showCreateModal && !editingClass && teachers.length === 0) {
      fetchTeachers()
    }
  }, [showCreateModal])

  const showSuccess = (message) => {
    setSuccessMessage(message)
    setTimeout(() => setSuccessMessage(''), 5000)
  }

  const showError = (message) => {
    setErrorMessage(message)
    setTimeout(() => setErrorMessage(''), 5000)
  }

  const validateForm = () => {
    const errors = {}

    // Required fields
    if (!classForm.class_name.trim()) {
      errors.class_name = 'Class name is required'
    }

    if (!classForm.section.trim()) {
      errors.section = 'Section is required'
    }

    if (!(classForm.classLevel || classForm.grade)) {
      errors.classLevel = 'Class is required'
    }

    // Only enforce teacher and subjects on create (not required for simple edits)
    if (!editingClass) {
      if (!classForm.teacher_id) {
        errors.teacher_id = 'Class teacher is required'
      }
      const validSubjects = classForm.subjects.filter(s => s && s.trim() !== '')
      if (validSubjects.length === 0) {
        errors.subjects = 'At least one subject is required'
      }
    }

    // Validate time if provided
    if (classForm.start_time && classForm.end_time) {
      const start = new Date(`2000-01-01T${classForm.start_time}`)
      const end = new Date(`2000-01-01T${classForm.end_time}`)
      if (start >= end) {
        errors.time = 'Start time must be before end time'
      }
    }

    // Validate capacity
    if (classForm.capacity && isNaN(parseInt(classForm.capacity))) {
      errors.capacity = 'Capacity must be a valid number'
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleCreateClass = async (e) => {
    e.preventDefault()
    
    // Clear previous errors
    setFormErrors({})
    setErrorMessage('')

    // Frontend validation
    if (!validateForm()) {
      showError('Please fix the errors in the form')
      return
    }

    try {
      // Prepare payload for main class teacher
      const effectiveGrade = classForm.grade || classForm.classLevel
      const payload = {
        class_name: classForm.class_name.trim(),
        section: classForm.section.trim(),
        academicYear: classForm.academicYear || undefined,
        capacity: classForm.capacity ? parseInt(classForm.capacity) : undefined,
        teacher_id: classForm.teacher_id,
        subjects: classForm.subjects.filter(s => s && s.trim() !== '').map(s => s.trim()),
        start_time: classForm.start_time || undefined,
        end_time: classForm.end_time || undefined,
        days: classForm.days.length > 0 ? classForm.days : undefined,
        grade: effectiveGrade || undefined,
        description: classForm.description || undefined
      }

      const response = await classesAPI.create(payload)
      const createdClass = response?.data?.data || response?.data || null
      const createdClassId = response?.data?.class_id || createdClass?.id
      
      // If multiple teachers are assigned, add them
      if (createdClassId && showMultipleTeachers && teacherAssignments.length > 0) {
        const validAssignments = teacherAssignments.filter(
          ta => ta.teacher_id && ta.subject && ta.subject.trim() !== ''
        )
        
        for (const assignment of validAssignments) {
          try {
            await classesAPI.assignTeacher({
              classId: createdClassId,
              teacherId: assignment.teacher_id,
              subject: assignment.subject.trim(),
              startTime: assignment.start_time || undefined,
              endTime: assignment.end_time || undefined,
              dayOfWeek: assignment.days.length > 0 ? assignment.days[0] : undefined,
              days: assignment.days.length > 1 ? assignment.days : undefined
            })
          } catch (err) {
            console.error('Error assigning additional teacher:', err)
            // Continue with other assignments even if one fails
          }
        }
      }
      
      // Show success message
      showSuccess(response?.data?.message || 'Class Created Successfully')

      // Optimistically add created class to the list to avoid temporary missing data
      if (createdClass && createdClass.id) {
        setClasses((prev) => [{ ...createdClass }, ...prev.filter(c => c.id !== createdClass.id)])
      }
      
      // Close modal and reset form
      setShowCreateModal(false)
      resetClassForm()
      
      // Refresh data
      fetchData()
    } catch (error) {
      console.error('Error creating class:', error)
      const errorMsg = error.response?.data?.message || 'Failed to create class'
      showError(errorMsg)
      
      // Set field-specific errors if provided by backend
      if (error.response?.data?.errors) {
        setFormErrors(error.response.data.errors)
      }
    }
  }

  const handleUpdateClass = async (e) => {
    e.preventDefault()
    
    setFormErrors({})
    setErrorMessage('')

    if (!validateForm()) {
      showError('Please fix the errors in the form')
      return
    }

    try {
      const effectiveGrade = classForm.grade || classForm.classLevel
      // Keep class name consistent; if user empties it, derive from grade+section
      const derivedName = classForm.class_name?.trim() || (effectiveGrade && classForm.section ? `${effectiveGrade}${classForm.section}` : '')
      if (!derivedName) {
        showError('Class name is required')
        return
      }
      await classesAPI.update(editingClass.id, {
        name: derivedName,
        section: classForm.section,
        academicYear: classForm.academicYear,
        capacity: classForm.capacity ? parseInt(classForm.capacity) : null,
        grade: effectiveGrade,
        description: classForm.description
      })
      
      showSuccess('Class updated successfully')
      // Optimistic local update to avoid temporary missing data before refetch
      setClasses((prev) => prev.map((c) => (
        c.id === editingClass.id 
          ? { 
              ...c, 
              name: derivedName, 
              section: classForm.section, 
              academicYear: classForm.academicYear || c.academicYear,
              capacity: classForm.capacity ? parseInt(classForm.capacity) : c.capacity,
              grade: effectiveGrade || c.grade,
              description: classForm.description || c.description
            }
          : c
      )))

      // Apply class teacher change if requested
      if (editTeacherId && editTeacherId !== (editingClass.classTeachers?.find(ct => ct.isClassTeacher)?.teacher?.id || '')) {
        try {
          await classesAPI.assignTeacher({
            classId: editingClass.id,
            teacherId: editTeacherId,
            subject: (classForm.subjects && classForm.subjects[0]) ? classForm.subjects[0] : 'General',
            isClassTeacher: true,
          })
        } catch (e) {
          console.error('[Classes] Failed to update class teacher:', e)
        }
      }
      setShowCreateModal(false)
      setEditingClass(null)
      resetClassForm()
      fetchData()
    } catch (error) {
      console.error('Error updating class:', error)
      const msg = error?.response?.data?.message || error?.message || 'Failed to update class'
      if (msg.toLowerCase().includes('already exists')) {
        showError('Class name already exists. Please choose a different name.')
      } else {
        showError(msg)
      }
    }
  }

  const handleDeleteClass = async (id) => {
    if (!window.confirm('Are you sure you want to delete this class? This action cannot be undone.')) return
    
    try {
      await classesAPI.delete(id)
      showSuccess('Class deleted successfully')
      fetchData()
    } catch (error) {
      console.error('Error deleting class:', error)
      showError(error.response?.data?.message || 'Failed to delete class')
    }
  }

  const handleAssignStudent = async (e) => {
    e.preventDefault()
    try {
      const classId = studentAssignment.classId
      const ids = selectedStudentIds.length > 0
        ? selectedStudentIds
        : (studentAssignment.studentId ? [studentAssignment.studentId] : [])

      if (ids.length === 0) {
        showError('Please select at least one student')
        return
      }

      for (const sid of ids) {
        await classesAPI.assignStudent(sid, classId)
      }

      showSuccess('Student(s) assigned to class successfully')
      setShowAssignStudentModal(false)
      resetStudentAssignment()
      setSelectedStudentIds([])
      setSelectAllStudents(false)
      fetchData()
    } catch (error) {
      console.error('Error assigning student:', error)
      showError(error.response?.data?.message || 'Failed to assign student')
    }
  }

  const addSubjectField = () => {
    setClassForm({
      ...classForm,
      subjects: [...classForm.subjects, '']
    })
  }

  const removeSubjectField = (index) => {
    if (classForm.subjects.length > 1) {
      const newSubjects = classForm.subjects.filter((_, i) => i !== index)
      setClassForm({ ...classForm, subjects: newSubjects })
    }
  }

  const updateSubject = (index, value) => {
    const newSubjects = [...classForm.subjects]
    newSubjects[index] = value
    setClassForm({ ...classForm, subjects: newSubjects })
  }

  const toggleDay = (day) => {
    const newDays = classForm.days.includes(day)
      ? classForm.days.filter(d => d !== day)
      : [...classForm.days, day]
    setClassForm({ ...classForm, days: newDays })
  }

  const openEditModal = (classData) => {
    setEditingClass(classData)
    const derivedGrade = classData.grade || (classData.name?.match(/^(\d+)/)?.[1] ?? '')
    const derivedSection = classData.section || (classData.name?.match(/\d+([A-Z])/i)?.[1]?.toUpperCase() ?? '')
    const currentClassTeacherId = classData.classTeachers?.find(ct => ct.isClassTeacher)?.teacher?.id || ''
    setClassForm({
      class_name: classData.name || (derivedGrade && derivedSection ? `${derivedGrade}${derivedSection}` : ''),
      classLevel: derivedGrade || '',
      section: derivedSection || '',
      academicYear: classData.academicYear || '',
      capacity: classData.capacity?.toString() || '',
      teacher_id: '',
      subjects: [''],
      start_time: '',
      end_time: '',
      days: [],
      grade: derivedGrade || '',
      description: classData.description || ''
    })
    setEditTeacherId(currentClassTeacherId)
    setShowCreateModal(true)
  }

  const [editTeacherId, setEditTeacherId] = useState('')

  const openAssignStudentModal = (classId) => {
    setStudentAssignment({
      studentId: '',
      classId
    })
    setShowAssignStudentModal(true)
  }

  const resetClassForm = () => {
    setClassForm({
      class_name: '',
      classLevel: '',
      section: '',
      academicYear: '',
      capacity: '',
      teacher_id: '',
      subjects: [''],
      start_time: '',
      end_time: '',
      days: [],
      grade: '',
      description: ''
    })
    setTeacherAssignments([{ teacher_id: '', subject: '', start_time: '', end_time: '', days: [] }])
    setShowMultipleTeachers(false)
    setEditingClass(null)
    setEditTeacherId('')
    setFormErrors({})
  }

  const addTeacherAssignment = () => {
    setTeacherAssignments([
      ...teacherAssignments,
      { teacher_id: '', subject: '', start_time: '', end_time: '', days: [] }
    ])
  }

  const removeTeacherAssignment = (index) => {
    if (teacherAssignments.length > 1) {
      setTeacherAssignments(teacherAssignments.filter((_, i) => i !== index))
    }
  }

  const updateTeacherAssignment = (index, field, value) => {
    const updated = [...teacherAssignments]
    updated[index] = { ...updated[index], [field]: value }
    setTeacherAssignments(updated)
  }

  const toggleTeacherDay = (assignmentIndex, day) => {
    const updated = [...teacherAssignments]
    const currentDays = updated[assignmentIndex].days || []
    updated[assignmentIndex].days = currentDays.includes(day)
      ? currentDays.filter(d => d !== day)
      : [...currentDays, day]
    setTeacherAssignments(updated)
  }

  const resetStudentAssignment = () => {
    setStudentAssignment({
      studentId: '',
      classId: ''
    })
  }

  // Get unique subjects for a class
  const getClassSubjects = (classItem) => {
    if (!classItem.classTeachers || classItem.classTeachers.length === 0) return []
    const subjects = [...new Set(classItem.classTeachers.map(ct => ct.subject))]
    return subjects
  }

  // Get class teacher name
  const getClassTeacher = (classItem) => {
    const classTeacher = classItem.classTeachers?.find(ct => ct.isClassTeacher)
    return classTeacher?.teacher?.user?.name || 'Not assigned'
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading classes...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Success/Error Messages */}
      {successMessage && (
        <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-md flex items-center space-x-2">
          <CheckCircle className="w-5 h-5" />
          <span>{successMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-md flex items-center space-x-2">
          <AlertCircle className="w-5 h-5" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Class Management</h1>
          <p className="text-gray-600">
            Create and manage classes, assign teachers and students
            {teachers.length > 0 && (
              <span className="ml-2 text-green-600 font-medium">
                • {teachers.length} {teachers.length === 1 ? 'teacher' : 'teachers'} available
              </span>
            )}
            {students.length > 0 && (
              <span className="ml-2 text-blue-600 font-medium">
                • {students.length} {students.length === 1 ? 'student' : 'students'} in system
              </span>
            )}
          </p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline" onClick={fetchData} disabled={loading}>
            {loading ? 'Loading...' : 'Refresh'}
          </Button>
          <Button onClick={() => { resetClassForm(); setShowCreateModal(true) }}>
            <Plus className="w-4 h-4 mr-2" />
            Create Class
          </Button>
        </div>
      </div>

      {/* Classes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {classes.map((classItem) => {
          const subjects = getClassSubjects(classItem)
          const classTeacher = getClassTeacher(classItem)
          const studentCount = classItem.students?.length || 0
          const capacity = classItem.capacity || '∞'

          return (
            <Card key={classItem.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl">
                    {classItem.name}
                    {classItem.section && ` - Section ${classItem.section}`}
                  </CardTitle>
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditModal(classItem)}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteClass(classItem.id)}
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                </div>
                <CardDescription>
                  {classItem.grade && `Grade ${classItem.grade}`}
                  {classItem.academicYear && ` • ${classItem.academicYear}`}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Stats */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center space-x-2">
                      <Users className="w-4 h-4 text-blue-500" />
                      <div>
                        <p className="text-sm font-medium">{studentCount}/{capacity}</p>
                        <p className="text-xs text-gray-500">Students</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <BookOpen className="w-4 h-4 text-green-500" />
                      <div>
                        <p className="text-sm font-medium">{subjects.length}</p>
                        <p className="text-xs text-gray-500">Subjects</p>
                      </div>
                    </div>
                  </div>

                  {/* Class Teacher */}
                  <div className="p-2 bg-gray-50 rounded">
                    <p className="text-xs text-gray-500 mb-1">Class Teacher</p>
                    <p className="text-sm font-medium">{classTeacher}</p>
                  </div>

                  {/* Subjects */}
                  {subjects.length > 0 && (
                    <div>
                      <p className="text-xs text-gray-500 mb-2">Subjects:</p>
                      <div className="flex flex-wrap gap-1">
                        {subjects.map((subject, idx) => (
                          <span key={idx} className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                            {subject}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="pt-2 border-t">
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={() => openAssignStudentModal(classItem.id)}
                    >
                      <Users className="w-4 h-4 mr-1" />
                      Assign Student
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Create/Edit Class Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-2xl">
                  {editingClass ? 'Edit Class' : 'Create New Class'}
                </CardTitle>
                <Button variant="ghost" size="sm" onClick={() => { setShowCreateModal(false); resetClassForm() }}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <CardDescription>
                Fill in the details to {editingClass ? 'update' : 'create'} a class
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={editingClass ? handleUpdateClass : handleCreateClass} className="space-y-6">
                {/* Basic Details */}
                <div className="space-y-4">
                  <h3 className="font-semibold text-lg">Basic Details</h3>
                  
                  <div>
                    <Label htmlFor="class_name">
                      Class Name <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="class_name"
                      value={classForm.class_name}
                      onChange={(e) => {
                        const raw = e.target.value
                        const upper = raw.toUpperCase()
                        setClassForm((prev) => {
                          const next = { ...prev, class_name: raw }
                          // Try to extract class level and section from typed name
                          // Accept formats like "12A", "12 A", "Class 12 - Section A"
                          const trimmed = upper.trim()
                          const m1 = trimmed.match(/^([1-9]|1[0-2])\s*-?\s*([A-Z])$/) // 12A or 12 A
                          const m2 = trimmed.match(/^CLASS\s*([1-9]|1[0-2])\s*[- ]?\s*SECTION\s*([A-Z])$/) // CLASS 12 - SECTION A
                          const m = m1 || m2
                          if (m) {
                            const lvl = String(m[1])
                            const sec = String(m[2]).toUpperCase()
                            next.classLevel = lvl
                            next.grade = lvl
                            next.section = sec
                            next.class_name = `${lvl}${sec}`
                          }
                          return next
                        })
                      }}
                      placeholder="e.g., Grade 6"
                      className={formErrors.class_name ? 'border-red-500' : ''}
                      required
                    />
                    {formErrors.class_name && (
                      <p className="text-sm text-red-500 mt-1">{formErrors.class_name}</p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="classLevel">
                      Class <span className="text-red-500">*</span> <span className="text-gray-500 text-xs">(1 - 12)</span>
                    </Label>
                    <select
                      id="classLevel"
                      value={selectedClassLevel || ''}
                      onChange={(e) => handleClassLevelSelect(e.target.value)}
                      className={`w-full p-2 border rounded-md ${formErrors.classLevel ? 'border-red-500' : ''}`}
                      required
                    >
                      <option value="">Select Class</option>
                      {gradeOptions.map((level) => (
                        <option key={level} value={level}>
                          Class {level}
                        </option>
                      ))}
                    </select>
                    {formErrors.classLevel && (
                      <p className="text-sm text-red-500 mt-1">{formErrors.classLevel}</p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="section">
                      Section <span className="text-red-500">*</span> <span className="text-gray-500 text-xs">(A - Z)</span>
                    </Label>
                    <select
                      id="section"
                      value={classForm.section || ''}
                      onChange={(e) => handleSectionSelect(e.target.value)}
                      className={`w-full p-2 border rounded-md ${formErrors.section ? 'border-red-500' : ''}`}
                      required
                    >
                      <option value="">Select Section</option>
                      {sectionOptions.map((section) => (
                        <option key={section} value={section}>
                          Section {section}
                        </option>
                      ))}
                    </select>
                    {formErrors.section && (
                      <p className="text-sm text-red-500 mt-1">{formErrors.section}</p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="academicYear">Academic Year</Label>
                    <Input
                      id="academicYear"
                      value={classForm.academicYear}
                      onChange={(e) => setClassForm({ ...classForm, academicYear: e.target.value })}
                      placeholder="e.g., 2024-2025"
                    />
                  </div>

                  <div>
                    <Label htmlFor="capacity">
                      Capacity 
                      {selectedClassLevel && classForm.section && classForm.capacity && (
                        <span className="text-xs text-green-600 ml-2 font-medium">
                          ✓ Auto-filled: {classForm.capacity} students in Class {selectedClassLevel} Section {classForm.section}
                        </span>
                      )}
                    </Label>
                    <Input
                      id="capacity"
                      type="number"
                      value={classForm.capacity}
                      onChange={(e) => setClassForm({ ...classForm, capacity: e.target.value })}
                      placeholder="Maximum number of students"
                      className={formErrors.capacity ? 'border-red-500' : ''}
                    />
                    {formErrors.capacity && (
                      <p className="text-sm text-red-500 mt-1">{formErrors.capacity}</p>
                    )}
                    {selectedClassLevel && classForm.section && !classForm.capacity && (
                      <p className="text-xs text-gray-500 mt-1">
                        No existing students found for Class {selectedClassLevel} Section {classForm.section}. Enter capacity manually.
                      </p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="description">Description</Label>
                    <Input
                      id="description"
                      value={classForm.description}
                      onChange={(e) => setClassForm({ ...classForm, description: e.target.value })}
                      placeholder="Optional description"
                    />
                  </div>
                </div>

                {!editingClass && (
                  <>
                    {/* Teacher Assignment */}
                    <div className="space-y-4 border-t pt-4">
                      <h3 className="font-semibold text-lg">Teacher Assignment</h3>
                      
                      <div>
                        <Label htmlFor="teacher_id">
                          Class Teacher <span className="text-red-500">*</span>
                          <span className="text-sm ml-2">
                            {loading ? (
                              <span className="text-gray-500">(Loading...)</span>
                            ) : teachers.length > 0 ? (
                              <span className="text-green-600 font-medium">
                                ({teachers.length} {teachers.length === 1 ? 'teacher' : 'teachers'} available)
                              </span>
                            ) : (
                              <span className="text-yellow-600">(No teachers found)</span>
                            )}
                          </span>
                        </Label>
                        <select
                          id="teacher_id"
                          value={classForm.teacher_id}
                          onChange={(e) => {
                            console.log('[Classes] Teacher selected:', e.target.value, 'from', teachers.length, 'teachers')
                            setClassForm({ ...classForm, teacher_id: e.target.value })
                          }}
                          className={`w-full p-2 border rounded-md ${formErrors.teacher_id ? 'border-red-500' : ''}`}
                          required
                          disabled={loading}
                        >
                          <option value="">
                            {loading ? 'Loading teachers...' : `Select a teacher (${teachers.length} found)`}
                          </option>
                          {!loading && teachers && teachers.length > 0 ? (
                            teachers.map((teacher, index) => {
                              const teacherName = teacher.user?.name || teacher.name || 'Unknown'
                              const teacherEmail = teacher.user?.email || teacher.email || ''
                              const teacherId = teacher.id || `teacher-${index}`
                              const label = teacherEmail ? `${teacherName} (${teacherEmail})` : teacherName
                              return (
                                <option key={teacherId} value={teacherId}>
                                  {label}
                                </option>
                              )
                            })
                          ) : !loading ? (
                            <option value="" disabled>No teachers available - Add teachers first</option>
                          ) : null}
                        </select>
                        {formErrors.teacher_id && (
                          <p className="text-sm text-red-500 mt-1">{formErrors.teacher_id}</p>
                        )}
                        {!loading && teachers.length === 0 && (
                          <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded text-xs">
                            <p className="text-yellow-700 font-medium">
                              ⚠ No teachers found in the system
                            </p>
                            <p className="text-yellow-600 mt-1">
                              Please add teachers from the <strong>Teachers</strong> page first, then click <strong>Refresh</strong>.
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Multiple Teacher Assignment Option */}
                      {classForm.teacher_id && (
                        <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-md">
                          <div className="flex items-center justify-between mb-3">
                            <div>
                              <Label className="font-semibold">Assign Additional Teachers</Label>
                              <p className="text-xs text-gray-600 mt-1">
                                Add more teachers for different subjects to this class
                              </p>
                            </div>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setShowMultipleTeachers(!showMultipleTeachers)}
                            >
                              {showMultipleTeachers ? 'Hide' : 'Add More Teachers'}
                            </Button>
                          </div>

                          {showMultipleTeachers && (
                            <div className="space-y-4 mt-4">
                              {teacherAssignments.map((assignment, index) => (
                                <div key={index} className="p-3 bg-white border rounded-md space-y-3">
                                  <div className="flex items-center justify-between">
                                    <h4 className="font-medium text-sm">Teacher {index + 1}</h4>
                                    {teacherAssignments.length > 1 && (
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => removeTeacherAssignment(index)}
                                      >
                                        <X className="w-4 h-4 text-red-500" />
                                      </Button>
                                    )}
                                  </div>

                                  <div>
                                    <Label className="text-xs">Teacher</Label>
                                    <select
                                      value={assignment.teacher_id}
                                      onChange={(e) => updateTeacherAssignment(index, 'teacher_id', e.target.value)}
                                      className="w-full p-2 border rounded-md text-sm"
                                    >
                                      <option value="">Select teacher</option>
                                      {teachers.map((teacher) => (
                                        <option key={teacher.id} value={teacher.id}>
                                          {teacher.user?.name || teacher.name || 'Unknown'}
                                        </option>
                                      ))}
                                    </select>
                                  </div>

                                  <div>
                                    <Label className="text-xs">Subject</Label>
                                    <Input
                                      value={assignment.subject}
                                      onChange={(e) => updateTeacherAssignment(index, 'subject', e.target.value)}
                                      placeholder="e.g., Math, Science"
                                      className="text-sm"
                                    />
                                  </div>

                                  <div className="grid grid-cols-2 gap-2">
                                    <div>
                                      <Label className="text-xs">Start Time</Label>
                                      <Input
                                        type="time"
                                        value={assignment.start_time}
                                        onChange={(e) => updateTeacherAssignment(index, 'start_time', e.target.value)}
                                        className="text-sm"
                                      />
                                    </div>
                                    <div>
                                      <Label className="text-xs">End Time</Label>
                                      <Input
                                        type="time"
                                        value={assignment.end_time}
                                        onChange={(e) => updateTeacherAssignment(index, 'end_time', e.target.value)}
                                        className="text-sm"
                                      />
                                    </div>
                                  </div>

                                  <div>
                                    <Label className="text-xs">Days</Label>
                                    <div className="grid grid-cols-4 gap-1 mt-1">
                                      {daysOfWeek.map((day) => (
                                        <label
                                          key={day.value}
                                          className="flex items-center space-x-1 text-xs"
                                        >
                                          <input
                                            type="checkbox"
                                            checked={assignment.days.includes(day.value)}
                                            onChange={() => toggleTeacherDay(index, day.value)}
                                            className="w-3 h-3"
                                          />
                                          <span>{day.label.substring(0, 3)}</span>
                                        </label>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                              ))}

                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={addTeacherAssignment}
                                className="w-full"
                              >
                                <Plus className="w-4 h-4 mr-1" />
                                Add Another Teacher
                              </Button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Subjects */}
                    <div className="space-y-4 border-t pt-4">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-lg">Subjects</h3>
                        <Button type="button" variant="outline" size="sm" onClick={addSubjectField}>
                          <Plus className="w-4 h-4 mr-1" />
                          Add Subject
                        </Button>
                      </div>
                      
                      {classForm.subjects.map((subject, index) => (
                        <div key={index} className="flex items-center space-x-2">
                          <Input
                            value={subject}
                            onChange={(e) => updateSubject(index, e.target.value)}
                            placeholder={`Subject ${index + 1} (e.g., Math, Science, English)`}
                            className={formErrors.subjects && index === 0 ? 'border-red-500' : ''}
                          />
                          {classForm.subjects.length > 1 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => removeSubjectField(index)}
                            >
                              <X className="w-4 h-4 text-red-500" />
                            </Button>
                          )}
                        </div>
                      ))}
                      {formErrors.subjects && (
                        <p className="text-sm text-red-500">{formErrors.subjects}</p>
                      )}
                    </div>

                    {/* Schedule */}
                    <div className="space-y-4 border-t pt-4">
                      <h3 className="font-semibold text-lg">Schedule (Optional)</h3>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="start_time">Start Time</Label>
                          <Input
                            id="start_time"
                            type="time"
                            value={classForm.start_time}
                            onChange={(e) => setClassForm({ ...classForm, start_time: e.target.value })}
                            className={formErrors.time ? 'border-red-500' : ''}
                          />
                        </div>
                        <div>
                          <Label htmlFor="end_time">End Time</Label>
                          <Input
                            id="end_time"
                            type="time"
                            value={classForm.end_time}
                            onChange={(e) => setClassForm({ ...classForm, end_time: e.target.value })}
                            className={formErrors.time ? 'border-red-500' : ''}
                          />
                        </div>
                      </div>
                      {formErrors.time && (
                        <p className="text-sm text-red-500">{formErrors.time}</p>
                      )}

                      <div>
                        <Label>Days of Week</Label>
                        <div className="grid grid-cols-4 gap-2 mt-2">
                          {daysOfWeek.map((day) => (
                            <label
                              key={day.value}
                              className="flex items-center space-x-2 p-2 border rounded-md cursor-pointer hover:bg-gray-50"
                            >
                              <input
                                type="checkbox"
                                checked={classForm.days.includes(day.value)}
                                onChange={() => toggleDay(day.value)}
                                className="w-4 h-4"
                              />
                              <span className="text-sm">{day.label}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {editingClass && (
                  <div className="space-y-4 border-t pt-4">
                    <h3 className="font-semibold text-lg">Class Teacher</h3>
                    <div>
                      <Label htmlFor="edit_teacher_id">
                        Change Class Teacher <span className="text-red-500">*</span>
                        <span className="text-sm ml-2">
                          {loading ? (
                            <span className="text-gray-500">(Loading...)</span>
                          ) : teachers.length > 0 ? (
                            <span className="text-green-600 font-medium">
                              ({teachers.length} {teachers.length === 1 ? 'teacher' : 'teachers'} available)
                            </span>
                          ) : (
                            <span className="text-yellow-600">(No teachers found)</span>
                          )}
                        </span>
                      </Label>
                      <select
                        id="edit_teacher_id"
                        value={editTeacherId}
                        onChange={(e) => setEditTeacherId(e.target.value)}
                        className={`w-full p-2 border rounded-md ${formErrors.teacher_id ? 'border-red-500' : ''}`}
                        required
                        disabled={loading}
                      >
                        <option value="">
                          {loading ? 'Loading teachers...' : `Select a teacher (${teachers.length} found)`}
                        </option>
                        {!loading && teachers && teachers.length > 0 ? (
                          teachers.map((teacher, index) => {
                            const teacherName = teacher.user?.name || teacher.name || 'Unknown'
                            const teacherEmail = teacher.user?.email || teacher.email || ''
                            const teacherId = teacher.id || `teacher-${index}`
                            const label = teacherEmail ? `${teacherName} (${teacherEmail})` : teacherName
                            return (
                              <option key={teacherId} value={teacherId}>
                                {label}
                              </option>
                            )
                          })
                        ) : !loading ? (
                          <option value="" disabled>No teachers available - Add teachers first</option>
                        ) : null}
                      </select>
                      {formErrors.teacher_id && (
                        <p className="text-sm text-red-500 mt-1">{formErrors.teacher_id}</p>
                      )}
                      {!loading && teachers.length === 0 && (
                        <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded text-xs">
                          <p className="text-yellow-700 font-medium">
                            ⚠ No teachers found in the system
                          </p>
                          <p className="text-yellow-600 mt-1">
                            Please add teachers from the <strong>Teachers</strong> page first, then click <strong>Refresh</strong>.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Form Actions */}
                <div className="flex space-x-2 pt-4 border-t">
                  <Button type="submit" className="flex-1">
                    {editingClass ? 'Update Class' : 'Create Class'}
                  </Button>
                  <Button type="button" variant="outline" onClick={() => { setShowCreateModal(false); resetClassForm() }}>
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Assign Student Modal */}
      {showAssignStudentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Assign Student to Class</CardTitle>
                <Button variant="ghost" size="sm" onClick={() => { setShowAssignStudentModal(false); resetStudentAssignment() }}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAssignStudent} className="space-y-4">
                <div>
                  <Label>Students *</Label>
                  {(() => {
                    const selectedClassId = studentAssignment.classId
                    const selectedClass = classes.find(c => c.id === selectedClassId)
                    const eligible = (Array.isArray(students) ? students : []).filter((s) => {
                      if (!selectedClass) return false
                      if (s.classId === selectedClassId) return false // exclude already in the class
                      // only unassigned students allowed for assignment
                      if (s.classId) return false
                      const clsGrade = String(selectedClass.grade || '').trim().toUpperCase()
                      const clsSection = String(selectedClass.section || '').trim().toUpperCase()
                      const stuGrade = String(s.grade || '').trim().toUpperCase()
                      const combined = clsSection ? `${clsGrade}${clsSection}` : clsGrade
                      return stuGrade === clsGrade || stuGrade === combined
                    })

                    const toggleAll = () => {
                      const next = !selectAllStudents
                      setSelectAllStudents(next)
                      setSelectedStudentIds(next ? eligible.map(s => s.id) : [])
                    }

                    const toggleOne = (id) => {
                      setSelectedStudentIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
                    }

                    return (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">Eligible: {eligible.length}</span>
                          <label className="flex items-center gap-2 text-sm cursor-pointer">
                            <input type="checkbox" checked={selectAllStudents} onChange={toggleAll} />
                            <span>Select All</span>
                          </label>
                        </div>
                        <div className="max-h-64 overflow-auto border rounded-md p-2 space-y-1">
                          {eligible.length === 0 && (
                            <p className="text-xs text-gray-500">No eligible students to assign.</p>
                          )}
                          {eligible.map((s) => (
                            <label key={s.id} className="flex items-center gap-2 p-1 rounded hover:bg-gray-50 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={selectedStudentIds.includes(s.id)}
                                onChange={() => toggleOne(s.id)}
                              />
                              <span className="text-sm">
                                {s.user?.name || s.name || 'Unknown'} {s.rollNo ? `(${s.rollNo})` : ''}
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                    )
                  })()}
                </div>
                <div className="flex space-x-2">
                  <Button type="submit" className="flex-1">Assign</Button>
                  <Button type="button" variant="outline" onClick={() => { setShowAssignStudentModal(false); resetStudentAssignment() }}>
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}

export default Classes
