"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getClassStudents = exports.assignStudentToClass = exports.getClassTeachers = exports.removeTeacherFromClass = exports.assignTeacherToClass = exports.deleteClass = exports.updateClass = exports.createClass = exports.getClass = exports.listClasses = void 0;
const prisma_1 = require("../db/prisma");
const http_errors_1 = __importDefault(require("http-errors"));
const section_service_1 = require("../services/section.service");
const subject_service_1 = require("../services/subject.service");
/**
 * List all classes
 */
const listClasses = async (req, res, next) => {
    try {
        const classes = await prisma_1.prisma.class.findMany({
            include: {
                students: {
                    include: {
                        user: {
                            select: { id: true, name: true, email: true }
                        }
                    }
                },
                sections: true,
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
                }
            },
            orderBy: { name: "asc" },
        });
        res.json({ success: true, data: classes });
    }
    catch (err) {
        next(err);
    }
};
exports.listClasses = listClasses;
/**
 * Get a single class by ID
 */
const getClass = async (req, res, next) => {
    try {
        const id = req.params.id;
        const classData = await prisma_1.prisma.class.findUnique({
            where: { id },
            include: {
                students: {
                    include: {
                        user: {
                            select: { id: true, name: true, email: true }
                        }
                    }
                },
                sections: true,
                classTeachers: {
                    include: {
                        teacher: {
                            include: {
                                user: {
                                    select: { id: true, name: true, email: true }
                                }
                            }
                        },
                        section: true,
                        subjectEntity: true
                    }
                }
            },
        });
        if (!classData) {
            return next((0, http_errors_1.default)(404, "Class not found"));
        }
        res.json({ success: true, data: classData });
    }
    catch (err) {
        next(err);
    }
};
exports.getClass = getClass;
/**
 * Create a new class with teacher and subjects
 */
const createClass = async (req, res, next) => {
    try {
        const { class_name, name, // Support both class_name and name
        section, academicYear, capacity, teacher_id, teacherId: teacherIdParam, // Support both formats
        subjects, // Array of subjects
        start_time, startTime: startTimeParam, // Support both formats
        end_time, endTime: endTimeParam, // Support both formats
        days, // Array of days: ["Monday", "Wednesday"]
        grade, description } = req.body;
        // Normalize field names
        const className = class_name || name;
        const teacherId = teacher_id || teacherIdParam;
        const startTime = start_time || startTimeParam;
        const endTime = end_time || endTimeParam;
        // Validation
        if (!className) {
            return res.status(400).json({
                success: false,
                message: "Class name is required",
            });
        }
        if (!section) {
            return res.status(400).json({
                success: false,
                message: "Section is required",
            });
        }
        if (!teacherId) {
            return res.status(400).json({
                success: false,
                message: "Class teacher is required",
            });
        }
        if (!subjects || !Array.isArray(subjects) || subjects.length === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one subject is required",
            });
        }
        // Validate time format if provided
        if (startTime && endTime) {
            const start = new Date(`2000-01-01T${startTime}`);
            const end = new Date(`2000-01-01T${endTime}`);
            if (start >= end) {
                return res.status(400).json({
                    success: false,
                    message: "Start time must be before end time",
                });
            }
        }
        // Check if class name already exists
        const existing = await prisma_1.prisma.class.findUnique({ where: { name: className } });
        if (existing) {
            return res.status(409).json({ success: false, message: "Class name already exists" });
        }
        // Verify teacher exists
        const teacher = await prisma_1.prisma.teacher.findUnique({
            where: { id: teacherId },
            include: { user: true }
        });
        if (!teacher) {
            return res.status(404).json({ success: false, message: "Teacher not found" });
        }
        // Validate capacity is a number if provided
        if (capacity && isNaN(parseInt(capacity))) {
            return res.status(400).json({
                success: false,
                message: "Capacity must be a valid number",
            });
        }
        // Create class
        const classData = await prisma_1.prisma.class.create({
            data: {
                name: className,
                grade: grade || null,
                section: section || null,
                academicYear: academicYear || null,
                description: description || null,
                capacity: capacity ? parseInt(capacity) : null,
            },
        });
        const sectionRecord = section
            ? await (0, section_service_1.ensureSectionForClass)(classData.id, section, academicYear || null, description || null)
            : null;
        // Create class teacher assignments for each subject
        const teacherAssignments = [];
        const daysArray = Array.isArray(days) ? days : (days ? [days] : []);
        for (const subject of subjects) {
            if (!subject || typeof subject !== 'string' || subject.trim() === '') {
                continue; // Skip empty subjects
            }
            const subjectRecord = await (0, subject_service_1.resolveSubject)({
                name: subject,
                classId: classData.id,
                sectionId: sectionRecord?.id ?? null,
            });
            // If multiple days, create one assignment per day
            if (daysArray.length > 0) {
                for (const day of daysArray) {
                    const assignment = await prisma_1.prisma.classTeacher.create({
                        data: {
                            classId: classData.id,
                            teacherId: teacherId,
                            subject: subject.trim(),
                            subjectId: subjectRecord?.id ?? null,
                            startTime: startTime || null,
                            endTime: endTime || null,
                            dayOfWeek: day || null,
                            days: daysArray.length > 1 ? daysArray : null,
                            isClassTeacher: true, // Main class teacher
                            sectionId: sectionRecord?.id ?? null,
                        },
                    });
                    teacherAssignments.push(assignment);
                }
            }
            else {
                // Single assignment without specific day
                const assignment = await prisma_1.prisma.classTeacher.create({
                    data: {
                        classId: classData.id,
                        teacherId: teacherId,
                        subject: subject.trim(),
                        subjectId: subjectRecord?.id ?? null,
                        startTime: startTime || null,
                        endTime: endTime || null,
                        isClassTeacher: true,
                        sectionId: sectionRecord?.id ?? null,
                    },
                });
                teacherAssignments.push(assignment);
            }
        }
        // Fetch complete class data
        const completeClass = await prisma_1.prisma.class.findUnique({
            where: { id: classData.id },
            include: {
                students: true,
                sections: true,
                classTeachers: {
                    include: {
                        teacher: {
                            include: {
                                user: {
                                    select: { id: true, name: true, email: true }
                                }
                            }
                        },
                        section: true,
                        subjectEntity: true
                    }
                }
            }
        });
        res.status(201).json({
            success: true,
            message: "Class successfully created",
            class_id: classData.id,
            data: completeClass
        });
    }
    catch (err) {
        console.error('Error creating class:', err);
        if (err.code === 'P2002') {
            return res.status(409).json({
                success: false,
                message: "Class name already exists"
            });
        }
        next(err);
    }
};
exports.createClass = createClass;
/**
 * Update class
 */
const updateClass = async (req, res, next) => {
    try {
        const id = req.params.id;
        const { name, grade, section, academicYear, description, capacity } = req.body;
        const existing = await prisma_1.prisma.class.findUnique({ where: { id } });
        if (!existing) {
            return next((0, http_errors_1.default)(404, "Class not found"));
        }
        // Check if new name conflicts with existing class
        if (name && name !== existing.name) {
            const nameConflict = await prisma_1.prisma.class.findUnique({ where: { name } });
            if (nameConflict) {
                return res.status(409).json({ success: false, message: "Class name already exists" });
            }
        }
        const updated = await prisma_1.prisma.class.update({
            where: { id },
            data: {
                name: name ?? existing.name,
                grade: grade !== undefined ? grade : existing.grade,
                section: section !== undefined ? section : existing.section,
                academicYear: academicYear !== undefined ? academicYear : existing.academicYear,
                description: description !== undefined ? description : existing.description,
                capacity: capacity !== undefined ? (capacity ? parseInt(capacity) : null) : existing.capacity,
            },
            include: {
                students: true,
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
                }
            }
        });
        res.json({ success: true, data: updated });
    }
    catch (err) {
        next(err);
    }
};
exports.updateClass = updateClass;
/**
 * Delete class
 */
const deleteClass = async (req, res, next) => {
    try {
        const id = req.params.id;
        const existing = await prisma_1.prisma.class.findUnique({
            where: { id },
            include: { students: true }
        });
        if (!existing) {
            return next((0, http_errors_1.default)(404, "Class not found"));
        }
        // Proceed with deletion. Relations are configured to SetNull/Cascade where appropriate.
        await prisma_1.prisma.class.delete({ where: { id } });
        res.json({
            success: true,
            message: existing.students.length > 0
                ? `Class deleted. ${existing.students.length} student(s) were detached from this class.`
                : "Class deleted successfully"
        });
    }
    catch (err) {
        next(err);
    }
};
exports.deleteClass = deleteClass;
/**
 * Assign teacher to class
 */
const assignTeacherToClass = async (req, res, next) => {
    try {
        const { classId: classIdBody, teacherId, subject, startTime, endTime, dayOfWeek, isClassTeacher, sectionId, sectionName, } = req.body;
        const classId = classIdBody || req.params.classId;
        if (!classId || !teacherId || !subject) {
            return res.status(400).json({
                success: false,
                message: "Class ID, Teacher ID, and Subject are required",
            });
        }
        const classData = await prisma_1.prisma.class.findUnique({ where: { id: classId } });
        if (!classData) {
            return next((0, http_errors_1.default)(404, "Class not found"));
        }
        const sectionRecord = await (0, section_service_1.resolveSectionForAssignment)({
            classId,
            sectionId,
            sectionName: sectionName || classData.section || null,
            academicYear: classData.academicYear || null,
            description: classData.description || null,
        });
        const teacher = await prisma_1.prisma.teacher.findUnique({
            where: { id: teacherId },
            include: { user: true },
        });
        if (!teacher) {
            return next((0, http_errors_1.default)(404, "Teacher not found"));
        }
        const subjectRecord = await (0, subject_service_1.resolveSubject)({
            name: subject,
            classId,
            sectionId: sectionRecord?.id ?? null,
        });
        const existing = await prisma_1.prisma.classTeacher.findFirst({
            where: {
                classId,
                teacherId,
                subject,
                sectionId: sectionRecord?.id ?? null,
                dayOfWeek: dayOfWeek || null,
                startTime: startTime || null,
            },
        });
        if (existing && !isClassTeacher) {
            return res.status(409).json({
                success: false,
                message: "Teacher is already assigned to this class for this subject and time slot",
            });
        }
        if (isClassTeacher === true) {
            await prisma_1.prisma.classTeacher.updateMany({
                where: { classId },
                data: { isClassTeacher: false },
            });
        }
        const assignment = await prisma_1.prisma.classTeacher.create({
            data: {
                classId,
                teacherId,
                subject,
                subjectId: subjectRecord?.id ?? null,
                sectionId: sectionRecord?.id ?? null,
                startTime: startTime || null,
                endTime: endTime || null,
                dayOfWeek: dayOfWeek || null,
                isClassTeacher: isClassTeacher === true ? true : undefined,
            },
            include: {
                class: true,
                section: true,
                subjectEntity: true,
                teacher: {
                    include: {
                        user: {
                            select: { id: true, name: true, email: true },
                        },
                    },
                },
            },
        });
        res.status(201).json({ success: true, data: assignment });
    }
    catch (err) {
        next(err);
    }
};
exports.assignTeacherToClass = assignTeacherToClass;
/**
 * Remove teacher from class
 */
const removeTeacherFromClass = async (req, res, next) => {
    try {
        const { id } = req.params; // ClassTeacher ID
        const existing = await prisma_1.prisma.classTeacher.findUnique({ where: { id } });
        if (!existing) {
            return next((0, http_errors_1.default)(404, "Teacher assignment not found"));
        }
        await prisma_1.prisma.classTeacher.delete({ where: { id } });
        res.json({ success: true, message: "Teacher removed from class successfully" });
    }
    catch (err) {
        next(err);
    }
};
exports.removeTeacherFromClass = removeTeacherFromClass;
/**
 * Get teachers for a class
 */
const getClassTeachers = async (req, res, next) => {
    try {
        const { classId } = req.params;
        const classData = await prisma_1.prisma.class.findUnique({
            where: { id: classId },
            include: {
                classTeachers: {
                    include: {
                        teacher: {
                            include: {
                                user: {
                                    select: { id: true, name: true, email: true }
                                }
                            }
                        },
                        section: true,
                        subjectEntity: true
                    }
                }
            }
        });
        if (!classData) {
            return next((0, http_errors_1.default)(404, "Class not found"));
        }
        res.json({ success: true, data: classData.classTeachers });
    }
    catch (err) {
        next(err);
    }
};
exports.getClassTeachers = getClassTeachers;
/**
 * Assign student to class
 */
const assignStudentToClass = async (req, res, next) => {
    try {
        const { studentId, classId, sectionId, sectionName } = req.body;
        if (!studentId || !classId) {
            return res.status(400).json({
                success: false,
                message: "Student ID and Class ID are required",
            });
        }
        const student = await prisma_1.prisma.student.findUnique({ where: { id: studentId } });
        if (!student) {
            return next((0, http_errors_1.default)(404, "Student not found"));
        }
        const classData = await prisma_1.prisma.class.findUnique({ where: { id: classId } });
        if (!classData) {
            return next((0, http_errors_1.default)(404, "Class not found"));
        }
        if (classData.capacity) {
            const currentStudents = await prisma_1.prisma.student.count({ where: { classId } });
            if (currentStudents >= classData.capacity) {
                return res.status(400).json({
                    success: false,
                    message: `Class capacity (${classData.capacity}) has been reached`,
                });
            }
        }
        const sectionRecord = await (0, section_service_1.resolveSectionForAssignment)({
            classId,
            sectionId,
            sectionName: sectionName || classData.section || student.section || null,
            academicYear: classData.academicYear || null,
            description: classData.description || null,
        });
        const updated = await prisma_1.prisma.student.update({
            where: { id: studentId },
            data: {
                classId,
                sectionId: sectionRecord?.id ?? null,
                section: sectionRecord?.name ?? classData.section ?? student.section ?? null,
            },
            include: {
                user: true,
                class: true,
                sectionEntity: true,
            },
        });
        res.json({ success: true, data: updated });
    }
    catch (err) {
        next(err);
    }
};
exports.assignStudentToClass = assignStudentToClass;
/**
 * Get students in a class
 */
const getClassStudents = async (req, res, next) => {
    try {
        const { classId } = req.params;
        const classData = await prisma_1.prisma.class.findUnique({
            where: { id: classId },
            include: {
                students: {
                    include: {
                        user: {
                            select: { id: true, name: true, email: true }
                        }
                    }
                }
            }
        });
        if (!classData) {
            return next((0, http_errors_1.default)(404, "Class not found"));
        }
        res.json({ success: true, data: classData.students });
    }
    catch (err) {
        next(err);
    }
};
exports.getClassStudents = getClassStudents;
