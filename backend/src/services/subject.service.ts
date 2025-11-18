import { prisma } from "../db/prisma";

interface ResolveSubjectOptions {
  name: string;
  classId: string;
  sectionId?: string | null;
  code?: string | null;
  color?: string | null;
  description?: string | null;
}

export const resolveSubject = async (options: ResolveSubjectOptions) => {
  const { name, classId, sectionId, code, color, description } = options;

  if (!name?.trim() || !classId) {
    return null;
  }

  const normalizedName = name.trim();

  const existing = await prisma.subject.findFirst({
    where: {
      name: normalizedName,
      classId,
      sectionId: sectionId ?? null,
    },
  });

  if (existing) {
    return existing;
  }

  return prisma.subject.create({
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

export const listSubjectsForClass = (classId: string, sectionId?: string | null) => {
  return prisma.subject.findMany({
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


