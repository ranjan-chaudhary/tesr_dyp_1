// Date formatting utilities
export const formatDate = (dateString) => {
  if (!dateString) return 'N/A'
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

export const formatDateTime = (dateString) => {
  if (!dateString) return 'N/A'
  const date = new Date(dateString)
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// Percentage formatting
export const formatPercentage = (value, total) => {
  if (!total || total === 0) return '0%'
  const percentage = (value / total) * 100
  return `${percentage.toFixed(1)}%`
}

// Grade calculation
export const calculateGrade = (percentage) => {
  if (percentage >= 90) return 'A+'
  if (percentage >= 80) return 'A'
  if (percentage >= 70) return 'B+'
  if (percentage >= 60) return 'B'
  if (percentage >= 50) return 'C+'
  if (percentage >= 40) return 'C'
  return 'F'
}

// Attendance percentage calculation
export const calculateAttendancePercentage = (attendanceRecords) => {
  if (!attendanceRecords || attendanceRecords.length === 0) return 0
  
  const isPresent = (rec) => {
    const status = rec?.status
    if (typeof status === 'string') {
      const s = status.toLowerCase()
      if (s === 'present' || s === 'p' || s === 'yes' || s === 'y') return true
      if (s === 'absent' || s === 'a' || s === 'no' || s === 'n') return false
    }
    if (typeof status === 'boolean') return status
    if (typeof status === 'number') return status === 1
    if (typeof rec?.isPresent === 'boolean') return rec.isPresent
    return false
  }

  const presentCount = attendanceRecords.filter(isPresent).length
  return (presentCount / attendanceRecords.length) * 100
}

// Name formatting
export const formatName = (name) => {
  return name
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
}

// Phone number formatting
export const formatPhone = (phone) => {
  if (!phone) return 'N/A'
  const cleaned = phone.replace(/\D/g, '')
  const match = cleaned.match(/^(\d{1})(\d{3})(\d{3})(\d{4})$/)
  if (match) {
    return `+${match[1]} (${match[2]}) ${match[3]}-${match[4]}`
  }
  return phone
}
