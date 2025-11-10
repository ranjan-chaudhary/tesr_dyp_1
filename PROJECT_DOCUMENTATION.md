# Project Documentation

## Project Title & Summary

### Name of the Project
**Teachstant - AI-Powered Student Management & Learning System**

### One-liner Purpose Statement
A comprehensive educational platform that combines student management, AI-powered quiz generation, real-time communication, and fee management to create an integrated learning and administrative ecosystem.

### Short Abstract
Teachstant is a full-stack student management system that leverages AI (LLM) to automatically generate quizzes from study materials, manages student-teacher interactions, tracks attendance and marks, handles fee allocations, and provides real-time notifications. The system supports three user roles (Admin, Teacher, Student) with role-based access control and features AI-powered content generation, real-time updates via WebSockets, and comprehensive administrative tools.

---

## Problem Statement & Objective

### What Problem It Solves

1. **Manual Quiz Creation Burden**: Teachers spend significant time creating quizzes manually. The system automates quiz generation from uploaded study materials using AI.

2. **Fragmented Educational Tools**: Schools often use separate systems for attendance, marks, fees, and learning materials. This platform consolidates everything into one unified system.

3. **Limited Student Engagement**: Students need better access to their academic data, study materials, and interactive learning tools. The platform provides a comprehensive student portal.

4. **Fee Management Complexity**: Manual fee tracking leads to errors and delays. The system automates fee allocation, payment tracking, and alert generation.

5. **Real-time Communication Gap**: Lack of instant notifications for important updates (marks uploaded, fees due, exam schedules). The system provides real-time updates via WebSockets.

### Target Users / Audience

- **Students**: Access dashboards, view attendance, marks, take quizzes/exams, manage fees, download study materials
- **Teachers**: Create and manage quizzes, upload study materials, mark attendance, upload marks, manage exams
- **Administrators**: Complete system oversight, manage students/teachers, monitor attendance, allocate fees, schedule exams

---

## Key Features

### 1. **Upload Textbook → AI Rewrite & Quiz Generation**
- Teachers upload study materials (PDF, DOCX, PPTX, TXT)
- AI analyzes content and generates contextually relevant quiz questions
- Supports multiple question types: Multiple Choice, True/False, Short Answer
- Configurable difficulty levels (Easy, Medium, Hard)
- Customizable number of questions and timer settings

### 2. **Quiz Generation**
- **AI-Powered Generation**: Uses OpenRouter API (Qwen 2 / Google Gemma models) to generate quizzes from study materials
- **Fallback System**: If AI fails, generates questions based on subject and difficulty
- **Quiz Management**: Create, publish, archive quizzes with scheduled start/end times
- **Student Submissions**: Students can take quizzes, submit answers, and view results
- **Real-time Progress**: Track quiz completion in real-time

### 3. **Audio Narration** *(Planned/Future Feature)*
- Text-to-speech conversion for study materials
- Audio playback for quiz questions
- Voice-based learning support

### 4. **Voice-based Chat** *(Planned/Future Feature)*
- Interactive voice assistant for students
- Voice commands for navigation
- Audio-based quiz taking

### 5. **Additional Core Features**

#### Authentication & Authorization
- JWT-based authentication with refresh tokens
- Role-based access control (Admin, Teacher, Student)
- Secure password hashing with bcrypt
- Session management with cookies

#### Student Management
- Complete CRUD operations for students
- Student profiles with roll numbers, grades, subjects
- Multi-subject support (JSON array)
- Parent contact information

#### Teacher Management
- Teacher profiles with departments, subjects, classes
- Multi-subject and multi-class assignment
- Qualification and experience tracking

#### Attendance Tracking
- Daily attendance marking by teachers
- Student attendance history with filtering
- Admin overview of school-wide attendance
- Real-time attendance updates via WebSockets

#### Marks Management
- Upload marks for exams
- Student marks viewing with charts and statistics
- Marks history and progression tracking
- Subject-wise performance analysis

#### Exam Management
- Create and schedule exams
- Question bank management
- Exam taking interface for students
- Exam results and grading

#### Fee Management
- Fee structure creation (tuition, library, lab fees, etc.)
- Fee allocation to students
- Payment recording and tracking
- Automated fee alerts (upcoming due dates, overdue)
- Installment support
- Payment history and receipts

#### Study Materials (Notes)
- Upload and share study materials
- File storage (local/S3 support)
- Download functionality
- Material categorization by subject

#### Real-time Notifications
- WebSocket-based real-time updates
- Fee payment reminders
- Marks upload notifications
- Attendance updates
- Exam schedule alerts

#### Activity Tracking
- User activity logs
- Quiz activity tracking
- System audit logs

---

## Technology Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18, Vite, Tailwind CSS, Redux Toolkit, React Router DOM, Axios, Shadcn UI, React Hook Form, Yup, Recharts, Socket.io Client |
| **Backend** | Node.js, Express.js, TypeScript, ts-node-dev |
| **Database** | SQLite (Development) / PostgreSQL (Production), Prisma ORM |
| **AI/LLM** | OpenRouter API (Qwen 2, Google Gemma 3-27B-IT), LLM Service Integration |
| **Authentication** | JWT (jsonwebtoken), bcrypt, Cookie-based refresh tokens |
| **Real-time** | Socket.io (Server & Client) |
| **File Storage** | Local Storage (uploads/) / AWS S3 (configurable) |
| **Validation** | Zod, AJV, Yup |
| **Logging** | Pino, Pino-pretty |
| **Security** | Helmet, CORS, Express rate limiting |
| **Development** | TypeScript, ESLint, ts-node-dev |
| **Deployment** | Docker, Docker Compose |

### Key Libraries & Tools

**Backend:**
- `@prisma/client`: Database ORM
- `express`: Web framework
- `socket.io`: WebSocket server
- `jsonwebtoken`: JWT token management
- `bcrypt`: Password hashing
- `multer`: File upload handling
- `aws-sdk`: S3 storage integration
- `axios`: HTTP client for LLM API calls
- `pino`: Structured logging

**Frontend:**
- `react`: UI library
- `react-redux`: State management
- `react-router-dom`: Routing
- `axios`: API client
- `socket.io-client`: WebSocket client
- `tailwindcss`: Utility-first CSS
- `recharts`: Data visualization
- `react-hook-form`: Form handling
- `yup`: Schema validation

---

## System Overview Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         CLIENT LAYER                             │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │              React Frontend (Vite)                        │  │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │  │
│  │  │   Student    │  │   Teacher    │  │    Admin     │  │  │
│  │  │   Portal    │  │   Portal     │  │   Portal     │  │  │
│  │  └──────────────┘  └──────────────┘  └──────────────┘  │  │
│  │                                                           │  │
│  │  Redux Store │ React Router │ Axios │ Socket.io Client  │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                    ┌─────────┴─────────┐
                    │   HTTP/REST API   │
                    │   WebSocket (WS)  │
                    └─────────┬─────────┘
                              │
┌─────────────────────────────┴─────────────────────────────────┐
│                      BACKEND LAYER                              │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │         Express.js Server (TypeScript)                   │  │
│  │                                                           │  │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │  │
│  │  │  Controllers │  │   Services   │  │  Middlewares │  │  │
│  │  │              │  │              │  │              │  │  │
│  │  │ • Auth       │  │ • Auth       │  │ • Auth      │  │  │
│  │  │ • Students   │  │ • LLM        │  │ • Error     │  │  │
│  │  │ • Teachers   │  │ • Quiz      │  │ • Upload    │  │  │
│  │  │ • Exams      │  │ • Socket    │  │ • Validate  │  │  │
│  │  │ • Quizzes    │  │ • Storage   │  │             │  │  │
│  │  │ • Attendance │  │             │  │             │  │  │
│  │  │ • Marks      │  │             │  │             │  │  │
│  │  │ • Fees       │  │             │  │             │  │  │
│  │  │ • Notes      │  │             │  │             │  │  │
│  │  └──────────────┘  └──────────────┘  └──────────────┘  │  │
│  │                                                           │  │
│  │  ┌────────────────────────────────────────────────────┐ │  │
│  │  │           Socket.io Server (Real-time)              │ │  │
│  │  │  • User connections  • Room management              │ │  │
│  │  │  • Notifications    • Activity tracking           │ │  │
│  │  └────────────────────────────────────────────────────┘ │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                    ┌─────────┴─────────┐
                    │                   │
        ┌───────────┴──────────┐  ┌──────┴──────────┐
        │                      │  │                 │
┌───────┴────────┐    ┌────────┴──────┐  ┌────────┴────────┐
│   DATABASE     │    │   AI/LLM API   │  │  FILE STORAGE   │
│                │    │                │  │                 │
│  Prisma ORM    │    │  OpenRouter    │  │  Local / S3     │
│                │    │                │  │                 │
│  SQLite /      │    │  • Qwen 2      │  │  • Study        │
│  PostgreSQL    │    │  • Gemma 3    │  │    Materials     │
│                │    │                │  │  • Uploads      │
│  Models:       │    │  Quiz          │  │  • Documents     │
│  • User        │    │  Generation    │  │                 │
│  • Student     │    │                │  │                 │
│  • Teacher     │    │                │  │                 │
│  • Exam        │    │                │  │                 │
│  • Quiz        │    │                │  │                 │
│  • Attendance  │    │                │  │                 │
│  • Mark        │    │                │  │                 │
│  • Fee         │    │                │  │                 │
│  • Note        │    │                │  │                 │
└────────────────┘    └────────────────┘  └─────────────────┘
```

---

## Project Structure

```
up3.1/
├── backend/
│   ├── src/
│   │   ├── app.ts                 # Express app setup
│   │   ├── server.ts              # HTTP server & Socket.io
│   │   ├── config/
│   │   │   └── index.ts           # Configuration (JWT, S3, etc.)
│   │   ├── controllers/           # Request handlers
│   │   │   ├── auth.controller.ts
│   │   │   ├── students.controller.ts
│   │   │   ├── teachers.controller.ts
│   │   │   ├── exams.controller.ts
│   │   │   ├── quiz.controller.ts
│   │   │   ├── attendance.controller.ts
│   │   │   ├── marks.controller.ts
│   │   │   ├── fees.controller.ts
│   │   │   ├── notes.controller.ts
│   │   │   └── ...
│   │   ├── services/              # Business logic
│   │   │   ├── auth.service.ts
│   │   │   ├── llm.service.ts      # AI/LLM integration
│   │   │   ├── quiz.service.ts     # Quiz generation
│   │   │   ├── socket.service.ts   # WebSocket management
│   │   │   └── storage.service.ts  # File storage
│   │   ├── routes/                # API routes
│   │   │   ├── index.ts
│   │   │   ├── auth.routes.ts
│   │   │   ├── students.routes.ts
│   │   │   └── ...
│   │   ├── middlewares/            # Express middlewares
│   │   │   ├── auth.middleware.ts
│   │   │   ├── error.middleware.ts
│   │   │   ├── upload.middleware.ts
│   │   │   └── validate.middleware.ts
│   │   ├── utils/                 # Utilities
│   │   │   ├── jwt.util.ts
│   │   │   ├── password.util.ts
│   │   │   ├── logger.ts
│   │   │   └── llmParser.ts
│   │   ├── validators/            # Request validation
│   │   │   └── auth.validator.ts
│   │   ├── db/
│   │   │   └── prisma.ts          # Prisma client
│   │   └── types/                 # TypeScript types
│   ├── prisma/
│   │   ├── schema.prisma          # Database schema
│   │   ├── migrations/            # Database migrations
│   │   └── dev.db                 # SQLite database
│   ├── scripts/                   # Utility scripts
│   │   ├── seed-users.js
│   │   └── ...
│   ├── uploads/                   # File uploads directory
│   ├── logs/                      # Application logs
│   ├── Dockerfile
│   ├── docker-compose.yml
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx                # Main app component
│   │   ├── main.jsx               # Entry point
│   │   ├── components/            # Reusable components
│   │   │   ├── Navbar.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   ├── RealtimeNotification.jsx
│   │   │   └── ui/                # Shadcn UI components
│   │   ├── pages/                 # Page components
│   │   │   ├── auth/
│   │   │   │   └── Login.jsx
│   │   │   ├── student/           # Student pages
│   │   │   │   ├── Dashboard.jsx
│   │   │   │   ├── Attendance.jsx
│   │   │   │   ├── Marks.jsx
│   │   │   │   ├── Exams.jsx
│   │   │   │   ├── Quizzes.jsx
│   │   │   │   ├── QuizTaking.jsx
│   │   │   │   ├── Myfees.jsx
│   │   │   │   └── ...
│   │   │   ├── teacher/           # Teacher pages
│   │   │   │   ├── Dashboard.jsx
│   │   │   │   ├── Attendance.jsx
│   │   │   │   ├── MarksUpload.jsx
│   │   │   │   ├── QuizManagement.jsx
│   │   │   │   └── ...
│   │   │   └── admin/             # Admin pages
│   │   │       ├── Dashboard.jsx
│   │   │       ├── Students.jsx
│   │   │       ├── Teachers.jsx
│   │   │       ├── FeeAllocation.jsx
│   │   │       └── ...
│   │   ├── layouts/               # Layout components
│   │   │   ├── StudentLayout.jsx
│   │   │   ├── TeacherLayout.jsx
│   │   │   └── AdminLayout.jsx
│   │   ├── features/               # Redux store
│   │   │   ├── store.js
│   │   │   └── authSlice.js
│   │   ├── services/              # API services
│   │   │   └── api.js
│   │   ├── utils/                 # Utilities
│   │   │   ├── auth.js
│   │   │   └── tokenManager.js
│   │   ├── middleware/           # Redux middleware
│   │   │   └── socketMiddleware.js
│   │   └── mocks/                # MSW mock data (dev)
│   ├── public/
│   ├── package.json
│   ├── vite.config.js
│   └── tailwind.config.js
│
├── setup.bat                      # Windows setup script
├── setup.sh                       # Linux/Mac setup script
├── start-servers.bat              # Start both servers (Windows)
├── start-servers.sh               # Start both servers (Linux/Mac)
└── README.md
```

---

## Database Schema Overview

### Core Models

1. **User**: Authentication and basic user info
   - id, email, loginId, passwordHash, name, role
   - Relations: Student, Teacher, RefreshToken, AuditLog

2. **Student**: Student-specific data
   - id, userId, name, rollNo, grade, subjects (JSON), gender, phone, address, parentName, parentPhone, dateOfBirth
   - Relations: Attendance, Mark, QuizSubmission, FeeAllocation, FeePayment, FeeAlert

3. **Teacher**: Teacher-specific data
   - id, userId, name, department, subjects (JSON), classes (JSON), gender, phone, address, qualification, experience
   - Relations: Exam, Note, StudyMaterial, Quiz

4. **Quiz**: AI-generated quizzes
   - id, title, subject, class, difficulty, timer, numberOfQuestions, questions (JSON), status, teacherId, materialId, startDateTime, endDateTime
   - Relations: Teacher, StudyMaterial, QuizSubmission

5. **Exam**: Traditional exams
   - id, title, description, type, createdById, startAt, endAt, durationMin, isPublished
   - Relations: Teacher, Mark, Question

6. **Fee**: Fee structures
   - id, title, description, academicYear, totalAmount, breakdown (JSON)
   - Relations: FeeAllocation

7. **FeeAllocation**: Student fee assignments
   - id, studentId, feeId, totalAmount, dueDate, installments, status
   - Relations: Student, Fee, FeePayment, FeeAlert

8. **FeePayment**: Payment records
   - id, studentId, allocationId, amount, paymentDate, paymentMethod, transactionId, status

9. **FeeAlert**: Automated fee reminders
   - id, studentId, allocationId, alertType, message, dueDate, amount, daysBeforeDue, sentAt, readAt, acknowledged

10. **Attendance**: Daily attendance records
    - id, studentId, date, present, markedBy

11. **Mark**: Student exam marks
    - id, studentId, examId, totalMarks, obtainedMarks, gradedBy, gradedAt

12. **Note**: Study materials
    - id, title, filename, s3Key, mimetype, size, uploaderId

13. **StudyMaterial**: Uploaded materials for quiz generation
    - id, title, subject, description, fileUrl, fileName, fileSize, teacherId

14. **Question**: Exam questions
    - id, examId, questionText, type, options, correctAnswer, marks

15. **QuizSubmission**: Student quiz submissions
    - id, quizId, studentId, answers (JSON), score, totalMarks, submittedAt

16. **RefreshToken**: JWT refresh tokens
    - id, tokenHash, userId, expiresAt, revoked

17. **AuditLog**: System activity logs
    - id, userId, actorRole, action, resource, resourceId, meta, createdAt

---

## API Endpoints

### Authentication (`/api/auth`)
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/me` - Get current user

### Students (`/api/students`)
- `GET /api/students` - Get all students (Admin)
- `GET /api/students/:id` - Get student by ID
- `POST /api/students` - Create student (Admin)
- `PUT /api/students/:id` - Update student
- `DELETE /api/students/:id` - Delete student

### Teachers (`/api/teachers`)
- `GET /api/teachers` - Get all teachers
- `GET /api/teachers/:id` - Get teacher by ID
- `GET /api/teachers/:id/students` - Get teacher's students
- `POST /api/teachers` - Create teacher (Admin)
- `PUT /api/teachers/:id` - Update teacher
- `DELETE /api/teachers/:id` - Delete teacher

### Exams (`/api/exams`)
- `GET /api/exams` - Get all exams
- `GET /api/exams/:id` - Get exam by ID
- `POST /api/exams` - Create exam (Teacher/Admin)
- `PUT /api/exams/:id` - Update exam
- `DELETE /api/exams/:id` - Delete exam

### Quizzes (`/api/quizzes`)
- `GET /api/quizzes` - Get all quizzes
- `GET /api/quizzes/:id` - Get quiz by ID
- `GET /api/quizzes/teacher/me` - Get teacher's quizzes
- `POST /api/quizzes` - Create quiz
- `POST /api/quizzes/generate-from-notes` - Generate quiz from study material (AI)
- `POST /api/quizzes/:id/publish` - Publish quiz
- `POST /api/quizzes/submit` - Submit quiz answers
- `GET /api/quizzes/:id/results` - Get quiz results
- `PUT /api/quizzes/:id` - Update quiz
- `DELETE /api/quizzes/:id` - Delete quiz

### Attendance (`/api/attendance`)
- `GET /api/attendance` - Get attendance records
- `POST /api/attendance` - Mark attendance
- `PUT /api/attendance/:id` - Update attendance
- `DELETE /api/attendance/:id` - Delete attendance

### Marks (`/api/marks`)
- `GET /api/marks` - Get marks (with filters)
- `POST /api/marks` - Create/upload marks
- `PUT /api/marks/:id` - Update marks
- `DELETE /api/marks/:id` - Delete marks

### Fees (`/api/fees`)
- `GET /api/fees` - Get all fee structures
- `GET /api/fees/my` - Get student's fees
- `GET /api/fees/alerts/my` - Get student's fee alerts
- `GET /api/fees/alerts/all` - Get all fee alerts (Admin)
- `POST /api/fees` - Create fee structure (Admin)
- `POST /api/fees/allocate` - Allocate fee to student
- `POST /api/fees/payment` - Record fee payment

### Notes/Study Materials (`/api/notes`)
- `GET /api/notes` - Get all notes
- `GET /api/notes/mine` - Get teacher's notes
- `GET /api/notes/teacher/:id` - Get notes by teacher
- `POST /api/notes/upload` - Upload study material
- `GET /api/notes/:id/download` - Download note
- `DELETE /api/notes/:id` - Delete note

### Activities (`/api/activities`)
- `GET /api/activities` - Get user activities
- `GET /api/activities/quiz/:quizId` - Get quiz activities
- `GET /api/activities/stats` - Get activity statistics

---

## Setup & Installation

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn
- SQLite (for development) or PostgreSQL (for production)
- OpenRouter API key (for AI features)

### Quick Setup (Automated)

**Windows:**
```bash
setup.bat
```

**Linux/Mac:**
```bash
chmod +x setup.sh
./setup.sh
```

### Manual Setup

1. **Backend Setup**
```bash
cd backend
npm install
npx prisma generate
npx prisma db push
node scripts/seed-users.js
```

2. **Frontend Setup**
```bash
cd frontend
npm install
```

3. **Environment Variables**

Create `backend/.env`:
```env
# Database
DATABASE_URL="file:./prisma/dev.db"

# JWT
JWT_ACCESS_SECRET="your_access_secret"
JWT_REFRESH_SECRET="your_refresh_secret"
ACCESS_TOKEN_EXPIRES_IN="15m"
REFRESH_TOKEN_EXPIRES_IN="7d"

# Server
PORT=4000
NODE_ENV="development"
CORS_ORIGIN="http://localhost:5173"

# AI/LLM (OpenRouter)
OPENROUTER_KEY="your_openrouter_api_key"
OPENROUTER_MODEL="google/gemma-3-27b-it"
OPENROUTER_MAX_TOKENS=1600

# S3 Storage (Optional)
S3_ENDPOINT=""
S3_REGION=""
S3_BUCKET=""
S3_KEY=""
S3_SECRET=""
```

Create `frontend/.env`:
```env
VITE_API_BASE_URL=http://localhost:4000/api
VITE_USE_MSW=false
```

4. **Start Development Servers**

**Terminal 1 (Backend):**
```bash
cd backend
npm run dev
```

**Terminal 2 (Frontend):**
```bash
cd frontend
npm run dev
```

### Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@example.com | password123 |
| Teacher | teacher@example.com | password123 |
| Student | student@example.com | password123 |

---

## Deployment

### Docker Deployment

1. **Build and Run with Docker Compose**
```bash
cd backend
docker-compose up -d
```

2. **Environment Variables**
Set environment variables in `docker-compose.yml` or use `.env` file.

### Production Build

**Backend:**
```bash
cd backend
npm run build
npm start
```

**Frontend:**
```bash
cd frontend
npm run build
# Serve dist/ folder with nginx/apache
```

---

## Key Features Deep Dive

### AI-Powered Quiz Generation

1. **Upload Study Material**: Teacher uploads PDF/DOCX/PPTX/TXT
2. **Content Extraction**: System extracts text from uploaded file
3. **LLM Processing**: Content sent to OpenRouter API with structured prompt
4. **Question Generation**: AI generates questions based on:
   - Study material content
   - Subject and class level
   - Difficulty level
   - Question type preferences
   - Number of questions
5. **Validation & Storage**: Generated questions validated and stored in database
6. **Publishing**: Teacher reviews and publishes quiz for students

### Real-time Features (Socket.io)

- **User Connections**: Track online users
- **Room Management**: Join/leave exam rooms, user rooms, role rooms
- **Notifications**: Real-time alerts for:
  - Fee payment reminders
  - Marks uploaded
  - Attendance marked
  - Exam status changes
- **Activity Tracking**: Monitor user activities in real-time

### Fee Management System

1. **Fee Structure Creation**: Admin creates fee templates
2. **Allocation**: Assign fees to students with due dates
3. **Payment Tracking**: Record payments with methods and transaction IDs
4. **Automated Alerts**: System generates alerts for:
   - Upcoming due dates (7 days before)
   - Overdue payments
   - Payment reminders
5. **Reporting**: View payment history, pending amounts, overdue fees

---

## Development Guidelines

### Code Structure
- **Backend**: Follow MVC pattern (Models-Views-Controllers)
- **Frontend**: Component-based architecture with Redux for state
- **Type Safety**: TypeScript in backend, PropTypes/TypeScript in frontend
- **Error Handling**: Centralized error middleware
- **Validation**: Request validation using Zod/Yup

### Best Practices
- Use environment variables for configuration
- Implement proper error handling and logging
- Follow RESTful API conventions
- Use Prisma migrations for database changes
- Write descriptive commit messages
- Document complex functions

### Testing
- Unit tests for services and utilities
- Integration tests for API endpoints
- E2E tests for critical user flows

---

## Future Enhancements

1. **Audio Features**
   - Text-to-speech for study materials
   - Voice-based quiz taking
   - Audio narration of questions

2. **Advanced AI Features**
   - Personalized learning paths
   - Adaptive difficulty
   - Content summarization
   - Question difficulty analysis

3. **Mobile App**
   - React Native mobile application
   - Push notifications
   - Offline mode

4. **Analytics Dashboard**
   - Student performance analytics
   - Teacher effectiveness metrics
   - School-wide statistics

5. **Communication Features**
   - In-app messaging
   - Video conferencing integration
   - Announcement system

---

## License

This project is for educational purposes.

---

## Contact & Support

For issues, questions, or contributions, please refer to the project repository.

---

**Last Updated**: 2024
**Version**: 3.1

