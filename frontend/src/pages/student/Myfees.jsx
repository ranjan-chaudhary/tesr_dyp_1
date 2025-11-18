import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { CreditCard, Calendar, CheckCircle, AlertCircle, Clock } from 'lucide-react'

const Myfees = () => {
  const [fees, setFees] = useState([])
  const [loading, setLoading] = useState(true)
  const [summary, setSummary] = useState({})

  useEffect(() => {
    // Simulate API call
    setTimeout(() => {
      setFees([
        {
          id: 1,
          semester: 'Fall 2024',
          amount: 25000,
          dueDate: '2024-03-15',
          status: 'pending',
          description: 'Tuition Fee - Fall Semester 2024',
          paidDate: null,
          paymentMethod: null
        },
        {
          id: 2,
          semester: 'Spring 2024',
          amount: 25000,
          dueDate: '2024-01-15',
          status: 'paid',
          description: 'Tuition Fee - Spring Semester 2024',
          paidDate: '2024-01-10',
          paymentMethod: 'Online Banking'
        },
        {
          id: 3,
          semester: 'Fall 2023',
          amount: 25000,
          dueDate: '2023-09-15',
          status: 'paid',
          description: 'Tuition Fee - Fall Semester 2023',
          paidDate: '2023-09-12',
          paymentMethod: 'Credit Card'
        },
        {
          id: 4,
          semester: 'Library Fee',
          amount: 2000,
          dueDate: '2024-02-28',
          status: 'overdue',
          description: 'Annual Library Membership Fee',
          paidDate: null,
          paymentMethod: null
        },
        {
          id: 5,
          semester: 'Lab Fee',
          amount: 5000,
          dueDate: '2024-03-01',
          status: 'paid',
          description: 'Laboratory Equipment and Materials Fee',
          paidDate: '2024-02-28',
          paymentMethod: 'UPI'
        }
      ])

      setSummary({
        totalPaid: 55000,
        totalPending: 25000,
        totalOverdue: 2000,
        nextDueDate: '2024-03-15',
        nextDueAmount: 25000
      })

      setLoading(false)
    }, 1000)
  }, [])

  const getStatusColor = (status) => {
    switch (status) {
      case 'paid':
        return 'bg-green-100 text-green-800'
      case 'pending':
        return 'bg-yellow-100 text-yellow-800'
      case 'overdue':
        return 'bg-red-100 text-red-800'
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

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center space-x-2 mb-6">
          <CreditCard className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold text-foreground">My Fees</h1>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="h-24 bg-gray-200 rounded-lg"></div>
            </div>
          ))}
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
      <div className="flex items-center space-x-2 mb-6">
        <CreditCard className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold text-foreground">My Fees</h1>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="p-6 bg-green-50 border-green-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-green-600">Total Paid</p>
              <p className="text-2xl font-bold text-green-800">{formatCurrency(summary.totalPaid)}</p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
        </Card>

        <Card className="p-6 bg-yellow-50 border-yellow-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-yellow-600">Pending Payment</p>
              <p className="text-2xl font-bold text-yellow-800">{formatCurrency(summary.totalPending)}</p>
            </div>
            <Clock className="w-8 h-8 text-yellow-600" />
          </div>
        </Card>

        <Card className="p-6 bg-red-50 border-red-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-red-600">Overdue Amount</p>
              <p className="text-2xl font-bold text-red-800">{formatCurrency(summary.totalOverdue)}</p>
            </div>
            <AlertCircle className="w-8 h-8 text-red-600" />
          </div>
        </Card>
      </div>

      {/* Next Due Payment Alert */}
      {summary.nextDueDate && (
        <Card className="p-4 mb-6 bg-blue-50 border-blue-200">
          <div className="flex items-center space-x-3">
            <Calendar className="w-5 h-5 text-blue-600" />
            <div>
              <p className="text-sm font-medium text-blue-800">Next Payment Due</p>
              <p className="text-lg font-semibold text-blue-900">
                {formatCurrency(summary.nextDueAmount)} due on {formatDate(summary.nextDueDate)}
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Fees List */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold mb-4 text-gray-800">Fee History</h2>
        {fees.length === 0 ? (
          <Card className="p-8 text-center">
            <CreditCard className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-600 mb-2">No Fee Records</h3>
            <p className="text-gray-500">No fee records found.</p>
          </Card>
        ) : (
          fees.map((fee) => (
            <Card key={fee.id} className="p-6 hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{fee.semester}</h3>
                  <p className="text-gray-600">{fee.description}</p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold text-gray-900">{formatCurrency(fee.amount)}</p>
                  <span className={`inline-flex items-center space-x-1 px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(fee.status)}`}>
                    {getStatusIcon(fee.status)}
                    <span className="capitalize">{fee.status}</span>
                  </span>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
                <div className="flex items-center space-x-2">
                  <Calendar className="w-4 h-4" />
                  <span>Due Date: {formatDate(fee.dueDate)}</span>
                </div>
                {fee.paidDate && (
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="w-4 h-4" />
                    <span>Paid on: {formatDate(fee.paidDate)}</span>
                  </div>
                )}
                {fee.paymentMethod && (
                  <div className="flex items-center space-x-2">
                    <CreditCard className="w-4 h-4" />
                    <span>Payment Method: {fee.paymentMethod}</span>
                  </div>
                )}
              </div>

              {fee.status === 'pending' && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <button className="bg-primary text-primary-foreground px-4 py-2 rounded-md hover:bg-primary/90 transition-colors">
                    Pay Now
                  </button>
                </div>
              )}
            </Card>
          ))
        )}
      </div>
    </div>
  )
}

export default Myfees



