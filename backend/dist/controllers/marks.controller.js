"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createMark = exports.listMarks = void 0;
const prisma_1 = require("../db/prisma");
/**
 * List all marks (optional: include Student & Exam for richer data)
 */
const listMarks = async (req, res, next) => {
    try {
        const marks = await prisma_1.prisma.mark.findMany({
            include: {
                Student: true,
                Exam: true,
            },
        });
        res.json({ success: true, data: marks });
    }
    catch (err) {
        next(err);
    }
};
exports.listMarks = listMarks;
/**
 * Create a mark record for a student and exam
 */
const createMark = async (req, res, next) => {
    try {
        const { studentId, examId, totalMarks, obtainedMarks, gradedBy } = req.body;
        // 🔸 Validate required fields
        if (!studentId || !examId || totalMarks === undefined || obtainedMarks === undefined || !gradedBy) {
            return res.status(400).json({
                success: false,
                message: "Missing required fields: studentId, examId, totalMarks, obtainedMarks, gradedBy",
            });
        }
        // Optional: convert totalMarks and obtainedMarks to number explicitly
        const total = Number(totalMarks);
        const obtained = Number(obtainedMarks);
        if (isNaN(total) || isNaN(obtained)) {
            return res.status(400).json({
                success: false,
                message: "totalMarks and obtainedMarks must be numbers",
            });
        }
        const mark = await prisma_1.prisma.mark.create({
            data: {
                studentId,
                examId,
                totalMarks: total,
                obtainedMarks: obtained,
                gradedBy,
            },
            include: {
                Student: true,
                Exam: true,
            },
        });
        // Emit real-time update to student
        if (global.socketService) {
            global.socketService.emitToUser(studentId.toString(), 'marks_updated', {
                examId,
                totalMarks: total,
                obtainedMarks: obtained,
                gradedBy,
                timestamp: new Date().toISOString()
            });
        }
        res.status(201).json({ success: true, data: mark });
    }
    catch (err) {
        next(err);
    }
};
exports.createMark = createMark;
