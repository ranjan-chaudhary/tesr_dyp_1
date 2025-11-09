"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SocketService = void 0;
const socket_io_1 = require("socket.io");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const prisma_1 = require("../db/prisma");
class SocketService {
    constructor(server) {
        this.connectedUsers = new Map(); // userId -> socketId
        this.io = new socket_io_1.Server(server, {
            cors: {
                origin: process.env.CORS_ORIGIN || process.env.FRONTEND_URL || 'http://localhost:5173',
                methods: ['GET', 'POST'],
                credentials: true,
            },
        });
        this.setupMiddleware();
        this.setupEventHandlers();
    }
    setupMiddleware() {
        this.io.use(async (socket, next) => {
            try {
                // Token may come via auth or Authorization header
                const authToken = socket.handshake?.auth?.token;
                const headerToken = socket.handshake.headers?.authorization
                    ?.toString()
                    .replace('Bearer ', '');
                const token = authToken || headerToken;
                if (!token) {
                    console.log('Socket authentication: No token provided');
                    return next(new Error('Authentication error: No token provided'));
                }
                // Debug: Log token details (remove in production)
                console.log('Socket auth - Token received:', token.substring(0, 20) + '...');
                console.log('Socket auth - JWT_ACCESS_SECRET exists:', !!process.env.JWT_ACCESS_SECRET);
                // Use the correct JWT secret from your environment
                const jwtSecret = process.env.JWT_ACCESS_SECRET;
                if (!jwtSecret) {
                    console.error('JWT_ACCESS_SECRET is not defined in environment variables');
                    return next(new Error('Server configuration error'));
                }
                // Accept tokens that encode { id } or { userId } or { sub }
                const decoded = jsonwebtoken_1.default.verify(token, jwtSecret);
                console.log('Socket auth - Decoded token:', decoded);
                const userId = decoded?.id || decoded?.userId || decoded?.sub;
                if (!userId) {
                    console.log('Socket authentication: Invalid token payload - no user ID found');
                    return next(new Error('Authentication error: Invalid token payload'));
                }
                const user = await prisma_1.prisma.user.findUnique({
                    where: { id: String(userId) },
                    select: { id: true, role: true, name: true, email: true },
                });
                if (!user) {
                    console.log(`Socket authentication: User not found - ID: ${userId}`);
                    return next(new Error('Authentication error: User not found'));
                }
                const teacher = await prisma_1.prisma.teacher.findUnique({ where: { userId: user.id } });
                const authSocket = socket;
                authSocket.userId = user.id;
                authSocket.userRole = user.role;
                if (teacher)
                    authSocket.teacherId = teacher.id;
                this.connectedUsers.set(user.id, socket.id);
                console.log(`Socket authentication successful for user: ${user.id}`);
                next();
            }
            catch (err) {
                console.error('Socket authentication error details:', {
                    name: err.name,
                    message: err.message,
                });
                // Specific error handling
                if (err.name === 'JsonWebTokenError') {
                    if (err.message === 'invalid signature') {
                        console.error('JWT Signature Error - Possible causes:');
                        console.error('1. Wrong JWT secret used');
                        console.error('2. Token signed with different secret');
                        console.error('3. Token is access token but refresh secret was used or vice versa');
                    }
                    return next(new Error('Authentication error: Invalid token signature'));
                }
                else if (err.name === 'TokenExpiredError') {
                    return next(new Error('Authentication error: Token expired'));
                }
                next(new Error('Authentication error: Invalid token'));
            }
        });
    }
    setupEventHandlers() {
        this.io.on('connection', (socket) => {
            const authSocket = socket;
            console.log(`User ${authSocket.userId} (${authSocket.userRole}) connected with socket ${socket.id}`);
            // Join user & role rooms
            socket.join(`user:${authSocket.userId}`);
            socket.join(`role:${authSocket.userRole}`);
            // Exams
            socket.on('join_exam', (examId) => {
                socket.join(`exam:${examId}`);
                socket.to(`exam:${examId}`).emit('exam_participant_joined', {
                    userId: authSocket.userId,
                    userRole: authSocket.userRole,
                    timestamp: new Date().toISOString(),
                });
            });
            socket.on('leave_exam', (examId) => {
                socket.leave(`exam:${examId}`);
            });
            socket.on('exam_progress', (data) => {
                socket.to(`exam:${data.examId}`).emit('exam_progress_update', {
                    userId: authSocket.userId,
                    questionIndex: data.questionIndex,
                    answers: data.answers,
                    timestamp: new Date().toISOString(),
                });
            });
            // Attendance -> admins
            socket.on('attendance_marked', (data) => {
                socket.to('role:ADMIN').emit('attendance_updated', {
                    classId: data.classId,
                    studentId: data.studentId,
                    status: data.status,
                    markedBy: authSocket.userId,
                    timestamp: new Date().toISOString(),
                });
            });
            // Marks -> specific student
            socket.on('marks_uploaded', (data) => {
                socket.to(`user:${data.studentId}`).emit('marks_updated', {
                    examId: data.examId,
                    marks: data.marks,
                    uploadedBy: authSocket.userId,
                    timestamp: new Date().toISOString(),
                });
            });
            // Exam status broadcast
            socket.on('exam_status_changed', (data) => {
                socket.to(`exam:${data.examId}`).emit('exam_status_update', {
                    examId: data.examId,
                    status: data.status,
                    changedBy: authSocket.userId,
                    timestamp: new Date().toISOString(),
                });
            });
            // Direct notifications
            socket.on('send_notification', (data) => {
                socket.to(`user:${data.targetUserId}`).emit('notification_received', {
                    message: data.message,
                    type: data.type,
                    from: authSocket.userId,
                    timestamp: new Date().toISOString(),
                });
            });
            socket.on('disconnect', () => {
                console.log(`User ${authSocket.userId} disconnected`);
                if (authSocket.userId)
                    this.connectedUsers.delete(authSocket.userId);
            });
        });
    }
    // Emit helpers
    emitToUser(userId, event, data) {
        this.io.to(`user:${userId}`).emit(event, data);
    }
    emitToRole(role, event, data) {
        this.io.to(`role:${role}`).emit(event, data);
    }
    emitToExam(examId, event, data) {
        this.io.to(`exam:${examId}`).emit(event, data);
    }
    emitToAll(event, data) {
        this.io.emit(event, data);
    }
    getConnectedUsers() {
        return Array.from(this.connectedUsers.keys());
    }
    isUserConnected(userId) {
        return this.connectedUsers.has(userId);
    }
}
exports.SocketService = SocketService;
exports.default = SocketService;
