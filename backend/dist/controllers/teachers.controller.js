"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteTeacher = exports.updateTeacher = exports.createTeacher = exports.getTeacher = exports.getMyStudents = exports.listTeachers = void 0;
const prisma_1 = require("../db/prisma");
const bcrypt_1 = __importDefault(require("bcrypt"));
const http_errors_1 = __importDefault(require("http-errors"));
/**
 * List all teachers
 */
const listTeachers = async (req, res, next) => {
    try {
        const teachers = await prisma_1.prisma.teacher.findMany({
            include: { user: true },
            orderBy: { createdAt: "desc" },
        });
        res.json({ success: true, data: teachers });
    }
    catch (err) {
        next(err);
    }
};
exports.listTeachers = listTeachers;
/**
 * Get students for a specific teacher based on subject
 */
const getMyStudents = async (req, res, next) => {
    try {
        const teacherParam = req.params.teacherId;
        // Accept either Teacher.id or User.id for convenience
        let teacher = await prisma_1.prisma.teacher.findUnique({
            where: { id: teacherParam },
            select: { id: true, userId: true, department: true }
        });
        if (!teacher) {
            teacher = await prisma_1.prisma.teacher.findUnique({
                where: { userId: teacherParam },
                select: { id: true, userId: true, department: true }
            });
        }
        if (!teacher) {
            return next((0, http_errors_1.default)(404, "Teacher not found"));
        }
        // Show all students (students study all subjects; teacher teaches one)
        const whereClause = {
            user: {
                role: "STUDENT"
            }
        };
        // Get students taking the same subject as the teacher (or all students if no department set)
        const students = await prisma_1.prisma.student.findMany({
            where: whereClause,
            include: {
                user: true,
                Attendance: {
                    orderBy: { date: "desc" },
                    take: 5
                },
                Mark: {
                    orderBy: { createdAt: "desc" },
                    take: 5
                }
            },
            orderBy: { createdAt: "desc" },
        });
        res.json({ success: true, data: students });
    }
    catch (err) {
        next(err);
    }
};
exports.getMyStudents = getMyStudents;
/**
 * Get a single teacher by ID
 */
const getTeacher = async (req, res, next) => {
    try {
        const id = req.params.id;
        const teacher = await prisma_1.prisma.teacher.findUnique({
            where: { id },
            include: { user: true },
        });
        if (!teacher) {
            return next((0, http_errors_1.default)(404, "Teacher not found"));
        }
        res.json({ success: true, data: teacher });
    }
    catch (err) {
        next(err);
    }
};
exports.getTeacher = getTeacher;
/**
 * Create a new teacher and associated user
 */
const createTeacher = async (req, res, next) => {
    try {
        const { email, password, name, subject, phone, address, qualification, experience } = req.body;
        if (!email || !password || !name || !subject) {
            return res.status(400).json({
                success: false,
                message: "Missing required fields: email, password, name, subject",
            });
        }
        const existingUser = await prisma_1.prisma.user.findUnique({ where: { email } });
        if (existingUser) {
            return res.status(409).json({ success: false, message: "Email already in use" });
        }
        const hashedPassword = await bcrypt_1.default.hash(password, 10);
        const user = await prisma_1.prisma.user.create({
            data: {
                email,
                passwordHash: hashedPassword,
                name,
                role: "TEACHER",
            },
        });
        const teacher = await prisma_1.prisma.teacher.create({
            data: {
                userId: user.id,
                name: user.name,
                department: subject, // Map subject to department
                phone: phone || null,
                address: address || null,
                qualification: qualification || null,
                experience: experience || null,
            },
        });
        // Return teacher data with user info for frontend compatibility
        const teacherWithUser = await prisma_1.prisma.teacher.findUnique({
            where: { id: teacher.id },
            include: { user: true },
        });
        res.status(201).json({ success: true, data: teacherWithUser });
    }
    catch (err) {
        next(err);
    }
};
exports.createTeacher = createTeacher;
/**
 * Update teacher
 */
const updateTeacher = async (req, res, next) => {
    try {
        const id = req.params.id;
        const { email, name, subject, phone, address, qualification, experience } = req.body;
        const existing = await prisma_1.prisma.teacher.findUnique({
            where: { id },
            include: { user: true }
        });
        if (!existing) {
            return next((0, http_errors_1.default)(404, "Teacher not found"));
        }
        // Update user data if provided
        if (email || name) {
            // Check if email is being changed and if it already exists
            if (email && email !== existing.user.email) {
                const existingUserWithEmail = await prisma_1.prisma.user.findUnique({
                    where: { email }
                });
                if (existingUserWithEmail) {
                    return next((0, http_errors_1.default)(400, "Email already exists"));
                }
            }
            await prisma_1.prisma.user.update({
                where: { id: existing.userId },
                data: {
                    ...(email && { email }),
                    ...(name && { name }),
                },
            });
        }
        // Update teacher data
        const updated = await prisma_1.prisma.teacher.update({
            where: { id },
            data: {
                department: subject ?? existing.department,
                phone: phone ?? existing.phone,
                address: address ?? existing.address,
                qualification: qualification ?? existing.qualification,
                experience: experience ?? existing.experience,
            },
            include: { user: true },
        });
        res.json({ success: true, data: updated });
    }
    catch (err) {
        next(err);
    }
};
exports.updateTeacher = updateTeacher;
/**
 * Delete teacher and associated user
 */
const deleteTeacher = async (req, res, next) => {
    try {
        const id = req.params.id;
        const teacher = await prisma_1.prisma.teacher.findUnique({ where: { id } });
        if (!teacher) {
            return next((0, http_errors_1.default)(404, "Teacher not found"));
        }
        // Manually remove dependent records that do not have onDelete: Cascade
        await prisma_1.prisma.note.deleteMany({ where: { uploaderId: id } });
        await prisma_1.prisma.exam.deleteMany({ where: { createdById: id } });
        await prisma_1.prisma.studyMaterial.deleteMany({ where: { teacherId: id } });
        await prisma_1.prisma.quiz.deleteMany({ where: { teacherId: id } });
        await prisma_1.prisma.teacher.delete({ where: { id } });
        await prisma_1.prisma.user.delete({ where: { id: teacher.userId } });
        res.json({ success: true, message: "Teacher deleted successfully" });
    }
    catch (err) {
        next(err);
    }
};
exports.deleteTeacher = deleteTeacher;
