import { useState, useEffect, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { teachersAPI } from '../../services/api'
import { formatDate, formatPhone } from '../../utils/formatters'
import { GraduationCap, Plus, Edit, Trash2, Search, UserPlus, X } from 'lucide-react'

const schema = yup.object({
  firstName: yup.string().required('First name is required'),
  middleName: yup.string().optional(),
  lastName: yup.string().required('Last name is required'),
  email: yup.string().email('Invalid email').required('Email is required'),
  password: yup.string().min(6, 'Password must be at least 6 characters').required('Password is required'),
  subjects: yup.array().min(1, 'At least one subject is required').required('Subjects are required'),
  classes: yup.array().min(1, 'At least one class is required').required('Classes are required'),
  phone: yup.string().required('Phone is required'),
  address: yup.string().required('Address is required'),
  qualification: yup.string().required('Qualification is required'),
  experience: yup.number().positive('Experience must be positive').required('Experience is required')
})

const AdminTeachers = () => {
  const [teachers, setTeachers] = useState([])
  const [filteredTeachers, setFilteredTeachers] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedSubject, setSelectedSubject] = useState('all')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingTeacher, setEditingTeacher] = useState(null)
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
      subjects: [],
      classes: [],
      gender: '',
      phone: '',
      address: '',
      qualification: '',
      experience: 0
    }
  })

  const fetchTeachers = async () => {
    try {
      const response = await teachersAPI.getAll()
      console.log('Teachers API response:', response?.data)
      const teachersData = Array.isArray(response?.data?.data) ? response.data.data : []
      console.log('Teachers data length:', teachersData.length)
      console.log('First teacher:', teachersData[0])
      setTeachers(teachersData)
    } catch (error) {
      console.error('Error fetching teachers:', error)
      setTeachers([])
    } finally {
      setLoading(false)
    }
  }

  const subjects = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English', 'History', 'Geography', 'Computer Science']
  const classes = ['10A', '10B', '11A', '11B', '12A', '12B']

  // Helper function to focus form instantly (modal appears instantly)
  const focusForm = useCallback(() => {
    requestAnimationFrame(() => {
      setTimeout(() => {
        const formCard = document.querySelector('[data-teacher-form]')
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
    fetchTeachers()
  }, [])

  // Focus form when it opens (instant, no scrolling)
  useEffect(() => {
    if (isFormOpen) {
      focusForm()
    }
  }, [isFormOpen, focusForm])

  useEffect(() => {
    let filtered = Array.isArray(teachers) ? [...teachers] : []

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(teacher =>
        (teacher.name || teacher.user?.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (teacher.user?.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (teacher.department || '').toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    // Filter by subject
    if (selectedSubject !== 'all') {
      filtered = filtered.filter(teacher => teacher.department === selectedSubject)
    }

    setFilteredTeachers(filtered)
  }, [teachers, searchTerm, selectedSubject])

  const onSubmit = async (data) => {
    setSaving(true)
    try {
      const fullName = [data.firstName, data.middleName, data.lastName].filter(Boolean).join(' ').trim()
      const combine = (code, num) => {
        const n = String(num || '').trim()
        const c = String(code || '+91').trim()
        if (!n) return ''
        return n.startsWith('+') ? n : `${c}${n}`
      }
      const teacherData = {
        email: data.email,
        password: data.password,
        name: fullName,
        subjects: Array.isArray(data.subjects) ? data.subjects : (data.subjects ? [data.subjects] : []),
        classes: Array.isArray(data.classes) ? data.classes : (data.classes ? [data.classes] : []),
        gender: data.gender,
        phone: combine(data.phoneCode, data.phone),
        address: data.address,
        qualification: data.qualification,
        experience: data.experience
      }

      console.log('Creating teacher with data:', teacherData)

      if (editingTeacher) {
        const response = await teachersAPI.update(editingTeacher.id, teacherData)
        console.log('Update response:', response)
        alert('Teacher updated successfully!')
      } else {
        const response = await teachersAPI.create(teacherData)
        console.log('Create response:', response)
        alert('Teacher created successfully! You can now login with the provided email and password.')
      }

      await fetchTeachers()
      handleCloseForm()
    } catch (error) {
      console.error('Error saving teacher:', error)
      console.error('Error response:', error.response?.data)
      alert(`Error: ${error.response?.data?.message || error.message}`)
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (teacher) => {
    setEditingTeacher(teacher)
    // Map the data structure to form fields
    const full = String(teacher.name || teacher.user?.name || '').trim()
    const parts = full ? full.split(/\s+/) : []
    setValue('firstName', parts[0] || '')
    setValue('middleName', parts.length > 2 ? parts.slice(1, -1).join(' ') : '')
    setValue('lastName', parts.length > 1 ? parts[parts.length - 1] : '')
    setValue('email', teacher.user?.email || '')
    // Handle subjects array - convert from JSON if stored as array
    let teacherSubjects = []
    if (teacher.subjects) {
      try {
        teacherSubjects = Array.isArray(teacher.subjects) 
          ? teacher.subjects 
          : (typeof teacher.subjects === 'string' ? JSON.parse(teacher.subjects) : [])
      } catch (e) {
        teacherSubjects = teacher.department ? [teacher.department] : []
      }
    } else if (teacher.department) {
      teacherSubjects = [teacher.department]
    }
    setValue('subjects', teacherSubjects)
    
    // Handle classes array - convert from JSON if stored as array
    let teacherClasses = []
    if (teacher.classes) {
      try {
        teacherClasses = Array.isArray(teacher.classes) 
          ? teacher.classes 
          : (typeof teacher.classes === 'string' ? JSON.parse(teacher.classes) : [])
      } catch (e) {
        teacherClasses = []
      }
    }
    setValue('classes', teacherClasses)
    setValue('gender', teacher.gender || '')
    setValue('phone', teacher.phone || '')
    setValue('address', teacher.address || '')
    setValue('qualification', teacher.qualification || '')
    setValue('experience', teacher.experience || 0)
    setIsFormOpen(true)
  }

  const handleDelete = async (teacherId) => {
    if (window.confirm('Are you sure you want to delete this teacher?')) {
      try {
        await teachersAPI.delete(teacherId)
        await fetchTeachers()
      } catch (error) {
        console.error('Error deleting teacher:', error)
      }
    }
  }

  const handleCloseForm = () => {
    setIsFormOpen(false)
    setEditingTeacher(null)
    reset()
  }

  const teacherStats = {
    total: teachers.length,
    bySubject: teachers.reduce((acc, teacher) => {
      const department = teacher.department || 'Unknown'
      acc[department] = (acc[department] || 0) + 1
      return acc
    }, {}),
    averageExperience: teachers.length > 0 
      ? (teachers.reduce((sum, teacher) => sum + (teacher.experience || 0), 0) / teachers.length).toFixed(1)
      : 0,
    recentHires: teachers.filter(teacher => {
      const joiningDate = new Date(teacher.createdAt)
      const sixMonthsAgo = new Date()
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)
      return joiningDate > sixMonthsAgo
    }).length
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading teachers...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Teacher Management</h1>
          <p className="text-gray-600">Manage teaching staff and their information</p>
        </div>
        <Button
          onClick={() => {
            setEditingTeacher(null) // Ensure we're in add mode, not edit mode
            reset({
              firstName: '',
              middleName: '',
              lastName: '',
              email: '',
              password: '',
              subjects: [],
              classes: [],
              gender: '',
              phone: '',
              address: '',
              qualification: '',
              experience: 0
            }) // Reset form with default values
            setIsFormOpen(true) // Open form after reset
          }}
          className="flex items-center space-x-2"
        >
          <Plus className="w-4 h-4" />
          <span>Add Teacher</span>
        </Button>
      </div>

      {/* Debug Info */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <h3 className="font-medium text-blue-800">Debug Info</h3>
        <p className="text-sm text-blue-700">Total teachers: {teachers.length}</p>
        <p className="text-sm text-blue-700">Filtered teachers: {filteredTeachers.length}</p>
        {teachers.length > 0 && (
          <p className="text-sm text-blue-700">First teacher name: {teachers[0]?.name || teachers[0]?.user?.name || 'N/A'}</p>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Teachers</CardTitle>
            <GraduationCap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{teacherStats.total}</div>
            <p className="text-xs text-muted-foreground">Teaching staff</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Subjects Covered</CardTitle>
            <GraduationCap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{Object.keys(teacherStats.bySubject).length}</div>
            <p className="text-xs text-muted-foreground">Different subjects</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Experience</CardTitle>
            <GraduationCap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{teacherStats.averageExperience}</div>
            <p className="text-xs text-muted-foreground">Years of experience</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Recent Hires</CardTitle>
            <UserPlus className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{teacherStats.recentHires}</div>
            <p className="text-xs text-muted-foreground">Last 6 months</p>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filter */}
      <Card>
        <CardHeader>
          <CardTitle>Search & Filter</CardTitle>
          <CardDescription>Find and filter teachers</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  type="text"
                  placeholder="Search by name, email, or subject..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="sm:w-48">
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
          </div>
        </CardContent>
      </Card>

      {/* Teacher Form Modal */}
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
            data-teacher-form
            className="w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <CardHeader className="relative">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>{editingTeacher ? 'Edit Teacher' : 'Add New Teacher'}</CardTitle>
                  <CardDescription>
                    {editingTeacher ? 'Update teacher information' : 'Enter teacher details'}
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
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    {...register('email')}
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

                <div className="md:col-span-2">
                  <Label>Subjects</Label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-2 p-3 border rounded-md">
                    {subjects.map(subject => (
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

                <div className="md:col-span-2">
                  <Label>Classes (Scheduled Classes)</Label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-2 p-3 border rounded-md">
                    {classes.map(className => (
                      <label key={className} className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          value={className}
                          checked={watch('classes')?.includes(className) || false}
                          onChange={(e) => {
                            const currentClasses = watch('classes') || []
                            if (e.target.checked) {
                              setValue('classes', [...currentClasses, className])
                            } else {
                              setValue('classes', currentClasses.filter(c => c !== className))
                            }
                          }}
                          className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                        />
                        <span className="text-sm text-gray-700">{className}</span>
                      </label>
                    ))}
                  </div>
                  {errors.classes && (
                    <p className="text-sm text-red-500 mt-1">{errors.classes.message}</p>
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
                      {['+91', '+1', '+44', '+61', '+81', '+971', '+49', '+33', '+86'].map((c) => (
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
                  <Label htmlFor="experience">Experience (Years)</Label>
                  <Input
                    id="experience"
                    type="number"
                    {...register('experience')}
                    className={errors.experience ? 'border-red-500' : ''}
                  />
                  {errors.experience && (
                    <p className="text-sm text-red-500 mt-1">{errors.experience.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="qualification">Qualification</Label>
                  <Input
                    id="qualification"
                    {...register('qualification')}
                    className={errors.qualification ? 'border-red-500' : ''}
                  />
                  {errors.qualification && (
                    <p className="text-sm text-red-500 mt-1">{errors.qualification.message}</p>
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
                  {saving ? 'Saving...' : editingTeacher ? 'Update' : 'Add Teacher'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
        </div>
      )}

      {/* Teachers List */}
      <Card>
        <CardHeader>
          <CardTitle>Teachers List</CardTitle>
          <CardDescription>All teaching staff members</CardDescription>
        </CardHeader>
        <CardContent>
          {filteredTeachers.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3">Name</th>
                    <th className="text-left p-3">Subjects</th>
                    <th className="text-left p-3">Classes</th>
                    <th className="text-left p-3">Gender</th>
                    <th className="text-left p-3">Email</th>
                    <th className="text-left p-3">Phone</th>
                    <th className="text-left p-3">Experience</th>
                    <th className="text-left p-3">Qualification</th>
                    <th className="text-right p-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTeachers.map(teacher => (
                    <tr key={teacher.id} className="border-b hover:bg-gray-50">
                      <td className="p-3">
                        <div>
                          <p className="font-medium">{teacher.name || teacher.user?.name || 'N/A'}</p>
                          <p className="text-sm text-gray-600">Joined: {formatDate(teacher.createdAt)}</p>
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="flex flex-wrap gap-1">
                          {(() => {
                            let teacherSubjects = []
                            try {
                              if (teacher.subjects) {
                                teacherSubjects = Array.isArray(teacher.subjects) 
                                  ? teacher.subjects 
                                  : (typeof teacher.subjects === 'string' ? JSON.parse(teacher.subjects) : [])
                              } else if (teacher.department) {
                                teacherSubjects = [teacher.department]
                              }
                            } catch (e) {
                              teacherSubjects = teacher.department ? [teacher.department] : []
                            }
                            return teacherSubjects.length > 0 ? (
                              teacherSubjects.map((subj, idx) => (
                                <span key={idx} className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium">
                                  {subj}
                                </span>
                              ))
                            ) : (
                              <span className="text-gray-500">N/A</span>
                            )
                          })()}
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="flex flex-wrap gap-1">
                          {(() => {
                            let teacherClasses = []
                            try {
                              if (teacher.classes) {
                                teacherClasses = Array.isArray(teacher.classes) 
                                  ? teacher.classes 
                                  : (typeof teacher.classes === 'string' ? JSON.parse(teacher.classes) : [])
                              }
                            } catch (e) {
                              teacherClasses = []
                            }
                            return teacherClasses.length > 0 ? (
                              teacherClasses.map((cls, idx) => (
                                <span key={idx} className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs font-medium">
                                  {cls}
                                </span>
                              ))
                            ) : (
                              <span className="text-gray-500">N/A</span>
                            )
                          })()}
                        </div>
                      </td>
                      <td className="p-3">{teacher.gender || 'N/A'}</td>
                      <td className="p-3">{teacher.user?.email || 'N/A'}</td>
                      <td className="p-3">{formatPhone(teacher.phone)}</td>
                      <td className="p-3">
                        <span className="font-medium">{teacher.experience || 0}</span> years
                      </td>
                      <td className="p-3">
                        <div className="max-w-xs">
                          <p className="text-sm truncate" title={teacher.qualification}>
                            {teacher.qualification}
                          </p>
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="flex justify-end space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEdit(teacher)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDelete(teacher.id)}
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
              <GraduationCap className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 text-lg mb-2">No teachers found</p>
              <p className="text-gray-400">Add your first teacher to get started</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default AdminTeachers
