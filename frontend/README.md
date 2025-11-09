# Teachstant - Student Management System

A comprehensive React 18 frontend application for managing students, teachers, and academic activities with role-based access control.

## 🚀 Features

- **Role-based Authentication**: Student, Teacher, and Admin roles with protected routes
- **Student Portal**: Dashboard, attendance tracking, marks viewing, papers download, toppers list, career guidance
- **Teacher Portal**: Dashboard, attendance marking, marks upload, exam management
- **Admin Portal**: Complete management of students, teachers, attendance overview, exam scheduling
- **Mock API**: MSW (Mock Service Worker) for realistic API simulation with network latency
- **Modern UI**: Tailwind CSS with shadcn/ui components for beautiful, responsive design
- **State Management**: Redux Toolkit for efficient state management
- **Form Handling**: React Hook Form with Yup validation

## 🛠️ Tech Stack

- **Frontend**: React 18, Vite
- **Routing**: React Router v6
- **State Management**: Redux Toolkit
- **Styling**: Tailwind CSS, shadcn/ui
- **Forms**: React Hook Form, Yup
- **Charts**: Recharts
- **API Mocking**: MSW (Mock Service Worker)
- **HTTP Client**: Axios
- **Icons**: Lucide React

## 📋 Prerequisites

- Node.js (v18 or higher)
- npm or yarn package manager
- Windows Command Prompt or PowerShell

## 🔧 Installation & Setup

### 1. Clone or Download the Project

```cmd
cd f:\teachstantt
```

### 2. Install Dependencies

```cmd
npm install
```

### 3. Environment Setup (Optional)

Copy the example environment file:

```cmd
copy .env.example .env
```

The application uses MSW for API mocking, so no backend server is required for development.

### 4. Start Development Server

```cmd
npm run dev
```

The application will be available at `http://localhost:5173`

## 🔐 Login Credentials

The application uses mock authentication. Use these credentials to test different roles:

### Student Login
- **Email**: `student@example.com` (or any email containing "student")
- **Password**: `password123`

### Teacher Login
- **Email**: `teacher@example.com` (or any email containing "teacher")
- **Password**: `password123`

### Admin Login
- **Email**: `admin@example.com` (or any email containing "admin")
- **Password**: `password123`

## 📁 Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── ui/             # shadcn/ui components
│   ├── Navbar.jsx      # Navigation bar
│   ├── Sidebar.jsx     # Side navigation
│   └── ProtectedRoute.jsx  # Route protection
├── features/           # Redux store and slices
│   ├── store.js        # Redux store configuration
│   └── authSlice.js    # Authentication state management
├── layouts/            # Layout components
│   ├── StudentLayout.jsx
│   ├── TeacherLayout.jsx
│   └── AdminLayout.jsx
├── lib/                # Utility libraries
│   └── utils.js        # Class name utilities
├── mocks/              # MSW mock API
│   ├── data/           # Mock JSON data
│   ├── handlers.js     # API request handlers
│   └── browser.js      # MSW browser setup
├── pages/              # Application pages
│   ├── auth/           # Authentication pages
│   ├── student/        # Student portal pages
│   ├── teacher/        # Teacher portal pages
│   └── admin/          # Admin portal pages
├── services/           # API service layer
│   └── api.js          # Axios configuration and API calls
├── utils/              # Utility functions
│   ├── auth.js         # Authentication utilities
│   └── formatters.js   # Data formatting utilities
├── App.jsx             # Main application component
├── main.jsx            # Application entry point
└── index.css           # Global styles
```

## 🎯 Available Scripts

### Development
```cmd
npm run dev
```
Starts the development server with hot reload at `http://localhost:5173`

### Build for Production
```cmd
npm run build
```
Creates an optimized production build in the `dist/` folder

### Preview Production Build
```cmd
npm run preview
```
Serves the production build locally for testing

### Lint Code
```cmd
npm run lint
```
Runs ESLint to check for code quality issues

## 🌟 Key Features by Role

### Student Features
- **Dashboard**: Overview of attendance, weak subjects, upcoming exams, marks progression
- **Attendance**: View attendance records with filtering by month and subject
- **Marks**: Detailed marks analysis with charts and statistics
- **Papers**: Download previous year papers and study materials
- **Toppers**: View top performers and get motivated
- **Career**: Career guidance and study tips

### Teacher Features
- **Dashboard**: Overview of students, attendance statistics, exam schedules
- **Attendance**: Mark student attendance for classes
- **Marks Upload**: Upload and manage student marks
- **Exams**: Create and manage examinations

### Admin Features
- **Dashboard**: Complete school overview with statistics and charts
- **Students**: Manage student records (CRUD operations)
- **Teachers**: Manage teacher records (CRUD operations)
- **Attendance**: School-wide attendance monitoring
- **Exams**: Oversee all examinations and schedules

## 🔧 Configuration

### Tailwind CSS
The project uses Tailwind CSS with custom configuration in `tailwind.config.js`. The configuration includes:
- Custom color palette
- Animation utilities
- Component-specific styling

### MSW Configuration
Mock Service Worker is configured to intercept API calls and provide realistic responses with:
- Simulated network latency (200-600ms)
- In-memory data persistence during session
- Role-based authentication simulation
- CRUD operations for all entities

## 🚀 Deployment

### Build for Production
```cmd
npm run build
```

### Deploy to Vercel
1. Install Vercel CLI: `npm i -g vercel`
2. Run: `vercel`
3. Follow the prompts

### Deploy to Netlify
1. Build the project: `npm run build`
2. Upload the `dist/` folder to Netlify
3. Configure build settings:
   - Build command: `npm run build`
   - Publish directory: `dist`

### Deploy to AWS Amplify
1. Connect your repository to AWS Amplify
2. Configure build settings:
   - Build command: `npm run build`
   - Output directory: `dist`

## 🐛 Troubleshooting

### Common Issues

**MSW not working in development:**
- Ensure you're running the development server (`npm run dev`)
- Check browser console for MSW registration messages
- Clear browser cache and reload

**Build errors:**
- Delete `node_modules` and run `npm install` again
- Ensure all dependencies are properly installed
- Check for any TypeScript errors if using TypeScript

**Styling issues:**
- Verify Tailwind CSS is properly configured
- Check that all required CSS files are imported
- Ensure PostCSS configuration is correct

### Windows-Specific Notes

- Use Command Prompt or PowerShell for running commands
- Ensure Node.js is properly installed and added to PATH
- If you encounter permission issues, run Command Prompt as Administrator

## 📝 Development Notes

### Mock Data
The application includes comprehensive mock data for:
- 20+ students across different classes
- 10+ teachers with various subjects
- Attendance records spanning multiple months
- Exam schedules and results
- Academic papers and resources

### Authentication Flow
- Login credentials are validated against mock data
- JWT-like tokens are generated for session management
- Role-based redirects after successful authentication
- Automatic logout on token expiration or invalid requests

### State Persistence
- Authentication state is persisted in localStorage
- User preferences and session data are maintained across page reloads
- Mock API state is reset on page refresh (in-memory only)

## 🤝 Contributing

1. Follow the existing code structure and naming conventions
2. Use the established component patterns
3. Maintain consistent styling with Tailwind CSS
4. Add appropriate error handling and loading states
5. Test all role-based functionality

## 📄 License

This project is for educational and demonstration purposes.

## 🔗 Additional Resources

- [React Documentation](https://react.dev/)
- [Vite Documentation](https://vitejs.dev/)
- [Tailwind CSS](https://tailwindcss.com/)
- [shadcn/ui](https://ui.shadcn.com/)
- [Redux Toolkit](https://redux-toolkit.js.org/)
- [MSW Documentation](https://mswjs.io/)

---

**Happy Coding! 🎉**

For any issues or questions, please check the troubleshooting section or review the mock data structure in `src/mocks/data/`.
