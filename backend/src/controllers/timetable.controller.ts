import { Request, Response, NextFunction } from "express";
import createHttpError from "http-errors";
import path from "path";
import { prisma } from "../db/prisma";
import { AuthedRequest } from "../middlewares/auth.middleware";
import { timetableUpload } from "../middlewares/timetableUpload.middleware";
import { listSectionsForClass, resolveSectionForAssignment } from "../services/section.service";
import { listSubjectsForClass } from "../services/subject.service";
import {
  createOrUpdateManualTimetable,
  getManualTimetable,
  getManualsForStudent,
  getManualsForTeacher,
  listTimetableFiles,
} from "../services/timetable.service";

const buildPublicPath = (relativePath: string) => {
  const normalized = relativePath.replace(/\\/g, "/");
  return `/uploads/${normalized}`;
};

export const listTimetableClasses = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const classes = await prisma.class.findMany({
      orderBy: { name: "asc" },
      include: { sections: true },
    });

    res.json({ success: true, data: classes });
  } catch (err) {
    next(err);
  }
};

export const listTimetableSections = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { classId } = req.params;
    if (!classId) {
      return next(createHttpError(400, "classId is required"));
    }
    const sections = await listSectionsForClass(classId);
    res.json({ success: true, data: sections });
  } catch (err) {
    next(err);
  }
};

export const getClassTeacherSubjectMap = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { classId } = req.params;
    const { sectionId } = req.query;
    if (!classId) {
      return next(createHttpError(400, "classId is required"));
    }

    const filters: any = { classId };
    if (sectionId) {
      filters.OR = [{ sectionId: String(sectionId) }, { sectionId: null }];
    }

    const teachers = await prisma.classTeacher.findMany({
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

    const subjects = await listSubjectsForClass(classId, sectionId ? String(sectionId) : undefined);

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
  } catch (err) {
    next(err);
  }
};

export const uploadTimetableFileHandler = async (req: AuthedRequest, res: Response, next: NextFunction) => {
  timetableUpload.single("file")(req, res, async (uploadErr: any) => {
    if (uploadErr) {
      return next(createHttpError(400, uploadErr.message));
    }

    try {
      const { classId, sectionId, sectionName, title, academicYear, weekOf } = req.body;
      if (!classId || !title) {
        return next(createHttpError(400, "classId and title are required"));
      }
      if (!req.file) {
        return next(createHttpError(400, "File is required"));
      }

      const classRecord = await prisma.class.findUnique({ where: { id: classId } });
      if (!classRecord) {
        return next(createHttpError(404, "Class not found"));
      }

      const sectionRecord = await resolveSectionForAssignment({
        classId,
        sectionId,
        sectionName: sectionName || classRecord.section || null,
        academicYear: academicYear || classRecord.academicYear || null,
      });

      const relativePath = path.join("timetable", req.file.filename).replace(/\\/g, "/");
      const upload = await prisma.timetableFileUpload.create({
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

      res.status(201).json({
        success: true,
        data: {
          ...upload,
          publicPath: buildPublicPath(upload.filePath),
        },
      });
    } catch (err) {
      next(err);
    }
  });
};

export const saveManualTimetableHandler = async (req: AuthedRequest, res: Response, next: NextFunction) => {
  try {
    const { classId, sectionId, sectionName, academicYear, weekType, status, entries } = req.body;
    if (!classId) {
      return next(createHttpError(400, "classId is required"));
    }

    const manual = await createOrUpdateManualTimetable({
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
  } catch (err: any) {
    next(createHttpError(400, err.message));
  }
};

export const getManualTimetableHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { classId, sectionId, academicYear } = req.query;
    if (!classId) {
      return next(createHttpError(400, "classId is required"));
    }

    const manual = await getManualTimetable(String(classId), sectionId ? String(sectionId) : null, academicYear ? String(academicYear) : null);
    res.json({ success: true, data: manual });
  } catch (err) {
    next(err);
  }
};

export const getTimetableFilesHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { classId, sectionId } = req.query;
    const files = await listTimetableFiles({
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
  } catch (err) {
    next(err);
  }
};

export const getTeacherTimetableHandler = async (req: AuthedRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.id) {
      return next(createHttpError(401, "Unauthorized"));
    }

    const teacher = await prisma.teacher.findFirst({ where: { userId: req.user.id } });
    if (!teacher) {
      return next(createHttpError(404, "Teacher profile not found"));
    }

    const manuals = await getManualsForTeacher(teacher.id);
    const classLinks = await prisma.classTeacher.findMany({
      where: { teacherId: teacher.id },
      select: { classId: true, sectionId: true },
    });
    const classIds = Array.from(new Set(classLinks.map((l) => l.classId)));
    const sectionIds = Array.from(new Set(classLinks.map((l) => l.sectionId).filter((id): id is string => Boolean(id))));

    const files = await listTimetableFiles({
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
  } catch (err) {
    next(err);
  }
};

export const getStudentTimetableHandler = async (req: AuthedRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.id) {
      return next(createHttpError(401, "Unauthorized"));
    }

    const student = await prisma.student.findFirst({
      where: { userId: req.user.id },
      include: { class: true, sectionEntity: true },
    });

    if (!student || !student.classId) {
      return next(createHttpError(404, "Student class assignment missing"));
    }

    let effectiveSectionId = student.sectionId ?? null;
    if (!effectiveSectionId && student.section) {
      const sectionRecord = await resolveSectionForAssignment({
        classId: student.classId,
        sectionId: null,
        sectionName: student.section,
        academicYear: student.class?.academicYear || null,
      });
      if (sectionRecord) {
        effectiveSectionId = sectionRecord.id;
        await prisma.student.update({
          where: { id: student.id },
          data: { sectionId: sectionRecord.id },
        });
      }
    }

    const manuals = await getManualsForStudent(student.classId, effectiveSectionId);
    const files = await listTimetableFiles({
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
  } catch (err) {
    next(err);
  }
};

