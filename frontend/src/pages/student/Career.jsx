import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Briefcase, GraduationCap, TrendingUp, BookOpen, Users, Globe, Lightbulb, Target } from 'lucide-react'

const StudentCareer = () => {
  const [selectedCategory, setSelectedCategory] = useState('all')

  const careerPaths = [
    {
      id: 1,
      title: 'Software Engineer',
      category: 'technology',
      description: 'Design and develop software applications and systems',
      requirements: ['Computer Science', 'Programming Skills', 'Problem Solving'],
      averageSalary: '$75,000 - $120,000',
      growth: 'High',
      icon: <Briefcase className="w-6 h-6" />
    },
    {
      id: 2,
      title: 'Data Scientist',
      category: 'technology',
      description: 'Analyze complex data to help organizations make decisions',
      requirements: ['Mathematics', 'Statistics', 'Programming', 'Machine Learning'],
      averageSalary: '$80,000 - $130,000',
      growth: 'Very High',
      icon: <TrendingUp className="w-6 h-6" />
    },
    {
      id: 3,
      title: 'Doctor',
      category: 'healthcare',
      description: 'Diagnose and treat patients in various medical specialties',
      requirements: ['Medical Degree', 'Biology', 'Chemistry', 'Residency'],
      averageSalary: '$150,000 - $300,000',
      growth: 'Stable',
      icon: <Users className="w-6 h-6" />
    },
    {
      id: 4,
      title: 'Teacher',
      category: 'education',
      description: 'Educate and inspire students in various subjects',
      requirements: ['Education Degree', 'Subject Expertise', 'Communication Skills'],
      averageSalary: '$40,000 - $70,000',
      growth: 'Moderate',
      icon: <GraduationCap className="w-6 h-6" />
    },
    {
      id: 5,
      title: 'Engineer',
      category: 'engineering',
      description: 'Design and build solutions to technical problems',
      requirements: ['Engineering Degree', 'Mathematics', 'Physics', 'Problem Solving'],
      averageSalary: '$65,000 - $110,000',
      growth: 'High',
      icon: <Lightbulb className="w-6 h-6" />
    },
    {
      id: 6,
      title: 'Business Analyst',
      category: 'business',
      description: 'Analyze business processes and recommend improvements',
      requirements: ['Business Degree', 'Analytical Skills', 'Communication'],
      averageSalary: '$60,000 - $95,000',
      growth: 'High',
      icon: <Target className="w-6 h-6" />
    }
  ]

  const categories = [
    { value: 'all', label: 'All Categories' },
    { value: 'technology', label: 'Technology' },
    { value: 'healthcare', label: 'Healthcare' },
    { value: 'education', label: 'Education' },
    { value: 'engineering', label: 'Engineering' },
    { value: 'business', label: 'Business' }
  ]

  const filteredCareers = selectedCategory === 'all' 
    ? careerPaths 
    : careerPaths.filter(career => career.category === selectedCategory)

  const getGrowthColor = (growth) => {
    switch (growth) {
      case 'Very High':
        return 'bg-green-100 text-green-800'
      case 'High':
        return 'bg-blue-100 text-blue-800'
      case 'Moderate':
        return 'bg-yellow-100 text-yellow-800'
      case 'Stable':
        return 'bg-gray-100 text-gray-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const studyTips = [
    {
      title: 'Explore Your Interests',
      description: 'Take time to understand what subjects and activities you enjoy most',
      icon: <BookOpen className="w-5 h-5" />
    },
    {
      title: 'Build Strong Foundations',
      description: 'Focus on core subjects like Math, Science, and English',
      icon: <GraduationCap className="w-5 h-5" />
    },
    {
      title: 'Develop Soft Skills',
      description: 'Work on communication, teamwork, and problem-solving abilities',
      icon: <Users className="w-5 h-5" />
    },
    {
      title: 'Stay Updated',
      description: 'Keep up with industry trends and emerging technologies',
      icon: <Globe className="w-5 h-5" />
    }
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Career Guidance</h1>
        <p className="text-gray-600">Explore career paths and plan your future</p>
      </div>

      {/* Career Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Career Options</CardTitle>
            <Briefcase className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{careerPaths.length}</div>
            <p className="text-xs text-muted-foreground">Explore different paths</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">High Growth</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {careerPaths.filter(c => c.growth === 'High' || c.growth === 'Very High').length}
            </div>
            <p className="text-xs text-muted-foreground">Careers with high demand</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Categories</CardTitle>
            <Globe className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{categories.length - 1}</div>
            <p className="text-xs text-muted-foreground">Different industries</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Salary Range</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">$40K+</div>
            <p className="text-xs text-muted-foreground">Starting salaries</p>
          </CardContent>
        </Card>
      </div>

      {/* Category Filter */}
      <Card>
        <CardHeader>
          <CardTitle>Filter by Category</CardTitle>
          <CardDescription>Explore careers in different industries</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {categories.map(category => (
              <Button
                key={category.value}
                variant={selectedCategory === category.value ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedCategory(category.value)}
              >
                {category.label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Career Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredCareers.map(career => (
          <Card key={career.id} className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
                  {career.icon}
                </div>
                <div>
                  <CardTitle className="text-xl">{career.title}</CardTitle>
                  <CardDescription>{career.description}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold text-sm text-gray-700 mb-2">Requirements:</h4>
                <div className="flex flex-wrap gap-2">
                  {career.requirements.map(req => (
                    <span key={req} className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-sm">
                      {req}
                    </span>
                  ))}
                </div>
              </div>
              
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-sm text-gray-600">Average Salary</p>
                  <p className="font-semibold">{career.averageSalary}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-600">Job Growth</p>
                  <span className={`px-2 py-1 rounded text-sm font-medium ${getGrowthColor(career.growth)}`}>
                    {career.growth}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Study Tips */}
      <Card className="bg-gradient-to-r from-green-50 to-blue-50 border-green-200">
        <CardHeader>
          <CardTitle className="text-green-800">Career Preparation Tips</CardTitle>
          <CardDescription className="text-green-700">
            Start building your future today
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {studyTips.map((tip, index) => (
              <div key={index} className="flex items-start space-x-3">
                <div className="p-2 bg-green-100 rounded-lg text-green-600 mt-1">
                  {tip.icon}
                </div>
                <div>
                  <h4 className="font-semibold text-green-800 mb-1">{tip.title}</h4>
                  <p className="text-green-700 text-sm">{tip.description}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Action Steps */}
      <Card>
        <CardHeader>
          <CardTitle>Next Steps</CardTitle>
          <CardDescription>Take action to advance your career goals</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center space-x-3 p-3 bg-blue-50 rounded-lg">
              <div className="w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-bold">
                1
              </div>
              <div>
                <p className="font-medium">Assess Your Strengths</p>
                <p className="text-sm text-gray-600">Identify your best subjects and interests</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3 p-3 bg-green-50 rounded-lg">
              <div className="w-8 h-8 bg-green-500 text-white rounded-full flex items-center justify-center text-sm font-bold">
                2
              </div>
              <div>
                <p className="font-medium">Research Requirements</p>
                <p className="text-sm text-gray-600">Learn about education and skills needed for your chosen career</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3 p-3 bg-purple-50 rounded-lg">
              <div className="w-8 h-8 bg-purple-500 text-white rounded-full flex items-center justify-center text-sm font-bold">
                3
              </div>
              <div>
                <p className="font-medium">Create a Plan</p>
                <p className="text-sm text-gray-600">Set academic goals and choose relevant courses</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3 p-3 bg-orange-50 rounded-lg">
              <div className="w-8 h-8 bg-orange-500 text-white rounded-full flex items-center justify-center text-sm font-bold">
                4
              </div>
              <div>
                <p className="font-medium">Gain Experience</p>
                <p className="text-sm text-gray-600">Look for internships, projects, or volunteer opportunities</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default StudentCareer
