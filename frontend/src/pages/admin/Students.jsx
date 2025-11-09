import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { studentsAPI } from '../../services/api'
import { formatDate, formatPhone } from '../../utils/formatters'
import { Users, Plus, Edit, Trash2, Search, UserPlus } from 'lucide-react'

const schema = yup.object({
  name: yup.string().required('Name is required'),
  email: yup.string().email('Invalid email').required('Email is required'),
  password: yup.string().min(6, 'Password must be at least 6 characters').required('Password is required'),
  class: yup.string().required('Class is required'),
  rollNumber: yup.string().required('Roll number is required'),
  subjects: yup.array().min(1, 'At least one subject is required').required('Subjects are required'),
  phone: yup.string().required('Phone is required'),
  address: yup.string().required('Address is required'),
  parentName: yup.string().required('Parent name is required'),
  parentPhone: yup.string().required('Parent phone is required'),
  dateOfBirth: yup.string().required('Date of birth is required')
})

const AdminStudents = () => {
  const [students, setStudents] = useState([])
  const [filteredStudents, setFilteredStudents] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedClass, setSelectedClass] = useState('all')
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
      subjects: []
    }
  })

  useEffect(() => {
    fetchStudents()
  }, [])

  useEffect(() => {
    let filtered = Array.isArray(students) ? [...students] : []

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(student =>
        student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.rollNumber.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    // Filter by class
    if (selectedClass !== 'all') {
      filtered = filtered.filter(student => student.class === selectedClass)
    }

    setFilteredStudents(filtered)
  }, [students, searchTerm, selectedClass])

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

  const classes = ['10A', '10B', '11A', '11B', '12A', '12B']

  const onSubmit = async (data) => {
    setSaving(true)
    try {
      const studentData = {
        email: data.email,
        password: data.password || 'password123', // Default password if not provided
        name: data.name,
        rollNumber: data.rollNumber,
        class: data.class,
        subjects: Array.isArray(data.subjects) ? data.subjects : (data.subjects ? [data.subjects] : []),
        gender: data.gender,
        phone: data.phone,
        address: data.address,
        parentName: data.parentName,
        parentPhone: data.parentPhone,
        dateOfBirth: data.dateOfBirth
      }

      console.log('Creating student with data:', studentData)

      if (editingStudent) {
        const response = await studentsAPI.update(editingStudent.id, studentData)
        console.log('Update response:', response)
      } else {
        const response = await studentsAPI.create(studentData)
        console.log('Create response:', response)
      }

      await fetchStudents()
      handleCloseForm()
      alert(editingStudent ? 'Student updated successfully!' : 'Student created successfully!')
    } catch (error) {
      console.error('Error saving student:', error)
      console.error('Error response:', error.response?.data)
      alert(`Error: ${error.response?.data?.message || error.message}`)
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (student) => {
    setEditingStudent(student)
    setValue('name', student.name || '')
    setValue('email', student.user?.email || '')
    setValue('rollNumber', student.rollNo || '')
    setValue('class', student.grade || '')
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
    setValue('phone', student.phone || '')
    setValue('address', student.address || '')
    setValue('parentName', student.parentName || '')
    setValue('parentPhone', student.parentPhone || '')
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
          onClick={() => setIsFormOpen(true)}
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
                onChange={(e) => setSelectedClass(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md"
              >
                <option value="all">All Classes</option>
                {classes.map(cls => (
                  <option key={cls} value={cls}>{cls}</option>
                ))}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Student Form Modal */}
      {isFormOpen && (
        <Card>
          <CardHeader>
            <CardTitle>{editingStudent ? 'Edit Student' : 'Add New Student'}</CardTitle>
            <CardDescription>
              {editingStudent ? 'Update student information' : 'Enter student details'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Full Name</Label>
                  <Input
                    id="name"
                    {...register('name')}
                    className={errors.name ? 'border-red-500' : ''}
                  />
                  {errors.name && (
                    <p className="text-sm text-red-500 mt-1">{errors.name.message}</p>
                  )}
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

                <div>
                  <Label htmlFor="class">Class</Label>
                  <select
                    id="class"
                    {...register('class')}
                    className={`w-full p-2 border rounded-md ${errors.class ? 'border-red-500' : 'border-gray-300'}`}
                  >
                    <option value="">Select Class</option>
                    {classes.map(cls => (
                      <option key={cls} value={cls}>{cls}</option>
                    ))}
                  </select>
                  {errors.class && (
                    <p className="text-sm text-red-500 mt-1">{errors.class.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="rollNumber">Roll Number</Label>
                  <Input
                    id="rollNumber"
                    {...register('rollNumber')}
                    className={errors.rollNumber ? 'border-red-500' : ''}
                  />
                  {errors.rollNumber && (
                    <p className="text-sm text-red-500 mt-1">{errors.rollNumber.message}</p>
                  )}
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
                  <Input
                    id="phone"
                    {...register('phone')}
                    className={errors.phone ? 'border-red-500' : ''}
                  />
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
                  <Input
                    id="parentPhone"
                    {...register('parentPhone')}
                    className={errors.parentPhone ? 'border-red-500' : ''}
                  />
                  {errors.parentPhone && (
                    <p className="text-sm text-red-500 mt-1">{errors.parentPhone.message}</p>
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
                      <td className="p-3 font-medium">{student.grade || 'N/A'}</td>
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
