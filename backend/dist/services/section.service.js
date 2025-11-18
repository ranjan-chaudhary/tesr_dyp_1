"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listSectionsForClass = exports.resolveSectionForAssignment = exports.ensureSectionForClass = void 0;
const prisma_1 = require("../db/prisma");
const ensureSectionForClass = async (classId, sectionName, academicYear, description) => {
    if (!classId || !sectionName) {
        return null;
    }
    const trimmed = sectionName.trim();
    if (!trimmed) {
        return null;
    }
    return prisma_1.prisma.section.upsert({
        where: {
            classId_name: {
                classId,
                name: trimmed,
            },
        },
        update: {
            academicYear: academicYear ?? undefined,
            description: description ?? undefined,
        },
        create: {
            classId,
            name: trimmed,
            academicYear: academicYear ?? undefined,
            description: description ?? undefined,
        },
    });
};
exports.ensureSectionForClass = ensureSectionForClass;
const resolveSectionForAssignment = async (options) => {
    const { classId, sectionId, sectionName, academicYear, description } = options;
    if (sectionId) {
        const existing = await prisma_1.prisma.section.findUnique({ where: { id: sectionId } });
        if (existing) {
            return existing;
        }
    }
    if (!sectionName) {
        return null;
    }
    return (0, exports.ensureSectionForClass)(classId, sectionName, academicYear, description);
};
exports.resolveSectionForAssignment = resolveSectionForAssignment;
const listSectionsForClass = (classId) => {
    return prisma_1.prisma.section.findMany({
        where: { classId },
        orderBy: { name: "asc" },
    });
};
exports.listSectionsForClass = listSectionsForClass;
