import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { CreditCard, Calendar, CheckCircle, AlertCircle, Clock, Search, Filter, Download, Eye } from 'lucide-react'
import { studentsAPI } from '../../services/api'

const AdminStudentFees = () => {
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [selectedStudent, setSelectedStudent] = useState(null)

  useEffect(() => {
    fetchStudents()
  }, [])

  const fetchStudents = async () => {
    try {
      const response = await studentsAPI.getAll()
      console.log('Students API response for fees:', response)
      
      // Load fee allocations (mock data - should come from API)
      const mockAllocations = [
        {
          id: 1,
          studentId: 1,
          studentName: 'kousick',
          feeStructureName: 'Grade 10 Standard',
          totalAmount: 50000,
          dueDate: '2024-03-15',
          installments: 2,
          status: 'active'
        }
      ]
      
      // Transform the actual student data to include fee information
      const studentsWithFees = Array.isArray(response?.data?.data) ? response.data.data.map(student => {
        // Find allocation for this student
        const allocation = mockAllocations.find(alloc => alloc.studentId === student.id)
        
        if (allocation) {
          // Student has fee allocation
          const paidFees = Math.floor(Math.random() * allocation.totalAmount) // Random for demo
          const pendingFees = allocation.totalAmount - paidFees
          const isOverdue = new Date(allocation.dueDate) < new Date()
          const overdueFees = isOverdue ? pendingFees : 0
          
          let status = 'paid'
          if (pendingFees > 0) {
            status = isOverdue ? 'overdue' : 'pending'
          }

          return {
            id: student.id,
            name: student.name || 'N/A',
            rollNumber: student.rollNo || student.rollNumber || 'N/A',
            class: student.grade || student.class || 'N/A',
            totalFees: allocation.totalAmount,
            paidFees: paidFees,
            pendingFees: pendingFees,
            overdueFees: overdueFees,
            lastPaymentDate: '2024-01-15', // Should come from payment records
            nextDueDate: allocation.dueDate,
            status: status,
            contact: student.phone || 'N/A',
            email: student.user?.email || 'N/A',
            feeStructure: allocation.feeStructureName,
            hasAllocation: true
          }
        } else {
          // Student has no fee allocation
          return {
            id: student.id,
            name: student.name || 'N/A',
            rollNumber: student.rollNo || student.rollNumber || 'N/A',
            class: student.grade || student.class || 'N/A',
            totalFees: 0,
            paidFees: 0,
            pendingFees: 0,
            overdueFees: 0,
            lastPaymentDate: null,
            nextDueDate: null,
            status: 'not_allocated',
            contact: student.phone || 'N/A',
            email: student.user?.email || 'N/A',
            feeStructure: 'Not Allocated',
            hasAllocation: false
          }
        }
      }) : []

      setStudents(studentsWithFees)
    } catch (error) {
      console.error('Error fetching students for fees:', error)
      setStudents([])
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'paid':
        return 'bg-green-100 text-green-800'
      case 'pending':
        return 'bg-yellow-100 text-yellow-800'
      case 'overdue':
        return 'bg-red-100 text-red-800'
      case 'not_allocated':
        return 'bg-gray-100 text-gray-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'paid':
        return <CheckCircle className="w-4 h-4" />
      case 'pending':
        return <Clock className="w-4 h-4" />
      case 'overdue':
        return <AlertCircle className="w-4 h-4" />
      case 'not_allocated':
        return <CreditCard className="w-4 h-4" />
      default:
        return <Clock className="w-4 h-4" />
    }
  }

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

  const filteredStudents = students.filter(student => {
    const matchesSearch = student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         student.rollNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         student.class.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesFilter = filterStatus === 'all' || student.status === filterStatus
    return matchesSearch && matchesFilter
  })

  const totalStats = {
    totalStudents: students.length,
    totalFees: students.reduce((sum, student) => sum + student.totalFees, 0),
    totalPaid: students.reduce((sum, student) => sum + student.paidFees, 0),
    totalPending: students.reduce((sum, student) => sum + student.pendingFees, 0),
    totalOverdue: students.reduce((sum, student) => sum + student.overdueFees, 0)
  }

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center space-x-2 mb-6">
          <CreditCard className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold">Student Fees Management</h1>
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
          <h1 className="text-2xl font-bold">Student Fees Management</h1>
        </div>
        
        <div className="flex items-center space-x-2">
          <Button 
            variant="outline" 
            className="flex items-center space-x-2"
            onClick={() => window.location.href = '/admin/fee-allocation'}
          >
            <CreditCard className="w-4 h-4" />
            <span>Manage Fee Allocation</span>
          </Button>
          <Button variant="outline" className="flex items-center space-x-2">
            <Download className="w-4 h-4" />
            <span>Export Report</span>
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Students</p>
              <p className="text-2xl font-bold text-gray-900">{totalStats.totalStudents}</p>
            </div>
            <CreditCard className="w-8 h-8 text-gray-400" />
          </div>
        </Card>
        
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Fees</p>
              <p className="text-2xl font-bold text-blue-600">{formatCurrency(totalStats.totalFees)}</p>
            </div>
            <CreditCard className="w-8 h-8 text-blue-400" />
          </div>
        </Card>
        
        <Card className="p-4 bg-green-50">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-green-600">Total Paid</p>
              <p className="text-2xl font-bold text-green-800">{formatCurrency(totalStats.totalPaid)}</p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
        </Card>
        
        <Card className="p-4 bg-yellow-50">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-yellow-600">Pending</p>
              <p className="text-2xl font-bold text-yellow-800">{formatCurrency(totalStats.totalPending)}</p>
            </div>
            <Clock className="w-8 h-8 text-yellow-600" />
          </div>
        </Card>
        
        <Card className="p-4 bg-red-50">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-red-600">Overdue</p>
              <p className="text-2xl font-bold text-red-800">{formatCurrency(totalStats.totalOverdue)}</p>
            </div>
            <AlertCircle className="w-8 h-8 text-red-600" />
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
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="all">All Status</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="overdue">Overdue</option>
              <option value="not_allocated">Not Allocated</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Students List */}
      <div className="space-y-4">
        {filteredStudents.length === 0 ? (
          <Card className="p-8 text-center">
            <CreditCard className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-600 mb-2">No Students Found</h3>
            <p className="text-gray-500">No students match your search criteria.</p>
          </Card>
        ) : (
          filteredStudents.map((student) => (
            <Card key={student.id} className="p-6 hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start mb-4">
                <div className="flex-1">
                  <div className="flex items-center space-x-4 mb-2">
                    <h3 className="text-lg font-semibold text-gray-900">{student.name}</h3>
                    <span className="text-sm text-gray-500">Roll: {student.rollNumber}</span>
                    <span className="text-sm text-gray-500">Class: {student.class}</span>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm text-gray-600">
                    <div>
                      <span className="font-medium">Total Fees: </span>
                      <span className="text-blue-600 font-semibold">{formatCurrency(student.totalFees)}</span>
                    </div>
                    <div>
                      <span className="font-medium">Paid: </span>
                      <span className="text-green-600 font-semibold">{formatCurrency(student.paidFees)}</span>
                    </div>
                    <div>
                      <span className="font-medium">Pending: </span>
                      <span className="text-yellow-600 font-semibold">{formatCurrency(student.pendingFees)}</span>
                    </div>
                    <div>
                      <span className="font-medium">Overdue: </span>
                      <span className="text-red-600 font-semibold">{formatCurrency(student.overdueFees)}</span>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2 ml-4">
                  <span className={`inline-flex items-center space-x-1 px-3 py-1 text-sm font-medium rounded-full ${getStatusColor(student.status)}`}>
                    {getStatusIcon(student.status)}
                    <span className="capitalize">{student.status}</span>
                  </span>
                  
                  <Button variant="outline" size="sm">
                    <Eye className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600 pt-4 border-t border-gray-200">
                <div className="flex items-center space-x-2">
                  <Calendar className="w-4 h-4" />
                  <span>Last Payment: {formatDate(student.lastPaymentDate)}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Clock className="w-4 h-4" />
                  <span>Next Due: {formatDate(student.nextDueDate)}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span>Contact: {student.contact}</span>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}

export default AdminStudentFees
