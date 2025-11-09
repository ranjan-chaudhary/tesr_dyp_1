import { Request, Response, NextFunction } from "express";
import { prisma } from "../db/prisma";
import createHttpError from "http-errors";
import bcrypt from "bcrypt";

/**
 * List all students
 */
export const listStudents = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const students = await prisma.student.findMany({
      include: { user: true },
      orderBy: { createdAt: "desc" },
    });
    res.json({ success: true, data: students });
  } catch (err) {
    next(err);
  }
};

/**
 * Get a single student by ID
 */
export const getStudent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id: string = req.params.id;

    const student = await prisma.student.findUnique({
      where: { id },
      include: { user: true },
    });

    if (!student) {
      return next(createHttpError(404, "Student not found"));
    }

    res.json({ success: true, data: student });
  } catch (err) {
    next(err);
  }
};

/**
 * Create a new student (and associated user)
 */
export const createStudent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password, name, rollNumber, class: studentClass, subject, subjects, gender, phone, address, parentName, parentPhone, dateOfBirth } = req.body;
    
    // Handle both single subject (backward compatibility) and subjects array
    const subjectsArray = Array.isArray(subjects) ? subjects : (subject ? [subject] : []);

    if (!email || !password || !name || !rollNumber || !studentClass) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields: email, password, name, rollNumber, class",
      });
    }

    // Check for existing user
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ success: false, message: "Email already in use" });
    }

    // Hash the password before saving
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: hashedPassword,
        name,
        role: "STUDENT",
      },
    });

    const student = await prisma.student.create({
      data: {
        userId: user.id,
        name: user.name,
        rollNo: rollNumber,
        grade: studentClass,
        subject: subjectsArray[0] || subject || null, // Keep first subject for backward compatibility
        subjects: subjectsArray.length > 0 ? subjectsArray : null,
        gender: gender || null,
        phone: phone || null,
        address: address || null,
        parentName: parentName || null,
        parentPhone: parentPhone || null,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
      },
    });

    // Return student data with user info for frontend compatibility
    const studentWithUser = await prisma.student.findUnique({
      where: { id: student.id },
      include: { user: true },
    });

    res.status(201).json({ success: true, data: studentWithUser });
  } catch (err) {
    next(err);
  }
};

/**
 * Update student
 */
export const updateStudent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id: string = req.params.id;
    const { email, name, rollNumber, class: studentClass, subject, subjects, gender, phone, address, parentName, parentPhone, dateOfBirth } = req.body;
    
    // Handle both single subject (backward compatibility) and subjects array
    const subjectsArray = Array.isArray(subjects) ? subjects : (subject ? [subject] : undefined);

    const existing = await prisma.student.findUnique({ 
      where: { id },
      include: { user: true }
    });
    if (!existing) {
      return next(createHttpError(404, "Student not found"));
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

    // Update student data
    const updated = await prisma.student.update({
      where: { id },
      data: {
        rollNo: rollNumber ?? existing.rollNo,
        grade: studentClass ?? existing.grade,
        subject: subject !== undefined ? subject : existing.subject,
        subjects: subjectsArray !== undefined ? (subjectsArray.length > 0 ? subjectsArray : null) : existing.subjects,
        gender: gender !== undefined ? gender : existing.gender,
        phone: phone ?? existing.phone,
        address: address ?? existing.address,
        parentName: parentName ?? existing.parentName,
        parentPhone: parentPhone ?? existing.parentPhone,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : existing.dateOfBirth,
      },
      include: { user: true },
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

/**
 * Delete student
 */
export const deleteStudent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id: string = req.params.id;

    const existing = await prisma.student.findUnique({ where: { id } });
    if (!existing) {
      return next(createHttpError(404, "Student not found"));
    }

    // Optional: also delete associated user
    await prisma.student.delete({ where: { id } });
    await prisma.user.delete({ where: { id: existing.userId } });

    res.json({ success: true, message: "Student deleted successfully" });
  } catch (err) {
    next(err);
  }
};
