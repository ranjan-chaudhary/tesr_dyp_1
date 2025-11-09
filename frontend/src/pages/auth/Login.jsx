import React, { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, useLocation } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { loginStart, loginSuccess, loginFailure } from '../../features/authSlice'
import { authAPI } from '../../services/api'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { GraduationCap, Loader2 } from 'lucide-react'

// ✅ Validation schema
const schema = yup.object({
  loginId: yup.string().required('Email is required'),
  password: yup.string().required('Password is required')
})

const Login = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const { loading, error } = useSelector(state => state.auth)
  const [showForgotPassword, setShowForgotPassword] = useState(false)
  const [otpSent, setOtpSent] = useState(false)
  const [resetLoginId, setResetLoginId] = useState('')

  const from = location.state?.from?.pathname || '/'

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm({
    resolver: yupResolver(schema)
  })

  const onSubmit = async (data) => {
    try {
      console.log('[Login] Starting login process with:', data)
      dispatch(loginStart())

      // ✅ Map loginId -> email for backend validation
      const payload = { email: data.loginId, password: data.password };


      console.log('[Login] Payload being sent:', payload)
      const response = await authAPI.login(payload)
      console.log('[Login] API response received:', response)

      const { accessToken, user } = response.data
      const role = user.role.toLowerCase()
      console.log('[Login] Extracted data - accessToken:', accessToken, 'role:', role, 'user:', user)

      dispatch(loginSuccess({ token: accessToken, role, user }))

      setTimeout(() => {
        // Always redirect to role-based dashboard, ignore the 'from' path
        // This ensures teachers go to teacher dashboard, students to student dashboard, etc.
        const redirectPath = `/${role}/dashboard`
        console.log('[Login] Redirecting to:', redirectPath)
        navigate(redirectPath, { replace: true })
      }, 100)
    } catch (error) {
      console.error('[Login] Error occurred:', error)
      console.error('[Login] Error response:', error.response)
      const message = error.response?.data?.message || 'Login failed'
      dispatch(loginFailure(message))
    }
  }

  const handleForgotPassword = async (loginId) => {
    try {
      const response = await authAPI.sendOTP({ loginId })
      setOtpSent(true)
      setResetLoginId(loginId)
      console.log('[Login] OTP sent successfully')
    } catch (error) {
      console.error('[Login] Error sending OTP:', error)
    }
  }

  const handleResetPassword = async (otp, newPassword) => {
    try {
      const response = await authAPI.resetPassword({
        loginId: resetLoginId,
        otp,
        newPassword
      })
      console.log('[Login] Password reset successfully')
      setShowForgotPassword(false)
      setOtpSent(false)
      setResetLoginId('')
    } catch (error) {
      console.error('[Login] Error resetting password:', error)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-6 px-4 sm:py-12 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-6 sm:space-y-8">
        <div className="text-center">
          <div className="flex justify-center">
            <GraduationCap className="w-10 h-10 sm:w-12 sm:h-12 text-primary" />
          </div>
          <h2 className="mt-4 sm:mt-6 text-2xl sm:text-3xl font-extrabold text-gray-900">
            Welcome to Teachstant
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            Sign in to your account
          </p>
        </div>

        <Card className="shadow-lg">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg sm:text-xl">
              {showForgotPassword ? 'Reset Password' : 'Login'}
            </CardTitle>
            <CardDescription className="text-sm">
              {showForgotPassword
                ? 'Enter your details to reset password'
                : 'Enter your credentials to access your dashboard'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!showForgotPassword ? (
              <LoginForm
                onSubmit={onSubmit}
                register={register}
                handleSubmit={handleSubmit}
                errors={errors}
                loading={loading}
                error={error}
                onForgotPassword={() => setShowForgotPassword(true)}
              />
            ) : (
              <ForgotPasswordForm
                onSendOTP={handleForgotPassword}
                onResetPassword={handleResetPassword}
                onBack={() => setShowForgotPassword(false)}
                otpSent={otpSent}
              />
            )}

            <div className="mt-4 sm:mt-6 border-t pt-4 sm:pt-6">
              <div className="text-sm text-gray-600">
                <p className="font-medium mb-2">Demo Credentials:</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <div className="space-y-1">
                    <p><strong>Admin:</strong></p>
                    <p className="text-gray-500">admin@example.com</p>
                    <p className="text-gray-500">password123</p>
                  </div>
                  <div className="space-y-1">
                    <p><strong>Teacher:</strong></p>
                    <p className="text-gray-500">teacher@example.com</p>
                    <p className="text-gray-500">password123</p>
                  </div>
                  <div className="space-y-1">
                    <p><strong>Student:</strong></p>
                    <p className="text-gray-500">student@example.com</p>
                    <p className="text-gray-500">password123</p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

const LoginForm = ({ onSubmit, register, handleSubmit, errors, loading, error, onForgotPassword }) => (
  <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 sm:space-y-6">
    {error && (
      <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 sm:px-4 sm:py-3 rounded text-sm">
        {error}
      </div>
    )}

    <div>
      <Label htmlFor="loginId" className="text-sm font-medium">Email</Label>
      <Input
        id="loginId"
        type="email"
        autoComplete="username"
        {...register('loginId')}
        className={`mt-1 ${errors.loginId ? 'border-red-500' : ''}`}
        placeholder="Enter your email"
      />
      {errors.loginId && (
        <p className="mt-1 text-sm text-red-600">{errors.loginId.message}</p>
      )}
    </div>

    <div>
      <div className="flex items-center justify-between">
        <Label htmlFor="password" className="text-sm font-medium">Password</Label>
        <button
          type="button"
          onClick={onForgotPassword}
          className="text-sm text-blue-600 hover:text-blue-500"
        >
          Forgot password?
        </button>
      </div>
      <Input
        id="password"
        type="password"
        autoComplete="current-password"
        {...register('password')}
        className={`mt-1 ${errors.password ? 'border-red-500' : ''}`}
        placeholder="Enter your password"
      />
      {errors.password && (
        <p className="mt-1 text-sm text-red-600">{errors.password.message}</p>
      )}
    </div>

    <Button
      type="submit"
      disabled={loading}
      className="w-full h-10 sm:h-11"
    >
      {loading ? (
        <>
          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          Signing in...
        </>
      ) : (
        'Sign in'
      )}
    </Button>
  </form>
)

const ForgotPasswordForm = ({ onSendOTP, onResetPassword, onBack, otpSent }) => {
  const [formData, setFormData] = useState({
    loginId: '',
    otp: '',
    newPassword: '',
    confirmPassword: ''
  })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
    if (errors[e.target.name]) {
      setErrors(prev => ({ ...prev, [e.target.name]: '' }))
    }
  }

  const validateForm = () => {
    const newErrors = {}
    if (!formData.loginId.trim()) newErrors.loginId = 'Email is required'
    if (otpSent) {
      if (!formData.otp.trim()) newErrors.otp = 'OTP is required'
      else if (formData.otp.length !== 6) newErrors.otp = 'OTP must be 6 digits'
      if (!formData.newPassword.trim()) newErrors.newPassword = 'New password is required'
      else if (formData.newPassword.length < 6) newErrors.newPassword = 'Password must be at least 6 characters'
      if (formData.newPassword !== formData.confirmPassword) newErrors.confirmPassword = 'Passwords do not match'
    }
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validateForm()) return
    setLoading(true)
    try {
      if (!otpSent) {
        await onSendOTP(formData.loginId)
      } else {
        await onResetPassword(formData.otp, formData.newPassword)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
      <div>
        <Label htmlFor="loginId" className="text-sm font-medium">Email</Label>
        <Input
          id="loginId"
          name="loginId"
          type="email"
          value={formData.loginId}
          onChange={handleChange}
          disabled={otpSent}
          className={`mt-1 ${errors.loginId ? 'border-red-500' : ''}`}
          placeholder="Enter your email"
        />
        {errors.loginId && (
          <p className="mt-1 text-sm text-red-600">{errors.loginId}</p>
        )}
      </div>

      {otpSent && (
        <>
          <div>
            <Label htmlFor="otp" className="text-sm font-medium">OTP</Label>
            <Input
              id="otp"
              name="otp"
              type="text"
              maxLength="6"
              value={formData.otp}
              onChange={handleChange}
              className={`mt-1 ${errors.otp ? 'border-red-500' : ''}`}
              placeholder="Enter 6-digit OTP"
            />
            {errors.otp && (
              <p className="mt-1 text-sm text-red-600">{errors.otp}</p>
            )}
            <p className="mt-1 text-xs text-gray-500">OTP sent to your registered email</p>
          </div>

          <div>
            <Label htmlFor="newPassword" className="text-sm font-medium">New Password</Label>
            <Input
              id="newPassword"
              name="newPassword"
              type="password"
              value={formData.newPassword}
              onChange={handleChange}
              className={`mt-1 ${errors.newPassword ? 'border-red-500' : ''}`}
              placeholder="Enter new password"
            />
            {errors.newPassword && (
              <p className="mt-1 text-sm text-red-600">{errors.newPassword}</p>
            )}
          </div>

          <div>
            <Label htmlFor="confirmPassword" className="text-sm font-medium">Confirm Password</Label>
            <Input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              value={formData.confirmPassword}
              onChange={handleChange}
              className={`mt-1 ${errors.confirmPassword ? 'border-red-500' : ''}`}
              placeholder="Confirm new password"
            />
            {errors.confirmPassword && (
              <p className="mt-1 text-sm text-red-600">{errors.confirmPassword}</p>
            )}
          </div>
        </>
      )}

      <div className="flex gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          className="flex-1"
        >
          Back to Login
        </Button>
        <Button
          type="submit"
          disabled={loading}
          className="flex-1"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              {otpSent ? 'Resetting...' : 'Sending...'}
            </>
          ) : (
            otpSent ? 'Reset Password' : 'Send OTP'
          )}
        </Button>
      </div>
    </form>
  )
}

export default Login
