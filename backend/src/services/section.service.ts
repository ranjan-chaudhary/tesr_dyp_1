import { prisma } from "../db/prisma";

interface ResolveSectionOptions {
  classId: string;
  sectionId?: string | null;
  sectionName?: string | null;
  academicYear?: string | null;
  description?: string | null;
}

export const ensureSectionForClass = async (
  classId: string,
  sectionName?: string | null,
  academicYear?: string | null,
  description?: string | null
) => {
  if (!classId || !sectionName) {
    return null;
  }

  const trimmed = sectionName.trim();
  if (!trimmed) {
    return null;
  }

  return prisma.section.upsert({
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

export const resolveSectionForAssignment = async (options: ResolveSectionOptions) => {
  const { classId, sectionId, sectionName, academicYear, description } = options;

  if (sectionId) {
    const existing = await prisma.section.findUnique({ where: { id: sectionId } });
    if (existing) {
      return existing;
    }
  }

  if (!sectionName) {
    return null;
  }

  return ensureSectionForClass(classId, sectionName, academicYear, description);
};

export const listSectionsForClass = (classId: string) => {
  return prisma.section.findMany({
    where: { classId },
    orderBy: { name: "asc" },
  });
};


