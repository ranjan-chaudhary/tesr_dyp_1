import { Router } from "express";
import multer from "multer";
import { requireAuth, requireRole } from "../middlewares/auth.middleware";
import { createQuestion, listQuestions, uploadQuestions, getQuestionsByTeacher } from "../controllers/questions.controller";

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

// More specific routes first
router.get("/teacher/:teacherId", requireAuth, getQuestionsByTeacher);
router.get("/", requireAuth, listQuestions);
router.post("/", requireAuth, requireRole(["TEACHER","ADMIN"]), createQuestion);
router.post("/upload", requireAuth, requireRole(["TEACHER","ADMIN"]), upload.single("file"), uploadQuestions);

export default router;
