import { Request, Response, NextFunction } from "express";
import { prisma } from "../db/prisma";
import createHttpError from "http-errors";

/**
 * List all classes
 */
export const listClasses = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const classes = await prisma.class.findMany({
      include: {
        students: {
          include: {
            user: {
              select: { id: true, name: true, email: true }
            }
          }
        },
        classTeachers: {
          include: {
            teacher: {
              include: {
                user: {
                  select: { id: true, name: true, email: true }
                }
              }
            }
          }
        }
      },
      orderBy: { name: "asc" },
    });

    res.json({ success: true, data: classes });
  } catch (err) {
    next(err);
  }
};

/**
 * Get a single class by ID
 */
export const getClass = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id: string = req.params.id;

    const classData = await prisma.class.findUnique({
      where: { id },
      include: {
        students: {
          include: {
            user: {
              select: { id: true, name: true, email: true }
            }
          }
        },
        classTeachers: {
          include: {
            teacher: {
              include: {
                user: {
                  select: { id: true, name: true, email: true }
                }
              }
            }
          }
        }
      },
    });

    if (!classData) {
      return next(createHttpError(404, "Class not found"));
    }

    res.json({ success: true, data: classData });
  } catch (err) {
    next(err);
  }
};

/**
 * Create a new class with teacher and subjects
 */
export const createClass = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { 
      class_name, 
      name, // Support both class_name and name
      section, 
      academicYear, 
      capacity, 
      teacher_id,
      teacherId: teacherIdParam, // Support both formats
      subjects, // Array of subjects
      start_time,
      startTime: startTimeParam, // Support both formats
      end_time,
      endTime: endTimeParam, // Support both formats
      days, // Array of days: ["Monday", "Wednesday"]
      grade,
      description
    } = req.body;

    // Normalize field names
    const className = class_name || name;
    const teacherId = teacher_id || teacherIdParam;
    const startTime = start_time || startTimeParam;
    const endTime = end_time || endTimeParam;

    // Validation
    if (!className) {
      return res.status(400).json({
        success: false,
        message: "Class name is required",
      });
    }

    if (!section) {
      return res.status(400).json({
        success: false,
        message: "Section is required",
      });
    }

    if (!teacherId) {
      return res.status(400).json({
        success: false,
        message: "Class teacher is required",
      });
    }

    if (!subjects || !Array.isArray(subjects) || subjects.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one subject is required",
      });
    }

    // Validate time format if provided
    if (startTime && endTime) {
      const start = new Date(`2000-01-01T${startTime}`);
      const end = new Date(`2000-01-01T${endTime}`);
      if (start >= end) {
        return res.status(400).json({
          success: false,
          message: "Start time must be before end time",
        });
      }
    }

    // Check if class name already exists
    const existing = await prisma.class.findUnique({ where: { name: className } });
    if (existing) {
      return res.status(409).json({ success: false, message: "Class name already exists" });
    }

    // Verify teacher exists
    const teacher = await prisma.teacher.findUnique({ 
      where: { id: teacherId },
      include: { user: true }
    });
    if (!teacher) {
      return res.status(404).json({ success: false, message: "Teacher not found" });
    }

    // Validate capacity is a number if provided
    if (capacity && isNaN(parseInt(capacity))) {
      return res.status(400).json({
        success: false,
        message: "Capacity must be a valid number",
      });
    }

    // Create class
    const classData = await prisma.class.create({
      data: {
        name: className,
        grade: grade || null,
        section: section || null,
        academicYear: academicYear || null,
        description: description || null,
        capacity: capacity ? parseInt(capacity) : null,
      },
    });

    // Create class teacher assignments for each subject
    const teacherAssignments = [];
    const daysArray = Array.isArray(days) ? days : (days ? [days] : []);

    for (const subject of subjects) {
      if (!subject || typeof subject !== 'string' || subject.trim() === '') {
        continue; // Skip empty subjects
      }

      // If multiple days, create one assignment per day
      if (daysArray.length > 0) {
        for (const day of daysArray) {
          const assignment = await prisma.classTeacher.create({
            data: {
              classId: classData.id,
              teacherId: teacherId,
              subject: subject.trim(),
              startTime: startTime || null,
              endTime: endTime || null,
              dayOfWeek: day || null,
              days: daysArray.length > 1 ? daysArray : null,
              isClassTeacher: true, // Main class teacher
            },
          });
          teacherAssignments.push(assignment);
        }
      } else {
        // Single assignment without specific day
        const assignment = await prisma.classTeacher.create({
          data: {
            classId: classData.id,
            teacherId: teacherId,
            subject: subject.trim(),
            startTime: startTime || null,
            endTime: endTime || null,
            isClassTeacher: true,
          },
        });
        teacherAssignments.push(assignment);
      }
    }

    // Fetch complete class data
    const completeClass = await prisma.class.findUnique({
      where: { id: classData.id },
      include: {
        students: true,
        classTeachers: {
          include: {
            teacher: {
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

    res.status(201).json({ 
      success: true, 
      message: "Class successfully created",
      class_id: classData.id,
      data: completeClass 
    });
  } catch (err: any) {
    console.error('Error creating class:', err);
    if (err.code === 'P2002') {
      return res.status(409).json({ 
        success: false, 
        message: "Class name already exists" 
      });
    }
    next(err);
  }
};

/**
 * Update class
 */
export const updateClass = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id: string = req.params.id;
    const { name, grade, section, academicYear, description, capacity } = req.body;

    const existing = await prisma.class.findUnique({ where: { id } });
    if (!existing) {
      return next(createHttpError(404, "Class not found"));
    }

    // Check if new name conflicts with existing class
    if (name && name !== existing.name) {
      const nameConflict = await prisma.class.findUnique({ where: { name } });
      if (nameConflict) {
        return res.status(409).json({ success: false, message: "Class name already exists" });
      }
    }

    const updated = await prisma.class.update({
      where: { id },
      data: {
        name: name ?? existing.name,
        grade: grade !== undefined ? grade : existing.grade,
        section: section !== undefined ? section : existing.section,
        academicYear: academicYear !== undefined ? academicYear : existing.academicYear,
        description: description !== undefined ? description : existing.description,
        capacity: capacity !== undefined ? (capacity ? parseInt(capacity) : null) : existing.capacity,
      },
      include: {
        students: true,
        classTeachers: {
          include: {
            teacher: {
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

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

/**
 * Delete class
 */
export const deleteClass = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id: string = req.params.id;

    const existing = await prisma.class.findUnique({ 
      where: { id },
      include: { students: true }
    });
    
    if (!existing) {
      return next(createHttpError(404, "Class not found"));
    }

    // Check if class has students
    if (existing.students.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete class. It has ${existing.students.length} student(s) assigned. Please reassign students first.`,
      });
    }

    await prisma.class.delete({ where: { id } });

    res.json({ success: true, message: "Class deleted successfully" });
  } catch (err) {
    next(err);
  }
};

/**
 * Assign teacher to class
 */
export const assignTeacherToClass = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { classId, teacherId, subject, startTime, endTime, dayOfWeek } = req.body;

    if (!classId || !teacherId || !subject) {
      return res.status(400).json({
        success: false,
        message: "Class ID, Teacher ID, and Subject are required",
      });
    }

    // Verify class exists
    const classData = await prisma.class.findUnique({ where: { id: classId } });
    if (!classData) {
      return next(createHttpError(404, "Class not found"));
    }

    // Verify teacher exists
    const teacher = await prisma.teacher.findUnique({ 
      where: { id: teacherId },
      include: { user: true }
    });
    if (!teacher) {
      return next(createHttpError(404, "Teacher not found"));
    }

    // Check if assignment already exists
    const existing = await prisma.classTeacher.findFirst({
      where: {
        classId,
        teacherId,
        subject,
        dayOfWeek: dayOfWeek || null,
        startTime: startTime || null,
      },
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: "Teacher is already assigned to this class for this subject and time slot",
      });
    }

    const assignment = await prisma.classTeacher.create({
      data: {
        classId,
        teacherId,
        subject,
        startTime: startTime || null,
        endTime: endTime || null,
        dayOfWeek: dayOfWeek || null,
      },
      include: {
        class: true,
        teacher: {
          include: {
            user: {
              select: { id: true, name: true, email: true }
            }
          }
        }
      }
    });

    res.status(201).json({ success: true, data: assignment });
  } catch (err) {
    next(err);
  }
};

/**
 * Remove teacher from class
 */
export const removeTeacherFromClass = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params; // ClassTeacher ID

    const existing = await prisma.classTeacher.findUnique({ where: { id } });
    if (!existing) {
      return next(createHttpError(404, "Teacher assignment not found"));
    }

    await prisma.classTeacher.delete({ where: { id } });

    res.json({ success: true, message: "Teacher removed from class successfully" });
  } catch (err) {
    next(err);
  }
};

/**
 * Get teachers for a class
 */
export const getClassTeachers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { classId } = req.params;

    const classData = await prisma.class.findUnique({
      where: { id: classId },
      include: {
        classTeachers: {
          include: {
            teacher: {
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

    if (!classData) {
      return next(createHttpError(404, "Class not found"));
    }

    res.json({ success: true, data: classData.classTeachers });
  } catch (err) {
    next(err);
  }
};

/**
 * Assign student to class
 */
export const assignStudentToClass = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { studentId, classId } = req.body;

    if (!studentId || !classId) {
      return res.status(400).json({
        success: false,
        message: "Student ID and Class ID are required",
      });
    }

    // Verify student exists
    const student = await prisma.student.findUnique({ where: { id: studentId } });
    if (!student) {
      return next(createHttpError(404, "Student not found"));
    }

    // Verify class exists
    const classData = await prisma.class.findUnique({ where: { id: classId } });
    if (!classData) {
      return next(createHttpError(404, "Class not found"));
    }

    // Check capacity if set
    if (classData.capacity) {
      const currentStudents = await prisma.student.count({ where: { classId } });
      if (currentStudents >= classData.capacity) {
        return res.status(400).json({
          success: false,
          message: `Class capacity (${classData.capacity}) has been reached`,
        });
      }
    }

    const updated = await prisma.student.update({
      where: { id: studentId },
      data: { classId },
      include: {
        user: true,
        class: true
      }
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

/**
 * Get students in a class
 */
export const getClassStudents = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { classId } = req.params;

    const classData = await prisma.class.findUnique({
      where: { id: classId },
      include: {
        students: {
          include: {
            user: {
              select: { id: true, name: true, email: true }
            }
          }
        }
      }
    });

    if (!classData) {
      return next(createHttpError(404, "Class not found"));
    }

    res.json({ success: true, data: classData.students });
  } catch (err) {
    next(err);
  }
};

