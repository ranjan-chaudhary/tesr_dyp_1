"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteExam = exports.updateExam = exports.createExam = exports.getExam = exports.listExams = void 0;
const prisma_1 = require("../db/prisma");
/**
 * List all exams (optionally filter by teacher or publish status)
 */
const listExams = async (req, res, next) => {
    try {
        const { teacherId, published } = req.query;
        const where = {};
        // Students should only see published exams
        const authUser = req.user || {};
        if (authUser?.role?.toUpperCase() === 'STUDENT') {
            where.isPublished = true;
        }
        if (teacherId) {
            // Map teacherId to teacher record
            const teacher = await prisma_1.prisma.teacher.findUnique({ where: { userId: teacherId } });
            if (teacher) {
                where.createdById = teacher.id;
            }
        }
        if (published !== undefined)
            where.isPublished = published === "true";
        const exams = await prisma_1.prisma.exam.findMany({
            where,
            include: {
                Question: true,
                Teacher: {
                    include: {
                        user: true
                    }
                },
            },
        });
        // Map backend fields to frontend format
        const mappedExams = exams.map(exam => ({
            id: exam.id,
            name: exam.title,
            subject: exam.type,
            class: '10A', // Default class since not in schema
            date: exam.startAt || exam.createdAt,
            duration: exam.durationMin || 90,
            totalMarks: 100, // Default since not in schema
            status: exam.isPublished ? 'published' : 'draft',
            cameraEnabled: false, // Default since not in schema
            teacherId: exam.Teacher?.userId,
            teacherName: exam.Teacher?.user?.name,
            createdAt: exam.createdAt,
            updatedAt: exam.createdAt, // Using createdAt as updatedAt since not in schema
        }));
        res.json({ success: true, data: mappedExams });
    }
    catch (err) {
        next(err);
    }
};
exports.listExams = listExams;
/**
 * Get single exam by ID
 */
const getExam = async (req, res, next) => {
    try {
        const id = req.params.id;
        const exam = await prisma_1.prisma.exam.findUnique({
            where: { id },
            include: {
                Question: true,
                Teacher: {
                    include: {
                        user: true
                    }
                }
            },
        });
        if (!exam) {
            return res.status(404).json({ success: false, message: "Exam not found" });
        }
        // Map backend fields to frontend format
        const mappedExam = {
            id: exam.id,
            name: exam.title,
            subject: exam.type,
            class: '10A', // Default class since not in schema
            date: exam.startAt || exam.createdAt,
            duration: exam.durationMin || 90,
            totalMarks: 100, // Default since not in schema
            status: exam.isPublished ? 'published' : 'draft',
            cameraEnabled: false, // Default since not in schema
            teacherId: exam.Teacher?.userId,
            teacherName: exam.Teacher?.user?.name,
            createdAt: exam.createdAt,
            updatedAt: exam.createdAt, // Using createdAt as updatedAt since not in schema
            description: exam.description,
            questions: exam.Question,
        };
        res.json({ success: true, data: mappedExam });
    }
    catch (err) {
        next(err);
    }
};
exports.getExam = getExam;
/**
 * Create a new exam.
 * Requires authenticated user; maps user → Teacher → createdById.
 */
const createExam = async (req, res, next) => {
    try {
        const { 
        // Frontend fields
        name, subject, class: className, date, duration, totalMarks, status, cameraEnabled, teacherId, 
        // Backend fields (for compatibility)
        title, description, type, startAt, endAt, durationMin, isPublished, createdById: createdByIdFromBody, } = req.body;
        // 🔸 Resolve teacher ID from authenticated user (set by auth middleware)
        const userId = req.user?.id;
        let createdById;
        if (createdByIdFromBody) {
            createdById = createdByIdFromBody;
        }
        else if (teacherId) {
            // Map teacherId to teacher record
            const teacher = await prisma_1.prisma.teacher.findUnique({ where: { userId: teacherId } });
            if (teacher)
                createdById = teacher.id;
        }
        else if (userId) {
            const teacher = await prisma_1.prisma.teacher.findUnique({ where: { userId } });
            if (teacher)
                createdById = teacher.id;
        }
        if (!createdById) {
            return res.status(403).json({ success: false, message: "Unauthorized to create exam" });
        }
        // Map frontend fields to backend schema
        const examData = {
            title: title || name || 'Untitled Exam',
            description: description || `${subject} exam for ${className}`,
            type: type || subject || 'General',
            startAt: startAt ? new Date(startAt) : (date ? new Date(date) : null),
            endAt: endAt ? new Date(endAt) : null,
            durationMin: durationMin || duration || 90,
            isPublished: isPublished !== undefined ? isPublished : (status === 'published'),
            createdById,
        };
        const exam = await prisma_1.prisma.exam.create({
            data: examData,
            include: {
                Question: true,
                Teacher: true,
            },
        });
        // Emit real-time update scoped to roles
        if (global.socketService) {
            const payload = {
                examId: exam.id,
                title: exam.title,
                subject: exam.type,
                createdBy: exam.createdById,
                isPublished: exam.isPublished,
                timestamp: new Date().toISOString()
            };
            global.socketService.emitToRole('STUDENT', 'exam_created', payload);
            global.socketService.emitToRole('TEACHER', 'exam_created', payload);
        }
        res.status(201).json({ success: true, data: exam });
    }
    catch (err) {
        next(err);
    }
};
exports.createExam = createExam;
/**
 * Update an exam by ID
 */
const updateExam = async (req, res, next) => {
    try {
        const id = req.params.id;
        const payload = req.body;
        const data = {};
        // Map frontend fields to backend schema
        if (payload.title !== undefined)
            data.title = payload.title;
        else if (payload.name !== undefined)
            data.title = payload.name;
        if (payload.description !== undefined)
            data.description = payload.description;
        else if (payload.subject !== undefined && payload.class !== undefined) {
            data.description = `${payload.subject} exam for ${payload.class}`;
        }
        if (payload.type !== undefined)
            data.type = payload.type;
        else if (payload.subject !== undefined)
            data.type = payload.subject;
        if (payload.startAt !== undefined)
            data.startAt = payload.startAt ? new Date(payload.startAt) : null;
        else if (payload.date !== undefined)
            data.startAt = payload.date ? new Date(payload.date) : null;
        if (payload.endAt !== undefined)
            data.endAt = payload.endAt ? new Date(payload.endAt) : null;
        if (payload.durationMin !== undefined)
            data.durationMin = payload.durationMin;
        else if (payload.duration !== undefined)
            data.durationMin = payload.duration;
        if (payload.isPublished !== undefined)
            data.isPublished = payload.isPublished;
        else if (payload.status !== undefined)
            data.isPublished = payload.status === 'published';
        if (payload.createdById !== undefined)
            data.createdById = payload.createdById;
        const updated = await prisma_1.prisma.exam.update({
            where: { id },
            data,
            include: { Question: true, Teacher: true },
        });
        res.json({ success: true, data: updated });
    }
    catch (err) {
        next(err);
    }
};
exports.updateExam = updateExam;
/**
 * Delete an exam by ID
 */
const deleteExam = async (req, res, next) => {
    try {
        const id = req.params.id;
        await prisma_1.prisma.exam.delete({ where: { id } });
        res.json({ success: true });
    }
    catch (err) {
        next(err);
    }
};
exports.deleteExam = deleteExam;
