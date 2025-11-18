// backend/src/controllers/questions.controller.ts
import { Request, Response, NextFunction } from "express";
import { prisma } from "../db/prisma";
import { parse as csvParse } from "csv-parse/sync";

/**
 * List all questions
 */
export const listQuestions = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { examId } = req.query;
    const where: any = {};

    if (examId) where.examId = examId;

    const questions = await prisma.question.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    res.json({ success: true, data: questions });
  } catch (err) {
    next(err);
  }
};

/**
 * Create a single question
 */
export const createQuestion = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { examId, questionText, type, options, correctAnswer, marks } = req.body;

    // 🔸 Basic validation
    if (!examId || !questionText || !type || marks === undefined) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields: examId, questionText, type, marks",
      });
    }

    let parsedOptions: any = null;
    if (options) {
      try {
        parsedOptions = typeof options === "string" ? JSON.parse(options) : options;
      } catch {
        return res.status(400).json({
          success: false,
          message: "Invalid JSON format for 'options'",
        });
      }
    }

    const q = await prisma.question.create({
      data: {
        examId,
        questionText,
        type,
        options: parsedOptions,
        correctAnswer,
        marks: Number(marks),
      },
    });

    res.status(201).json({ success: true, data: q });
  } catch (err) {
    next(err);
  }
};

/**
 * Get questions by teacher (via userId)
 * The teacherId parameter is actually a userId, so we need to find the teacher first
 */
export const getQuestionsByTeacher = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { teacherId } = req.params; // This is actually a userId

    // Find teacher by userId
    const teacher = await prisma.teacher.findUnique({
      where: { userId: teacherId },
    });

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: "Teacher not found",
      });
    }

    // Find all exams created by this teacher
    const exams = await prisma.exam.findMany({
      where: { createdById: teacher.id },
      select: { id: true },
    });

    const examIds = exams.map((exam) => exam.id);

    if (examIds.length === 0) {
      return res.json({ success: true, data: [] });
    }

    // Find all questions for these exams
    const questions = await prisma.question.findMany({
      where: { examId: { in: examIds } },
      include: {
        Exam: {
          select: {
            id: true,
            title: true,
            type: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json({ success: true, data: questions });
  } catch (err) {
    next(err);
  }
};

/**
 * Bulk upload questions from CSV
 * CSV Columns: examId,questionText,type,options(json),correctAnswer,marks
 */
export const uploadQuestions = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "Missing file" });
    }

    const text = req.file.buffer.toString("utf8");
    let rows: any[];

    try {
      rows = csvParse(text, { columns: true, skip_empty_lines: true });
    } catch (parseErr) {
      return res.status(400).json({ success: false, message: "Invalid CSV format" });
    }

    if (!rows || rows.length === 0) {
      return res.status(400).json({ success: false, message: "CSV file is empty" });
    }

    const dataToInsert = [];
    for (const r of rows) {
      if (!r.examId || !r.questionText || !r.type || !r.marks) continue;

      let parsedOptions: any = null;
      if (r.options) {
        try {
          parsedOptions = JSON.parse(r.options);
        } catch {
          console.warn(`Skipping row with invalid options JSON: ${r.options}`);
          continue;
        }
      }

      dataToInsert.push({
        examId: r.examId,
        questionText: r.questionText,
        type: r.type,
        options: parsedOptions,
        correctAnswer: r.correctAnswer,
        marks: Number(r.marks),
      });
    }

    if (dataToInsert.length === 0) {
      return res.status(400).json({ success: false, message: "No valid rows to insert" });
    }

    const created = await prisma.question.createMany({
      data: dataToInsert,
    });

    res.status(201).json({
      success: true,
      message: `Successfully inserted ${created.count} questions`,
    });
  } catch (err) {
    next(err);
  }
};
