import { Router } from "express";
import { createStudent, listStudents, getStudent, updateStudent, deleteStudent } from "../controllers/students.controller";
import { requireAuth, requireRole } from "../middlewares/auth.middleware";

const router = Router();

router.get("/", requireAuth, listStudents);
router.get("/:id", requireAuth, getStudent);
router.post("/", requireAuth, requireRole(["ADMIN","TEACHER"]), createStudent);
router.put("/:id", requireAuth, requireRole(["ADMIN","TEACHER"]), updateStudent);
router.delete("/:id", requireAuth, requireRole(["ADMIN"]), deleteStudent);

export default router;
