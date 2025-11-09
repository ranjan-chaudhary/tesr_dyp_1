"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteStudent = exports.updateStudent = exports.createStudent = exports.getStudent = exports.listStudents = void 0;
const prisma_1 = require("../db/prisma");
const http_errors_1 = __importDefault(require("http-errors"));
const bcrypt_1 = __importDefault(require("bcrypt"));
/**
 * List all students
 */
const listStudents = async (req, res, next) => {
    try {
        const students = await prisma_1.prisma.student.findMany({
            include: { user: true },
            orderBy: { createdAt: "desc" },
        });
        res.json({ success: true, data: students });
    }
    catch (err) {
        next(err);
    }
};
exports.listStudents = listStudents;
/**
 * Get a single student by ID
 */
const getStudent = async (req, res, next) => {
    try {
        const id = req.params.id;
        const student = await prisma_1.prisma.student.findUnique({
            where: { id },
            include: { user: true },
        });
        if (!student) {
            return next((0, http_errors_1.default)(404, "Student not found"));
        }
        res.json({ success: true, data: student });
    }
    catch (err) {
        next(err);
    }
};
exports.getStudent = getStudent;
/**
 * Create a new student (and associated user)
 */
const createStudent = async (req, res, next) => {
    try {
        const { email, password, name, rollNumber, class: studentClass, subject, phone, address, parentName, parentPhone, dateOfBirth } = req.body;
        if (!email || !password || !name || !rollNumber || !studentClass) {
            return res.status(400).json({
                success: false,
                message: "Missing required fields: email, password, name, rollNumber, class",
            });
        }
        // Check for existing user
        const existing = await prisma_1.prisma.user.findUnique({ where: { email } });
        if (existing) {
            return res.status(409).json({ success: false, message: "Email already in use" });
        }
        // Hash the password before saving
        const hashedPassword = await bcrypt_1.default.hash(password, 10);
        const user = await prisma_1.prisma.user.create({
            data: {
                email,
                passwordHash: hashedPassword,
                name,
                role: "STUDENT",
            },
        });
        const student = await prisma_1.prisma.student.create({
            data: {
                userId: user.id,
                name: user.name,
                rollNo: rollNumber,
                grade: studentClass,
                subject: subject || null,
                phone: phone || null,
                address: address || null,
                parentName: parentName || null,
                parentPhone: parentPhone || null,
                dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
            },
        });
        // Return student data with user info for frontend compatibility
        const studentWithUser = await prisma_1.prisma.student.findUnique({
            where: { id: student.id },
            include: { user: true },
        });
        res.status(201).json({ success: true, data: studentWithUser });
    }
    catch (err) {
        next(err);
    }
};
exports.createStudent = createStudent;
/**
 * Update student
 */
const updateStudent = async (req, res, next) => {
    try {
        const id = req.params.id;
        const { email, name, rollNumber, class: studentClass, subject, phone, address, parentName, parentPhone, dateOfBirth } = req.body;
        const existing = await prisma_1.prisma.student.findUnique({
            where: { id },
            include: { user: true }
        });
        if (!existing) {
            return next((0, http_errors_1.default)(404, "Student not found"));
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
        // Update student data
        const updated = await prisma_1.prisma.student.update({
            where: { id },
            data: {
                rollNo: rollNumber ?? existing.rollNo,
                grade: studentClass ?? existing.grade,
                subject: subject !== undefined ? subject : existing.subject,
                phone: phone ?? existing.phone,
                address: address ?? existing.address,
                parentName: parentName ?? existing.parentName,
                parentPhone: parentPhone ?? existing.parentPhone,
                dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : existing.dateOfBirth,
            },
            include: { user: true },
        });
        res.json({ success: true, data: updated });
    }
    catch (err) {
        next(err);
    }
};
exports.updateStudent = updateStudent;
/**
 * Delete student
 */
const deleteStudent = async (req, res, next) => {
    try {
        const id = req.params.id;
        const existing = await prisma_1.prisma.student.findUnique({ where: { id } });
        if (!existing) {
            return next((0, http_errors_1.default)(404, "Student not found"));
        }
        // Optional: also delete associated user
        await prisma_1.prisma.student.delete({ where: { id } });
        await prisma_1.prisma.user.delete({ where: { id: existing.userId } });
        res.json({ success: true, message: "Student deleted successfully" });
    }
    catch (err) {
        next(err);
    }
};
exports.deleteStudent = deleteStudent;
