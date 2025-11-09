import { Request, Response, NextFunction } from "express";
import { prisma } from "../db/prisma";

/**
 * List all marks (optional: include Student & Exam for richer data)
 */
export const listMarks = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { studentId, examId, userId, gradedBy } = req.query as { studentId?: string; examId?: string; userId?: string; gradedBy?: string };
    const where: any = {};

    // If the caller is a STUDENT, force scope to their own Student.userId
    const authUser: any = (req as any).user || {};
    if (authUser?.role?.toUpperCase() === 'STUDENT' && authUser?.id) {
      where.Student = { userId: String(authUser.id) };
    } else {
      if (studentId) where.studentId = studentId;
      if (userId) where.Student = { userId };
    }

    if (examId) where.examId = examId;
    if (gradedBy) where.gradedBy = gradedBy;

    const marks = await prisma.mark.findMany({
      where,
      include: {
        Student: true,
        Exam: true,
      },
      orderBy: { createdAt: "desc" },
    });

    res.json({ success: true, data: marks });
  } catch (err) {
    next(err);
  }
};

/**
 * Get marks by student id
 */
export const getMarksByStudent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { studentId } = req.params;
    if (!studentId) {
      return res.status(400).json({ success: false, message: "studentId is required" });
    }

    const marks = await prisma.mark.findMany({
      where: { studentId },
      include: { Student: true, Exam: true },
      orderBy: { createdAt: "desc" },
    });

    return res.json({ success: true, data: marks });
  } catch (err) {
    next(err);
  }
};

/**
 * Create a mark record for a student and exam
 */
export const createMark = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { studentId, examId, totalMarks, obtainedMarks, gradedBy } = req.body;

    // 🔸 Validate required fields
    if (!studentId || !examId || totalMarks === undefined || obtainedMarks === undefined || !gradedBy) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields: studentId, examId, totalMarks, obtainedMarks, gradedBy",
      });
    }

    // Optional: convert totalMarks and obtainedMarks to number explicitly
    const total = Number(totalMarks);
    const obtained = Number(obtainedMarks);
    if (isNaN(total) || isNaN(obtained)) {
      return res.status(400).json({
        success: false,
        message: "totalMarks and obtainedMarks must be numbers",
      });
    }

    const mark = await prisma.mark.create({
      data: {
        studentId,
        examId,
        totalMarks: total,
        obtainedMarks: obtained,
        gradedBy,
      },
      include: {
        Student: true,
        Exam: true,
      },
    });

    // Emit real-time update to student
    if (global.socketService) {
      global.socketService.emitToUser(studentId.toString(), 'marks_updated', {
        examId,
        totalMarks: total,
        obtainedMarks: obtained,
        gradedBy,
        timestamp: new Date().toISOString()
      });
    }

    res.status(201).json({ success: true, data: mark });
  } catch (err) {
    next(err);
  }
};

/**
 * Update a mark record
 */
export const updateMark = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { totalMarks, obtainedMarks } = req.body;

    const data: any = {};
    if (totalMarks !== undefined) data.totalMarks = Number(totalMarks);
    if (obtainedMarks !== undefined) data.obtainedMarks = Number(obtainedMarks);

    const updated = await prisma.mark.update({
      where: { id },
      data,
      include: { Student: true, Exam: true },
    });

    return res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

/**
 * Delete a mark record
 */
export const deleteMark = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    await prisma.mark.delete({ where: { id } });
    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
};
