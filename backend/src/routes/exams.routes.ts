import { Router } from "express";
import { requireAuth, requireRole } from "../middlewares/auth.middleware";
import { listExams, getExam, createExam, updateExam, deleteExam } from "../controllers/exams.controller";

const router = Router();

router.get("/", requireAuth, listExams);
router.get("/:id", requireAuth, getExam);
router.post("/", requireAuth, requireRole(["TEACHER","ADMIN"]), createExam);
router.put("/:id", requireAuth, requireRole(["TEACHER","ADMIN"]), updateExam);
router.delete("/:id", requireAuth, requireRole(["ADMIN"]), deleteExam);

export default router;
