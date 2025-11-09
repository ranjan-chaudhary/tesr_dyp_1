import { Server as SocketIOServer, Socket } from 'socket.io'
import { Server as HTTPServer } from 'http'
import jwt from 'jsonwebtoken'
import { prisma } from '../db/prisma'

interface AuthenticatedSocket extends Socket {
  userId?: string
  userRole?: string
  teacherId?: string
}

export class SocketService {
  private io: SocketIOServer
  private connectedUsers: Map<string, string> = new Map() // userId -> socketId

  constructor(server: HTTPServer) {
    this.io = new SocketIOServer(server, {
      cors: {
        origin: process.env.CORS_ORIGIN || process.env.FRONTEND_URL || 'http://localhost:5173',
        methods: ['GET', 'POST'],
        credentials: true,
      },
    })

    this.setupMiddleware()
    this.setupEventHandlers()
  }

  private setupMiddleware() {
    this.io.use(async (socket: Socket, next) => {
      try {
        // Token may come via auth or Authorization header
        const authToken = (socket.handshake as any)?.auth?.token
        const headerToken = socket.handshake.headers?.authorization
          ?.toString()
          .replace('Bearer ', '')
        const token = authToken || headerToken

        if (!token) {
          console.log('Socket authentication: No token provided')
          return next(new Error('Authentication error: No token provided'))
        }

        // Debug: Log token details (remove in production)
        console.log('Socket auth - Token received:', token.substring(0, 20) + '...')
        console.log('Socket auth - JWT_ACCESS_SECRET exists:', !!process.env.JWT_ACCESS_SECRET)

        // Use the correct JWT secret from your environment
        const jwtSecret = process.env.JWT_ACCESS_SECRET
        if (!jwtSecret) {
          console.error('JWT_ACCESS_SECRET is not defined in environment variables')
          return next(new Error('Server configuration error'))
        }

        // Accept tokens that encode { id } or { userId } or { sub }
        const decoded = jwt.verify(token, jwtSecret) as any
        console.log('Socket auth - Decoded token:', decoded)

        const userId = decoded?.id || decoded?.userId || decoded?.sub
        if (!userId) {
          console.log('Socket authentication: Invalid token payload - no user ID found')
          return next(new Error('Authentication error: Invalid token payload'))
        }

        const user = await prisma.user.findUnique({
          where: { id: String(userId) },
          select: { id: true, role: true, name: true, email: true },
        })
        if (!user) {
          console.log(`Socket authentication: User not found - ID: ${userId}`)
          return next(new Error('Authentication error: User not found'))
        }

        const teacher = await prisma.teacher.findUnique({ where: { userId: user.id } })

        const authSocket = socket as AuthenticatedSocket
        authSocket.userId = user.id
        authSocket.userRole = user.role
        if (teacher) authSocket.teacherId = teacher.id

        this.connectedUsers.set(user.id, socket.id)
        console.log(`Socket authentication successful for user: ${user.id}`)
        next()
      } catch (err: any) {
        console.error('Socket authentication error details:', {
          name: err.name,
          message: err.message,
        })

        // Specific error handling
        if (err.name === 'JsonWebTokenError') {
          if (err.message === 'invalid signature') {
            console.error('JWT Signature Error - Possible causes:')
            console.error('1. Wrong JWT secret used')
            console.error('2. Token signed with different secret')
            console.error('3. Token is access token but refresh secret was used or vice versa')
          }
          return next(new Error('Authentication error: Invalid token signature'))
        } else if (err.name === 'TokenExpiredError') {
          return next(new Error('Authentication error: Token expired'))
        }

        next(new Error('Authentication error: Invalid token'))
      }
    })
  }

  private setupEventHandlers() {
    this.io.on('connection', (socket: Socket) => {
      const authSocket = socket as AuthenticatedSocket
      console.log(
        `User ${authSocket.userId} (${authSocket.userRole}) connected with socket ${socket.id}`
      )

      // Join user & role rooms
      socket.join(`user:${authSocket.userId}`)
      socket.join(`role:${authSocket.userRole}`)

      // Exams
      socket.on('join_exam', (examId: string) => {
        socket.join(`exam:${examId}`)
        socket.to(`exam:${examId}`).emit('exam_participant_joined', {
          userId: authSocket.userId,
          userRole: authSocket.userRole,
          timestamp: new Date().toISOString(),
        })
      })

      socket.on('leave_exam', (examId: string) => {
        socket.leave(`exam:${examId}`)
      })

      socket.on('exam_progress', (data: { examId: string; questionIndex: number; answers: any }) => {
        socket.to(`exam:${data.examId}`).emit('exam_progress_update', {
          userId: authSocket.userId,
          questionIndex: data.questionIndex,
          answers: data.answers,
          timestamp: new Date().toISOString(),
        })
      })

      // Attendance -> admins
      socket.on('attendance_marked', (data: { classId: string; studentId: string; status: string }) => {
        socket.to('role:ADMIN').emit('attendance_updated', {
          classId: data.classId,
          studentId: data.studentId,
          status: data.status,
          markedBy: authSocket.userId,
          timestamp: new Date().toISOString(),
        })
      })

      // Marks -> specific student
      socket.on('marks_uploaded', (data: { examId: string; studentId: string; marks: number }) => {
        socket.to(`user:${data.studentId}`).emit('marks_updated', {
          examId: data.examId,
          marks: data.marks,
          uploadedBy: authSocket.userId,
          timestamp: new Date().toISOString(),
        })
      })

      // Exam status broadcast
      socket.on('exam_status_changed', (data: { examId: string; status: string }) => {
        socket.to(`exam:${data.examId}`).emit('exam_status_update', {
          examId: data.examId,
          status: data.status,
          changedBy: authSocket.userId,
          timestamp: new Date().toISOString(),
        })
      })

      // Direct notifications
      socket.on('send_notification', (data: { targetUserId: string; message: string; type: string }) => {
        socket.to(`user:${data.targetUserId}`).emit('notification_received', {
          message: data.message,
          type: data.type,
          from: authSocket.userId,
          timestamp: new Date().toISOString(),
        })
      })

      socket.on('disconnect', () => {
        console.log(`User ${authSocket.userId} disconnected`)
        if (authSocket.userId) this.connectedUsers.delete(authSocket.userId)
      })
    })
  }

  // Emit helpers
  public emitToUser(userId: string, event: string, data: any) {
    this.io.to(`user:${userId}`).emit(event, data)
  }

  public emitToRole(role: string, event: string, data: any) {
    this.io.to(`role:${role}`).emit(event, data)
  }

  public emitToExam(examId: string, event: string, data: any) {
    this.io.to(`exam:${examId}`).emit(event, data)
  }

  public emitToAll(event: string, data: any) {
    this.io.emit(event, data)
  }

  public getConnectedUsers(): string[] {
    return Array.from(this.connectedUsers.keys())
  }

  public isUserConnected(userId: string): boolean {
    return this.connectedUsers.has(userId)
  }
}

export default SocketService