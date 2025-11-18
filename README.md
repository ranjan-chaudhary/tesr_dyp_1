# LLM Exam System

A comprehensive student management system with authentication, exam management, and role-based access control.

## Features

- **Authentication**: JWT-based authentication with role-based access control
- **User Management**: Admin can create students and teachers
- **Exam Management**: Create and manage exams with questions
- **Attendance Tracking**: Mark and track student attendance
- **Marks Management**: Upload and manage student marks
- **Notes Management**: Upload and share study materials
- **Real-time Data**: All operations persist to PostgreSQL database

## Tech Stack

### Backend
- Node.js with Express.js
- TypeScript
- Prisma ORM
- PostgreSQL
- JWT Authentication
- AWS S3 (for file storage)

### Frontend
- React 18
- Redux Toolkit
- Tailwind CSS
- Shadcn UI
- React Router DOM
- Axios

## Quick Setup

### Option 1: Automated Setup (Recommended)

**Windows:**
```bash
setup.bat
```

**Linux/Mac:**
```bash
chmod +x setup.sh
./setup.sh
```

### Option 2: Manual Setup

1. **Install Dependencies**
   ```bash
   # Backend
   cd backend
   npm install
   
   # Frontend
   cd ../frontend
   npm install
   ```

2. **Setup Database**
   ```bash
   cd backend
   npx prisma generate
   npx prisma db push
   ```

3. **Create Demo Users**
   ```bash
   node scripts/seed-users.js
   ```

4. **Start Development Servers**
   ```bash
   # Terminal 1 - Backend
   cd backend
   npm run dev
   
   # Terminal 2 - Frontend
   cd frontend
   npm run dev
   ```

## Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@example.com | password123 |
| Teacher | teacher@example.com | password123 |
| Student | student@example.com | password123 |

## URLs

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:4000
- **Prisma Studio**: `npx prisma studio` (run in backend directory)

## How It Works

1. **Admin Login**: Admin logs in and can create student/teacher accounts
2. **User Creation**: Admin creates users with email/password, which are stored in PostgreSQL
3. **User Login**: Students/Teachers login with their credentials
4. **Data Persistence**: All operations (exams, attendance, marks, etc.) are stored in the database
5. **Prisma Studio**: View all data in Prisma Studio for verification

## Database Schema

The system uses PostgreSQL with the following main entities:
- **Users**: Authentication and basic user info
- **Students**: Student-specific data (roll number, grade)
- **Teachers**: Teacher-specific data (department)
- **Exams**: Exam information and questions
- **Attendance**: Student attendance records
- **Marks**: Student marks and grades
- **Notes**: Study materials and files

## Troubleshooting

### Login Issues
- Ensure backend is running on port 4000
- Check that demo users were created successfully
- Verify database connection in Prisma Studio

### Database Issues
- Run `npx prisma db push` to sync schema
- Check PostgreSQL is running
- Verify DATABASE_URL in backend/.env

### CORS Issues
- Backend is configured for http://localhost:5173
- Ensure frontend is running on the correct port

## Development

### Backend Commands
```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npx prisma studio    # Open Prisma Studio
npx prisma generate  # Generate Prisma client
npx prisma db push   # Push schema changes
```

### Frontend Commands
```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
npm run lint         # Run ESLint
```

## File Structure

```
├── backend/
│   ├── src/
│   │   ├── controllers/    # API controllers
│   │   ├── routes/         # API routes
│   │   ├── services/       # Business logic
│   │   ├── middlewares/    # Express middlewares
│   │   ├── utils/          # Utility functions
│   │   └── db/             # Database configuration
│   ├── prisma/             # Database schema and migrations
│   └── scripts/            # Setup and seed scripts
├── frontend/
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── pages/          # Page components
│   │   ├── features/       # Redux slices
│   │   ├── services/       # API services
│   │   └── utils/          # Utility functions
│   └── public/             # Static assets
└── README.md
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is for educational purposes.









"# digiclon_f" 
