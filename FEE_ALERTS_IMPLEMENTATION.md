# Fee Alerts Implementation

## Overview
This document describes the implementation of fee alerts for students and admin users. The system provides notifications for upcoming fee due dates and overdue payments.

## Features Implemented

### 1. Database Schema Updates
Added new Prisma models to track fees and alerts:

- **Fee**: Fee structure with title, description, academic year, total amount, and breakdown
- **FeeAllocation**: Links students to fees with due dates, installments, and status
- **FeePayment**: Records payments with method, transaction ID, and status
- **FeeAlert**: Tracks alerts sent to students about upcoming/overdue payments

### 2. Backend Implementation

#### Controllers (`backend/src/controllers/fees.controller.ts`)
- `getFeeAlerts()`: Get fee alerts for the authenticated student
- `getAllFeeAlerts()`: Get all fee alerts for admin users (all students)
- `getStudentFees()`: Get all fee allocations for a student
- `createFee()`: Create a new fee structure
- `allocateFeeToStudent()`: Allocate a fee to a student
- `recordPayment()`: Record a fee payment

#### Routes (`backend/src/routes/fees.routes.ts`)
- `GET /api/fees/alerts/my` - Get current user's fee alerts (student)
- `GET /api/fees/alerts/all` - Get all fee alerts (admin only)
- `GET /api/fees/my` - Get current user's fees (student)
- `POST /api/fees` - Create fee structure (admin only)
- `POST /api/fees/allocate` - Allocate fee to student (admin only)
- `POST /api/fees/payment` - Record payment (admin only)

### 3. Frontend Implementation

#### Component (`frontend/src/components/FeeAlert.jsx`)
A reusable alert component that:
- Displays upcoming fee due dates (7 days ahead by default)
- Shows overdue payment alerts
- Provides dismiss functionality
- Shows different information for students vs admin:
  - Students: Personal fee alerts
  - Admin: All student fee alerts with student details

#### Integration
- Added `FeeAlert` component to both `StudentLayout` and `AdminLayout`
- Updated API service with fee endpoints
- Alerts appear at the top of the main content area

## Alert Types

### Upcoming Payment Alert
Shows when a fee payment is due within the next 7 days (configurable):
- Yellow background for upcoming payments
- Displays amount due and due date
- Shows days remaining until due date

### Overdue Payment Alert
Shows when a fee payment is past due:
- Red background for overdue payments
- Displays overdue amount and date
- Shows how many days overdue

### Admin View
Admin users see a consolidated list of all student alerts with:
- Student name, roll number, and email
- Fee title and amount
- Due date and days until/overdue
- Summary counts of overdue vs upcoming alerts

## Usage

### For Students
1. Log in as a student
2. Navigate to any page
3. Fee alerts will appear at the top showing:
   - Upcoming payment due dates
   - Overdue payment warnings
4. Click the X button to dismiss alerts

### For Admin
1. Log in as admin
2. Navigate to any page
3. Fee alerts show all students with upcoming or overdue payments
4. View student details and payment status

## API Endpoints

### Get My Alerts (Student)
```javascript
GET /api/fees/alerts/my?daysAhead=7
```
Returns alerts for the authenticated student about upcoming fee payments.

### Get All Alerts (Admin)
```javascript
GET /api/fees/alerts/all?daysAhead=7
```
Returns all student fee alerts for administrative oversight.

### Get My Fees (Student)
```javascript
GET /api/fees/my
```
Returns all fee allocations for the authenticated student.

## Database Migration

Run the following to apply schema changes:

```bash
cd backend
npx prisma db push
```

Or for development:

```bash
npx prisma migrate dev --name add_fee_system
```

## Configuration

### Alert Days Ahead
By default, the system checks for alerts 7 days ahead. You can modify this when calling the API:

```javascript
await feesAPI.getMyAlerts(14); // Check 14 days ahead
```

## Future Enhancements

1. Email notifications for fee alerts
2. SMS reminders before due dates
3. Payment integration for online fee payment
4. Bulk fee allocation for entire classes
5. Fee payment history and receipts
6. Automatic alert generation via cron jobs
7. Customizable alert thresholds per fee structure











