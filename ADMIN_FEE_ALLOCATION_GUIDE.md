# Admin Fee Allocation Guide

## Overview
This guide explains how admin users can allocate fees to students. Once allocated, fees will appear in the student portal with alerts for upcoming due dates.

## How It Works

### Step 1: Create Fee Structure
1. Log in as Admin
2. Navigate to **Admin Dashboard** → **Fee Allocation**
3. Click **"Create Fee Structure"** button
4. Fill in the form:
   - **Structure Name**: e.g., "Grade 10 Standard"
   - **Academic Year**: e.g., "2024-2025"
   - **Description**: Optional description
   - **Breakdown**: Set amounts for:
     - Tuition Fee
     - Library Fee
     - Laboratory Fee
     - Sports Fee
     - Transport Fee
     - Other Fees
   - Total amount is calculated automatically
5. Click **"Create Structure"**

### Step 2: Allocate Fee to Student
1. In the **Fee Allocation** page, find the student in the list
2. Click **"Allocate Fees"** button
3. Fill in the allocation form:
   - **Student**: Select from dropdown
   - **Fee Structure**: Select created fee structure
   - **Due Date**: Choose when payment is due
   - **Installments**: Number of installments (default: 1)
   - **Notes**: Optional notes about this allocation
4. Click **"Allocate Fees"**
5. Success message confirms allocation

### Step 3: Student Portal
- Student logs into their portal
- Fee alerts appear at the top showing:
  - Upcoming payment due dates (within 7 days)
  - Overdue payment warnings
  - Amount due and due date
- Student can view full fee details in "My Fees" page

### Step 4: Admin Dashboard Alerts
- Admin sees consolidated view of ALL student fee alerts:
  - Students with upcoming payments
  - Students with overdue payments
  - Student details, amounts, and due dates
- Helps admin track fee collection

## API Endpoints

### Backend
- `GET /api/fees` - Get all fee structures (Admin)
- `POST /api/fees` - Create fee structure (Admin)
- `POST /api/fees/allocate` - Allocate fee to student (Admin)
- `GET /api/fees/alerts/my` - Get my fee alerts (Student)
- `GET /api/fees/alerts/all` - Get all fee alerts (Admin)
- `GET /api/fees/my` - Get my fees (Student)
- `POST /api/fees/payment` - Record payment (Admin)

### Frontend API Service
```javascript
import { feesAPI } from '../services/api'

// Get all fee structures
await feesAPI.getAll()

// Create fee structure
await feesAPI.createFee(feeData)

// Allocate fee to student
await feesAPI.allocateFee(allocationData)

// Get student alerts
await feesAPI.getMyAlerts(7) // 7 days ahead

// Get all alerts (admin)
await feesAPI.getAllAlerts(7)
```

## Database Models

### Fee
- Stores fee structures (templates)
- Has title, description, academic year, total amount
- Breakdown stored as JSON

### FeeAllocation
- Links students to specific fees
- Has due date, installments, status
- Relation to Fee and Student

### FeePayment
- Records actual payments
- Has payment method, transaction ID, status
- Relation to FeeAllocation

### FeeAlert
- Tracks alerts sent to students
- Has alert type, message, due date
- Relation to Student and FeeAllocation

## Alert Logic

### Upcoming Alert
- Checks if payment is due within configurable days (default: 7)
- Shows yellow background
- Displays amount and days until due

### Overdue Alert
- Checks if payment is past due date
- Shows red background
- Displays how many days overdue

### Student View
Shows only their own alerts

### Admin View
Shows all student alerts with student details

## Important Notes

1. **Student ID**: Make sure student exists in database (created via student management)
2. **Fee Structure**: Create fee structure before allocating
3. **Due Date**: Must be future date when allocating
4. **Alerts**: Appear automatically based on due dates
5. **Permissions**: Only admin can create/manage fees

## Troubleshooting

### "Failed to allocate fee" error
- Check that both student and fee structure are selected
- Verify dates are in valid format
- Check backend logs for detailed error

### Alerts not showing
- Verify fee allocation was created successfully
- Check that due date is within alert threshold (default 7 days)
- Ensure student has active allocation with status "active"

### Student can't see fees
- Check that allocation exists in database
- Verify student ID matches logged-in user
- Check backend response in browser console

## Future Enhancements

1. Bulk fee allocation for entire classes
2. Payment integration for online fees
3. Email/SMS notifications for alerts
4. Payment receipts and history
5. Fee discount management
6. Late fee calculations
7. Installment tracking











