import { useState, useEffect, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { studentsAPI } from '../../services/api'
import { formatDate, formatPhone } from '../../utils/formatters'
import { Users, Plus, Edit, Trash2, Search, UserPlus, X } from 'lucide-react'

const countryCodes = ['+91', '+1', '+44', '+61', '+81', '+971', '+49', '+33', '+86']

const schema = yup.object({
  firstName: yup.string().required('First name is required'),
  middleName: yup.string().optional(),
  lastName: yup.string().required('Last name is required'),
  email: yup.string().email('Invalid email').required('Email is required'),
  password: yup.string().min(6, 'Password must be at least 6 characters').required('Password is required'),
  class: yup.string().required('Class is required'),
  section: yup.string().optional(),
  rollNumber: yup.string().required('Roll number is required'),
  admissionNumber: yup.string().optional(),
  registrationNumber: yup.string().optional(),
  subjects: yup.array().optional(),
  gender: yup.string().optional(),
  phone: yup.string().optional(),
  phoneCode: yup.string().optional(),
  address: yup.string().optional(),
  parentName: yup.string().optional(),
  parentPhone: yup.string().optional(),
  parentPhoneCode: yup.string().optional(),
  guardianName: yup.string().optional(),
  guardianPhone: yup.string().optional(),
  guardianPhoneCode: yup.string().optional(),
  dateOfBirth: yup.string().optional()
})

const AdminStudents = () => {
  const [students, setStudents] = useState([])
  const [filteredStudents, setFilteredStudents] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedClass, setSelectedClass] = useState('all')
  const [selectedSection, setSelectedSection] = useState('all')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingStudent, setEditingStudent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    watch
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      firstName: '',
      middleName: '',
      lastName: '',
      email: '',
      password: '',
      class: '',
      section: '',
      rollNumber: '',
      admissionNumber: '',
      registrationNumber: '',
      subjects: [],
      gender: '',
      phone: '',
      phoneCode: '+91',
      address: '',
      parentName: '',
      parentPhone: '',
      parentPhoneCode: '+91',
      guardianName: '',
      guardianPhone: '',
      guardianPhoneCode: '+91',
      dateOfBirth: ''
    }
  })

  const fetchStudents = async () => {
    try {
      const response = await studentsAPI.getAll()
      console.log('Students API response:', response)
      setStudents(Array.isArray(response?.data?.data) ? response.data.data : [])
    } catch (error) {
      console.error('Error fetching students:', error)
      setStudents([])
    } finally {
      setLoading(false)
    }
  }

  // Generate classes 1-12 for dropdown
  const classes = Array.from({ length: 12 }, (_, i) => String(i + 1))
  
  // Generate sections A-Z for dropdown
  const sections = Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i))

  // Get unique classes from registered students
  const registeredClasses = Array.from(
    new Set(
      students
        .map(student => student.grade || student.class)
        .filter(Boolean)
        .sort((a, b) => {
          // Sort numerically if both are numbers, otherwise alphabetically
          const numA = parseInt(a)
          const numB = parseInt(b)
          if (!isNaN(numA) && !isNaN(numB)) {
            return numA - numB
          }
          return a.localeCompare(b)
        })
    )
  )

  // Get unique sections from registered students (filtered by selected class if any)
  const getAvailableSections = () => {
    let studentsToCheck = students
    if (selectedClass !== 'all') {
      studentsToCheck = students.filter(s => s.grade === selectedClass || s.class === selectedClass)
    }
    return Array.from(
      new Set(
        studentsToCheck
          .map(student => student.section)
          .filter(Boolean)
          .sort()
      )
    )
  }
  const availableSections = getAvailableSections()

  // Helper function to focus form instantly (modal appears instantly)
  const focusForm = useCallback(() => {
    requestAnimationFrame(() => {
      setTimeout(() => {
        const formCard = document.querySelector('[data-student-form]')
        if (formCard) {
          // Add a subtle highlight animation to draw attention
          formCard.style.transition = 'box-shadow 0.2s ease, transform 0.2s ease'
          formCard.style.boxShadow = '0 0 0 2px rgba(59, 130, 246, 0.2)'
          formCard.style.transform = 'scale(1.01)'
          setTimeout(() => {
            formCard.style.boxShadow = ''
            formCard.style.transform = ''
          }, 300)

          // Focus on first input field instantly
          const firstInput = formCard.querySelector('input[name="firstName"]')
          if (firstInput) {
            firstInput.focus()
          }
        }
      }, 50)
    })
  }, [])

  useEffect(() => {
    fetchStudents()
  }, [])

  // Focus form when it opens (instant, no scrolling)
  useEffect(() => {
    if (isFormOpen) {
      focusForm()
    }
  }, [isFormOpen, focusForm])

  useEffect(() => {
    let filtered = Array.isArray(students) ? [...students] : []

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(student =>
        student.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.user?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.rollNo?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    // Filter by class
    if (selectedClass !== 'all') {
      filtered = filtered.filter(student => student.grade === selectedClass || student.class === selectedClass)
    }

    // Filter by section
    if (selectedSection !== 'all') {
      filtered = filtered.filter(student => student.section === selectedSection)
    }

    setFilteredStudents(filtered)
  }, [students, searchTerm, selectedClass, selectedSection])

  const onSubmit = async (data) => {
    setSaving(true)
    try {
      // Prepare student data - Map frontend fields to backend API format
      // Frontend -> Backend mapping:
      // - name -> name (User.name and Student.name)
      // - email -> email (User.email)
      // - password -> password (hashed and stored as User.passwordHash)
      // - rollNumber -> rollNumber (stored as Student.rollNo)
      // - class -> class (stored as Student.grade)
      // - subjects -> subjects (stored as Student.subjects JSON array)
      // - gender -> gender (Student.gender)
      // - phone -> phone (Student.phone)
      // - address -> address (Student.address)
      // - parentName -> parentName (Student.parentName)
      // - parentPhone -> parentPhone (Student.parentPhone)
      // - dateOfBirth -> dateOfBirth (Student.dateOfBirth)
      
      const subjectsArray = Array.isArray(data.subjects) 
        ? data.subjects 
        : (data.subjects ? [data.subjects] : [])
      
      const fullName = [data.firstName, data.middleName, data.lastName].filter(Boolean).join(' ').trim()
      const getCombinedPhone = (code, number) => {
        const trimmed = String(number || '').trim()
        const c = String(code || '+91').trim()
        if (!trimmed) return ''
        return trimmed.startsWith('+') ? trimmed : `${c}${trimmed}`
      }
      
      const studentData = {
        email: data.email.trim(),
        password: data.password || 'password123',
        name: fullName,
        rollNumber: data.rollNumber.trim(),
        ...(data.admissionNumber && { admissionNumber: data.admissionNumber.trim() }),
        ...(data.registrationNumber && { registrationNumber: data.registrationNumber.trim() }),
        class: data.class,
        ...(data.section && { section: data.section }),
        ...(subjectsArray.length > 0 && { subjects: subjectsArray }),
        ...(data.gender && { gender: data.gender }),
        ...(data.phone && { phone: getCombinedPhone(data.phoneCode, data.phone) }),
        ...(data.address && { address: data.address.trim() }),
        ...(data.parentName && { parentName: data.parentName.trim() }),
        ...(data.parentPhone && { parentPhone: getCombinedPhone(data.parentPhoneCode, data.parentPhone) }),
        ...(data.guardianName && { guardianName: data.guardianName.trim() }),
        ...(data.guardianPhone && { guardianPhone: getCombinedPhone(data.guardianPhoneCode, data.guardianPhone) }),
        ...(data.dateOfBirth && { dateOfBirth: data.dateOfBirth })
      }

      console.log('Submitting student data:', studentData)
      console.log('Field mapping:', {
        frontend: {
          name: data.name,
          email: data.email,
          rollNumber: data.rollNumber,
          class: data.class
        },
        backend: {
          name: studentData.name,
          email: studentData.email,
          rollNumber: studentData.rollNumber,
          class: studentData.class
        }
      })

      if (editingStudent) {
        const response = await studentsAPI.update(editingStudent.id, studentData)
        console.log('Update response:', response)
        alert('Student updated successfully!')
      } else {
        const response = await studentsAPI.create(studentData)
        console.log('Create response:', response)
        alert('Student created successfully!')
      }

      await fetchStudents()
      handleCloseForm()
    } catch (error) {
      console.error('Error saving student:', error)
      console.error('Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        stack: error.stack
      })
      
      const errorMessage = error.response?.data?.message 
        || error.response?.data?.error 
        || error.message 
        || 'Failed to save student. Please try again.'
      alert(`Error: ${errorMessage}`)
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (student) => {
    setEditingStudent(student)
    const parts = String(student.name || '').trim().split(/\s+/)
    setValue('firstName', parts[0] || '')
    setValue('middleName', parts.length > 2 ? parts.slice(1, -1).join(' ') : '')
    setValue('lastName', parts.length > 1 ? parts[parts.length - 1] : '')
    setValue('email', student.user?.email || '')
    setValue('rollNumber', student.rollNo || '')
    setValue('class', student.grade || '')
    setValue('section', student.section || '')
    // Handle subjects array - convert from JSON if stored as array
    let studentSubjects = []
    if (student.subjects) {
      try {
        studentSubjects = Array.isArray(student.subjects) 
          ? student.subjects 
          : (typeof student.subjects === 'string' ? JSON.parse(student.subjects) : [])
      } catch (e) {
        studentSubjects = student.subject ? [student.subject] : []
      }
    } else if (student.subject) {
      studentSubjects = [student.subject]
    }
    setValue('subjects', studentSubjects)
    setValue('gender', student.gender || '')
    // Attempt to split existing phone into code and number; fallback to number only
    const splitPhone = (p) => {
      const s = String(p || '')
      if (s.startsWith('+')) {
        const match = s.match(/^(\+\d{1,3})(.*)$/)
        return match ? { code: match[1], num: match[2].trim() } : { code: '+91', num: s }
      }
      return { code: '+91', num: s }
    }
    const phoneParts = splitPhone(student.phone)
    setValue('phoneCode', countryCodes.includes(phoneParts.code) ? phoneParts.code : '+91')
    setValue('phone', phoneParts.num)
    setValue('address', student.address || '')
    setValue('parentName', student.parentName || '')
    const pParts = splitPhone(student.parentPhone)
    setValue('parentPhoneCode', countryCodes.includes(pParts.code) ? pParts.code : '+91')
    setValue('parentPhone', pParts.num)
    setValue('guardianName', student.guardianName || '')
    const gParts = splitPhone(student.guardianPhone)
    setValue('guardianPhoneCode', countryCodes.includes(gParts.code) ? gParts.code : '+91')
    setValue('guardianPhone', gParts.num)
    setValue('dateOfBirth', student.dateOfBirth ? new Date(student.dateOfBirth).toISOString().split('T')[0] : '')
    setIsFormOpen(true)
  }

  const handleDelete = async (studentId) => {
    if (window.confirm('Are you sure you want to delete this student?')) {
      try {
        await studentsAPI.delete(studentId)
        await fetchStudents()
      } catch (error) {
        console.error('Error deleting student:', error)
      }
    }
  }

  const handleCloseForm = () => {
    setIsFormOpen(false)
    setEditingStudent(null)
    reset()
  }

  const studentStats = {
    total: students.length,
    byClass: students.reduce((acc, student) => {
      acc[student.class] = (acc[student.class] || 0) + 1
      return acc
    }, {}),
    recentAdmissions: students.filter(student => {
      const admissionDate = new Date(student.admissionDate)
      const thirtyDaysAgo = new Date()
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
      return admissionDate > thirtyDaysAgo
    }).length
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading students...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Student Management</h1>
          <p className="text-gray-600">Manage student records and information</p>
        </div>
        <Button
          onClick={() => {
            console.log('Add Student button clicked')
            setEditingStudent(null) // Ensure we're in add mode, not edit mode
            reset({
              firstName: '',
              middleName: '',
              lastName: '',
              email: '',
              password: '',
              class: '',
              section: '',
              rollNumber: '',
              subjects: [],
              gender: '',
              phone: '',
              address: '',
              parentName: '',
              parentPhone: '',
              dateOfBirth: ''
            }) // Reset form with default values
            setIsFormOpen(true) // Open form after reset
            // Form focus will be handled by useEffect when isFormOpen changes
            console.log('Form opened for adding new student')
          }}
          className="flex items-center space-x-2"
        >
          <Plus className="w-4 h-4" />
          <span>Add Student</span>
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Students</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{studentStats.total}</div>
            <p className="text-xs text-muted-foreground">Enrolled students</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Classes</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{Object.keys(studentStats.byClass).length}</div>
            <p className="text-xs text-muted-foreground">Different classes</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Recent Admissions</CardTitle>
            <UserPlus className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{studentStats.recentAdmissions}</div>
            <p className="text-xs text-muted-foreground">Last 30 days</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Largest Class</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Math.max(...Object.values(studentStats.byClass))}
            </div>
            <p className="text-xs text-muted-foreground">Students in class</p>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filter */}
      <Card>
        <CardHeader>
          <CardTitle>Search & Filter</CardTitle>
          <CardDescription>Find and filter students</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  type="text"
                  placeholder="Search by name, email, or roll number..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="sm:w-48">
              <select
                value={selectedClass}
                onChange={(e) => {
                  setSelectedClass(e.target.value)
                  setSelectedSection('all') // Reset section filter when class changes
                }}
                className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Classes ({students.length})</option>
                {registeredClasses.length > 0 ? (
                  registeredClasses.map(cls => {
                    const classCount = students.filter(s => (s.grade === cls || s.class === cls)).length
                    return (
                      <option key={cls} value={cls}>
                        Class {cls} ({classCount})
                      </option>
                    )
                  })
                ) : (
                  classes.map(cls => (
                  <option key={cls} value={cls}>Class {cls}</option>
                  ))
                )}
              </select>
            </div>
            {availableSections.length > 0 && (
              <div className="sm:w-48">
                <select
                  value={selectedSection}
                  onChange={(e) => setSelectedSection(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Sections</option>
                  {availableSections.map(sec => {
                    let sectionCount = students.filter(s => s.section === sec).length
                    if (selectedClass !== 'all') {
                      sectionCount = students.filter(s => 
                        s.section === sec && (s.grade === selectedClass || s.class === selectedClass)
                      ).length
                    }
                    return (
                      <option key={sec} value={sec}>
                        Section {sec} ({sectionCount})
                      </option>
                    )
                  })}
                </select>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Student Form Modal */}
      {isFormOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50 backdrop-blur-sm"
          onClick={(e) => {
            // Close modal if clicking on backdrop
            if (e.target === e.currentTarget) {
              handleCloseForm()
            }
          }}
        >
          <Card 
            data-student-form
            className="w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <CardHeader className="relative">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>{editingStudent ? 'Edit Student' : 'Add New Student'}</CardTitle>
                  <CardDescription>
                    {editingStudent ? 'Update student information' : 'Enter student details'}
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={handleCloseForm}
                  className="absolute right-4 top-4"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
            <form onSubmit={handleSubmit(onSubmit, (errors) => {
              console.log('Form validation errors:', errors)
              // Scroll to first error
              const firstErrorField = Object.keys(errors)[0]
              if (firstErrorField) {
                const errorElement = document.querySelector(`[name="${firstErrorField}"]`)
                if (errorElement) {
                  errorElement.scrollIntoView({ behavior: 'smooth', block: 'center' })
                  errorElement.focus()
                }
              }
            })} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="firstName">First Name *</Label>
                    <Input
                      id="firstName"
                      name="firstName"
                      {...register('firstName')}
                      placeholder="First name"
                      className={errors.firstName ? 'border-red-500' : ''}
                    />
                    {errors.firstName && (
                      <p className="text-sm text-red-500 mt-1">{errors.firstName.message}</p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="middleName">Middle Name</Label>
                    <Input
                      id="middleName"
                      name="middleName"
                      {...register('middleName')}
                      placeholder="Middle name (optional)"
                      className={errors.middleName ? 'border-red-500' : ''}
                    />
                  </div>
                <div>
                    <Label htmlFor="lastName">Last Name *</Label>
                  <Input
                      id="lastName"
                      name="lastName"
                      {...register('lastName')}
                      placeholder="Last name"
                      className={errors.lastName ? 'border-red-500' : ''}
                  />
                    {errors.lastName && (
                      <p className="text-sm text-red-500 mt-1">{errors.lastName.message}</p>
                  )}
                  </div>
                </div>

                <div>
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    {...register('email')}
                    placeholder="Enter student's email address"
                    className={errors.email ? 'border-red-500' : ''}
                  />
                  {errors.email && (
                    <p className="text-sm text-red-500 mt-1">{errors.email.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    {...register('password')}
                    placeholder="Default: password123"
                    className={errors.password ? 'border-red-500' : ''}
                  />
                  {errors.password && (
                    <p className="text-sm text-red-500 mt-1">{errors.password.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="class">Class *</Label>
                  <select
                    id="class"
                    name="class"
                    {...register('class')}
                    className={`w-full p-2 border rounded-md ${errors.class ? 'border-red-500' : 'border-gray-300'}`}
                  >
                    <option value="">Select Class</option>
                    {classes.map(cls => (
                      <option key={cls} value={cls}>Class {cls}</option>
                    ))}
                  </select>
                  {errors.class && (
                    <p className="text-sm text-red-500 mt-1">{errors.class.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="section">Section</Label>
                  <select
                    id="section"
                    name="section"
                    {...register('section')}
                    className={`w-full p-2 border rounded-md ${errors.section ? 'border-red-500' : 'border-gray-300'}`}
                  >
                    <option value="">Select Section</option>
                    {sections.map(sec => (
                      <option key={sec} value={sec}>Section {sec}</option>
                    ))}
                  </select>
                  {errors.section && (
                    <p className="text-sm text-red-500 mt-1">{errors.section.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="rollNumber">Roll Number *</Label>
                  <Input
                    id="rollNumber"
                    name="rollNumber"
                    {...register('rollNumber')}
                    placeholder="Enter roll number"
                    className={errors.rollNumber ? 'border-red-500' : ''}
                  />
                  {errors.rollNumber && (
                    <p className="text-sm text-red-500 mt-1">{errors.rollNumber.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="admissionNumber">Admission Number</Label>
                  <Input
                    id="admissionNumber"
                    {...register('admissionNumber')}
                    placeholder="Enter admission number"
                  />
                </div>

                <div>
                  <Label htmlFor="registrationNumber">Registration Number</Label>
                  <Input
                    id="registrationNumber"
                    {...register('registrationNumber')}
                    placeholder="Enter registration number"
                  />
                </div>

                <div className="md:col-span-2">
                  <Label>Subjects</Label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-2 p-3 border rounded-md">
                    {['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English', 'History'].map(subject => (
                      <label key={subject} className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          value={subject}
                          checked={watch('subjects')?.includes(subject) || false}
                          onChange={(e) => {
                            const currentSubjects = watch('subjects') || []
                            if (e.target.checked) {
                              setValue('subjects', [...currentSubjects, subject])
                            } else {
                              setValue('subjects', currentSubjects.filter(s => s !== subject))
                            }
                          }}
                          className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                        />
                        <span className="text-sm text-gray-700">{subject}</span>
                      </label>
                    ))}
                  </div>
                  {errors.subjects && (
                    <p className="text-sm text-red-500 mt-1">{errors.subjects.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="gender">Gender</Label>
                  <select
                    id="gender"
                    {...register('gender')}
                    className={`w-full p-2 border rounded-md ${errors.gender ? 'border-red-500' : 'border-gray-300'}`}
                  >
                    <option value="">Select Gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                  {errors.gender && (
                    <p className="text-sm text-red-500 mt-1">{errors.gender.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="phone">Phone</Label>
                  <div className="flex">
                    <select
                      {...register('phoneCode')}
                      className="p-2 border border-r-0 rounded-l-md bg-white"
                      defaultValue="+91"
                    >
                      {countryCodes.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  <Input
                    id="phone"
                    {...register('phone')}
                      className={`rounded-l-none ${errors.phone ? 'border-red-500' : ''}`}
                      placeholder="Enter phone number"
                  />
                  </div>
                  {errors.phone && (
                    <p className="text-sm text-red-500 mt-1">{errors.phone.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="dateOfBirth">Date of Birth</Label>
                  <Input
                    id="dateOfBirth"
                    type="date"
                    {...register('dateOfBirth')}
                    className={errors.dateOfBirth ? 'border-red-500' : ''}
                  />
                  {errors.dateOfBirth && (
                    <p className="text-sm text-red-500 mt-1">{errors.dateOfBirth.message}</p>
                  )}
                </div>

                <div className="md:col-span-2">
                  <Label htmlFor="address">Address</Label>
                  <Input
                    id="address"
                    {...register('address')}
                    className={errors.address ? 'border-red-500' : ''}
                  />
                  {errors.address && (
                    <p className="text-sm text-red-500 mt-1">{errors.address.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="parentName">Parent Name</Label>
                  <Input
                    id="parentName"
                    {...register('parentName')}
                    className={errors.parentName ? 'border-red-500' : ''}
                  />
                  {errors.parentName && (
                    <p className="text-sm text-red-500 mt-1">{errors.parentName.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="parentPhone">Parent Phone</Label>
                  <div className="flex">
                    <select
                      {...register('parentPhoneCode')}
                      className="p-2 border border-r-0 rounded-l-md bg-white"
                      defaultValue="+91"
                    >
                      {countryCodes.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  <Input
                    id="parentPhone"
                    {...register('parentPhone')}
                      className={`rounded-l-none ${errors.parentPhone ? 'border-red-500' : ''}`}
                      placeholder="Enter phone number"
                  />
                  </div>
                  {errors.parentPhone && (
                    <p className="text-sm text-red-500 mt-1">{errors.parentPhone.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="guardianName">Guardian Name</Label>
                  <Input
                    id="guardianName"
                    {...register('guardianName')}
                    placeholder="If different from parent"
                    className={errors.guardianName ? 'border-red-500' : ''}
                  />
                  {errors.guardianName && (
                    <p className="text-sm text-red-500 mt-1">{errors.guardianName.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="guardianPhone">Guardian Phone</Label>
                  <div className="flex">
                    <select
                      {...register('guardianPhoneCode')}
                      className="p-2 border border-r-0 rounded-l-md bg-white"
                      defaultValue="+91"
                    >
                      {countryCodes.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                    <Input
                      id="guardianPhone"
                      {...register('guardianPhone')}
                      placeholder="Alternate contact"
                      className={`rounded-l-none ${errors.guardianPhone ? 'border-red-500' : ''}`}
                    />
                  </div>
                  {errors.guardianPhone && (
                    <p className="text-sm text-red-500 mt-1">{errors.guardianPhone.message}</p>
                  )}
                </div>
              </div>

              <div className="flex justify-end space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCloseForm}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={saving}
                >
                  {saving ? 'Saving...' : editingStudent ? 'Update' : 'Add Student'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
        </div>
      )}

      {/* Students List */}
      <Card>
        <CardHeader>
          <CardTitle>Students List</CardTitle>
          <CardDescription>All registered students</CardDescription>
        </CardHeader>
        <CardContent>
          {filteredStudents.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3">Name</th>
                    <th className="text-left p-3">Class</th>
                    <th className="text-left p-3">Roll No.</th>
                    <th className="text-left p-3">Gender</th>
                    <th className="text-left p-3">Email</th>
                    <th className="text-left p-3">Phone</th>
                    <th className="text-left p-3">Parent</th>
                    <th className="text-right p-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map(student => (
                    <tr key={student.id} className="border-b hover:bg-gray-50">
                      <td className="p-3">
                        <div>
                          <p className="font-medium">{student.name || 'N/A'}</p>
                          <p className="text-sm text-gray-600">DOB: {student.dateOfBirth ? formatDate(student.dateOfBirth) : 'N/A'}</p>
                        </div>
                      </td>
                      <td className="p-3 font-medium">
                        {student.grade || student.class || 'N/A'}
                        {student.section && ` - ${student.section}`}
                      </td>
                      <td className="p-3">{student.rollNo || 'N/A'}</td>
                      <td className="p-3">{student.gender || 'N/A'}</td>
                      <td className="p-3">{student.user?.email || 'N/A'}</td>
                      <td className="p-3">{student.phone ? formatPhone(student.phone) : 'N/A'}</td>
                      <td className="p-3">
                        <div>
                          <p className="font-medium">{student.parentName || 'N/A'}</p>
                          <p className="text-sm text-gray-600">{student.parentPhone ? formatPhone(student.parentPhone) : 'N/A'}</p>
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="flex justify-end space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEdit(student)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDelete(student.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12">
              <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 text-lg mb-2">No students found</p>
              <p className="text-gray-400">Add your first student to get started</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default AdminStudents
