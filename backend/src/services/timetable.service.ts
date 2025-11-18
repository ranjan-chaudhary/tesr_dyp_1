import { Prisma } from "@prisma/client";
import { prisma } from "../db/prisma";
import { resolveSubject } from "./subject.service";
import { resolveSectionForAssignment } from "./section.service";

export interface ManualTimetableEntryInput {
  dayOfWeek: string;
  periodNumber?: number;
  startTime: string;
  endTime: string;
  subjectId?: string | null;
  subjectName?: string | null;
  teacherId?: string | null;
  teacherName?: string | null;
  room?: string | null;
  notes?: string | null;
}

export interface ManualTimetablePayload {
  classId: string;
  sectionId?: string | null;
  sectionName?: string | null;
  academicYear?: string | null;
  weekType?: string | null;
  status?: string | null;
  createdById?: string | null;
  entries: ManualTimetableEntryInput[];
}

const orderEntries = {
  orderBy: [
    { dayOfWeek: "asc" as Prisma.SortOrder },
    { periodNumber: "asc" as Prisma.SortOrder },
    { startTime: "asc" as Prisma.SortOrder },
  ],
};

export const createOrUpdateManualTimetable = async (payload: ManualTimetablePayload) => {
  const {
    classId,
    sectionId,
    sectionName,
    academicYear,
    weekType,
    status,
    createdById,
    entries,
  } = payload;

  if (!entries || entries.length === 0) {
    throw new Error("At least one timetable entry is required");
  }

  const sectionRecord = await resolveSectionForAssignment({
    classId,
    sectionId,
    sectionName,
    academicYear,
  });

  const manual = await prisma.timetableManual.upsert({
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

  await prisma.timetableManualEntry.deleteMany({ where: { timetableId: manual.id } });

  const entryData: Prisma.TimetableManualEntryCreateManyInput[] = [];

  for (let idx = 0; idx < entries.length; idx += 1) {
    const entry = entries[idx];
    if (!entry.dayOfWeek || !entry.startTime || !entry.endTime) {
      continue;
    }

    let subjectIdValue = entry.subjectId ?? null;
    let subjectNameValue = entry.subjectName ?? null;
    if (!subjectIdValue && subjectNameValue) {
      const subjectRecord = await resolveSubject({
        name: subjectNameValue,
        classId,
        sectionId: sectionRecord?.id ?? null,
      });
      subjectIdValue = subjectRecord?.id ?? null;
      subjectNameValue = subjectRecord?.name ?? subjectNameValue;
    }

    let teacherNameValue = entry.teacherName ?? null;
    if (entry.teacherId && !teacherNameValue) {
      const teacher = await prisma.teacher.findUnique({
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
    await prisma.timetableManualEntry.createMany({ data: entryData });
  }

  return prisma.timetableManual.findUnique({
    where: { id: manual.id },
    include: {
      class: true,
      section: true,
      entries: orderEntries,
    },
  });
};

export const getManualTimetable = (classId: string, sectionId?: string | null, academicYear?: string | null) => {
  return prisma.timetableManual.findFirst({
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

export const getManualsForTeacher = (teacherId: string) => {
  return prisma.timetableManual.findMany({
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

export const getManualsForStudent = (classId: string, sectionId?: string | null) => {
  return prisma.timetableManual.findMany({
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

export const listTimetableFiles = (filter: { classIds?: string[]; sectionIds?: (string | null)[]; classId?: string; sectionId?: string | null }) => {
  const { classIds, sectionIds, classId, sectionId } = filter;

  return prisma.timetableFileUpload.findMany({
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
              { sectionId: { in: sectionIds.filter((id): id is string => Boolean(id)) } },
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


