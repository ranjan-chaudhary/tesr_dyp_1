"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listTimetableFiles = exports.getManualsForStudent = exports.getManualsForTeacher = exports.getManualTimetable = exports.createOrUpdateManualTimetable = void 0;
const prisma_1 = require("../db/prisma");
const subject_service_1 = require("./subject.service");
const section_service_1 = require("./section.service");
const orderEntries = {
    orderBy: [
        { dayOfWeek: "asc" },
        { periodNumber: "asc" },
        { startTime: "asc" },
    ],
};
const createOrUpdateManualTimetable = async (payload) => {
    const { classId, sectionId, sectionName, academicYear, weekType, status, createdById, entries, } = payload;
    if (!entries || entries.length === 0) {
        throw new Error("At least one timetable entry is required");
    }
    const sectionRecord = await (0, section_service_1.resolveSectionForAssignment)({
        classId,
        sectionId,
        sectionName,
        academicYear,
    });
    const manual = await prisma_1.prisma.timetableManual.upsert({
        where: {
            classId_sectionId_academicYear: {
                classId,
                sectionId: sectionRecord?.id ?? null,
                academicYear: academicYear ?? null,
            },
        },
        update: {
            weekType: weekType ?? undefined,
            status: status ?? "published",
            updatedAt: new Date(),
            publishedAt: new Date(),
        },
        create: {
            classId,
            sectionId: sectionRecord?.id ?? null,
            academicYear: academicYear ?? null,
            weekType: weekType ?? null,
            status: status ?? "published",
            createdById: createdById ?? null,
            publishedAt: new Date(),
        },
    });
    await prisma_1.prisma.timetableManualEntry.deleteMany({ where: { timetableId: manual.id } });
    const entryData = [];
    for (let idx = 0; idx < entries.length; idx += 1) {
        const entry = entries[idx];
        if (!entry.dayOfWeek || !entry.startTime || !entry.endTime) {
            continue;
        }
        let subjectIdValue = entry.subjectId ?? null;
        let subjectNameValue = entry.subjectName ?? null;
        if (!subjectIdValue && subjectNameValue) {
            const subjectRecord = await (0, subject_service_1.resolveSubject)({
                name: subjectNameValue,
                classId,
                sectionId: sectionRecord?.id ?? null,
            });
            subjectIdValue = subjectRecord?.id ?? null;
            subjectNameValue = subjectRecord?.name ?? subjectNameValue;
        }
        let teacherNameValue = entry.teacherName ?? null;
        if (entry.teacherId && !teacherNameValue) {
            const teacher = await prisma_1.prisma.teacher.findUnique({
                where: { id: entry.teacherId },
                include: {
                    user: {
                        select: { name: true, email: true },
                    },
                },
            });
            teacherNameValue = teacher?.name || teacher?.user?.name || teacher?.user?.email || null;
        }
        entryData.push({
            timetableId: manual.id,
            dayOfWeek: entry.dayOfWeek,
            periodNumber: entry.periodNumber ?? idx + 1,
            startTime: entry.startTime,
            endTime: entry.endTime,
            subjectId: subjectIdValue,
            subjectName: subjectNameValue,
            teacherId: entry.teacherId ?? null,
            teacherName: teacherNameValue,
            room: entry.room ?? null,
            notes: entry.notes ?? null,
        });
    }
    if (entryData.length > 0) {
        await prisma_1.prisma.timetableManualEntry.createMany({ data: entryData });
    }
    return prisma_1.prisma.timetableManual.findUnique({
        where: { id: manual.id },
        include: {
            class: true,
            section: true,
            entries: orderEntries,
        },
    });
};
exports.createOrUpdateManualTimetable = createOrUpdateManualTimetable;
const getManualTimetable = (classId, sectionId, academicYear) => {
    return prisma_1.prisma.timetableManual.findFirst({
        where: {
            classId,
            sectionId: sectionId ?? null,
            academicYear: academicYear ?? null,
        },
        include: {
            class: true,
            section: true,
            entries: orderEntries,
        },
    });
};
exports.getManualTimetable = getManualTimetable;
const getManualsForTeacher = (teacherId) => {
    return prisma_1.prisma.timetableManual.findMany({
        where: {
            entries: {
                some: {
                    teacherId,
                },
            },
        },
        include: {
            class: true,
            section: true,
            entries: orderEntries,
        },
        orderBy: { updatedAt: "desc" },
    });
};
exports.getManualsForTeacher = getManualsForTeacher;
const getManualsForStudent = (classId, sectionId) => {
    return prisma_1.prisma.timetableManual.findMany({
        where: {
            classId,
            sectionId: sectionId ?? null,
        },
        include: {
            class: true,
            section: true,
            entries: orderEntries,
        },
        orderBy: { updatedAt: "desc" },
    });
};
exports.getManualsForStudent = getManualsForStudent;
const listTimetableFiles = (filter) => {
    const { classIds, sectionIds, classId, sectionId } = filter;
    return prisma_1.prisma.timetableFileUpload.findMany({
        where: {
            ...(classId ? { classId } : {}),
            ...(sectionId !== undefined ? { sectionId } : {}),
            ...(classIds
                ? {
                    classId: { in: classIds },
                }
                : {}),
            ...(sectionIds
                ? {
                    OR: [
                        { sectionId: { in: sectionIds.filter((id) => Boolean(id)) } },
                        { sectionId: null },
                    ],
                }
                : {}),
        },
        include: {
            class: true,
            section: true,
            uploader: {
                select: { id: true, name: true, email: true },
            },
        },
        orderBy: { createdAt: "desc" },
    });
};
exports.listTimetableFiles = listTimetableFiles;
