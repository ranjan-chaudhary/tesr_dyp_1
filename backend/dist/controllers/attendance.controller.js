"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteAttendance = exports.updateAttendance = exports.markAttendance = exports.listAttendance = void 0;
const prisma_1 = require("../db/prisma");
// ✅ List Attendance
const listAttendance = async (req, res) => {
    try {
        const { date, teacherId, markedBy, studentId } = req.query;
        const filter = {};
        if (date) {
            const parsedDate = new Date(date);
            if (!isNaN(parsedDate.getTime())) {
                filter.date = parsedDate;
            }
        }
        // If authenticated user is a STUDENT, force filter to their own records only
        const authUser = req.user || {};
        if (authUser?.role?.toUpperCase() === 'STUDENT' && authUser?.id) {
            // Map User -> Student
            const student = await prisma_1.prisma.student.findUnique({ where: { userId: String(authUser.id) } });
            if (student) {
                filter.studentId = student.id;
            }
        }
        else if (studentId) {
            // Optional: allow explicit studentId filter for non-students (e.g., teachers/admins)
            filter.studentId = String(studentId);
        }
        // Filter by teacher/markedBy if provided
        if (teacherId || markedBy) {
            const teacherOrUserId = String(teacherId || markedBy);
            // Try to find teacher by userId first, then by teacherId
            const teacher = await prisma_1.prisma.teacher.findFirst({
                where: {
                    OR: [
                        { userId: teacherOrUserId },
                        { id: teacherOrUserId }
                    ]
                }
            });
            if (teacher) {
                // If we found a teacher, filter by both teacher.userId and teacher.id
                filter.OR = [
                    { markedBy: teacher.userId },
                    { markedBy: teacher.id }
                ];
            }
            else {
                // If no teacher found, filter by the provided ID directly
                filter.markedBy = teacherOrUserId;
            }
        }
        const items = await prisma_1.prisma.attendance.findMany({
            where: filter,
            include: {
                Student: {
                    include: {
                        user: true
                    }
                }
            },
            orderBy: {
                date: 'desc'
            }
        });
        // Enrich with teacher information if markedBy exists
        const itemsWithTeacher = await Promise.all(items.map(async (item) => {
            if (item.markedBy) {
                // Try to find teacher by userId or teacherId
                const teacher = await prisma_1.prisma.teacher.findFirst({
                    where: {
                        OR: [
                            { userId: item.markedBy },
                            { id: item.markedBy }
                        ]
                    },
                    include: {
                        user: true
                    }
                });
                return {
                    ...item,
                    markedByInfo: teacher ? {
                        id: teacher.id,
                        name: teacher.user?.name || 'Unknown Teacher'
                    } : {
                        id: item.markedBy,
                        name: `User ${item.markedBy.substring(0, 8)}`
                    }
                };
            }
            return item;
        }));
        res.json({ success: true, data: itemsWithTeacher });
    }
    catch (err) {
        console.error("Error listing attendance:", err);
        res.status(500).json({ success: false, message: "Failed to fetch attendance." });
    }
};
exports.listAttendance = listAttendance;
// ✅ Mark Attendance
const markAttendance = async (req, res) => {
    try {
        const { studentId, date, present, markedBy } = req.body;
        if (!studentId || !markedBy) {
            return res.status(400).json({
                success: false,
                message: "Missing required fields: studentId or markedBy",
            });
        }
        const attendanceDate = date ? new Date(date) : new Date();
        // Check if attendance already exists for this student and date
        const existingAttendance = await prisma_1.prisma.attendance.findFirst({
            where: {
                studentId,
                date: attendanceDate
            }
        });
        let att;
        if (existingAttendance) {
            // Update existing record
            att = await prisma_1.prisma.attendance.update({
                where: { id: existingAttendance.id },
                data: {
                    present: present ?? true,
                    markedBy
                }
            });
        }
        else {
            // Create new record
            att = await prisma_1.prisma.attendance.create({
                data: {
                    studentId,
                    markedBy: markedBy || null,
                    present: present ?? true, // default to true if not provided
                    date: attendanceDate,
                },
            });
        }
        // Emit real-time update
        if (global.socketService) {
            global.socketService.emitToRole('admin', 'attendance_updated', {
                studentId,
                status: present ? 'present' : 'absent',
                markedBy,
                date: attendanceDate,
                timestamp: new Date().toISOString()
            });
        }
        res.status(201).json({ success: true, data: att });
    }
    catch (err) {
        console.error("Error marking attendance:", err);
        res.status(500).json({ success: false, message: "Failed to mark attendance." });
    }
};
exports.markAttendance = markAttendance;
// ✅ Update Attendance
const updateAttendance = async (req, res) => {
    try {
        const { id } = req.params;
        const { present, date } = req.body;
        const existing = await prisma_1.prisma.attendance.findUnique({
            where: { id }
        });
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Attendance record not found",
            });
        }
        const att = await prisma_1.prisma.attendance.update({
            where: { id },
            data: {
                present: present !== undefined ? present : existing.present,
                ...(date && { date: new Date(date) }),
            },
        });
        // Emit real-time update
        if (global.socketService) {
            global.socketService.emitToRole('admin', 'attendance_updated', {
                studentId: att.studentId,
                status: att.present ? 'present' : 'absent',
                markedBy: att.markedBy,
                date: att.date,
                timestamp: new Date().toISOString()
            });
        }
        res.json({ success: true, data: att });
    }
    catch (err) {
        console.error("Error updating attendance:", err);
        res.status(500).json({ success: false, message: "Failed to update attendance." });
    }
};
exports.updateAttendance = updateAttendance;
// ✅ Delete Attendance
const deleteAttendance = async (req, res) => {
    try {
        const { id } = req.params;
        const existing = await prisma_1.prisma.attendance.findUnique({
            where: { id }
        });
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Attendance record not found",
            });
        }
        await prisma_1.prisma.attendance.delete({
            where: { id }
        });
        // Emit real-time update
        if (global.socketService) {
            global.socketService.emitToRole('admin', 'attendance_deleted', {
                studentId: existing.studentId,
                date: existing.date,
                timestamp: new Date().toISOString()
            });
        }
        res.json({ success: true, message: "Attendance record deleted successfully" });
    }
    catch (err) {
        console.error("Error deleting attendance:", err);
        res.status(500).json({ success: false, message: "Failed to delete attendance." });
    }
};
exports.deleteAttendance = deleteAttendance;
