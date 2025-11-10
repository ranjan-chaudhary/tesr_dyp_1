import { Router } from "express";
import { listTeachers, getTeacher, createTeacher, updateTeacher, deleteTeacher, getMyStudents, getMyClasses } from "../controllers/teachers.controller";
import { requireAuth, requireRole } from "../middlewares/auth.middleware";

const router = Router();

router.get("/", requireAuth, listTeachers);
router.get("/me/classes", requireAuth, requireRole(["TEACHER","ADMIN"]), getMyClasses);
router.get("/:teacherId/students", requireAuth, getMyStudents); // More specific route first
router.get("/:id", requireAuth, getTeacher);
router.post("/", requireAuth, requireRole(["ADMIN"]), createTeacher);
router.put("/:id", requireAuth, requireRole(["ADMIN"]), updateTeacher);
router.delete("/:id", requireAuth, requireRole(["ADMIN"]), deleteTeacher);

export default router;
