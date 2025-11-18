"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStudentTimetableHandler = exports.getTeacherTimetableHandler = exports.getTimetableFilesHandler = exports.getManualTimetableHandler = exports.saveManualTimetableHandler = exports.uploadTimetableFileHandler = exports.getClassTeacherSubjectMap = exports.listTimetableSections = exports.listTimetableClasses = void 0;
const http_errors_1 = __importDefault(require("http-errors"));
const path_1 = __importDefault(require("path"));
const prisma_1 = require("../db/prisma");
const timetableUpload_middleware_1 = require("../middlewares/timetableUpload.middleware");
const section_service_1 = require("../services/section.service");
const subject_service_1 = require("../services/subject.service");
const timetable_service_1 = require("../services/timetable.service");
const timetableParser_service_1 = require("../services/timetableParser.service");
const timetableUpload_middleware_2 = require("../middlewares/timetableUpload.middleware");
const logger_1 = require("../utils/logger");
const buildPublicPath = (relativePath) => {
    const normalized = relativePath.replace(/\\/g, "/");
    return `/uploads/${normalized}`;
};
const listTimetableClasses = async (_req, res, next) => {
    try {
        const classes = await prisma_1.prisma.class.findMany({
            orderBy: { name: "asc" },
            include: { sections: true },
        });
        res.json({ success: true, data: classes });
    }
    catch (err) {
        next(err);
    }
};
exports.listTimetableClasses = listTimetableClasses;
const listTimetableSections = async (req, res, next) => {
    try {
        const { classId } = req.params;
        if (!classId) {
            return next((0, http_errors_1.default)(400, "classId is required"));
        }
        const sections = await (0, section_service_1.listSectionsForClass)(classId);
        res.json({ success: true, data: sections });
    }
    catch (err) {
        next(err);
    }
};
exports.listTimetableSections = listTimetableSections;
const getClassTeacherSubjectMap = async (req, res, next) => {
    try {
        const { classId } = req.params;
        const { sectionId } = req.query;
        if (!classId) {
            return next((0, http_errors_1.default)(400, "classId is required"));
        }
        const filters = { classId };
        if (sectionId) {
            filters.OR = [{ sectionId: String(sectionId) }, { sectionId: null }];
        }
        const teachers = await prisma_1.prisma.classTeacher.findMany({
            where: filters,
            include: {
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
            orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
        });
        const subjects = await (0, subject_service_1.listSubjectsForClass)(classId, sectionId ? String(sectionId) : undefined);
        res.json({
            success: true,
            data: {
                teachers: teachers.map((record) => ({
                    assignmentId: record.id,
                    teacherId: record.teacherId,
                    teacherName: record.teacher?.name || record.teacher?.user?.name || record.teacher?.user?.email,
                    subject: record.subject,
                    subjectId: record.subjectId,
                    sectionId: record.sectionId,
                    dayOfWeek: record.dayOfWeek,
                })),
                subjects,
            },
        });
    }
    catch (err) {
        next(err);
    }
};
exports.getClassTeacherSubjectMap = getClassTeacherSubjectMap;
const uploadTimetableFileHandler = async (req, res, next) => {
    timetableUpload_middleware_1.timetableUpload.single("file")(req, res, async (uploadErr) => {
        if (uploadErr) {
            return next((0, http_errors_1.default)(400, uploadErr.message));
        }
        try {
            const { classId, sectionId, sectionName, title, academicYear, weekOf } = req.body;
            if (!classId || !title) {
                return next((0, http_errors_1.default)(400, "classId and title are required"));
            }
            if (!req.file) {
                return next((0, http_errors_1.default)(400, "File is required"));
            }
            const classRecord = await prisma_1.prisma.class.findUnique({ where: { id: classId } });
            if (!classRecord) {
                return next((0, http_errors_1.default)(404, "Class not found"));
            }
            const sectionRecord = await (0, section_service_1.resolveSectionForAssignment)({
                classId,
                sectionId,
                sectionName: sectionName || classRecord.section || null,
                academicYear: academicYear || classRecord.academicYear || null,
            });
            const relativePath = path_1.default.join("timetable", req.file.filename).replace(/\\/g, "/");
            const upload = await prisma_1.prisma.timetableFileUpload.create({
                data: {
                    classId,
                    sectionId: sectionRecord?.id ?? null,
                    uploaderId: req.user?.id ?? null,
                    title,
                    academicYear: academicYear ?? null,
                    weekOf: weekOf ? new Date(weekOf) : null,
                    fileName: req.file.filename,
                    originalName: req.file.originalname,
                    fileType: req.file.mimetype,
                    filePath: relativePath,
                    fileSize: req.file.size,
                },
                include: {
                    class: true,
                    section: true,
                    uploader: {
                        select: { id: true, name: true, email: true },
                    },
                },
            });
            const absolutePath = path_1.default.join(timetableUpload_middleware_2.TIMETABLE_UPLOAD_DIR, req.file.filename);
            let autoGeneratedManual = null;
            let autoGenerationSummary = null;
            try {
                const autoResult = await (0, timetableParser_service_1.autoGenerateManualFromTimetableFile)({
                    absolutePath,
                    extension: path_1.default.extname(req.file.originalname).toLowerCase(),
                    classId,
                    sectionId: sectionRecord?.id ?? null,
                    academicYear: academicYear ?? null,
                    createdById: req.user?.id ?? null,
                });
                autoGeneratedManual = autoResult.manual;
                autoGenerationSummary = {
                    attempted: true,
                    success: Boolean(autoResult.manual),
                    sourceType: autoResult.sourceType,
                    entriesCount: autoResult.entriesCount,
                    error: autoResult.error,
                };
            }
            catch (autoError) {
                autoGenerationSummary = {
                    attempted: true,
                    success: false,
                    sourceType: null,
                    entriesCount: 0,
                    error: autoError instanceof Error
                        ? autoError.message
                        : "Failed to auto-create manual timetable from file",
                };
                logger_1.logger.warn({ err: autoError instanceof Error ? autoError.stack : autoError }, "[Timetable] Auto-generation crashed after upload");
            }
            res.status(201).json({
                success: true,
                data: {
                    ...upload,
                    publicPath: buildPublicPath(upload.filePath),
                    autoGeneratedManual,
                    autoGenerationSummary,
                },
            });
        }
        catch (err) {
            next(err);
        }
    });
};
exports.uploadTimetableFileHandler = uploadTimetableFileHandler;
const saveManualTimetableHandler = async (req, res, next) => {
    try {
        const { classId, sectionId, sectionName, academicYear, weekType, status, entries } = req.body;
        if (!classId) {
            return next((0, http_errors_1.default)(400, "classId is required"));
        }
        const manual = await (0, timetable_service_1.createOrUpdateManualTimetable)({
            classId,
            sectionId,
            sectionName,
            academicYear,
            weekType,
            status,
            createdById: req.user?.id ?? null,
            entries,
        });
        res.status(201).json({ success: true, data: manual });
    }
    catch (err) {
        next((0, http_errors_1.default)(400, err.message));
    }
};
exports.saveManualTimetableHandler = saveManualTimetableHandler;
const getManualTimetableHandler = async (req, res, next) => {
    try {
        const { classId, sectionId, academicYear } = req.query;
        if (!classId) {
            return next((0, http_errors_1.default)(400, "classId is required"));
        }
        const manual = await (0, timetable_service_1.getManualTimetable)(String(classId), sectionId ? String(sectionId) : null, academicYear ? String(academicYear) : null);
        res.json({ success: true, data: manual });
    }
    catch (err) {
        next(err);
    }
};
exports.getManualTimetableHandler = getManualTimetableHandler;
const getTimetableFilesHandler = async (req, res, next) => {
    try {
        const { classId, sectionId } = req.query;
        const files = await (0, timetable_service_1.listTimetableFiles)({
            classId: classId ? String(classId) : undefined,
            sectionId: sectionId !== undefined ? (sectionId ? String(sectionId) : null) : undefined,
        });
        res.json({
            success: true,
            data: files.map((file) => ({
                ...file,
                publicPath: buildPublicPath(file.filePath),
            })),
        });
    }
    catch (err) {
        next(err);
    }
};
exports.getTimetableFilesHandler = getTimetableFilesHandler;
const getTeacherTimetableHandler = async (req, res, next) => {
    try {
        if (!req.user?.id) {
            return next((0, http_errors_1.default)(401, "Unauthorized"));
        }
        const teacher = await prisma_1.prisma.teacher.findFirst({ where: { userId: req.user.id } });
        if (!teacher) {
            return next((0, http_errors_1.default)(404, "Teacher profile not found"));
        }
        const manuals = await (0, timetable_service_1.getManualsForTeacher)(teacher.id);
        const classLinks = await prisma_1.prisma.classTeacher.findMany({
            where: { teacherId: teacher.id },
            select: { classId: true, sectionId: true },
        });
        const classIds = Array.from(new Set(classLinks.map((l) => l.classId)));
        const sectionIds = Array.from(new Set(classLinks.map((l) => l.sectionId).filter((id) => Boolean(id))));
        const files = await (0, timetable_service_1.listTimetableFiles)({
            classIds,
            sectionIds,
        });
        res.json({
            success: true,
            data: {
                manuals,
                files: files.map((file) => ({
                    ...file,
                    publicPath: buildPublicPath(file.filePath),
                })),
            },
        });
    }
    catch (err) {
        next(err);
    }
};
exports.getTeacherTimetableHandler = getTeacherTimetableHandler;
const getStudentTimetableHandler = async (req, res, next) => {
    try {
        if (!req.user?.id) {
            return next((0, http_errors_1.default)(401, "Unauthorized"));
        }
        const student = await prisma_1.prisma.student.findFirst({
            where: { userId: req.user.id },
            include: { class: true, sectionEntity: true },
        });
        if (!student || !student.classId) {
            return next((0, http_errors_1.default)(404, "Student class assignment missing"));
        }
        let effectiveSectionId = student.sectionId ?? null;
        if (!effectiveSectionId && student.section) {
            const sectionRecord = await (0, section_service_1.resolveSectionForAssignment)({
                classId: student.classId,
                sectionId: null,
                sectionName: student.section,
                academicYear: student.class?.academicYear || null,
            });
            if (sectionRecord) {
                effectiveSectionId = sectionRecord.id;
                await prisma_1.prisma.student.update({
                    where: { id: student.id },
                    data: { sectionId: sectionRecord.id },
                });
            }
        }
        const manuals = await (0, timetable_service_1.getManualsForStudent)(student.classId, effectiveSectionId);
        const files = await (0, timetable_service_1.listTimetableFiles)({
            classId: student.classId,
            sectionId: effectiveSectionId,
        });
        res.json({
            success: true,
            data: {
                manuals,
                files: files.map((file) => ({
                    ...file,
                    publicPath: buildPublicPath(file.filePath),
                })),
            },
        });
    }
    catch (err) {
        next(err);
    }
};
exports.getStudentTimetableHandler = getStudentTimetableHandler;
