import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware";
import { listMarks, createMark, getMarksByStudent, updateMark, deleteMark } from "../controllers/marks.controller";

const router = Router();

router.get("/", requireAuth, listMarks);
router.get("/student/:studentId", requireAuth, getMarksByStudent);
router.post("/", requireAuth, createMark);
router.put("/:id", requireAuth, updateMark);
router.delete("/:id", requireAuth, deleteMark);

export default router;
