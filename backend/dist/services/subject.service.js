"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listSubjectsForClass = exports.resolveSubject = void 0;
const prisma_1 = require("../db/prisma");
const resolveSubject = async (options) => {
    const { name, classId, sectionId, code, color, description } = options;
    if (!name?.trim() || !classId) {
        return null;
    }
    const normalizedName = name.trim();
    const existing = await prisma_1.prisma.subject.findFirst({
        where: {
            name: normalizedName,
            classId,
            sectionId: sectionId ?? null,
        },
    });
    if (existing) {
        return existing;
    }
    return prisma_1.prisma.subject.create({
        data: {
            name: normalizedName,
            classId,
            sectionId: sectionId ?? null,
            code: code ?? null,
            color: color ?? null,
            description: description ?? null,
        },
    });
};
exports.resolveSubject = resolveSubject;
const listSubjectsForClass = (classId, sectionId) => {
    return prisma_1.prisma.subject.findMany({
        where: {
            classId,
            ...(sectionId
                ? {
                    OR: [{ sectionId }, { sectionId: null }],
                }
                : {}),
        },
        orderBy: { name: "asc" },
    });
};
exports.listSubjectsForClass = listSubjectsForClass;
