import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { 
  CreditCard, 
  Plus, 
  Edit, 
  Trash2, 
  Search, 
  Filter, 
  Save,
  Users,
  Calendar,
  DollarSign,
  CheckCircle
} from 'lucide-react'
import { studentsAPI, feesAPI } from '../../services/api'

const FeeAllocation = () => {
  const [students, setStudents] = useState([])
  const [feeStructures, setFeeStructures] = useState([])
  const [allocations, setAllocations] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedClass, setSelectedClass] = useState('all')
  const [showFeeStructureModal, setShowFeeStructureModal] = useState(false)
  const [showAllocationModal, setShowAllocationModal] = useState(false)
  const [selectedStudent, setSelectedStudent] = useState(null)
  const [editingFeeStructure, setEditingFeeStructure] = useState(null)

  // Fee structure form data
  const [feeStructureForm, setFeeStructureForm] = useState({
    name: '',
    description: '',
    academicYear: '2024-2025',
    totalAmount: 0,
    breakdown: {
      tuition: 0,
      library: 0,
      laboratory: 0,
      sports: 0,
      transport: 0,
      other: 0
    }
  })

  // Allocation form data
  const [allocationForm, setAllocationForm] = useState({
    studentId: '',
    feeStructureId: '',
    academicYear: '2024-2025',
    dueDate: '',
    installments: 1,
    notes: ''
  })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      // Fetch students
      const studentsResponse = await studentsAPI.getAll()
      const studentsData = Array.isArray(studentsResponse?.data?.data) ? studentsResponse.data.data : []
      setStudents(studentsData)

      // Fetch fee structures from API
      try {
        const feesResponse = await feesAPI.getAll()
        const feesData = Array.isArray(feesResponse?.data?.data) ? feesResponse.data.data : []
        setFeeStructures(feesData)
      } catch (feeError) {
        console.error('Error fetching fee structures:', feeError)
        setFeeStructures([])
      }

      setAllocations([])

    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredStudents = students.filter(student => {
    const matchesSearch = (student.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (student.rollNo || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (student.grade || '').toLowerCase().includes(searchTerm.toLowerCase())
    const matchesClass = selectedClass === 'all' || student.grade === selectedClass
    return matchesSearch && matchesClass
  })

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount)
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const handleCreateFeeStructure = async () => {
    try {
      setLoading(true)
      const totalAmount = Object.values(feeStructureForm.breakdown).reduce((sum, amount) => sum + Number(amount), 0)
      
      const feeData = {
        title: feeStructureForm.name,
        description: feeStructureForm.description,
        academicYear: feeStructureForm.academicYear,
        totalAmount: totalAmount,
        breakdown: feeStructureForm.breakdown
      }

      await feesAPI.createFee(feeData)
      
      setShowFeeStructureModal(false)
      setFeeStructureForm({
        name: '',
        description: '',
        academicYear: '2024-2025',
        totalAmount: 0,
        breakdown: {
          tuition: 0,
          library: 0,
          laboratory: 0,
          sports: 0,
          transport: 0,
          other: 0
        }
      })
      
      // Refresh fee structures
      const feesResponse = await feesAPI.getAll()
      const feesData = Array.isArray(feesResponse?.data?.data) ? feesResponse.data.data : []
      setFeeStructures(feesData)
      
    } catch (error) {
      console.error('Error creating fee structure:', error)
      alert('Failed to create fee structure. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleAllocateFees = async () => {
    try {
      setLoading(true)
      
      const student = students.find(s => s.id === allocationForm.studentId)
      const feeStructure = feeStructures.find(fs => fs.id === allocationForm.feeStructureId)
      
      if (!student || !feeStructure) {
        alert('Please select both student and fee structure')
        return
      }

      const allocationData = {
        studentId: allocationForm.studentId,
        feeId: allocationForm.feeStructureId,
        totalAmount: feeStructure.totalAmount,
        dueDate: allocationForm.dueDate,
        installments: allocationForm.installments,
        notes: allocationForm.notes
      }

      await feesAPI.allocateFee(allocationData)
      
      setShowAllocationModal(false)
      setAllocationForm({
        studentId: '',
        feeStructureId: '',
        academicYear: '2024-2025',
        dueDate: '',
        installments: 1,
        notes: ''
      })
      
      alert('Fee allocated successfully! Student will now see this in their portal.')
      
    } catch (error) {
      console.error('Error allocating fee:', error)
      alert('Failed to allocate fee. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteAllocation = (allocationId) => {
    if (window.confirm('Are you sure you want to remove this fee allocation?')) {
      setAllocations(allocations.filter(allocation => allocation.id !== allocationId))
    }
  }

  const classes = ['10A', '10B', '11A', '11B', '12A', '12B']

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center space-x-2 mb-6">
          <CreditCard className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold">Fee Allocation</h1>
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="h-32 bg-gray-200 rounded-lg"></div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-2">
          <CreditCard className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold">Fee Allocation</h1>
        </div>
        
        <div className="flex items-center space-x-2">
          <Button
            onClick={() => setShowFeeStructureModal(true)}
            variant="outline"
            className="flex items-center space-x-2"
          >
            <Plus className="w-4 h-4" />
            <span>Create Fee Structure</span>
          </Button>
          <Button
            onClick={() => setShowAllocationModal(true)}
            className="flex items-center space-x-2"
          >
            <Plus className="w-4 h-4" />
            <span>Allocate Fees</span>
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Students</p>
              <p className="text-2xl font-bold text-gray-900">{students.length}</p>
            </div>
            <Users className="w-8 h-8 text-gray-400" />
          </div>
        </Card>
        
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Fee Structures</p>
              <p className="text-2xl font-bold text-blue-600">{feeStructures.length}</p>
            </div>
            <CreditCard className="w-8 h-8 text-blue-400" />
          </div>
        </Card>
        
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Allocated Students</p>
              <p className="text-2xl font-bold text-green-600">{allocations.length}</p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-400" />
          </div>
        </Card>
        
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Allocated</p>
              <p className="text-2xl font-bold text-purple-600">
                {formatCurrency(allocations.reduce((sum, allocation) => sum + allocation.totalAmount, 0))}
              </p>
            </div>
            <DollarSign className="w-8 h-8 text-purple-400" />
          </div>
        </Card>
      </div>

      {/* Search and Filter */}
      <Card className="p-4 mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search by name, roll number, or class..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-gray-500" />
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="all">All Classes</option>
              {classes.map(cls => (
                <option key={cls} value={cls}>{cls}</option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {/* Students List with Fee Allocation Status */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">Students Fee Allocation Status</h2>
        <div className="space-y-4">
          {filteredStudents.length === 0 ? (
            <div className="text-center py-8">
              <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">No students found matching your criteria.</p>
            </div>
          ) : (
            filteredStudents.map((student) => {
              // Note: For now, we'll show if student has user relationship
              // In production, you'd fetch actual allocations
              return (
                <div key={student.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center space-x-4 mb-2">
                        <h3 className="text-lg font-semibold">{student.name || 'N/A'}</h3>
                        <span className="text-sm text-gray-500">Roll: {student.rollNo || 'N/A'}</span>
                        <span className="text-sm text-gray-500">Class: {student.grade || 'N/A'}</span>
                      </div>
                      
                      <div className="text-gray-500 text-sm">
                        Click "Allocate Fees" to assign fee structure
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2 ml-4">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedStudent(student)
                          setAllocationForm({
                            ...allocationForm,
                            studentId: student.id
                          })
                          setShowAllocationModal(true)
                        }}
                      >
                        Allocate Fees
                      </Button>
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </Card>

      {/* Fee Structure Modal */}
      {showFeeStructureModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-xl font-semibold mb-4">Create Fee Structure</h2>
              
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="name">Structure Name</Label>
                    <Input
                      id="name"
                      value={feeStructureForm.name}
                      onChange={(e) => setFeeStructureForm({...feeStructureForm, name: e.target.value})}
                      placeholder="e.g., Grade 10 Standard"
                    />
                  </div>
                  <div>
                    <Label htmlFor="academicYear">Academic Year</Label>
                    <Input
                      id="academicYear"
                      value={feeStructureForm.academicYear}
                      onChange={(e) => setFeeStructureForm({...feeStructureForm, academicYear: e.target.value})}
                    />
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Input
                    id="description"
                    value={feeStructureForm.description}
                    onChange={(e) => setFeeStructureForm({...feeStructureForm, description: e.target.value})}
                    placeholder="Brief description of the fee structure"
                  />
                </div>
                
                <div>
                  <Label>Fee Breakdown</Label>
                  <div className="grid grid-cols-2 gap-4 mt-2">
                    {Object.entries(feeStructureForm.breakdown).map(([key, value]) => (
                      <div key={key}>
                        <Label htmlFor={key} className="capitalize">{key} Fee</Label>
                        <Input
                          id={key}
                          type="number"
                          value={value}
                          onChange={(e) => setFeeStructureForm({
                            ...feeStructureForm,
                            breakdown: {
                              ...feeStructureForm.breakdown,
                              [key]: parseInt(e.target.value) || 0
                            }
                          })}
                        />
                      </div>
                    ))}
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="totalAmount">Total Amount</Label>
                  <Input
                    id="totalAmount"
                    type="number"
                    value={Object.values(feeStructureForm.breakdown).reduce((sum, amount) => sum + amount, 0)}
                    readOnly
                    className="bg-gray-100"
                  />
                </div>
              </div>
              
              <div className="flex justify-end space-x-2 mt-6">
                <Button
                  variant="outline"
                  onClick={() => setShowFeeStructureModal(false)}
                >
                  Cancel
                </Button>
                <Button onClick={handleCreateFeeStructure}>
                  <Save className="w-4 h-4 mr-2" />
                  Create Structure
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Allocation Modal */}
      {showAllocationModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-lg mx-4">
            <div className="p-6">
              <h2 className="text-xl font-semibold mb-4">Allocate Fees to Student</h2>
              
              <div className="space-y-4">
                <div>
                  <Label htmlFor="student">Student</Label>
                  <select
                    id="student"
                    value={allocationForm.studentId || ''}
                    onChange={(e) => setAllocationForm({...allocationForm, studentId: e.target.value})}
                    className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="">Select Student</option>
                    {students.map(student => (
                      <option key={student.id} value={student.id}>
                        {student.name || 'N/A'} - {student.grade || 'N/A'} - {student.rollNo || 'N/A'}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <Label htmlFor="feeStructure">Fee Structure</Label>
                  <select
                    id="feeStructure"
                    value={allocationForm.feeStructureId || ''}
                    onChange={(e) => setAllocationForm({...allocationForm, feeStructureId: e.target.value})}
                    className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="">Select Fee Structure</option>
                    {feeStructures.map(structure => (
                      <option key={structure.id} value={structure.id}>
                        {structure.title || structure.name} - {formatCurrency(structure.totalAmount)}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="dueDate">Due Date</Label>
                    <Input
                      id="dueDate"
                      type="date"
                      value={allocationForm.dueDate}
                      onChange={(e) => setAllocationForm({...allocationForm, dueDate: e.target.value})}
                    />
                  </div>
                  <div>
                    <Label htmlFor="installments">Installments</Label>
                    <Input
                      id="installments"
                      type="number"
                      min="1"
                      value={allocationForm.installments}
                      onChange={(e) => setAllocationForm({...allocationForm, installments: parseInt(e.target.value) || 1})}
                    />
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="notes">Notes</Label>
                  <Input
                    id="notes"
                    value={allocationForm.notes}
                    onChange={(e) => setAllocationForm({...allocationForm, notes: e.target.value})}
                    placeholder="Optional notes about this allocation"
                  />
                </div>
              </div>
              
              <div className="flex justify-end space-x-2 mt-6">
                <Button
                  variant="outline"
                  onClick={() => setShowAllocationModal(false)}
                >
                  Cancel
                </Button>
                <Button onClick={handleAllocateFees}>
                  <Save className="w-4 h-4 mr-2" />
                  Allocate Fees
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}

export default FeeAllocation



