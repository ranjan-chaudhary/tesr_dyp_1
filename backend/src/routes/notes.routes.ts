import { Router, Request, Response, NextFunction } from "express";
import multer from "multer";
import { requireAuth, requireRole } from "../middlewares/auth.middleware";
import { uploadNote, listNotes, deleteNote, downloadNote } from "../controllers/notes.controller";
import { prisma } from "../db/prisma";

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.get("/", requireAuth, listNotes);

/**
 * Get notes for a teacher.
 * Accepts either a Teacher.id or a User.id in :teacherId.
 * We resolve it to the correct Teacher.id before delegating to listNotes.
 */
router.get("/teacher/:teacherId", requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const paramId = (req.params as any).teacherId as string;

    // Try direct match on Teacher.id first
    let teacher = await prisma.teacher.findUnique({ where: { id: paramId } });

    // If that fails, treat param as a User.id and map to Teacher
    if (!teacher) {
      teacher = await prisma.teacher.findUnique({ where: { userId: paramId } });
    }

    if (!teacher) {
      return res.status(404).json({ success: false, message: "Teacher not found" });
    }

    // Inject the resolved Teacher.id as uploaderId for listNotes
    (req as any).query.uploaderId = teacher.id;
    return listNotes(req as any, res, next);
  } catch (err) {
    next(err);
  }
});

/**
 * Get my notes (current authenticated teacher).
 * Safer for the frontend: no need to know Teacher.id vs User.id.
 */
router.get("/mine", requireAuth, requireRole(["TEACHER", "ADMIN"]), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user?.id as string;
    const teacher = await prisma.teacher.findUnique({ where: { userId } });

    if (!teacher) {
      return res.status(403).json({ success: false, message: "Only teachers can list their notes" });
    }

    (req as any).query.uploaderId = teacher.id;
    return listNotes(req as any, res, next);
  } catch (err) {
    next(err);
  }
});

router.post("/upload", requireAuth, requireRole(["TEACHER", "ADMIN"]), upload.single("file"), uploadNote);
router.delete("/:id", requireAuth, requireRole(["TEACHER", "ADMIN"]), deleteNote);
router.get("/:id/download", requireAuth, downloadNote);

export default router;
