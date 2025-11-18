"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteTeacher = exports.updateTeacher = exports.createTeacher = exports.getMyClasses = exports.getTeacher = exports.getMyStudents = exports.listTeachers = void 0;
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
            select: { id: true, userId: true, department: true, subjects: true }
        });
        if (!teacher) {
            teacher = await prisma_1.prisma.teacher.findUnique({
                where: { userId: teacherParam },
                select: { id: true, userId: true, department: true, subjects: true }
            });
        }
        if (!teacher) {
            return next((0, http_errors_1.default)(404, "Teacher not found"));
        }
        // Get teacher's assigned subjects
        const teacherSubjects = teacher.subjects
            ? (Array.isArray(teacher.subjects) ? teacher.subjects : JSON.parse(teacher.subjects))
            : (teacher.department ? [teacher.department] : []);
        // Get all students first
        const allStudents = await prisma_1.prisma.student.findMany({
            where: {
                user: {
                    role: "STUDENT"
                }
            },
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
        // Filter students by teacher's subjects in JavaScript (SQLite doesn't support JSON array queries well)
        let filteredStudents = allStudents;
        if (teacherSubjects.length > 0) {
            filteredStudents = allStudents.filter(student => {
                // Check if student has subjects array
                if (student.subjects) {
                    const studentSubjects = Array.isArray(student.subjects)
                        ? student.subjects
                        : JSON.parse(student.subjects);
                    // Check if any of teacher's subjects match student's subjects
                    return studentSubjects.some((s) => teacherSubjects.includes(s));
                }
                // Fallback to single subject field (backward compatibility)
                return teacherSubjects.includes(student.subject || '');
            });
        }
        res.json({ success: true, data: filteredStudents });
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
 * Get classes assigned to the currently authenticated teacher.
 */
const getMyClasses = async (req, res, next) => {
    try {
        if (!req.user?.id)
            return next((0, http_errors_1.default)(401, "Not authenticated"));
        // Find Teacher by userId first, fallback to id if necessary
        const teacher = await prisma_1.prisma.teacher.findFirst({
            where: {
                OR: [
                    { userId: req.user.id },
                    { id: req.user.id }
                ]
            },
            select: { id: true, userId: true },
        });
        if (!teacher) {
            return next((0, http_errors_1.default)(404, "Teacher profile not found"));
        }
        const assignments = await prisma_1.prisma.classTeacher.findMany({
            where: { teacherId: teacher.id },
            include: {
                class: {
                    include: {
                        students: {
                            include: {
                                user: {
                                    select: { id: true, name: true, email: true }
                                }
                            }
                        }
                    }
                }
            }
        });
        res.json({ success: true, data: assignments });
    }
    catch (err) {
        next(err);
    }
};
exports.getMyClasses = getMyClasses;
/**
 * Create a new teacher and associated user
 */
const createTeacher = async (req, res, next) => {
    try {
        const { email, password, name, subject, subjects, classes, gender, phone, address, qualification, experience } = req.body;
        // Handle both single subject (backward compatibility) and subjects array
        const subjectsArray = Array.isArray(subjects) ? subjects : (subject ? [subject] : []);
        // Handle classes array
        const classesArray = Array.isArray(classes) ? classes : [];
        if (!email || !password || !name || subjectsArray.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Missing required fields: email, password, name, and at least one subject",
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
                department: subjectsArray[0] || null, // Keep first subject for backward compatibility
                subjects: subjectsArray.length > 0 ? subjectsArray : null,
                classes: classesArray.length > 0 ? classesArray : null,
                gender: gender || null,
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
        const { email, name, subject, subjects, classes, gender, phone, address, qualification, experience } = req.body;
        // Handle both single subject (backward compatibility) and subjects array
        const subjectsArray = Array.isArray(subjects) ? subjects : (subject ? [subject] : undefined);
        // Handle classes array
        const classesArray = Array.isArray(classes) ? classes : undefined;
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
                subjects: subjectsArray !== undefined ? (subjectsArray.length > 0 ? subjectsArray : null) : existing.subjects,
                classes: classesArray !== undefined ? (classesArray.length > 0 ? classesArray : null) : existing.classes,
                gender: gender !== undefined ? gender : existing.gender,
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
        // 1) Notes uploaded by this teacher
        await prisma_1.prisma.note.deleteMany({ where: { uploaderId: id } });
        // 2) Exams created by this teacher
        await prisma_1.prisma.exam.deleteMany({ where: { createdById: id } });
        // 3) Study materials (already cascade in schema, but double-safe)
        await prisma_1.prisma.studyMaterial.deleteMany({ where: { teacherId: id } });
        // 4) Quizzes (schema has cascade, but double-safe)
        await prisma_1.prisma.quiz.deleteMany({ where: { teacherId: id } });
        // Now delete teacher and linked user
        await prisma_1.prisma.teacher.delete({ where: { id } });
        await prisma_1.prisma.user.delete({ where: { id: teacher.userId } });
        res.json({ success: true, message: "Teacher deleted successfully" });
    }
    catch (err) {
        next(err);
    }
};
exports.deleteTeacher = deleteTeacher;
