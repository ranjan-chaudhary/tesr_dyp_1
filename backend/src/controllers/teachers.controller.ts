import { Request, Response, NextFunction } from "express";
import { prisma } from "../db/prisma";
import bcrypt from "bcrypt";
import createHttpError from "http-errors";
import { AuthedRequest } from "../middlewares/auth.middleware";

/**
 * List all teachers
 */
export const listTeachers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const teachers = await prisma.teacher.findMany({
      include: { user: true },
      orderBy: { createdAt: "desc" },
    });
    res.json({ success: true, data: teachers });
  } catch (err) {
    next(err);
  }
};

/**
 * Get students for a specific teacher based on subject
 */
export const getMyStudents = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const teacherParam = req.params.teacherId;

    // Accept either Teacher.id or User.id for convenience
    let teacher = await prisma.teacher.findUnique({
      where: { id: teacherParam },
      select: { id: true, userId: true, department: true, subjects: true }
    });
    if (!teacher) {
      teacher = await prisma.teacher.findUnique({
        where: { userId: teacherParam },
        select: { id: true, userId: true, department: true, subjects: true }
      });
    }

    if (!teacher) {
      return next(createHttpError(404, "Teacher not found"));
    }

    // Get teacher's assigned subjects
    const teacherSubjects = teacher.subjects 
      ? (Array.isArray(teacher.subjects) ? teacher.subjects : JSON.parse(teacher.subjects as string))
      : (teacher.department ? [teacher.department] : []);

    // Get all students first
    const allStudents = await prisma.student.findMany({
      where: {
        user: {
          role: "STUDENT"
        }
      },
      include: { 
        user: true,
        Attendance: {
          orderBy: { date: "desc" },
          take: 5
        },
        Mark: {
          orderBy: { createdAt: "desc" },
          take: 5
        }
      },
      orderBy: { createdAt: "desc" },
    });

    // Filter students by teacher's subjects in JavaScript (SQLite doesn't support JSON array queries well)
    let filteredStudents = allStudents;
    if (teacherSubjects.length > 0) {
      filteredStudents = allStudents.filter(student => {
        // Check if student has subjects array
        if (student.subjects) {
          const studentSubjects = Array.isArray(student.subjects) 
            ? student.subjects 
            : JSON.parse(student.subjects as string);
          // Check if any of teacher's subjects match student's subjects
          return studentSubjects.some((s: string) => teacherSubjects.includes(s));
        }
        // Fallback to single subject field (backward compatibility)
        return teacherSubjects.includes(student.subject || '');
      });
    }

    res.json({ success: true, data: filteredStudents });
  } catch (err) {
    next(err);
  }
};

/**
 * Get a single teacher by ID
 */
export const getTeacher = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id: string = req.params.id;

    const teacher = await prisma.teacher.findUnique({
      where: { id },
      include: { user: true },
    });

    if (!teacher) {
      return next(createHttpError(404, "Teacher not found"));
    }

    res.json({ success: true, data: teacher });
  } catch (err) {
    next(err);
  }
};

/**
 * Get classes assigned to the currently authenticated teacher.
 */
export const getMyClasses = async (req: AuthedRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.id) return next(createHttpError(401, "Not authenticated"));

    // Find Teacher by userId first, fallback to id if necessary
    const teacher = await prisma.teacher.findFirst({
      where: {
        OR: [
          { userId: req.user.id },
          { id: req.user.id }
        ]
      },
      select: { id: true, userId: true },
    });

    if (!teacher) {
      return next(createHttpError(404, "Teacher profile not found"));
    }

    const assignments = await prisma.classTeacher.findMany({
      where: { teacherId: teacher.id },
      include: {
        class: {
          include: {
            students: {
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

    res.json({ success: true, data: assignments });
  } catch (err) {
    next(err);
  }
};

/**
 * Create a new teacher and associated user
 */
export const createTeacher = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password, name, subject, subjects, classes, gender, phone, address, qualification, experience } = req.body;

    // Handle both single subject (backward compatibility) and subjects array
    const subjectsArray = Array.isArray(subjects) ? subjects : (subject ? [subject] : []);
    
    // Handle classes array
    const classesArray = Array.isArray(classes) ? classes : [];
    
    if (!email || !password || !name || subjectsArray.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields: email, password, name, and at least one subject",
      });
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(409).json({ success: false, message: "Email already in use" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: hashedPassword,
        name,
        role: "TEACHER",
      },
    });

    const teacher = await prisma.teacher.create({
      data: {
        userId: user.id,
        name: user.name,
        department: subjectsArray[0] || null, // Keep first subject for backward compatibility
        subjects: subjectsArray.length > 0 ? subjectsArray : null,
        classes: classesArray.length > 0 ? classesArray : null,
        gender: gender || null,
        phone: phone || null,
        address: address || null,
        qualification: qualification || null,
        experience: experience || null,
      },
    });

    // Return teacher data with user info for frontend compatibility
    const teacherWithUser = await prisma.teacher.findUnique({
      where: { id: teacher.id },
      include: { user: true },
    });

    res.status(201).json({ success: true, data: teacherWithUser });
  } catch (err) {
    next(err);
  }
};

/**
 * Update teacher
 */
export const updateTeacher = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id: string = req.params.id;
    const { email, name, subject, subjects, classes, gender, phone, address, qualification, experience } = req.body;
    
    // Handle both single subject (backward compatibility) and subjects array
    const subjectsArray = Array.isArray(subjects) ? subjects : (subject ? [subject] : undefined);
    
    // Handle classes array
    const classesArray = Array.isArray(classes) ? classes : undefined;

    const existing = await prisma.teacher.findUnique({ 
      where: { id },
      include: { user: true }
    });
    if (!existing) {
      return next(createHttpError(404, "Teacher not found"));
    }

    // Update user data if provided
    if (email || name) {
      // Check if email is being changed and if it already exists
      if (email && email !== existing.user.email) {
        const existingUserWithEmail = await prisma.user.findUnique({
          where: { email }
        });
        if (existingUserWithEmail) {
          return next(createHttpError(400, "Email already exists"));
        }
      }

      await prisma.user.update({
        where: { id: existing.userId },
        data: {
          ...(email && { email }),
          ...(name && { name }),
        },
      });
    }

    // Update teacher data
    const updated = await prisma.teacher.update({
      where: { id },
      data: {
        department: subject ?? existing.department,
        subjects: subjectsArray !== undefined ? (subjectsArray.length > 0 ? subjectsArray : null) : existing.subjects,
        classes: classesArray !== undefined ? (classesArray.length > 0 ? classesArray : null) : existing.classes,
        gender: gender !== undefined ? gender : existing.gender,
        phone: phone ?? existing.phone,
        address: address ?? existing.address,
        qualification: qualification ?? existing.qualification,
        experience: experience ?? existing.experience,
      },
      include: { user: true },
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

/**
 * Delete teacher and associated user
 */
export const deleteTeacher = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id: string = req.params.id;

    const teacher = await prisma.teacher.findUnique({ where: { id } });
    if (!teacher) {
      return next(createHttpError(404, "Teacher not found"));
    }

    // Manually remove dependent records that do not have onDelete: Cascade
    // 1) Notes uploaded by this teacher
    await prisma.note.deleteMany({ where: { uploaderId: id } });
    // 2) Exams created by this teacher
    await prisma.exam.deleteMany({ where: { createdById: id } });
    // 3) Study materials (already cascade in schema, but double-safe)
    await prisma.studyMaterial.deleteMany({ where: { teacherId: id } as any });
    // 4) Quizzes (schema has cascade, but double-safe)
    await prisma.quiz.deleteMany({ where: { teacherId: id } as any });

    // Now delete teacher and linked user
    await prisma.teacher.delete({ where: { id } });
    await prisma.user.delete({ where: { id: teacher.userId } });

    res.json({ success: true, message: "Teacher deleted successfully" });
  } catch (err) {
    next(err);
  }
};
