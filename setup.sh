#!/bin/bash

echo "🚀 Setting up LLM Exam System..."

# Check if we're in the right directory
if [ ! -d "backend" ] || [ ! -d "frontend" ]; then
    echo "❌ Please run this script from the project root directory"
    exit 1
fi

echo "📦 Installing backend dependencies..."
cd backend
npm install

echo "🗄️ Setting up database..."
npx prisma generate
npx prisma db push

echo "👥 Creating demo users..."
node scripts/seed-users.js

echo "📦 Installing frontend dependencies..."
cd ../frontend
npm install

echo "✅ Setup complete!"
echo ""
echo "🎯 To start the application:"
echo "1. Start backend: cd backend && npm run dev"
echo "2. Start frontend: cd frontend && npm run dev"
echo ""
echo "🔑 Demo credentials:"
echo "Admin: admin@example.com / password123"
echo "Teacher: teacher@example.com / password123"
echo "Student: student@example.com / password123"
echo ""
echo "🌐 Frontend: http://localhost:5173"
echo "🔧 Backend: http://localhost:4000"
echo "📊 Prisma Studio: npx prisma studio (in backend directory)"









