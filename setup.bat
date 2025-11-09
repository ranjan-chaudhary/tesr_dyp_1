@echo off
echo 🚀 Setting up LLM Exam System...

REM Check if we're in the right directory
if not exist "backend" (
    echo ❌ Please run this script from the project root directory
    pause
    exit /b 1
)
if not exist "frontend" (
    echo ❌ Please run this script from the project root directory
    pause
    exit /b 1
)

echo 📦 Installing backend dependencies...
cd backend
call npm install

echo 🗄️ Setting up database...
call npx prisma generate
call npx prisma db push

echo 👥 Creating demo users...
call node scripts/seed-users.js

echo 📦 Installing frontend dependencies...
cd ..\frontend
call npm install

echo ✅ Setup complete!
echo.
echo 🎯 To start the application:
echo 1. Start backend: cd backend ^&^& npm run dev
echo 2. Start frontend: cd frontend ^&^& npm run dev
echo.
echo 🔑 Demo credentials:
echo Admin: admin@example.com / password123
echo Teacher: teacher@example.com / password123
echo Student: student@example.com / password123
echo.
echo 🌐 Frontend: http://localhost:5173
echo 🔧 Backend: http://localhost:4000
echo 📊 Prisma Studio: npx prisma studio (in backend directory)
pause















