import { Router } from "express";
import * as classesController from "../controllers/classes.controller";
import { requireAuth, requireRole } from "../middlewares/auth.middleware";

const router = Router();

// All routes require authentication
router.use(requireAuth);

// All routes require admin role
router.use(requireRole(["ADMIN"]));

// Class CRUD operations
router.get("/", classesController.listClasses);
router.get("/:id", classesController.getClass);
router.post("/", classesController.createClass);
router.put("/:id", classesController.updateClass);
router.delete("/:id", classesController.deleteClass);

// Teacher assignments
router.post("/:classId/teachers", classesController.assignTeacherToClass);
router.get("/:classId/teachers", classesController.getClassTeachers);
router.delete("/teachers/:id", classesController.removeTeacherFromClass);

// Student assignments
router.post("/students/assign", classesController.assignStudentToClass);
router.get("/:classId/students", classesController.getClassStudents);

export default router;

