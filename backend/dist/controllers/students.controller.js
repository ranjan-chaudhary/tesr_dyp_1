"use strict";
// src/controllers/students.controller.ts
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteStudent = exports.updateStudent = exports.createStudent = exports.getMyClass = exports.getStudent = exports.listStudents = void 0;
const prisma_1 = require("../db/prisma");
const http_errors_1 = __importDefault(require("http-errors"));
const bcrypt_1 = __importDefault(require("bcrypt"));
/**
 * List all students
 */
const listStudents = async (req, res, next) => {
    try {
        const students = await prisma_1.prisma.student.findMany({
            // Keep includes minimal to avoid runtime errors if the Prisma Client
            // has not yet been regenerated with the latest relations.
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
 * Get the currently authenticated student's class assignment.
 * Returns null data if the student has no class yet.
 */
const getMyClass = async (req, res, next) => {
    try {
        if (!req.user?.id)
            return next((0, http_errors_1.default)(401, "Not authenticated"));
        // Find the Student row by linked userId
        const student = await prisma_1.prisma.student.findFirst({
            where: { userId: req.user.id },
            select: { id: true, classId: true },
        });
        if (!student?.classId) {
            return res.json({ success: true, data: null });
        }
        // Fetch class by id (avoid relying on relation presence in generated client)
        const cls = await prisma_1.prisma.class.findUnique({
            where: { id: student.classId },
            include: {
                classTeachers: {
                    include: {
                        teacher: {
                            include: {
                                user: {
                                    select: { id: true, name: true, email: true }
                                }
                            }
                        }
                    }
                },
            },
        });
        return res.json({ success: true, data: cls });
    }
    catch (err) {
        next(err);
    }
};
exports.getMyClass = getMyClass;
/**
 * Create a new student (and associated user)
 */
const createStudent = async (req, res, next) => {
    try {
        const { email, password, name, rollNumber, class: studentClass, section, subject, subjects, gender, phone, address, parentName, parentPhone, dateOfBirth } = req.body;
        // Handle both single subject (backward compatibility) and subjects array
        // Normalize into an array when provided, otherwise [] (no subjects provided)
        const subjectsArray = Array.isArray(subjects) ? subjects : (subject ? [subject] : []);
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
        const studentCreateData = {
            userId: user.id,
            name: user.name,
            rollNo: rollNumber,
            grade: studentClass,
            section: section || null,
            // For backward compatibility keep first subject in subject column if present
            subject: subjectsArray.length > 0 ? subjectsArray[0] : (subject || null),
            // Only include subjects property when array has entries; otherwise omit it and let DB default/null remain
            ...(subjectsArray.length > 0 ? { subjects: subjectsArray } : {}),
            gender: gender || null,
            phone: phone || null,
            address: address || null,
            parentName: parentName || null,
            parentPhone: parentPhone || null,
            dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
        };
        const student = await prisma_1.prisma.student.create({
            data: studentCreateData,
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
        const { email, name, rollNumber, class: studentClass, section, subject, subjects, gender, phone, address, parentName, parentPhone, dateOfBirth } = req.body;
        // Handle both single subject (backward compatibility) and subjects array
        // If neither provided, subjectsArray will be undefined -> we won't modify the field
        const subjectsArray = Array.isArray(subjects) ? subjects : (subject ? [subject] : (subjects === undefined && subject === undefined ? undefined : (Array.isArray(subjects) ? subjects : [])));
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
        // Prepare student update payload
        const studentUpdateData = {
            rollNo: rollNumber ?? existing.rollNo,
            grade: studentClass ?? existing.grade,
            section: section !== undefined ? section : existing.section,
            // Keep the single-subject field updated if subject provided
            ...(subject !== undefined ? { subject } : {}),
            // For subjects JSON column:
            // - If subjectsArray === undefined -> do not change the field
            // - If subjectsArray is an array (even empty) -> set that array (empty array is valid JSON)
            ...(subjectsArray !== undefined ? { subjects: subjectsArray } : {}),
            gender: gender !== undefined ? gender : existing.gender,
            phone: phone ?? existing.phone,
            address: address ?? existing.address,
            parentName: parentName ?? existing.parentName,
            parentPhone: parentPhone ?? existing.parentPhone,
            dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : existing.dateOfBirth,
        };
        const updated = await prisma_1.prisma.student.update({
            where: { id },
            data: studentUpdateData,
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
